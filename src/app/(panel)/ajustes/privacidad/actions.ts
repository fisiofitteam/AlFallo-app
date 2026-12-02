"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRealCeo } from "@/lib/session";

/** Marca que el responsable está estudiando la supresión. Nunca borra datos. */
export async function beginDeletionReview(data: FormData) {
  await requireRealCeo();
  const id = String(data.get("id") || "");
  if (!/^c[a-z0-9]{10,}$/.test(id)) return;
  await prisma.clientDeletionRequest.updateMany({
    where: { id, status: "pending" }, data: { status: "processing" },
  });
  revalidatePath("/ajustes/privacidad");
}

/** Solo registrar una supresión DESPUÉS de verificar que la cuenta ya no existe. */
export async function confirmAccountErasure(data: FormData) {
  const professional = await requireRealCeo();
  const id = String(data.get("id") || "");
  if (!/^c[a-z0-9]{10,}$/.test(id)) return;
  const request = await prisma.clientDeletionRequest.findUnique({ where: { id } });
  if (!request || request.status !== "processing") return;
  const exists = await prisma.client.count({ where: { id: request.clientId } });
  if (exists > 0) return; // No permitimos afirmar cumplimiento sin eliminar el acceso y registros.
  await prisma.clientDeletionRequest.update({
    where: { id },
    data: { status: "completed", processedAt: new Date(), processedBy: professional.id,
      resolution: "Cuenta eliminada del sistema; supresión confirmada por dirección." },
  });
  revalidatePath("/ajustes/privacidad");
}
