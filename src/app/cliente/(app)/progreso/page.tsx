import Link from "next/link";
import { Dumbbell, TrendingUp } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireOnboardedClient } from "@/lib/client-session";
import { listMarks } from "@/lib/strengthMarks";
import { loadClientProgress } from "@/lib/client-progress-data";
import { PROGRESS_CATEGORIES } from "@/lib/client-progress";
import { OwnStrengthMarks } from "@/components/cliente/OwnStrengthMarks";
import { ProgressMetricCard } from "@/components/cliente/ProgressMetricCard";

export const metadata = { title: "Mi progreso · Al Fallo" };
export const dynamic = "force-dynamic";

export default async function ProgressPage() {
  const me = await requireOnboardedClient();
  const [metrics, strengthMarks, strengthRecords] = await Promise.all([
    loadClientProgress(prisma, me.id),
    listMarks(),
    prisma.strengthRecord.findMany({
      where: { clientId: me.id },
      orderBy: { date: "desc" },
      select: { id: true, markId: true, value: true, date: true, notes: true },
    }),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold">Mi progreso</h1>
      <p className="mt-1 text-muted">La evolución de las métricas que registras en tus check-ins.</p>

      {metrics.length === 0 ? (
        <div className="mt-5 flex flex-col items-center rounded-2xl border border-dashed border-border p-8 text-center">
          <TrendingUp className="text-muted" size={32} />
          <p className="mt-3 font-medium">Tu progreso empieza con el primer registro</p>
          <p className="mt-1 text-sm text-muted">Completa las métricas de tu check-in para ver aquí tus gráficas.</p>
          <Link href="/cliente/checkin" className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-fg">
            Ir a mi check-in
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {PROGRESS_CATEGORIES.map((category) => {
            const items = metrics.filter((metric) => metric.category === category.id);
            return items.length > 0 ? (
              <section key={category.id} aria-labelledby={"progress-" + category.id}>
                <h2 id={"progress-" + category.id} className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">
                  {category.name}
                </h2>
                <div className="grid gap-4">
                  {items.map((metric) => <ProgressMetricCard key={metric.id} metric={metric} color={category.color} />)}
                </div>
              </section>
            ) : null;
          })}
        </div>
      )}

      <section className="mt-8">
        <header className="mb-3 flex items-center gap-2">
          <Dumbbell size={18} className="text-primary" />
          <h2 className="text-lg font-bold">Marcas de fuerza y benchmarks</h2>
        </header>
        <p className="mb-4 text-sm text-muted">
          Registra tus 1RM, benchmarks y récords. Pulsa una marca para ver la evolución.
        </p>
        <OwnStrengthMarks
          marks={strengthMarks.map((m) => ({
            id: m.id, name: m.name, category: m.category, unit: m.unit, direction: m.direction,
          }))}
          records={strengthRecords.map((r) => ({
            id: r.id, markId: r.markId, value: r.value, date: r.date.toISOString(), notes: r.notes,
          }))}
        />
      </section>
    </div>
  );
}
