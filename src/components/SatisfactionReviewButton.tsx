"use client";

import { useFormState, useFormStatus } from "react-dom";
import { CheckCircle2, Loader2, RotateCcw } from "lucide-react";
import { setSatisfactionResponseReviewed } from "@/app/(panel)/clientes/form-review-actions";

function SubmitButton({ reviewed }: { reviewed: boolean }) {
  const { pending } = useFormStatus();
  const Icon = pending ? Loader2 : reviewed ? RotateCcw : CheckCircle2;
  return (
    <button
      type="submit"
      disabled={pending}
      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition disabled:opacity-50 ${reviewed ? "border border-border hover:border-primary" : "bg-primary text-white hover:opacity-90"}`}
    >
      <Icon size={16} className={pending ? "animate-spin" : ""} />
      {pending ? "Guardando…" : reviewed ? "Marcar como pendiente" : "Marcar como revisado"}
    </button>
  );
}

export function SatisfactionReviewButton({
  responseId, submittedAt, reviewed,
}: { responseId: string; submittedAt: string; reviewed: boolean }) {
  const [state, action] = useFormState(setSatisfactionResponseReviewed, { error: null });
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="responseId" value={responseId} />
      <input type="hidden" name="submittedAt" value={submittedAt} />
      <input type="hidden" name="reviewed" value={reviewed ? "0" : "1"} />
      <SubmitButton reviewed={reviewed} />
      {state.error && <p role="alert" className="text-sm text-rose-700">{state.error}</p>}
    </form>
  );
}
