import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

/** Plain-data representation of the same nutrition plan displayed in Mi plan. */
export type ExportPlan = {
  name: string;
  description: string | null;
  notes: string | null;
  supplementation: string | null;
  days: Array<{
    name: string;
    dayType: string;
    meals: Array<{
      name: string;
      items: Array<{
        nameSnapshot: string;
        quantityG: number;
        foodId: string | null;
        selected: boolean;
        kcalPer100: number;
        proteinPer100: number;
        carbsPer100: number;
        fatPer100: number;
        subType: string | null;
        dayContext: string | null;
        note: string | null;
      }>;
    }>;
  }>;
};

const PINK = rgb(0.902, 0.098, 0.494);
const PLUM = rgb(0.19, 0.105, 0.19);
const GRAY = rgb(0.43, 0.40, 0.45);
const LIGHT = rgb(0.977, 0.935, 0.963);
const WHITE = rgb(1, 1, 1);
const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 44;
const CONTENT_W = PAGE_W - MARGIN * 2;
const BOTTOM = 64;

const MEAL_LABELS: Record<string, string> = {
  desayuno: "Desayuno", media_manana: "Media mañana", media_maniana: "Media mañana",
  pre_wod: "Antes del WOD", post_wod: "Después del WOD", comida: "Comida",
  merienda: "Merienda", cena: "Cena", snack: "Snack",
};
const GROUP_LABELS: Record<string, string> = {
  intro: "Introducción", grasas: "Grasas", carbos: "Carbohidratos",
  proteina: "Proteína", postre: "Postre", otro: "Otros",
};
const DAY_CONTEXT: Record<string, string> = {
  training: "Día de entrenamiento", rest: "Día de descanso",
};
const labelFor = (value: string, labels: Record<string, string>) =>
  labels[value] ?? value.replace(/_/g, " ").replace(/^./, (s) => s.toUpperCase());

// StandardFonts.Helvetica supports WinAnsi, including á/é/ñ/€; normalize
// unsupported emoji / typography so one user-written symbol never breaks PDF.
export function safePdfText(value: string | null | undefined): string {
  if (!value) return "";
  return value.normalize("NFC")
    .replace(/[\u2018\u2019\u201A]/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, "-")
    .replace(/[\u2022\u00B7]/g, "·")
    .replace(/\u2026/g, "...")
    .replace(/\u00A0/g, " ")
    .replace(/[^\x20-\x7E\u00A1-\u00FF\u20AC\n\r\t]/g, "")
    .replace(/[\t\r]/g, " ");
}

function wrapLine(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const result: string[] = [];
  let line = "";
  const words = safePdfText(text).split(/\s+/).filter(Boolean);
  for (let word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) { line = candidate; continue; }
    if (line) { result.push(line); line = ""; }
    // Split exceptionally long codes/URLs without letting them overrun page.
    while (font.widthOfTextAtSize(word, size) > maxWidth) {
      let end = 1;
      while (end < word.length && font.widthOfTextAtSize(word.slice(0, end + 1), size) <= maxWidth) end++;
      result.push(word.slice(0, end));
      word = word.slice(end);
    }
    line = word;
  }
  if (line) result.push(line);
  return result.length ? result : [""];
}

export async function createNutritionPlanPdf(plan: ExportPlan, athleteName: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  doc.setTitle(safePdfText(`Al Fallo - ${plan.name}`));
  doc.setAuthor("Al Fallo Nutrition");
  doc.setCreator("Al Fallo App");
  const pages: PDFPage[] = [];
  let page!: PDFPage;
  let cursor = 0;

  function newPage() {
    page = doc.addPage([PAGE_W, PAGE_H]);
    pages.push(page);
    page.drawRectangle({ x: 0, y: PAGE_H - 96, width: PAGE_W, height: 96, color: LIGHT });
    page.drawRectangle({ x: 0, y: PAGE_H - 98, width: PAGE_W, height: 2, color: PINK });
    page.drawText("AL FALLO", { x: MARGIN, y: PAGE_H - 51, size: 20, font: bold, color: PINK });
    page.drawText("NUTRITION", { x: MARGIN + 122, y: PAGE_H - 49, size: 10, font: regular, color: PLUM });
    page.drawText("PLAN NUTRICIONAL", { x: PAGE_W - MARGIN - 124, y: PAGE_H - 53, size: 10, font: bold, color: PLUM });
    cursor = PAGE_H - 124;
  }
  function reserve(height: number) {
    if (cursor - height < BOTTOM) newPage();
  }
  function paragraph(raw: string | null | undefined, opts: { size?: number; bold?: boolean; color?: ReturnType<typeof rgb>; left?: number; gap?: number } = {}) {
    if (!raw) return;
    const size = opts.size ?? 10.5;
    const font = opts.bold ? bold : regular;
    const x = MARGIN + (opts.left ?? 0);
    const width = CONTENT_W - (opts.left ?? 0);
    const lh = Math.max(13, size * 1.40);
    for (const rawLine of raw.split(/\r?\n/)) {
      const lines = wrapLine(rawLine, font, size, width);
      for (const line of lines) {
        reserve(lh);
        if (line) page.drawText(line, { x, y: cursor, font, size, color: opts.color ?? PLUM });
        cursor -= lh;
      }
    }
    cursor -= opts.gap ?? 4;
  }
  function sectionTitle(value: string, level: "day" | "meal" | "sub" = "meal") {
    if (level === "day") {
      reserve(49);
      cursor -= 10;
      page.drawRectangle({ x: MARGIN, y: cursor - 26, width: CONTENT_W, height: 33, color: LIGHT });
      page.drawRectangle({ x: MARGIN, y: cursor - 26, width: 4, height: 33, color: PINK });
      let heading = safePdfText(value);
      while (heading.length > 3 && bold.widthOfTextAtSize(heading, 13) > CONTENT_W - 30) {
        heading = heading.slice(0, -2);
      }
      if (heading.length < safePdfText(value).length) heading = heading.slice(0, -3) + "...";
      page.drawText(heading, { x: MARGIN + 13, y: cursor - 12, font: bold, size: 13, color: PLUM });
      cursor -= 40;
      return;
    }
    reserve(level === "meal" ? 31 : 21);
    cursor -= level === "meal" ? 9 : 5;
    paragraph(value, { size: level === "meal" ? 11.4 : 9.4, bold: true, color: level === "meal" ? PINK : GRAY, left: level === "meal" ? 1 : 12, gap: 1 });
  }

  newPage();
  paragraph(plan.name, { size: 19, bold: true, color: PLUM, gap: 7 });
  paragraph(`Preparado para: ${athleteName}`, { size: 10, color: GRAY, gap: 6 });
  if (plan.description) paragraph(plan.description, { size: 10.2, color: GRAY, gap: 13 });

  if (plan.days.length === 0) {
    paragraph("Este plan todavía no tiene comidas asignadas.");
  }
  for (const day of plan.days) {
    sectionTitle(`${day.name}  ·  ${labelFor(day.dayType, { entreno: "Entrenamiento", descanso: "Descanso", mixto: "Mixto" })}`, "day");
    const selectedItems = day.meals.flatMap((meal) => meal.items.filter((item) => item.selected));
    if (selectedItems.length > 0) {
      const macros = selectedItems.reduce((sum, item) => {
        const factor = item.quantityG / 100;
        sum.kcal += item.kcalPer100 * factor;
        sum.protein += item.proteinPer100 * factor;
        sum.carbs += item.carbsPer100 * factor;
        sum.fat += item.fatPer100 * factor;
        return sum;
      }, { kcal: 0, protein: 0, carbs: 0, fat: 0 });
      if (macros.kcal || macros.protein || macros.carbs || macros.fat) {
        paragraph(`Macros de opciones seleccionadas (aprox.): ${Math.round(macros.kcal)} kcal · Proteínas ${Math.round(macros.protein)} g · Hidratos ${Math.round(macros.carbs)} g · Grasas ${Math.round(macros.fat)} g`, { size: 9.2, color: GRAY, left: 3, gap: 7 });
      }
    }
    for (const meal of day.meals) {
      sectionTitle(labelFor(meal.name, MEAL_LABELS), "meal");
      if (meal.items.length === 0) { paragraph("Sin opciones definidas.", { size: 9.6, color: GRAY, left: 12 }); continue; }
      let previousGroup = "";
      for (const [index, item] of meal.items.entries()) {
        const groupKey = `${item.subType ?? ""}:${item.dayContext ?? ""}`;
        if (groupKey !== previousGroup && (item.subType || item.dayContext)) {
          const parts = [item.subType && labelFor(item.subType, GROUP_LABELS), item.dayContext && labelFor(item.dayContext, DAY_CONTEXT)].filter(Boolean);
          sectionTitle(parts.join(" · "), "sub");
        }
        previousGroup = groupKey;
        const amount = item.foodId && item.quantityG > 0 && !/\b\d+[\.,]?\d*\s*(g|gr|gramos)\b/i.test(item.nameSnapshot)
          ? `  ·  ${Number(item.quantityG.toFixed(1))} g` : "";
        paragraph(`${index + 1}. ${item.nameSnapshot}${amount}`, { size: 10, left: 16, gap: 2 });
        if (item.note) paragraph(item.note, { size: 9, color: GRAY, left: 27, gap: 4 });
      }
    }
  }
  if (plan.notes) { sectionTitle("Observaciones del plan", "day"); paragraph(plan.notes, { size: 10.3, gap: 10 }); }
  if (plan.supplementation) { sectionTitle("Suplementación", "day"); paragraph(plan.supplementation, { size: 10.3, gap: 9 }); }
  reserve(22);
  paragraph("Material personal de Al Fallo Nutrition. Consulta tus ajustes con tu nutricionista.", { size: 8.8, color: GRAY });

  for (const [index, item] of pages.entries()) {
    item.drawLine({ start: { x: MARGIN, y: 47 }, end: { x: PAGE_W - MARGIN, y: 47 }, thickness: 0.65, color: LIGHT });
    item.drawText("AL FALLO · PLAN PERSONAL", { x: MARGIN, y: 30, size: 8.2, font: bold, color: GRAY });
    item.drawText(`${index + 1} / ${pages.length}`, { x: PAGE_W - MARGIN - 42, y: 30, size: 8.2, font: regular, color: GRAY });
  }
  return doc.save();
}
