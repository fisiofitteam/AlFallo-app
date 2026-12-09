"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireProfessional } from "@/lib/session";
import { setSatisfactionReview } from "@/lib/satisfaction-review";

export async function setSatisfactionResponseReviewed(
  _state: { error: string | null },
  formData: FormData,
): Promise<{ error: string | null }> {
  const professional = await requireProfessional();
  const responseId = String(formData.get("responseId") ?? "");
  const rawReviewed = formData.get("reviewed");
  if (rawReviewed !== "1" && rawReviewed !== "0") return { error: "El estado de revisión no es válido." };
  try {
    const result = await setSatisfactionReview(
      prisma, professional, responseId, rawReviewed === "1",
      new Date(String(formData.get("submittedAt") ?? "")),
    );
    revalidatePath("/");
    revalidatePath(`/clientes/${result.clientId}`);
    return { error: null };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "No se ha podido guardar la revisión." };
  }
}
