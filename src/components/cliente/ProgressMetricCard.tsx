import { progressChartGeometry, type ProgressMetric } from "@/lib/client-progress";

const numberFormat = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Madrid" });
const dateLabel = (date: string) => dateFormat.format(new Date(date));

export function ProgressMetricCard({ metric, color }: { metric: ProgressMetric; color: string }) {
  const first = metric.points[0];
  const last = metric.points.at(-1)!;
  const delta = Math.round((last.value - first.value) * 100) / 100;
  const unit = metric.scaleMax ? "/ " + metric.scaleMax : metric.unit;
  const changeUnit = metric.scaleMax ? (Math.abs(delta) === 1 ? "punto" : "puntos") : metric.unit === "%" ? (Math.abs(delta) === 1 ? "punto porcentual" : "puntos porcentuales") : metric.unit;
  const { min, max, coords } = progressChartGeometry(metric);
  const path = coords.map((c, i) => (i === 0 ? "M " : "L ") + c.x.toFixed(2) + " " + c.y.toFixed(2)).join(" ");

  return (
    <article className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5" aria-label={metric.name}>
      <h3 className="font-bold">{metric.name}</h3>
      <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
        <span className="text-3xl font-bold" style={{ color }}>{numberFormat.format(last.value)}</span>
        {unit && <span className="text-sm text-muted">{unit}</span>}
      </div>
      <p className="mt-1 text-xs text-muted">Último registro: {dateLabel(last.date)}</p>
      <p className="mt-3 min-h-5 text-xs text-muted">
        {metric.points.length === 1
          ? "Primera medición. Con el próximo registro verás tu evolución."
          : (delta > 0 ? "+" : "") + numberFormat.format(delta) + (changeUnit ? " " + changeUnit : "") + " desde " + dateLabel(first.date)}
      </p>

      <svg viewBox="0 0 340 164" className="mt-3 w-full" role="img"
        aria-label={"Evolución de " + metric.name + ": " + metric.points.length + (metric.points.length === 1 ? " registro. " : " registros. ") + "Consulta los valores en el historial."}>
        <title>{metric.name}: {dateLabel(first.date)} — {dateLabel(last.date)}</title>
        {[max, (min + max) / 2, min].map((value, i) => (
          <g key={i}>
            <line x1={52} x2={324} y1={16 + i * 56} y2={16 + i * 56}
              stroke="currentColor" className="text-border" strokeDasharray="3 4" />
            <text x={44} y={20 + i * 56} textAnchor="end" fontSize={10} fill="currentColor" className="text-muted">
              {numberFormat.format(value)}
            </text>
          </g>
        ))}
        {coords.length > 1 && <path d={path} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />}
        {coords.map((point, i) => (
          <circle key={i} cx={point.x} cy={point.y} r={3.5} fill={color}>
            <title>{dateLabel(metric.points[i].date)}: {numberFormat.format(metric.points[i].value)} {unit}</title>
          </circle>
        ))}
        <text x={52} y={154} fontSize={10} fill="currentColor" className="text-muted">
          {dateLabel(first.date)}
        </text>
        {first.date !== last.date && (
          <text x={324} y={154} textAnchor="end" fontSize={10} fill="currentColor" className="text-muted">
            {dateLabel(last.date)}
          </text>
        )}
      </svg>

      <details className="mt-3 border-t border-border pt-3">
        <summary className="cursor-pointer rounded py-1 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
          Ver historial ({metric.points.length})
        </summary>
        <div className="mt-2 max-h-64 overflow-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">Historial de {metric.name}</caption>
            <thead className="text-muted">
              <tr><th scope="col" className="py-2 text-left font-medium">Fecha</th>
                <th scope="col" className="py-2 text-right font-medium">Valor{unit ? " (" + unit + ")" : ""}</th></tr>
            </thead>
            <tbody>
              {[...metric.points].reverse().map((p, i) => (
                <tr key={i} className="border-t border-border">
                  <td className="py-2">{dateLabel(p.date)}</td>
                  <td className="py-2 text-right tabular-nums">{numberFormat.format(p.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </article>
  );
}
