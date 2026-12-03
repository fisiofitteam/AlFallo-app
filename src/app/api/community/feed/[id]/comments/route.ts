import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCommunityActor } from "@/lib/community-actor";
import { hiddenCommunityClientIds, communityAccountsBlocked } from "@/lib/community-safety";
import { isAllowedCommunityText } from "@/lib/community-content-guard";
import { canAthleteSeeCommunityPost } from "@/lib/app-review-demo";

const COMMENT_INCLUDE = {
  client: { select: { fullName: true, imageUrl: true } },
  professional: { select: { fullName: true, imageUrl: true, role: true } },
} as const;

function serialize(c: {
  id: string;
  body: string;
  createdAt: Date;
  clientId: string | null;
  professionalId: string | null;
  client: { fullName: string; imageUrl: string | null } | null;
  professional: { fullName: string; imageUrl: string | null; role: string } | null;
}) {
  return {
    id: c.id,
    authorClientId: c.clientId,
    body: c.body,
    createdAt: c.createdAt.toISOString(),
    authorName: c.professional?.fullName ?? c.client?.fullName ?? "Anónimo",
    authorImageUrl: c.professional?.imageUrl ?? c.client?.imageUrl ?? null,
    isTeam: !!c.professionalId,
    teamRole: c.professional?.role ?? null,
  };
}

// GET — comentarios de un post (cronológico ascendente).
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const actor = await getCommunityActor();
  if (!actor) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const blockedIds = actor.kind === "client" ? await hiddenCommunityClientIds(actor.clientId) : [];
  const post = await prisma.communityFeedPost.findFirst({ where: { id: params.id, published: true }, select: { authorClientId: true, authorClient: { select: { status: true } } } });
  if (!post || (actor.kind === "client" && !canAthleteSeeCommunityPost({ clientId: actor.clientId, isDemo: actor.isDemo }, post)) || (post.authorClientId && blockedIds.includes(post.authorClientId))) return NextResponse.json([]);
  const comments = await prisma.communityComment.findMany({
    where: { postId: params.id, AND: [
      { OR: [{ clientId: null }, { clientId: { notIn: blockedIds } }] },
      ...(actor.kind === "client" ? actor.isDemo
        ? [{ clientId: actor.clientId }]
        : [{ OR: [{ clientId: null }, { client: { is: { status: { not: "app_review_demo" } } } }] }] : []),
    ] },
    orderBy: { createdAt: "asc" },
    include: COMMENT_INCLUDE,
  });
  return NextResponse.json(comments.map(serialize));
}

// POST — añade comentario. body: { body }
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const actor = await getCommunityActor();
  if (!actor) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const b = await req.json().catch(() => ({}));
  const body = typeof b?.body === "string" ? b.body.trim() : "";
  if (!isAllowedCommunityText(body, 1200)) return NextResponse.json({ error: "Revisa el comentario. Puede contener contenido inapropiado, spam o superar el límite de caracteres." }, { status: 400 });

  const post = await prisma.communityFeedPost.findFirst({ where: { id: params.id, published: true }, select: { authorClientId: true, authorClient: { select: { status: true } } } });
  if (!post || (actor.kind === "client" && !canAthleteSeeCommunityPost({ clientId: actor.clientId, isDemo: actor.isDemo }, post))) return NextResponse.json({ error: "Publicación no disponible." }, { status: 404 });
  if (actor.kind === "client" && post.authorClientId && await communityAccountsBlocked(actor.clientId, post.authorClientId)) {
    return NextResponse.json({ error: "No puedes interactuar con este atleta." }, { status: 403 });
  }
  const created = await prisma.communityComment.create({
    data: {
      postId: params.id,
      clientId: actor.kind === "client" ? actor.clientId : null,
      professionalId: actor.kind === "team" ? actor.professionalId : null,
      body,
    },
    include: COMMENT_INCLUDE,
  });
  return NextResponse.json(serialize(created));
}
