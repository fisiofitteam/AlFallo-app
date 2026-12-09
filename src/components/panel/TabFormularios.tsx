import Link from "next/link";
import { ArrowRight, CheckCircle2, ClipboardList, Clock, NotebookPen } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { isManagerRole } from "@/lib/clients";
import { satisfactionReviewScope } from "@/lib/satisfaction-review";
import { formResponseHref, formsPanelHref, type FormReviewFilter } from "@/lib/form-review-navigation";

const PAGE_SIZE = 40;
const FILTERS: Array<{ key: FormReviewFilter; label: string }> = [
  { key: "pendientes", label: "Pendientes" },
  { key: "revisados", label: "Revisados" },
  { key: "todos", label: "Todos" },
];

/** The review queue contains answers; configured questionnaires are a separate count. */
export async function TabFormularios({
  professional, filter = "pendientes", requestedPage = 1,
}: {
  professional: { id: string; role: string };
  filter?: FormReviewFilter;
  requestedPage?: number;
}) {
  const scope = satisfactionReviewScope(professional);
  const checkinScope = isManagerRole(professional.role)
    ? {} : { client: { nutritionistId: professional.id } };
  const [pendingCount, reviewedCount, totalForms, pendingCheckins] = await Promise.all([
    prisma.satisfactionResponse.count({ where: { ...scope, reviewedAt: null } }),
    prisma.satisfactionResponse.count({ where: { ...scope, reviewedAt: { not: null } } }),
    prisma.satisfactionForm.count({ where: { active: true } }),
    prisma.checkIn.count({ where: { reviewedAt: null, ...checkinScope } }),
  ]);
  const counts = { pendientes: pendingCount, revisados: reviewedCount, todos: pendingCount + reviewedCount };
  const total = counts[filter];
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, pageCount);
  const responses = await prisma.satisfactionResponse.findMany({
    where: {
      ...scope,
      ...(filter === "pendientes" ? { reviewedAt: null } : filter === "revisados" ? { reviewedAt: { not: null } } : {}),
    },
    orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: {
      id: true, submittedAt: true, reviewedAt: true,
      reviewedBy: { select: { fullName: true } },
      client: { select: { id: true, fullName: true } },
      form: { select: { name: true, weekOffset: true } },
    },
  });
  const fmt = (date: Date) => date.toLocaleDateString("es-ES", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Madrid",
  });

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <ClipboardList size={19} className="text-primary" /> Formularios de satisfacción
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted">
            Abre cada respuesta y pulsa «Marcar como revisado» al terminar. Quedará guardada en Revisados.
          </p>
        </div>
        {isManagerRole(professional.role) && (
          <Link href="/biblioteca/formularios" className="rounded-xl border border-border px-3 py-2 text-xs font-semibold hover:border-primary">
            Configurar formularios
          </Link>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Link href={formsPanelHref("pendientes")} className="rounded-2xl border border-border bg-surface p-4 hover:border-primary">
          <p className="text-xs text-muted">Respuestas por revisar</p>
          <p className="mt-2 text-2xl font-bold text-primary">{pendingCount}</p>
          <p className="mt-1 text-[11px] text-muted">Bajan al marcarlas como revisadas.</p>
        </Link>
        <Link href={formsPanelHref("revisados")} className="rounded-2xl border border-border bg-surface p-4 hover:border-primary">
          <p className="text-xs text-muted">Respuestas revisadas</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">{reviewedCount}</p>
          <p className="mt-1 text-[11px] text-muted">Conservadas en el historial del equipo.</p>
        </Link>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs text-muted">Cuestionarios del programa</p>
          <p className="mt-2 text-2xl font-bold">{totalForms}</p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            Modelos configurados para enviarse por semanas. No son respuestas pendientes.
          </p>
        </div>
      </div>
      <Link href="/revisar/formularios" className="inline-flex items-center gap-2 text-xs text-muted hover:text-primary">
        <NotebookPen size={14} /> Check-ins semanales por revisar: {pendingCheckins} <ArrowRight size={14} />
      </Link>
      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <nav aria-label="Estado de revisión de formularios" className="flex flex-wrap gap-2 border-b border-border p-3">
          {FILTERS.map((item) => (
            <Link
              key={item.key}
              href={formsPanelHref(item.key)}
              aria-current={filter === item.key ? "page" : undefined}
              className={`rounded-xl px-3 py-2 text-xs font-semibold ${filter === item.key ? "bg-primary-soft text-primary" : "text-muted hover:bg-surface-2"}`}
            >
              {item.label} ({counts[item.key]})
            </Link>
          ))}
        </nav>
        {responses.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted">
            {filter === "pendientes" ? "No quedan respuestas por revisar." : filter === "revisados" ? "Todavía no se ha marcado ninguna respuesta como revisada." : "Todavía no hay respuestas a los formularios de satisfacción."}
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {responses.map((response) => (
              <li key={response.id}>
                <Link
                  href={formResponseHref(response.client.id, response.id, filter, page)}
                  className="flex flex-wrap items-center gap-3 px-5 py-3.5 transition hover:bg-surface-2"
                >
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                    {response.reviewedAt ? <CheckCircle2 size={17} /> : <Clock size={17} />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{response.client.fullName}</p>
                    <p className="mt-0.5 text-xs text-muted">{response.form.name} · Semana {response.form.weekOffset}</p>
                    {response.reviewedAt && (
                      <p className="mt-1 text-[11px] text-emerald-700">
                        Revisado{response.reviewedBy ? ` por ${response.reviewedBy.fullName}` : ""} · {fmt(response.reviewedAt)}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-xs text-muted">
                    <span>{fmt(response.submittedAt)}</span>
                    <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${response.reviewedAt ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {response.reviewedAt ? "Revisado" : "Por revisar"}
                    </span>
                    <ArrowRight size={15} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {pageCount > 1 && (
          <nav aria-label="Páginas de respuestas" className="flex items-center justify-between border-t border-border p-3 text-xs">
            {page > 1 ? <Link href={formsPanelHref(filter, page - 1)} className="rounded-lg border border-border px-3 py-2">Anterior</Link> : <span />}
            <span className="text-muted">Página {page} de {pageCount} · {total} respuestas</span>
            {page < pageCount ? <Link href={formsPanelHref(filter, page + 1)} className="rounded-lg border border-border px-3 py-2">Siguiente</Link> : <span />}
          </nav>
        )}
      </div>
    </section>
  );
}
