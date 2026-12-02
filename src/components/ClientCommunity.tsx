"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Heart, MessageCircle, Send, X, BadgeCheck,
  Loader2, Pin, Flag, UserX, ShieldAlert,
} from "lucide-react";
import { ImageUpload } from "@/components/ImageUpload";
import { parseVideo } from "@/lib/video";
import { VideoPreview } from "@/components/VideoPreview";

type Post = {
  id: string;
  authorClientId: string | null;
  title: string | null;
  body: string;
  imageUrl: string | null;
  videoUrl: string | null;
  pinned: boolean;
  published: boolean;
  createdAt: string;
  authorName: string;
  authorImageUrl: string | null;
  isTeam: boolean;
  teamRole: string | null;
  isMine: boolean;
  comments: number;
  reactions: number;
  liked: boolean;
};

type Comment = {
  id: string;
  authorClientId: string | null;
  body: string;
  createdAt: string;
  authorName: string;
  authorImageUrl: string | null;
  isTeam: boolean;
  teamRole: string | null;
};

// Antes tenía dos pestañas (feed + cursos). Los cursos se movieron a
// /cliente/recursos como módulo aparte; aquí queda solo el muro.
type Tab = "feed";

async function api(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "Error");
  return res.json();
}

function timeAgo(iso: string) {
  const d = Date.now() - new Date(iso).getTime();
  const m = Math.floor(d / 60000);
  if (m < 1) return "ahora";
  if (m < 60) return `hace ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `hace ${h} h`;
  const days = Math.floor(h / 24);
  if (days < 7) return `hace ${days} d`;
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}

function Avatar({ url, name, size = 36 }: { url: string | null; name: string; size?: number }) {
  if (url) {
    return (
      <img
        src={url}
        alt=""
        className="flex-shrink-0 rounded-full border border-border object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className="flex flex-shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-fg"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}
    >
      {(name || "?").charAt(0).toUpperCase()}
    </span>
  );
}

function TeamBadge({ role }: { role: string | null }) {
  // Marca al staff con un tick. El rol concreto se ve en el tooltip.
  const label = role === "ceo" ? "Dirección"
    : role === "head_coach" ? "Head coach"
    : role === "nutricionista" ? "Nutricionista"
    : "Equipo";
  return (
    <span title={label} className="ml-1 inline-flex items-center text-primary" aria-label={label}>
      <BadgeCheck size={14} fill="currentColor" className="text-primary" />
    </span>
  );
}

function PostCard({
  post, onLike, onDelete, onOpenComments, onReport, onBlock, deleting,
}: {
  post: Post;
  onLike: () => void;
  onDelete: () => void;
  onOpenComments: () => void;
  onReport: () => void;
  onBlock: () => void;
  deleting: boolean;
}) {
  const videoInfo = post.videoUrl ? parseVideo(post.videoUrl) : null;
  const thumb = post.imageUrl || videoInfo?.thumbnail || null;
  const isVideoEmbed = !!videoInfo?.embedUrl;
  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-surface">
      <header className="flex items-start gap-3 p-4 pb-3">
        <Avatar url={post.authorImageUrl} name={post.authorName} size={40} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-text">
            {post.authorName}
            {post.isTeam ? <TeamBadge role={post.teamRole} /> : null}
          </p>
          <p className="text-xs text-muted">{timeAgo(post.createdAt)}</p>
        </div>
        {!post.published && <span className="rounded-full border border-amber-400/40 bg-amber-500/10 px-2 py-1 text-[10px] font-semibold text-amber-500">Pendiente de aprobación</span>}
        {post.pinned ? <Pin size={14} className="mt-1 text-primary" /> : null}
        {!post.isMine && <button type="button" onClick={onReport} aria-label="Denunciar publicación" title="Denunciar publicación" className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-primary"><Flag size={16}/></button>}
        {!post.isMine && post.authorClientId && <button type="button" onClick={onBlock} aria-label="Bloquear atleta" title="Bloquear atleta" className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-primary"><UserX size={16}/></button>}
        {post.isMine ? (
          <button
            onClick={onDelete}
            disabled={deleting}
            className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-text disabled:opacity-50"
            aria-label="Borrar mi post"
          >
            {deleting ? <Loader2 size={16} className="animate-spin" /> : <X size={16} />}
          </button>
        ) : null}
      </header>

      {/* Miniatura original YouTube visible inmediatamente. Solo cargamos el
          reproductor cuando alguien pulsa Play; Vimeo mantiene su iframe. */}
      {isVideoEmbed && post.videoUrl ? (
        <div className="border-y border-border">
          <VideoPreview key={post.videoUrl} url={post.videoUrl} title={post.title ?? "Vídeo de Comunidad"} />
        </div>
      ) : thumb ? (
        <img src={thumb} alt={post.title ?? "Imagen de Comunidad"} loading="lazy" className="aspect-[4/3] w-full border-y border-border object-cover" />
      ) : null}

      <div className="p-4 pt-3">
        {post.title ? <h3 className="mb-1 text-base font-bold text-text">{post.title}</h3> : null}
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-text">{post.body}</p>
      </div>
      {post.published && <footer className="flex gap-1 border-t border-border px-4 py-3">
        <button
          onClick={onLike}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition ${
            post.liked ? "bg-primary-soft text-primary" : "text-muted hover:bg-surface-2 hover:text-text"
          }`}
        >
          <Heart size={16} fill={post.liked ? "currentColor" : "none"} />
          {post.reactions}
        </button>
        <button
          onClick={onOpenComments}
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-muted transition hover:bg-surface-2 hover:text-text"
        >
          <MessageCircle size={16} />
          {post.comments}
        </button>
      </footer>}
    </article>
  );
}

function CommentsSheet({
  postId, meName, onClose, onCountChange, onReport, onBlock, meId,
}: {
  postId: string;
  meName: string;
  onClose: () => void;
  onCountChange: (n: number) => void;
  onReport: (commentId: string) => void;
  onBlock: (clientId: string) => void;
  meId: string;
}) {
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [body, setBody] = useState("");
  const [posting, setPosting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let alive = true;
    fetch(`/api/community/feed/${postId}/comments`)
      .then((r) => r.json())
      .then((data) => {
        if (alive) setComments(data as Comment[]);
      })
      .catch(() => alive && setComments([]));
    setTimeout(() => inputRef.current?.focus(), 100);
    return () => {
      alive = false;
    };
  }, [postId]);

  async function submit() {
    const text = body.trim();
    if (!text) return;
    setPosting(true);
    try {
      const created = await api(`/api/community/feed/${postId}/comments`, "POST", { body: text });
      setComments((prev) => [...(prev ?? []), created as Comment]);
      onCountChange(((comments?.length ?? 0) + 1));
      setBody("");
    } catch {
      // silent
    } finally {
      setPosting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60" onClick={onClose}>
      <div
        className="flex max-h-[80vh] w-full max-w-lg flex-col rounded-t-2xl border-t border-border bg-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-border px-4 py-3">
          <p className="font-semibold text-text">Comentarios</p>
          <button onClick={onClose} className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-text">
            <X size={18} />
          </button>
        </header>
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
          {comments === null ? (
            <p className="text-center text-sm text-muted">Cargando…</p>
          ) : comments.length === 0 ? (
            <p className="text-center text-sm text-muted">Sé el primero en comentar.</p>
          ) : (
            comments.map((c) => (
              <div key={c.id} className="flex gap-2">
                <Avatar url={c.authorImageUrl} name={c.authorName} size={32} />
                <div className="flex-1 rounded-xl bg-surface-2 px-3 py-2">
                  <p className="text-xs font-semibold text-text">
                    {c.authorName}
                    {c.isTeam ? <TeamBadge role={c.teamRole} /> : null}
                    <span className="ml-2 font-normal text-muted">{timeAgo(c.createdAt)}</span>
                  </p>
                  <p className="mt-0.5 whitespace-pre-wrap text-sm text-text">{c.body}</p>
                  {c.authorClientId !== meId && <div className="mt-2 flex gap-3 text-xs text-muted">
                    <button type="button" onClick={() => onReport(c.id)} className="inline-flex items-center gap-1 hover:text-primary"><Flag size={12}/> Denunciar</button>
                    {c.authorClientId && <button type="button" onClick={() => onBlock(c.authorClientId!)} className="inline-flex items-center gap-1 hover:text-primary"><UserX size={12}/> Bloquear</button>}
                  </div>}
                </div>
              </div>
            ))
          )}
        </div>
        <div className="flex items-center gap-2 border-t border-border bg-surface px-3 py-3">
          <Avatar url={null} name={meName} size={32} />
          <input
            ref={inputRef}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder="Escribe un comentario…"
            className="flex-1 rounded-full border border-border bg-bg px-3 py-2 text-sm text-text outline-none placeholder:text-muted focus:border-primary"
          />
          <button
            onClick={submit}
            disabled={posting || !body.trim()}
            className="rounded-full bg-primary p-2 text-primary-fg disabled:opacity-50"
            aria-label="Enviar"
          >
            {posting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          </button>
        </div>
      </div>
    </div>
  );
}

function ComposerCard({
  meName, meId,
  onPosted,
}: {
  meName: string;
  meId: string;
  onPosted: (p: Post) => void;
}) {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    const text = body.trim();
    if (!text) return;
    setPosting(true);
    try {
      const created = await api("/api/community/feed", "POST", {
        body: text,
        imageUrl: imageUrl.trim() || undefined,
      });
      // El endpoint devuelve el post crudo de prisma; lo adaptamos al shape Post.
      const p: Post = {
        id: created.id,
        title: created.title ?? null,
        body: created.body,
        imageUrl: created.imageUrl ?? null,
        videoUrl: created.videoUrl ?? null,
        pinned: !!created.pinned,
        published: created.published !== false,
        createdAt: typeof created.createdAt === "string" ? created.createdAt : new Date(created.createdAt).toISOString(),
        authorName: created.authorClient?.fullName ?? meName,
        authorClientId: meId,
        authorImageUrl: created.authorClient?.imageUrl ?? null,
        isTeam: false,
        teamRole: null,
        isMine: true,
        comments: 0,
        reactions: 0,
        liked: false,
      };
      onPosted(p);
      setBody("");
      setImageUrl("");
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo publicar.");
    } finally {
      setPosting(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-3 rounded-2xl border border-border bg-surface p-4 text-left text-sm text-muted transition hover:border-primary"
      >
        <Avatar url={null} name={meName} size={36} />
        Comparte algo con el equipo y la comunidad…
      </button>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <div className="mb-3 flex items-center gap-3">
        <Avatar url={null} name={meName} size={36} />
        <p className="font-semibold text-text">{meName}</p>
      </div>
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={4}
        placeholder="¿Qué quieres compartir? Un PR, una comida, una duda…"
        className="w-full resize-none rounded-lg border border-border bg-bg px-3 py-2 text-sm text-text outline-none placeholder:text-muted focus:border-primary"
      />
      <div className="mt-3">
        <ImageUpload
          value={imageUrl}
          onChange={setImageUrl}
          accept="image/*"
          label="Adjuntar foto"
          hint="JPG, PNG o WebP. Hasta 80 MB."
        />
      </div>
      {error ? <p className="mt-2 text-xs text-red-400">{error}</p> : null}
      <div className="mt-3 flex justify-end gap-2">
        <button
          onClick={() => { setOpen(false); setBody(""); setImageUrl(""); setError(null); }}
          className="rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface-2 hover:text-text"
        >
          Cancelar
        </button>
        <button
          onClick={submit}
          disabled={posting || !body.trim()}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-fg disabled:opacity-50"
        >
          {posting ? <Loader2 size={16} className="inline animate-spin" /> : "Publicar"}
        </button>
      </div>
    </div>
  );
}

export function ClientCommunity({
  me,
  initialPosts, initialBlockedIds = [],
}: {
  me: { id: string; fullName: string };
  initialPosts: Post[];
  initialBlockedIds?: string[];
}) {
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [commentsFor, setCommentsFor] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [blockedIds, setBlockedIds] = useState(initialBlockedIds);
  const [reportTarget, setReportTarget] = useState<{ targetType: "post" | "comment"; postId: string; commentId?: string } | null>(null);
  const [safetyMessage, setSafetyMessage] = useState("");

  async function blockClient(clientId: string) {
    if (!clientId || !confirm("¿Bloquear a este atleta? Dejarás de ver sus publicaciones y comentarios, y no podréis interactuar en Comunidad.")) return;
    try {
      await api("/api/cliente/community/blocks", "POST", { clientId });
      setBlockedIds((old) => [...new Set([...old, clientId])]);
      setPosts((old) => old.filter((p) => p.authorClientId !== clientId));
      setCommentsFor(null);
      setSafetyMessage("Atleta bloqueado. Ya no verás sus publicaciones ni comentarios.");
    } catch (e) { setSafetyMessage(e instanceof Error ? e.message : "No se pudo bloquear."); }
  }

  async function toggleLike(post: Post) {
    // Optimistic UI: el endpoint ya devuelve el estado real.
    setPosts((prev) =>
      prev.map((p) =>
        p.id === post.id ? { ...p, liked: !p.liked, reactions: p.reactions + (p.liked ? -1 : 1) } : p,
      ),
    );
    try {
      const res = await api(`/api/community/feed/${post.id}/react`, "POST");
      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id ? { ...p, liked: res.liked, reactions: res.count } : p,
        ),
      );
    } catch {
      // revertir
      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id ? { ...p, liked: post.liked, reactions: post.reactions } : p,
        ),
      );
    }
  }

  async function deletePost(post: Post) {
    if (!confirm("¿Borrar este post?")) return;
    setDeletingId(post.id);
    try {
      await api(`/api/community/feed/${post.id}`, "DELETE");
      setPosts((prev) => prev.filter((p) => p.id !== post.id));
    } catch {
      // silent
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="pb-10">
      <h1 className="mb-1 text-2xl font-extrabold text-text">Comunidad</h1>
      {safetyMessage && <p role="status" className="mb-3 rounded-xl border border-primary/30 bg-surface px-3 py-2 text-sm text-text">{safetyMessage}</p>}
      <p className="mb-2 text-sm text-muted">
        El muro del equipo y los atletas. Los cursos están ahora en{" "}
        <Link href="/cliente/recursos" className="font-medium text-primary hover:underline">
          Recursos
        </Link>
        .
      </p>
      <p className="mb-4 text-xs leading-relaxed text-muted">
        Si ves contenido inapropiado, utiliza el icono de denuncia en la publicación o comentario.
        También puedes bloquear atletas. Contacto del equipo: <a href="mailto:Jessmoya@alfallonutrition.com" className="font-semibold text-primary underline">Al Fallo Nutrition</a>.
      </p>

      <div className="space-y-3">
        <ComposerCard meName={me.fullName} meId={me.id} onPosted={(p) => {setPosts((prev) => [p, ...prev]);if(!p.published)setSafetyMessage("Tu publicación con foto está pendiente de revisión antes de mostrarse a los demás atletas.");}} />
        {posts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface/50 p-8 text-center text-sm text-muted">
            Aún no hay publicaciones. ¡Empieza la conversación!
          </div>
        ) : (
          posts.map((p) => (
            <PostCard
              key={p.id}
              post={p}
              onLike={() => toggleLike(p)}
              onDelete={() => deletePost(p)}
              onReport={() => setReportTarget({targetType:"post",postId:p.id})}
              onBlock={() => p.authorClientId && void blockClient(p.authorClientId)}
              onOpenComments={() => setCommentsFor(p.id)}
              deleting={deletingId === p.id}
            />
          ))
        )}
      </div>

      {commentsFor ? (
        <CommentsSheet
          postId={commentsFor}
          meName={me.fullName}
          onClose={() => setCommentsFor(null)}
          onReport={(commentId) => setReportTarget({targetType:"comment",postId:commentsFor,commentId})}
          onBlock={(clientId) => void blockClient(clientId)}
          meId={me.id}
          onCountChange={(n) =>
            setPosts((prev) => prev.map((p) => (p.id === commentsFor ? { ...p, comments: n } : p)))
          }
        />
      ) : null}
      {reportTarget && <ReportCommunityContent
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onSubmitted={() => {setReportTarget(null);setSafetyMessage("Denuncia enviada al equipo de moderación. Gracias por ayudarnos a cuidar la Comunidad.");}}
      />}
    </div>
  );
}


function ReportCommunityContent({ target, onClose, onSubmitted }: {
  target: { targetType: "post" | "comment"; postId: string; commentId?: string };
  onClose: () => void; onSubmitted: () => void;
}) {
  const [reason, setReason] = useState("acoso");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);setError("");
    try {
      await api("/api/cliente/community/reports", "POST", { ...target, reason, details });
      onSubmitted();
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo enviar la denuncia."); }
    finally {setBusy(false);}
  }
  return <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-5" onClick={onClose}>
    <form onSubmit={submit} onClick={(e)=>e.stopPropagation()} className="w-full max-w-sm space-y-4 rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-lg font-bold"><ShieldAlert size={19} className="text-primary"/> Denunciar contenido</h2>
        <button type="button" onClick={onClose} aria-label="Cerrar denuncia"><X size={18}/></button></div>
      <p className="text-sm text-muted">Tu denuncia será revisada por moderación. No se comunicará tu identidad a la persona denunciada.</p>
      <label className="block text-sm font-medium">Motivo
        <select value={reason} onChange={(e)=>setReason(e.target.value)} className="mt-2 w-full rounded-xl border border-border bg-bg px-3 py-3 text-sm">
          <option value="acoso">Acoso o comportamiento abusivo</option>
          <option value="contenido_inapropiado">Contenido inapropiado</option>
          <option value="spam">Spam</option>
          <option value="informacion_engañosa">Información engañosa</option>
          <option value="otro">Otro</option>
        </select>
      </label>
      <label className="block text-sm font-medium">Detalles (opcional)
        <textarea value={details} maxLength={500} onChange={e=>setDetails(e.target.value)} rows={3} className="mt-2 w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm" placeholder="Describe el motivo sin incluir datos sensibles innecesarios"/>
      </label>
      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
      <button type="submit" disabled={busy} className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-fg disabled:opacity-50">{busy?"Enviando...":"Enviar denuncia"}</button>
    </form>
  </div>;
}
