import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";
import { buildProgressMetrics, progressChartGeometry } from "../../src/lib/client-progress";
import { loadClientProgress } from "../../src/lib/client-progress-data";

const db = new PrismaClient();
let checks = 0;
const ok = (value: unknown) => { assert.ok(value); checks++; };
const date = (day: number) => new Date(Date.UTC(2026, 11, day, 9));
async function main() {
  const pure = buildProgressMetrics({
    checkIns: [
      { date: date(8), weightKg: null, adherencePct: 0, energy: 3, extraAnswers: { steps: 0, sleep: "7,5", text: "123", empty: "", flag: true, invalid: "no", stress: 5 } },
      { date: date(1), weightKg: 72, energy: 3, extraAnswers: { steps: 8000, sleep: 7, text: "120", empty: null } },
      { date: date(9), extraAnswers: { waistCm: "81", weightKg: 71 } },
    ],
    legacyLogs: [{ date: date(1), weightKg: 73 }],
    definitions: [
      { id: "weight", coreField: "weightKg", name: "Peso", type: "number", unit: "kg", category: "peso_perimetros" },
      ...[
        ["steps", "number"], ["sleep", "number"], ["text", "textarea"],
        ["empty", "number"], ["flag", "checkbox"], ["invalid", "number"],
      ].map(([id, type]) => ({ id, type, coreField: null, name: id, unit: null, category: "otros" })),
    ],
    customMetrics: [],
  });
  const metric = (id: string) => pure.find((m) => m.id === id)!;
  ok(pure.filter((m) => m.id === "weightKg").length === 1 && metric("weightKg").points.length === 3);
  ok(metric("steps").points.at(-1)?.value === 0);
  ok(metric("sleep").points.at(-1)?.value === 7.5);
  ok(metric("adherencePct").points.length === 1 && metric("adherencePct").points[0].value === 0);
  ok(metric("waistCm").points[0].value === 81);
  ok(metric("legacy:stress").scaleMax === 10);
  ok(!pure.some((m) => ["text", "empty", "flag", "invalid"].includes(m.id)));
  for (const m of pure) {
    const geometry = progressChartGeometry(m);
    ok(geometry.coords.every((c) => Number.isFinite(c.x) && Number.isFinite(c.y) && c.y >= 16 && c.y <= 128));
  }
  ok(progressChartGeometry(metric("energy")).min === 1 && progressChartGeometry(metric("energy")).max === 5);
  const unequal = progressChartGeometry({ ...metric("sleep"), points: [1, 2, 9].map((day) => ({ date: date(day).toISOString(), value: 7 })) });
  ok(Math.abs((unequal.coords[1].x - unequal.coords[0].x) / (unequal.coords[2].x - unequal.coords[0].x) - 1 / 8) < 0.001);

  const schema = process.env.TEST_SCHEMA_NAME ?? "";
  assert.match(schema, /^af_progress_test_[a-f0-9]{32}$/);
  ok(new URL(process.env.DATABASE_URL!).searchParams.get("schema") === schema);
  ok(await db.client.count() === 0);
  const passwordHash = await hash("Synthetic-progress-only-2026", 10);
  await db.client.createMany({ data: [
    { id: "progress-a", fullName: "Atleta de prueba", email: "progress-a@example.invalid", passwordHash,
      status: "activo", initialCheckInDone: true, useAdvancedCheckIn: true, anamnesisCompletedAt: date(1), contractSignedAt: date(1) },
    { id: "progress-b", fullName: "Otro atleta de prueba", email: "progress-b@example.invalid", passwordHash,
      status: "activo", anamnesisCompletedAt: date(1), contractSignedAt: date(1) },
    { id: "progress-empty", fullName: "Atleta sin registros" },
  ] });
  await db.metricDefinition.createMany({ data: [
    { id: "weight", name: "Peso", type: "number", unit: "kg", coreField: "weightKg", category: "peso_perimetros", inAdvanced: true, inBasic: true },
    { id: "waist", name: "Cintura", type: "number", unit: "cm", coreField: "waistCm", category: "peso_perimetros", inAdvanced: true },
    { id: "hip", name: "Cadera", type: "number", unit: "cm", coreField: "hipCm", category: "peso_perimetros", inAdvanced: true },
    { id: "adherence", name: "Adherencia general", type: "number", unit: "%", coreField: "adherencePct", category: "adherencia", inAdvanced: true },
    { id: "energy", name: "Energía", type: "scale5", coreField: "energy", category: "subjetivos", inAdvanced: true },
    { id: "sleep", name: "Sueño", type: "number", unit: "h", category: "subjetivos", inAdvanced: true },
    { id: "stress", name: "Estrés", type: "scale10", category: "subjetivos", inAdvanced: true },
    { id: "retired", name: "Pasos diarios", type: "number", active: false },
    { id: "notes", name: "Notas", type: "textarea" },
  ] });
  await db.checkIn.createMany({ data: [
    { id: "a1", clientId: "progress-a", date: date(1), weightKg: 72, waistCm: 82, hipCm: 94, adherencePct: 80, energy: 3, extraAnswers: { sleep: 7, stress: 7, retired: 8000, notes: "Texto privado" } },
    { id: "a2", clientId: "progress-a", date: date(8), weightKg: null, waistCm: 81, hipCm: 94, adherencePct: 0, energy: 4, extraAnswers: { sleep: 7.5, stress: 5, retired: 9000 } },
    { id: "b1", clientId: "progress-b", date: date(8), weightKg: 999, energy: 1, extraAnswers: { sleep: 99 } },
  ] });
  await db.dailyLog.create({ data: { clientId: "progress-a", date: new Date("2026-11-24T09:00:00Z"), weightKg: 72.5 } });
  await db.customMetric.createMany({ data: [
    { id: "custom-a", clientId: "progress-a", name: "Recuperación", unit: "1-5", type: "scale", active: false },
    { id: "custom-b", clientId: "progress-b", name: "Solo otro atleta", unit: "cm" },
  ] });
  await db.customMetricValue.createMany({ data: [
    { metricId: "custom-a", checkInId: "a1", value: 4 },
    { metricId: "custom-a", checkInId: "b1", value: 999 },
    { metricId: "custom-b", checkInId: "a1", value: 888 },
  ] });
  const series = await loadClientProgress(db, "progress-a");
  ok(series.find((m) => m.id === "waistCm")?.points.length === 2);
  ok(series.find((m) => m.id === "weightKg")?.points.length === 2);
  ok(series.find((m) => m.id === "sleep")?.points.at(-1)?.value === 7.5);
  ok(series.find((m) => m.id === "retired")?.points.length === 2);
  ok(series.find((m) => m.id === "custom:custom-a")?.points.length === 1);
  ok(!series.some((m) => m.id === "custom:custom-b" || m.points.some((p) => p.value === 999 || p.value === 888)));
  ok((await loadClientProgress(db, "progress-empty")).length === 0);
  // A corrected submission must replace the point on the next page load.
  await db.checkIn.update({ where: { id: "a2" }, data: { waistCm: 80.5 } });
  ok((await loadClientProgress(db, "progress-a")).find((m) => m.id === "waistCm")?.points.at(-1)?.value === 80.5);
  await db.checkIn.update({ where: { id: "a2" }, data: { waistCm: 81 } });
  ok(await db.checkInFormConfig.count() === 0); // Opening progress never seeds or modifies the form.
  console.log(checks + " client progress checks passed.");
}
main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => db.$disconnect());
