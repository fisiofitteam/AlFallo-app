import type { Prisma, PrismaClient } from "@prisma/client";
import { CLIENT_ACCESS_ROLES, isManagerRole } from "./clients";

type Reviewer = { id: string; role: string };

export function satisfactionReviewScope(professional: Reviewer): Prisma.SatisfactionResponseWhereInput {
  if (!CLIENT_ACCESS_ROLES.includes(professional.role)) {
    return { id: "__forbidden_satisfaction_response__" };
  }
  return isManagerRole(professional.role)
    ? {}
    : { client: { nutritionistId: professional.id } };
}

/** A review is shared by the team. Opening a response never marks it reviewed. */
export async function setSatisfactionReview(
  db: PrismaClient,
  professional: Reviewer,
  responseId: string,
  reviewed: boolean,
  submittedAt: Date,
) {
  if (!CLIENT_ACCESS_ROLES.includes(professional.role)) throw new Error("No tienes permiso para revisar formularios.");
  if (!responseId || !Number.isFinite(submittedAt.getTime())) throw new Error("La respuesta no es válida.");
  const scope = satisfactionReviewScope(professional);
  const response = await db.satisfactionResponse.findFirst({
    where: { id: responseId, ...scope },
    select: { clientId: true, submittedAt: true },
  });
  if (!response) throw new Error("No se encuentra la respuesta o no tienes acceso.");
  if (response.submittedAt.getTime() !== submittedAt.getTime()) {
    throw new Error("El atleta ha actualizado la respuesta. Recarga la página y revísala de nuevo.");
  }
  // Conditional update: preserve the first reviewer on repeated clicks and
  // reject a concurrent resubmission or reassignment.
  const result = await db.satisfactionResponse.updateMany({
    where: {
      id: responseId, ...scope, submittedAt,
      reviewedAt: reviewed ? null : { not: null },
    },
    data: reviewed
      ? { reviewedAt: new Date(), reviewedById: professional.id }
      : { reviewedAt: null, reviewedById: null },
  });
  if (result.count === 0) {
    const current = await db.satisfactionResponse.findFirst({
      where: { id: responseId, ...scope, submittedAt },
      select: { reviewedAt: true },
    });
    if (!current || Boolean(current.reviewedAt) !== reviewed) {
      throw new Error("La respuesta ha cambiado. Recarga la página y vuelve a intentarlo.");
    }
  }
  return { clientId: response.clientId };
}
