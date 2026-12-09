import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";
import { setSatisfactionReview, satisfactionReviewScope } from "../../src/lib/satisfaction-review";
import { formsPanelHref, formResponseHref, parseFormReviewFilter, parseFormReviewPage } from "../../src/lib/form-review-navigation";

const db = new PrismaClient();
let checks = 0;
const ok = (value: unknown) => { assert.ok(value); checks++; };
async function main() {
  const schema = process.env.TEST_SCHEMA_NAME ?? "";
  assert.match(schema, /^af_forms_test_[a-f0-9]{32}$/);
  const modelSchema = await db.$queryRawUnsafe<Array<{ table_schema: string }>>(
    "SELECT table_schema FROM information_schema.tables WHERE table_name = 'SatisfactionResponse' AND table_schema = $1", schema);
  ok(modelSchema.length === 1);
  // Before any model write, prove that the configured datasource is isolated.
  ok(new URL(process.env.DATABASE_URL!).searchParams.get("schema") === schema);
  ok(await db.professional.count() === 0);
  const actors = [
    { id: "dev", role: "ceo", fullName: "Dirección de prueba" },
    { id: "qa-head", role: "head_coach", fullName: "Jess de prueba" },
    { id: "qa-nutri-a", role: "nutricionista", fullName: "Nutri A de prueba" },
    { id: "qa-nutri-b", role: "nutricionista", fullName: "Nutri B de prueba" },
    { id: "qa-marketing", role: "marketing", fullName: "Marketing de prueba" },
  ];
  for (const actor of actors) await db.professional.create({
    data: { ...actor, email: actor.id + "@example.invalid", passwordHash: "not-a-login" },
  });
  const [ceo, head, nutriA, nutriB, marketing] = actors;
  await db.client.createMany({ data: [
    { id: "qa-client-a", fullName: "Atleta de prueba A", nutritionistId: nutriA.id, status: "activo" },
    { id: "qa-client-b", fullName: "Atleta de prueba B", nutritionistId: nutriB.id, status: "activo" },
  ] });
  await db.satisfactionForm.create({ data: {
    id: "qa-form", name: "Seguimiento semana 4", weekOffset: 4, active: true,
    questions: [{ id: "score", type: "scale", label: "¿Cómo valoras el seguimiento?", scaleMin: 0, scaleMax: 10 },
      { id: "comment", type: "text", label: "¿Qué mejorarías?" }],
  } });
  const submittedAt = new Date("2026-12-05T09:00:00Z");
  const answers = { score: 9, comment: "Respuesta ficticia para verificar la revisión." };
  await db.satisfactionResponse.createMany({ data: [
    { id: "qa-response-a", clientId: "qa-client-a", formId: "qa-form", submittedAt, answers },
    { id: "qa-response-b", clientId: "qa-client-b", formId: "qa-form", submittedAt, answers },
  ] });
  const pending = (actor = ceo) => db.satisfactionResponse.count({ where: { ...satisfactionReviewScope(actor), reviewedAt: null } });
  ok(await pending() === 2);
  ok(await pending(nutriA) === 1);
  ok(await pending(marketing) === 0);
  await assert.rejects(() => setSatisfactionReview(db, nutriB, "qa-response-a", true, submittedAt)); checks++;
  await assert.rejects(() => setSatisfactionReview(db, marketing, "qa-response-a", true, submittedAt)); checks++;
  await assert.rejects(() => setSatisfactionReview(db, ceo, "missing", true, submittedAt)); checks++;
  await assert.rejects(() => setSatisfactionReview(db, ceo, "qa-response-a", true, new Date("invalid"))); checks++;
  ok(await pending() === 2);
  await setSatisfactionReview(db, nutriA, "qa-response-a", true, submittedAt);
  const reviewed = await db.satisfactionResponse.findUniqueOrThrow({ where: { id: "qa-response-a" } });
  ok(reviewed.reviewedById === nutriA.id && reviewed.reviewedAt);
  assert.deepEqual(reviewed.answers, answers); checks++;
  ok(await pending() === 1);
  await setSatisfactionReview(db, head, "qa-response-a", true, submittedAt);
  const duplicate = await db.satisfactionResponse.findUniqueOrThrow({ where: { id: reviewed.id } });
  ok(duplicate.reviewedById === nutriA.id && duplicate.reviewedAt?.getTime() === reviewed.reviewedAt?.getTime());
  await setSatisfactionReview(db, head, "qa-response-a", false, submittedAt);
  ok(await pending() === 2);
  await Promise.all([
    setSatisfactionReview(db, nutriA, "qa-response-a", true, submittedAt),
    setSatisfactionReview(db, ceo, "qa-response-a", true, submittedAt),
  ]);
  ok(await pending() === 1);
  // A new athlete submission returns to the queue; an old screen cannot review it.
  const newer = new Date("2026-12-06T09:00:00Z");
  await db.satisfactionResponse.update({ where: { id: reviewed.id }, data: {
    submittedAt: newer, answers: { score: 10 }, reviewedAt: null, reviewedById: null,
  } });
  await assert.rejects(() => setSatisfactionReview(db, ceo, reviewed.id, true, submittedAt), /actualizado/); checks++;
  ok(await pending() === 2);
  await setSatisfactionReview(db, head, reviewed.id, true, newer);
  ok(await pending() === 1);
  // Assignment changes are respected by write permissions.
  await db.client.update({ where: { id: "qa-client-a" }, data: { nutritionistId: nutriB.id } });
  await assert.rejects(() => setSatisfactionReview(db, nutriA, reviewed.id, false, newer)); checks++;
  await setSatisfactionReview(db, nutriB, reviewed.id, false, newer);
  ok(await pending(nutriB) === 2);
  await db.client.update({ where: { id: "qa-client-a" }, data: { nutritionistId: nutriA.id } });
  ok(parseFormReviewFilter("unknown") === "pendientes");
  ok(parseFormReviewPage("-1") === 1 && parseFormReviewPage("NaN") === 1 && parseFormReviewPage("2") === 2);
  const detail = new URL(formResponseHref("qa-client-a", "qa-response-a", "revisados", 2), "http://localhost");
  ok(detail.searchParams.get("from") === "formularios" && detail.searchParams.get("reviewStatus") === "revisados" && detail.hash === "#respuesta-qa-response-a");
  ok(formsPanelHref("revisados", 2) === "/?tab=formularios&reviewStatus=revisados&formsPage=2");
  // Include >40 answers to exercise navigation beyond the former hard limit.
  for (let i = 0; i < 41; i++) {
    await db.client.create({ data: { id: "qa-extra-" + i, fullName: "Atleta ficticio " + String(i).padStart(2, "0"), nutritionistId: nutriA.id } });
    await db.satisfactionResponse.create({ data: {
      clientId: "qa-extra-" + i, formId: "qa-form",
      submittedAt: new Date("2026-12-01T09:00:00Z"), answers,
    } });
  }
  ok(await pending() === 43);
  const secondPage = await db.satisfactionResponse.findMany({
    where: { reviewedAt: null }, orderBy: [{ submittedAt: "desc" }, { id: "desc" }], skip: 40, take: 40,
  });
  ok(secondPage.length === 3);
  console.log("PASS: " + checks + " satisfaction review, access, concurrency and navigation checks.");
}
main().finally(() => db.$disconnect()).catch(error => { console.error(error); process.exitCode = 1; });
