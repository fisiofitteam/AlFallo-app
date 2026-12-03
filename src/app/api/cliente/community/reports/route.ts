import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveClient } from "@/lib/client-session";
import { canAthleteSeeCommunityPost } from "@/lib/app-review-demo";

const REASONS = ["spam", "acoso", "contenido_inapropiado", "informacion_engañosa", "otro"] as const;
export async function POST(req: NextRequest) {
  const me = await getActiveClient();
  if (!me) return NextResponse.json({ error: "Sesión requerida" }, { status: 401 });
  const data = await req.json().catch(() => ({}));
  const type = data.targetType === "comment" ? "comment" : data.targetType === "post" ? "post" : null;
  const postId = typeof data.postId === "string" ? data.postId : "";
  const commentId = typeof data.commentId === "string" ? data.commentId : "";
  const reason = typeof data.reason === "string" && REASONS.some((r) => r === data.reason) ? data.reason : null;
  const details = typeof data.details === "string" ? data.details.trim().slice(0, 500) : "";
  if (!type || !reason || !/^c[a-z0-9]{10,}$/.test(postId) || (type === "comment" && !/^c[a-z0-9]{10,}$/.test(commentId))) {
    return NextResponse.json({ error: "Completa los datos de la denuncia." }, { status: 400 });
  }
  const post = await prisma.communityFeedPost.findFirst({ where: { id: postId, published: true }, select: { id: true, authorClientId: true, authorClient: { select: { status: true } } } });
  if (!post || !canAthleteSeeCommunityPost({ clientId: me.id, isDemo: me.isAppReviewDemo }, post)) return NextResponse.json({ error: "Publicación no disponible." }, { status: 404 });
  if (type === "comment") {
    const comment = await prisma.communityComment.findFirst({ where: { id: commentId, postId }, select: { id: true } });
    if (!comment) return NextResponse.json({ error: "Comentario no disponible." }, { status: 404 });
  }
  const start = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const count = await prisma.communityReport.count({ where: { reporterClientId: me.id, createdAt: { gte: start } } });
  if (count >= 20) return NextResponse.json({ error: "Has enviado demasiadas denuncias hoy." }, { status: 429 });
  const exists = await prisma.communityReport.count({
    where: { reporterClientId: me.id, targetType: type, postId, commentId: type === "comment" ? commentId : null, status: "pending" },
  });
  if (exists) return NextResponse.json({ ok: true, alreadyReported: true });
  await prisma.communityReport.create({
    data: { reporterClientId: me.id, targetType: type, postId, commentId: type === "comment" ? commentId : null, reason, details: details || null },
  });
  return NextResponse.json({ ok: true });
}
