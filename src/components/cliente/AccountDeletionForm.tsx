"use client";
import { useFormState, useFormStatus } from "react-dom";
import { AlertTriangle, Trash2 } from "lucide-react";
import { cancelAccountDeletion, requestAccountDeletion, type DeletionFormState } from "@/app/cliente/cuenta/actions";

const initial: DeletionFormState = {};
function RequestButton() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className="w-full rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">
    {pending ? "Registrando solicitud..." : "Solicitar eliminación definitiva"}
  </button>;
}
export function AccountDeletionForm({ name, status }: { name: string; status: string | null }) {
  const [requestState, requestAction] = useFormState(requestAccountDeletion, initial);
  const [cancelState, cancelAction] = useFormState(cancelAccountDeletion, initial);
  const active = status === "pending" || status === "processing";
  if (active) return <section className="rounded-2xl border border-amber-500/30 bg-surface p-5 space-y-3">
    <h2 className="flex items-center gap-2 text-lg font-bold text-text"><AlertTriangle size={18} className="text-amber-500" /> Solicitud registrada</h2>
    <p className="text-sm leading-relaxed text-muted">Tu solicitud de eliminación está {status === "processing" ? "en revisión" : "pendiente de revisión"}. Puedes seguir usando la aplicación mientras se revisan las obligaciones legales y contractuales. Te informaremos del resultado.</p>
    {status === "pending" && <form action={cancelAction}>
      <button type="submit" className="rounded-xl border border-border px-4 py-2 text-sm font-medium hover:bg-surface-2">Cancelar solicitud</button>
      {cancelState.error && <p role="alert" className="mt-2 text-sm text-red-500">{cancelState.error}</p>}
      {cancelState.success && <p role="status" className="mt-2 text-sm text-emerald-500">{cancelState.success}</p>}
    </form>}
  </section>;

  return <section className="rounded-2xl border border-red-500/30 bg-surface p-5 space-y-4">
    <div><h2 className="flex items-center gap-2 text-lg font-bold text-text"><Trash2 size={18} className="text-red-500" /> Eliminar mi cuenta</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">Puedes solicitar la eliminación de tu cuenta y de tus datos asociados, incluidos los contenidos que hayas publicado en Comunidad. Revisaremos cualquier información que deba mantenerse por obligaciones legales, fiscales o contractuales y te indicaremos el resultado. No es simplemente desactivar el acceso.</p>
    </div>
    <p className="text-xs leading-relaxed text-muted">La solicitud se tramitará conforme a los plazos legales aplicables (normalmente un mes, con posibles ampliaciones justificadas). Si tienes una contratación activa, la eliminación de la cuenta no cancela automáticamente tus obligaciones o pagos contratados.</p>
    <form action={requestAction} className="space-y-4">
      <label className="block text-sm font-semibold text-text">Escribe tu nombre completo para confirmar:
        <span className="mt-1 block text-xs font-normal text-muted">{name}</span>
        <input name="confirmName" required autoComplete="off" placeholder="Nombre y apellidos" className="mt-2 w-full rounded-xl border border-border bg-bg px-3 py-3 text-sm outline-none focus:border-primary" />
      </label>
      <label className="flex items-start gap-3 text-xs leading-relaxed text-muted">
        <input type="checkbox" required name="understands" className="mt-0.5 h-4 w-4 accent-primary" />
        <span>Entiendo que solicito la eliminación de mi cuenta y mis datos personales, salvo la información que Al Fallo deba conservar legalmente.</span>
      </label>
      <RequestButton />
      {requestState.error && <p role="alert" className="text-sm text-red-500">{requestState.error}</p>}
      {requestState.success && <p role="status" className="rounded-lg border border-emerald-500/30 p-3 text-sm text-emerald-500">{requestState.success}</p>}
    </form>
  </section>;
}
