import Link from "next/link";
import { ArrowLeft, ShieldCheck, AlertTriangle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireRealCeo } from "@/lib/session";
import { beginDeletionReview, confirmAccountErasure, retryAccountFiles, reviewExternalFiles } from "./actions";
import { normalizeFileUrl } from "@/lib/client-erasure";

export const dynamic = "force-dynamic";
export const metadata = { title: "Privacidad y solicitudes de supresión · Al Fallo" };
export default async function PrivacyRequestsPage() {
  await requireRealCeo();
  const requests = await prisma.clientDeletionRequest.findMany({
    orderBy: { createdAt: "desc" }, take: 100, include: { files: { orderBy: { createdAt: "asc" } } },
  });
  const clients = await prisma.client.findMany({
    where: { id: { in: requests.map((r) => r.clientId) } },
    select: { id: true, fullName: true, email: true, contractSignedAt: true, _count: { select: { sales: true, subscriptionPeriods: true } } },
  });
  const byClient = new Map(clients.map((c) => [c.id, c]));
  const pending = requests.filter((r) => r.status === "pending" || r.status === "processing").length;
  return <main className="mx-auto max-w-5xl space-y-6 px-3 py-6">
    <Link href="/ajustes" className="inline-flex items-center gap-2 text-sm text-primary"><ArrowLeft size={16}/> Ajustes</Link>
    <div><h1 className="flex items-center gap-2 text-2xl font-bold"><ShieldCheck size={24} className="text-primary" />Privacidad y solicitudes de supresión</h1>
      <p className="mt-1 text-sm text-muted">Solicitudes iniciadas por los propios atletas desde su aplicación. Visibles exclusivamente para dirección.</p>
    </div>
    <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
      <p className="flex items-center gap-2 font-semibold"><AlertTriangle size={18}/> Revisión legal obligatoria antes de borrar</p>
      <p className="mt-2 leading-relaxed">Antes de eliminar una cuenta, comprueba los datos contractuales, facturas, ventas y las obligaciones legales de conservación. No uses un borrado indiscriminado si existen registros que deban mantenerse. Si procede la supresión, utiliza el flujo de eliminación de la ficha del cliente tras esa revisión. Solo podrás marcar «Completada» cuando la cuenta se haya eliminado y todos sus archivos inventariados estén eliminados o revisados. Los archivos compartidos y externos requieren una revisión separada.</p>
    </div>
    <div className="flex gap-3 text-sm"><span className="rounded-xl border border-border bg-surface px-4 py-3"><strong>{pending}</strong> solicitudes por tramitar</span><span className="rounded-xl border border-border bg-surface px-4 py-3"><strong>{requests.length}</strong> registradas (últimas 100)</span></div>
    {requests.length === 0 ? <p className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-muted">Todavía no hay solicitudes de eliminación de cuenta.</p> : (
      <div className="space-y-3">{requests.map((r) => {
        const client = byClient.get(r.clientId);
        const unresolved = r.files.filter((f) => !["deleted", "reviewed"].includes(f.status));
        const exceptions = unresolved.filter((f) => ["external", "shared"].includes(f.status));
        const canConfirm = !client && Boolean(r.filesCapturedAt && r.filesVerifiedAt) && unresolved.length === 0;
        const fileLabels: Record<string, string> = { pending: "Pendiente", error: "Reintento necesario", deleted: "Eliminado", shared: "Compartido", external: "Externo", reviewed: "Revisado por dirección" };
        return <article key={r.id} className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0"><p className="font-bold">{client?.fullName ?? "Cuenta no encontrada"}</p>
              <p className="mt-1 text-xs text-muted">{client?.email ?? "Sin correo o cuenta ya eliminada"} · Solicitada {r.createdAt.toLocaleDateString("es-ES", {timeZone:"Europe/Madrid"})}</p>
              {client && <p className="mt-1 text-xs text-muted">Contrato: {client.contractSignedAt ? "firmado" : "sin firma"} · Ventas: {client._count.sales} · Periodos: {client._count.subscriptionPeriods}</p>}
              <p className="mt-2 text-xs font-semibold text-primary">{r.status === "pending" ? "Pendiente" : r.status === "processing" ? "En revisión" : r.status === "completed" ? "Completada" : "Cancelada"}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {client && <Link href={`/clientes/${client.id}`} className="rounded-xl border border-border px-3 py-2 text-xs font-semibold hover:border-primary">Revisar ficha y eliminación</Link>}
              {r.status === "pending" && <form action={beginDeletionReview}><input type="hidden" name="id" value={r.id} /><button className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">Iniciar revisión</button></form>}
              {r.status === "processing" && canConfirm && <form action={confirmAccountErasure}><input type="hidden" name="id" value={r.id} /><button className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">Confirmar supresión realizada</button></form>}
            </div>
          </div>
          {!client && r.status === "processing" && !r.filesCapturedAt && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">Borrado anterior sin inventario de archivos. No se puede confirmar la supresión automáticamente; requiere investigar los archivos en origen.</p>}
          {r.filesCapturedAt && <section className="mt-4 border-t border-border pt-3">
            <p className="text-sm font-semibold">Archivos: {r.files.length - unresolved.length} de {r.files.length} resueltos</p>
            {r.files.length === 0 && <p className="mt-1 text-xs text-muted">No se encontraron archivos vinculados a esta cuenta.</p>}
            {r.files.length > 0 && <ul className="mt-2 space-y-2">{r.files.map((file) => <li key={file.id} className="rounded-lg bg-bg p-2 text-xs">
              <span className="font-semibold">{fileLabels[file.status] ?? file.status}</span>{" · "}
              {normalizeFileUrl(file.url) ? <a href={normalizeFileUrl(file.url)!} target="_blank" rel="noreferrer" className="break-all text-primary underline">{file.url}</a> : <span className="break-all">Referencia no válida</span>}
              {file.reason && <p className="mt-1 text-muted">{file.reason}</p>}
            </li>)}</ul>}
            {!client && r.status === "processing" && unresolved.some((f) => ["pending", "error", "shared"].includes(f.status)) && <form action={retryAccountFiles} className="mt-3"><input type="hidden" name="id" value={r.id}/><button className="rounded-xl border border-border px-3 py-2 text-xs font-semibold">Reintentar limpieza de archivos</button></form>}
            {!client && r.status === "processing" && exceptions.length > 0 && <form action={reviewExternalFiles} className="mt-3 space-y-2 rounded-xl border border-amber-300 p-3">
              <input type="hidden" name="id" value={r.id}/>
              <p className="text-xs text-muted">Resuelve los archivos externos en su servicio de origen. Si conservas un archivo compartido, comprueba que no contenga datos personales pendientes de supresión y documenta el motivo. Este formulario no borra los archivos compartidos o externos.</p>
              <textarea name="note" required minLength={20} maxLength={2000} rows={3} aria-label="Resolución de archivos externos y compartidos" placeholder="Qué archivos se eliminaron en origen o por qué se conservan los compartidos" className="w-full rounded-lg border border-border bg-bg p-2 text-xs"/>
              <label className="flex items-start gap-2 text-xs"><input type="checkbox" name="reviewed" required/>He revisado todos los archivos externos y compartidos indicados y resuelto los datos que debían suprimirse.</label>
              <button className="rounded-xl border border-border px-3 py-2 text-xs font-semibold">Registrar revisión de estos archivos</button>
            </form>}
            {r.filesVerifiedAt && <p className="mt-2 text-xs text-emerald-700">Inventario de archivos resuelto. Dirección puede confirmar el cierre tras completar la revisión de la solicitud.</p>}
          </section>}
        </article>;
      })}</div>
    )}
  </main>;
}
