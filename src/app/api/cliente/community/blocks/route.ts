import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveClient } from "@/lib/client-session";
import { hiddenCommunityClientIds } from "@/lib/community-safety";
import { APP_REVIEW_DEMO_STATUS } from "@/lib/app-review-demo";

export const dynamic = "force-dynamic";
export async function GET() {
  const me = await getActiveClient();
  if (!me) return NextResponse.json({ error: "Sesión requerida" }, { status: 401 });
  return NextResponse.json({ blockedIds: await hiddenCommunityClientIds(me.id) }, { headers: { "Cache-Control": "private, no-store" } });
}
export async function POST(req: NextRequest) {
  const me = await getActiveClient();
  if (!me) return NextResponse.json({ error: "Sesión requerida" }, { status: 401 });
  const data = await req.json().catch(() => ({}));
  const targetId = typeof data.clientId === "string" ? data.clientId : "";
  if (!/^c[a-z0-9]{10,}$/.test(targetId) || targetId === me.id) return NextResponse.json({ error: "Atleta inválido" }, { status: 400 });
  if (me.isAppReviewDemo) return NextResponse.json({ error: "Esta función no está disponible en la cuenta de demostración." }, { status: 403 });
  const exists = await prisma.client.count({ where: { id: targetId, status: { not: APP_REVIEW_DEMO_STATUS } } });
  if (!exists) return NextResponse.json({ error: "Atleta no encontrado" }, { status: 404 });
  await prisma.communityBlock.upsert({
    where: { blockerClientId_blockedClientId: { blockerClientId: me.id, blockedClientId: targetId } },
    update: {}, create: { blockerClientId: me.id, blockedClientId: targetId },
  });
  return NextResponse.json({ ok: true });
}
export async function DELETE(req: NextRequest) {
  const me = await getActiveClient();
  if (!me) return NextResponse.json({ error: "Sesión requerida" }, { status: 401 });
  const data = await req.json().catch(() => ({}));
  const targetId = typeof data.clientId === "string" ? data.clientId : "";
  if (!/^c[a-z0-9]{10,}$/.test(targetId)) return NextResponse.json({ error: "Atleta inválido" }, { status: 400 });
  await prisma.communityBlock.deleteMany({ where: { blockerClientId: me.id, blockedClientId: targetId } });
  return NextResponse.json({ ok: true });
}
