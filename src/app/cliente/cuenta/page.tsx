import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { requireClient } from "@/lib/client-session";
import { AL_FALLO_LEGAL } from "@/lib/legal-identity";
import { prisma } from "@/lib/prisma";
import { AccountDeletionForm } from "@/components/cliente/AccountDeletionForm";
import { unblockCommunityMember } from "./actions";

export const metadata = { title: "Mi cuenta y privacidad · Al Fallo" };
export const dynamic = "force-dynamic";
export default async function AccountPage() {
  const client = await requireClient();
  const [request, blocks] = await Promise.all([
    prisma.clientDeletionRequest.findUnique({ where: { clientId: client.id }, select: { status: true } }),
    prisma.communityBlock.findMany({
      where: { blockerClientId: client.id },
      select: { blockedClientId: true, blocked: { select: { fullName: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return <main className="shell-cliente min-h-screen bg-bg px-5 py-9 text-text">
    <div className="mx-auto max-w-lg space-y-6">
      <Link href={client.onboardingComplete ? "/cliente" : "/cliente/onboarding"} className="inline-flex items-center gap-2 text-sm text-primary"><ArrowLeft size={17} /> Volver</Link>
      <header><p className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary"><ShieldCheck size={17}/> Privacidad</p>
        <h1 className="text-2xl font-extrabold">Mi cuenta</h1><p className="mt-1 text-sm text-muted">{client.fullName}</p>
      </header>
      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="font-bold">Tus datos y derechos</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">Puedes pedir acceso, corrección o supresión de tus datos. La información nutricional se trata con medidas de confidencialidad. Si tienes dudas, contacta con el responsable del servicio.</p>
        <p className="mt-2 text-sm text-muted">Responsable: <strong>{AL_FALLO_LEGAL.controllerName}</strong>. Contacto de privacidad: <a href={`mailto:${AL_FALLO_LEGAL.privacyContact}`} className="font-semibold text-primary underline">{AL_FALLO_LEGAL.privacyContact}</a>.</p>
        <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold text-primary underline"><a href="/politica-de-privacidad">Política de privacidad</a><a href="/aviso-legal">Aviso legal</a></div>
      </section>
      <section className="rounded-2xl border border-border bg-surface p-5 space-y-3">
        <h2 className="font-bold">Personas bloqueadas en Comunidad</h2>
        <p className="text-sm text-muted">Al bloquear a otro atleta dejáis de veros e interactuar en la Comunidad. Puedes levantar tus bloqueos cuando quieras.</p>
        {blocks.length === 0 ? <p className="text-xs text-muted">No tienes usuarios bloqueados.</p> : blocks.map((block) => <div key={block.blockedClientId} className="flex items-center justify-between gap-3 border-t border-border pt-3">
          <span className="truncate text-sm">{block.blocked.fullName}</span>
          <form action={unblockCommunityMember}><input type="hidden" name="clientId" value={block.blockedClientId}/><button type="submit" className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold hover:border-primary">Desbloquear</button></form>
        </div>)}
      </section>
      <AccountDeletionForm name={client.fullName} status={request?.status ?? null}/>
    </div>
  </main>;
}
