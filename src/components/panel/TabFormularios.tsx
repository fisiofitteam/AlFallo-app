import Link from "next/link";
import { ArrowRight, ClipboardList, NotebookPen } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { isManagerRole } from "@/lib/clients";

/** Formularios de satisfacción ≠ check-ins semanales. */
export async function TabFormularios({ professional }: { professional: { id: string; role: string } }) {
  const clientFilter = isManagerRole(professional.role)
    ? {} : { client: { nutritionistId: professional.id } };
  const [responses, totalForms, pendingCheckins, totalResponses] = await Promise.all([
    prisma.satisfactionResponse.findMany({
      where: clientFilter,
      orderBy: { submittedAt: "desc" },
      take: 40,
      select: {
        id: true, submittedAt: true,
        client: { select: { id: true, fullName: true } },
        form: { select: { id: true, name: true, weekOffset: true } },
      },
    }),
    prisma.satisfactionForm.count({ where: { active: true } }),
    prisma.checkIn.count({ where: { reviewedAt: null, ...clientFilter } }),
    prisma.satisfactionResponse.count({ where: clientFilter }),
  ]);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold"><ClipboardList size={19} className="text-primary" /> Formularios de satisfacción</h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted">
            Respuestas a los formularios enviados durante el programa. No son los check-ins semanales,
            que se revisan por separado.
          </p>
        </div>
        {isManagerRole(professional.role) && (
          <Link href="/biblioteca/formularios" className="rounded-xl border border-border px-3 py-2 text-xs font-semibold hover:border-primary">Configurar formularios</Link>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-4"><p className="text-xs text-muted">Formularios activos</p><p className="mt-2 text-2xl font-bold text-primary">{totalForms}</p></div>
        <div className="rounded-2xl border border-border bg-surface p-4"><p className="text-xs text-muted">Respuestas recibidas</p><p className="mt-2 text-2xl font-bold text-primary">{totalResponses}</p></div>
        <Link href="/revisar/formularios" className="group rounded-2xl border border-border bg-surface p-4 transition hover:border-primary">
          <p className="flex items-center gap-1.5 text-xs text-muted"><NotebookPen size={14} /> Check-ins semanales pendientes</p>
          <p className="mt-2 flex items-center justify-between text-2xl font-bold text-[#b45309]">{pendingCheckins}<ArrowRight size={17} className="text-muted group-hover:text-primary" /></p>
        </Link>
      </div>
      <div className="rounded-2xl border border-border bg-surface">
        <div className="border-b border-border px-5 py-3"><h3 className="text-sm font-semibold">Últimos formularios respondidos</h3></div>
        {responses.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted">Todavía no hay respuestas a los formularios de satisfacción.</div>
        ) : (
          <ul className="divide-y divide-border">
            {responses.map((r) => (
              <li key={r.id}>
                <Link href={`/clientes/${r.client.id}?tab=formularios`} className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-surface-2">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary"><ClipboardList size={17} /></div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{r.client.fullName}</p>
                    <p className="mt-0.5 truncate text-xs text-muted">{r.form.name} · Semana {r.form.weekOffset}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-xs text-muted">
                    <span>{r.submittedAt.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Madrid" })}</span>
                    <ArrowRight size={15} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {totalResponses > responses.length && <p className="border-t border-border p-3 text-center text-xs text-muted">Mostrando las 40 respuestas más recientes de {totalResponses}. El historial completo está en cada ficha de cliente.</p>}
      </div>
    </section>
  );
}
