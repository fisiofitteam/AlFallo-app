"use server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireManager } from "@/lib/session";

/** Each moderation decision is scoped to the reported content and logged. */
export async function resolveCommunityReport(data: FormData) {
  const professional = await requireManager();
  const id = String(data.get("id") || "");
  const action = String(data.get("decision") || "");
  if (!/^c[a-z0-9]{10,}$/.test(id) || !["dismiss", "hide_post", "remove_comment"].includes(action)) return;
  const report = await prisma.communityReport.findUnique({ where: { id } });
  if (!report || report.status !== "pending") return;
  if (action === "hide_post") {
    await prisma.$transaction([
      prisma.communityFeedPost.updateMany({ where: { id: report.postId }, data: { published: false } }),
      prisma.communityReport.updateMany({ where: { id, status: "pending" }, data: {
        status: "resolved", resolution: "Publicación retirada de la comunidad", reviewedById: professional.id, reviewedAt: new Date(),
      } }),
    ]);
  } else if (action === "remove_comment" && report.targetType === "comment" && report.commentId) {
    await prisma.$transaction([
      prisma.communityComment.deleteMany({ where: { id: report.commentId, postId: report.postId } }),
      prisma.communityReport.updateMany({ where: { id, status: "pending" }, data: {
        status: "resolved", resolution: "Comentario retirado de la comunidad", reviewedById: professional.id, reviewedAt: new Date(),
      } }),
    ]);
  } else if (action === "dismiss") {
    await prisma.communityReport.updateMany({ where: { id, status: "pending" }, data: {
      status: "resolved", resolution: "Revisado; no requiere retirada", reviewedById: professional.id, reviewedAt: new Date(),
    } });
  }
  revalidatePath("/comunidad/moderacion");
  revalidatePath("/cliente/comunidad");
}
