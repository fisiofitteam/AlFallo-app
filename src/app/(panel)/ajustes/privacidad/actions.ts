"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRealCeo } from "@/lib/session";
import { clientErasure } from "@/lib/client-erasure";

async function requestFromForm(data: FormData) {
  const id = String(data.get("id") || "");
  if (!/^c[a-z0-9]{10,}$/.test(id)) return null;
  return prisma.clientDeletionRequest.findUnique({ where: { id } });
}

export async function beginDeletionReview(data: FormData) {
  await requireRealCeo();
  const request = await requestFromForm(data);
  if (!request) return;
  await prisma.clientDeletionRequest.updateMany({
    where: { id: request.id, status: "pending" }, data: { status: "processing" },
  });
  revalidatePath("/ajustes/privacidad");
}

export async function retryAccountFiles(data: FormData) {
  await requireRealCeo();
  const request = await requestFromForm(data);
  if (!request || request.status !== "processing") return;
  await clientErasure.cleanFiles(request.clientId);
  revalidatePath("/ajustes/privacidad");
}

export async function reviewExternalFiles(data: FormData) {
  await requireRealCeo();
  if (data.get("reviewed") !== "on") return;
  const note = String(data.get("note") || "").trim();
  if (note.length < 20 || note.length > 2000) return;
  const request = await requestFromForm(data);
  if (!request || request.status !== "processing") return;
  await clientErasure.reviewExceptions(request.clientId, note);
  revalidatePath("/ajustes/privacidad");
}

export async function confirmAccountErasure(data: FormData) {
  const professional = await requireRealCeo();
  const request = await requestFromForm(data);
  if (!request) return;
  await clientErasure.confirmErasure(request.clientId, professional.id);
  revalidatePath("/ajustes/privacidad");
}
