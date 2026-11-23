// Parsea enlaces oficiales de YouTube y Vimeo para miniatura y reproductor.
export type ParsedVideo = {
  provider: "youtube" | "vimeo" | "unknown";
  id: string | null;
  embedUrl: string | null;
  thumbnail: string | null;
};

const EMPTY: ParsedVideo = { provider: "unknown", id: null, embedUrl: null, thumbnail: null };

export function parseVideo(rawUrl: string | null | undefined): ParsedVideo {
  if (!rawUrl?.trim()) return EMPTY;
  let url: URL;
  try {
    const cleaned = rawUrl.trim();
    url = new URL(/^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`);
    if (url.protocol !== "https:" && url.protocol !== "http:") return EMPTY;
  } catch { return EMPTY; }

  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const parts = url.pathname.split("/").filter(Boolean);
  let youtubeId: string | null = null;
  if (host === "youtu.be") youtubeId = parts[0] ?? null;
  if (["youtube.com", "m.youtube.com", "music.youtube.com", "youtube-nocookie.com"].includes(host)) {
    if (parts[0] === "watch") youtubeId = url.searchParams.get("v");
    else if (["embed", "shorts", "live", "v"].includes(parts[0])) youtubeId = parts[1] ?? null;
  }
  if (youtubeId && /^[A-Za-z0-9_-]{11}$/.test(youtubeId)) {
    return {
      provider: "youtube", id: youtubeId,
      embedUrl: `https://www.youtube.com/embed/${youtubeId}`,
      thumbnail: `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`,
    };
  }

  if (["vimeo.com", "player.vimeo.com"].includes(host)) {
    const id = host === "player.vimeo.com" ? parts[0] === "video" ? parts[1] : null : parts[0];
    if (id && /^\d+$/.test(id)) {
      return { provider: "vimeo", id, embedUrl: `https://player.vimeo.com/video/${id}`, thumbnail: null };
    }
  }
  return EMPTY;
}
