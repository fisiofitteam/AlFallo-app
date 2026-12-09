import type { PrismaClient } from "@prisma/client";
import { buildProgressMetrics } from "./client-progress";
import { sanitizeCheckInFormConfig } from "./checkinForm";

/** Caller supplies the authenticated client's ID, never a request parameter. */
export async function loadClientProgress(db: PrismaClient, clientId: string) {
  const [checkIns, legacyLogs, definitions, customMetrics, legacyForm] = await Promise.all([
    db.checkIn.findMany({
      where: { clientId },
      orderBy: [{ date: "asc" }, { id: "asc" }],
      select: {
        date: true, weightKg: true, waistCm: true, hipCm: true, armCm: true,
        bodyFatPct: true, adherencePct: true, energy: true, extraAnswers: true,
      },
    }),
    db.dailyLog.findMany({
      where: { clientId, weightKg: { not: null } }, orderBy: { date: "asc" },
      select: { date: true, weightKg: true },
    }),
    db.metricDefinition.findMany({
      orderBy: [{ order: "asc" }, { name: "asc" }],
      select: { id: true, name: true, type: true, unit: true, coreField: true, category: true },
    }),
    db.customMetric.findMany({
      where: { clientId }, orderBy: [{ order: "asc" }, { name: "asc" }],
      select: {
        id: true, name: true, type: true, unit: true,
        values: {
          // Scope both relations, including defensive protection against mismatched historical rows.
          where: { checkIn: { clientId } },
          select: { value: true, checkIn: { select: { date: true } } },
        },
      },
    }),
    db.checkInFormConfig.findUnique({ where: { id: "default" }, select: { sections: true } }),
  ]);
  return buildProgressMetrics({
    checkIns, legacyLogs, definitions, customMetrics,
    legacyForm: legacyForm ? sanitizeCheckInFormConfig({ sections: legacyForm.sections }) : undefined,
  });
}
