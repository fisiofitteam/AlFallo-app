import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveClient } from "@/lib/client-session";
import { createNutritionPlanPdf } from "@/lib/planPdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** PDF privado: la sesión determina SIEMPRE qué planes puede descargar el atleta. */
export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const client = await getActiveClient();
  if (!client) return NextResponse.json({ error: "Inicia sesión para descargar tu plan." }, { status: 401 });
  if (!client.onboardingComplete) return NextResponse.json({ error: "Completa el onboarding primero." }, { status: 403 });
  if (!params.id || params.id.length > 128) return NextResponse.json({ error: "Plan no encontrado." }, { status: 404 });

  const plan = await prisma.nutritionPlan.findFirst({
    where: { id: params.id, clientId: client.id },
    include: {
      days: {
        orderBy: { order: "asc" },
        include: {
          meals: {
            orderBy: { order: "asc" },
            include: { items: { orderBy: { order: "asc" } } },
          },
        },
      },
    },
  });
  if (!plan) return NextResponse.json({ error: "Plan no encontrado." }, { status: 404 });

  try {
    const bytes = await createNutritionPlanPdf(plan, client.fullName);
    return new NextResponse(Buffer.from(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="AlFallo-Plan-${plan.id}.pdf"`,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("PDF de plan nutricional falló", error);
    return NextResponse.json({ error: "No se pudo generar el PDF de este plan." }, { status: 500 });
  }
}
