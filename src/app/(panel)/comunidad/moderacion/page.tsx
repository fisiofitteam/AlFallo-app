import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Flag } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getActiveProfessional } from "@/lib/session";
import { resolveCommunityReport } from "./actions";

export const metadata = { title: "Moderación de Comunidad · Al Fallo" };
export const dynamic = "force-dynamic";
const reasons: Record<string, string> = {
  spam: "Spam", acoso: "Acoso", contenido_inapropiado: "Contenido inapropiado",
  informacion_engañosa: "Información engañosa", otro: "Otro",
};
export default async function ModerationPage() {
  const user = await getActiveProfessional();
  if (!user || !["ceo", "head_coach"].includes(user.role)) redirect("/");
  const reports = await prisma.communityReport.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 100,
  });
  const ids = [...new Set(reports.map((r) => r.postId))];
  const commentIds = [...new Set(reports.map((r) => r.commentId).filter((id): id is string => !!id))];
  const reporterIds = [...new Set(reports.map((r) => r.reporterClientId))];
  const [posts, comments, clients] = await Promise.all([
    prisma.communityFeedPost.findMany({ where: { id: { in: ids } }, select: { id: true, title: true, body: true, published: true } }),
    prisma.communityComment.findMany({ where: { id: { in: commentIds } }, select: { id: true, body: true } }),
    prisma.client.findMany({ where: { id: { in: reporterIds } }, select: { id: true, fullName: true } }),
  ]);
  const postMap = new Map(posts.map((p) => [p.id, p]));
  const commentMap = new Map(comments.map((c) => [c.id, c]));
  const clientMap = new Map(clients.map((c) => [c.id, c.fullName]));
  const openCount = reports.filter((r) => r.status === "pending").length;
  return <main className="mx-auto max-w-5xl space-y-5 px-3 py-6">
    <Link href="/comunidad" className="inline-flex items-center gap-2 text-sm text-primary"><ArrowLeft size={16}/> Comunidad</Link>
    <div><h1 className="flex items-center gap-2 text-2xl font-bold"><Flag size={23} className="text-primary"/> Moderación y denuncias</h1>
      <p className="mt-1 text-sm text-muted">Denuncias remitidas por atletas; revisión y decisiones reservadas a dirección.</p>
    </div>
    <div className="rounded-xl border border-border bg-surface px-4 py-3 text-sm"><strong>{openCount}</strong> pendientes · <strong>{reports.length}</strong> registros recientes</div>
    {reports.length===0 ? <p className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-muted">No se han recibido denuncias.</p> : (
      <div className="space-y-3">{reports.map((report) => {
        const post = postMap.get(report.postId);
        const comment = report.commentId ? commentMap.get(report.commentId) : null;
        return <article key={report.id} className="rounded-2xl border border-border bg-surface p-5 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="font-bold">{report.targetType === "comment" ? "Comentario" : "Publicación"} · {reasons[report.reason] ?? report.reason}</p>
              <p className="mt-1 text-xs text-muted">Por {clientMap.get(report.reporterClientId) ?? "atleta eliminado"} · {report.createdAt.toLocaleDateString("es-ES", {timeZone:"Europe/Madrid"})}</p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${report.status === "pending" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>{report.status === "pending" ? "Pendiente" : "Resuelto"}</span>
          </div>
          <div className="rounded-xl bg-bg p-3 text-sm leading-relaxed text-text">
            <p className="font-semibold">{post?.title ?? "Publicación"} {post && !post.published ? "(oculta)" : ""}</p>
            <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-muted">{comment?.body ?? post?.body ?? "El contenido ya no existe."}</p>
          </div>
          {report.details && <p className="rounded-lg border border-border px-3 py-2 text-sm text-muted"><strong>Motivo adicional:</strong> {report.details}</p>}
          {report.status === "pending" ? <div className="flex flex-wrap gap-2">
            {report.targetType === "comment" && <form action={resolveCommunityReport}><input type="hidden" name="id" value={report.id}/><input type="hidden" name="decision" value="remove_comment"/><button className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">Eliminar comentario denunciado</button></form>}
            {post?.published && <form action={resolveCommunityReport}><input type="hidden" name="id" value={report.id}/><input type="hidden" name="decision" value="hide_post"/><button className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">Ocultar publicación</button></form>}
            <form action={resolveCommunityReport}><input type="hidden" name="id" value={report.id}/><input type="hidden" name="decision" value="dismiss"/><button className="rounded-xl border border-border px-3 py-2 text-xs font-semibold">Resolver sin retirada</button></form>
          </div> : <p className="text-xs text-muted">{report.resolution ?? "Revisado"}</p>}
        </article>;
      })}</div>
    )}
  </main>;
}
