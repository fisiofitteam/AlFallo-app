import { DEFAULT_CHECKIN_FORM, type CheckInFormConfigShape } from "./checkinForm";

export type ProgressPoint = { date: string; value: number };
export type ProgressMetric = {
  id: string;
  name: string;
  unit: string | null;
  category: string;
  scaleMax?: number;
  points: ProgressPoint[];
};
type Definition = {
  id: string; name: string; type: string; unit: string | null;
  coreField: string | null; category: string;
};
type CheckIn = {
  date: Date;
  weightKg?: number | null; waistCm?: number | null; hipCm?: number | null;
  armCm?: number | null; bodyFatPct?: number | null;
  adherencePct?: number | null; energy?: number | null;
  extraAnswers: unknown;
};
type CustomMetric = {
  id: string; name: string; type: string; unit: string | null;
  values: { value: number; checkIn: { date: Date } }[];
};

const CORE = [
  { key: "weightKg", name: "Peso", unit: "kg", category: "peso_perimetros" },
  { key: "waistCm", name: "Cintura", unit: "cm", category: "peso_perimetros" },
  { key: "hipCm", name: "Cadera", unit: "cm", category: "peso_perimetros" },
  { key: "armCm", name: "Brazo (contraído)", unit: "cm", category: "peso_perimetros" },
  { key: "bodyFatPct", name: "Grasa corporal", unit: "%", category: "peso_perimetros" },
  { key: "adherencePct", name: "Adherencia general", unit: "%", category: "adherencia" },
  { key: "energy", name: "Energía", unit: null, category: "subjetivos" },
] as const;

export const PROGRESS_CATEGORIES = [
  { id: "peso_perimetros", name: "Medidas corporales", color: "#e6197e" },
  { id: "adherencia", name: "Adherencia", color: "#0891b2" },
  { id: "subjetivos", name: "Energía y sensaciones", color: "#7c3aed" },
  { id: "otros", name: "Otras métricas", color: "#0284c7" },
];

function numeric(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && !value.trim()) return null;
  const n = typeof value === "number" ? value : Number(value.trim().replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function extra(checkIn: CheckIn, key: string): unknown {
  const values = checkIn.extraAnswers;
  return values && typeof values === "object" && !Array.isArray(values)
    ? (values as Record<string, unknown>)[key] : null;
}

function isNumericType(type: string) {
  return ["number", "scale", "scale5", "scale10"].includes(type);
}

function scaleMax(type: string, unit: string | null): number | undefined {
  if (type === "scale5") return 5;
  if (type === "scale10") return 10;
  if (type === "scale") {
    const match = unit?.match(/^1\s*[-–/]\s*(5|10)$/);
    if (match) return Number(match[1]);
  }
  return undefined;
}

function pointsFrom(checkIns: CheckIn[], read: (checkIn: CheckIn) => unknown): ProgressPoint[] {
  return checkIns.flatMap((checkIn) => {
    const value = numeric(read(checkIn));
    return value == null || !Number.isFinite(checkIn.date.getTime())
      ? [] : [{ date: checkIn.date.toISOString(), value }];
  });
}

/** Numeric history is independent of today's basic/advanced or active settings.
 * Empty fields never become zero; textual answers remain in the check-in. */
export function buildProgressMetrics(input: {
  checkIns: CheckIn[];
  legacyLogs: { date: Date; weightKg: number | null }[];
  definitions: Definition[];
  customMetrics: CustomMetric[];
  legacyForm?: CheckInFormConfigShape;
}): ProgressMetric[] {
  const { checkIns, definitions } = input;
  const result: ProgressMetric[] = [];
  for (const core of CORE) {
    const definition = definitions.find((m) => m.coreField === core.key && isNumericType(m.type));
    const points = pointsFrom(checkIns, (c) =>
      numeric(c[core.key]) ?? numeric(extra(c, core.key)) ??
      (definition ? numeric(extra(c, definition.id)) : null));
    if (core.key === "weightKg") {
      points.push(...pointsFrom(input.legacyLogs.map((log) => ({ ...log, extraAnswers: null })), (c) => c.weightKg));
    }
    result.push({
      id: core.key, name: definition?.name ?? core.name, unit: definition?.unit ?? core.unit,
      category: definition?.category ?? core.category,
      scaleMax: definition ? scaleMax(definition.type, definition.unit) : core.key === "energy" ? 5 : undefined,
      points,
    });
  }
  const claimed = new Set<string>(CORE.map((c) => c.key));
  for (const metric of definitions) {
    claimed.add(metric.id);
    // Core columns already have one chart, even if the catalogue has duplicates.
    if (metric.coreField || !isNumericType(metric.type)) continue;
    result.push({
      id: metric.id, name: metric.name, unit: metric.unit, category: metric.category,
      scaleMax: scaleMax(metric.type, metric.unit),
      points: pointsFrom(checkIns, (c) => extra(c, metric.id)),
    });
  }
  // Old advanced check-ins used stable field IDs instead of catalogue IDs.
  // Keep their labels and units without guessing from arbitrary JSON keys.
  const legacyFields = new Map(
    DEFAULT_CHECKIN_FORM.sections.flatMap((s) => s.fields.map((f) => [f.id, { field: f, category: s.id }] as const)),
  );
  for (const section of input.legacyForm?.sections ?? []) {
    for (const field of section.fields) legacyFields.set(field.id, { field, category: section.id });
  }
  for (const [id, { field, category }] of legacyFields) {
    if (claimed.has(id) || !isNumericType(field.type)) continue;
    result.push({
      id: "legacy:" + id, name: field.label + " (histórico)", unit: field.unit ?? null,
      category, scaleMax: scaleMax(field.type, field.unit ?? null),
      points: pointsFrom(checkIns, (c) => extra(c, id)),
    });
  }
  for (const metric of input.customMetrics) {
    if (!isNumericType(metric.type)) continue;
    result.push({
      id: "custom:" + metric.id, name: metric.name, unit: metric.unit, category: "otros",
      scaleMax: scaleMax(metric.type, metric.unit),
      points: pointsFrom(metric.values.map((v) => ({ date: v.checkIn.date, weightKg: v.value, extraAnswers: null })), (c) => c.weightKg),
    });
  }
  return result.filter((m) => m.points.length > 0).map((m) => ({
    ...m,
    category: PROGRESS_CATEGORIES.some((c) => c.id === m.category) ? m.category : "otros",
    points: m.points.sort((a, b) => Date.parse(a.date) - Date.parse(b.date)),
  }));
}

export function progressChartGeometry(metric: ProgressMetric) {
  const values = metric.points.map((p) => p.value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const padding = (high - low) * 0.15 || Math.max(Math.abs(low) * 0.05, 1);
  const min = metric.scaleMax ? Math.min(1, low) : metric.unit === "%" ? Math.min(0, low) : low >= 0 ? Math.max(0, low - padding) : low - padding;
  const max = metric.scaleMax ? Math.max(metric.scaleMax, high) : metric.unit === "%" ? Math.max(100, high) : high + padding;
  const firstTime = Date.parse(metric.points[0].date);
  const timeRange = Date.parse(metric.points.at(-1)!.date) - firstTime;
  const coords = metric.points.map((point) => ({
    x: timeRange === 0 ? 188 : 52 + ((Date.parse(point.date) - firstTime) / timeRange) * 272,
    y: 16 + (1 - (point.value - min) / (max - min)) * 112,
  }));
  return { min, max, coords };
}
