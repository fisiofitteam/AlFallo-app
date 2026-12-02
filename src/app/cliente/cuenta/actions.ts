"use server";
import { revalidatePath } from "next/cache";
import { requireClient } from "@/lib/client-session";
import { prisma } from "@/lib/prisma";

export type DeletionFormState = { error?: string; success?: string };

export async function requestAccountDeletion(_previous: DeletionFormState, data: FormData): Promise<DeletionFormState> {
  const client = await requireClient();
  const name = String(data.get("confirmName") || "").trim();
  const confirm = data.get("understands") === "on";
  if (!confirm || name !== client.fullName.trim()) {
    return { error: "Escribe tu nombre completo tal como aparece en la cuenta y confirma la solicitud." };
  }
  await prisma.clientDeletionRequest.upsert({
    where: { clientId: client.id },
    create: { clientId: client.id, status: "pending" },
    update: { status: "pending", processedAt: null, processedBy: null, resolution: null },
  });
  revalidatePath("/cliente/cuenta");
  return { success: "Solicitud registrada. Dirección revisará qué datos deben suprimirse y cuáles deben conservarse por obligación legal." };
}

export async function cancelAccountDeletion(_previous: DeletionFormState, _form: FormData): Promise<DeletionFormState> {
  const client = await requireClient();
  await prisma.clientDeletionRequest.updateMany({
    where: { clientId: client.id, status: "pending" }, data: { status: "cancelled" },
  });
  revalidatePath("/cliente/cuenta");
  return { success: "Has cancelado tu solicitud. Tu cuenta permanece activa." };
}

export async function unblockCommunityMember(data: FormData) {
  const client = await requireClient();
  const blockedId = String(data.get("clientId") || "");
  if (!/^c[a-z0-9]{10,}$/.test(blockedId)) return;
  await prisma.communityBlock.deleteMany({
    where: { blockerClientId: client.id, blockedClientId: blockedId },
  });
  revalidatePath("/cliente/cuenta");
  revalidatePath("/cliente/comunidad");
}
