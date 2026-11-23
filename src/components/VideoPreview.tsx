"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { parseVideo } from "@/lib/video";

/**
 * Usa la portada real de YouTube mientras el vídeo no se esté reproduciendo.
 * El iframe solo se monta tras pulsar Play: el muro/curso carga más rápido,
 * sin perder la portada del vídeo original.
 */
export function VideoPreview({ url, title = "Vídeo" }: { url: string; title?: string }) {
  const [playing, setPlaying] = useState(false);
  const video = parseVideo(url);
  if (!video.embedUrl) return null;

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border bg-black">
      {!playing && video.provider === "youtube" && video.thumbnail ? (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label={`Reproducir ${title}`}
          className="group relative h-full w-full cursor-pointer overflow-hidden text-white"
        >
          <img
            src={video.thumbnail}
            alt={`Portada de YouTube: ${title}`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.025]"
          />
          <span className="absolute inset-0 bg-black/25 transition group-hover:bg-black/15" />
          <span className="absolute left-1/2 top-1/2 flex h-14 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-2xl bg-[#e6197e] shadow-xl transition group-hover:scale-105 group-hover:bg-[#fd2389]">
            <Play size={29} fill="currentColor" className="ml-1" />
          </span>
        </button>
      ) : (
        <iframe
          src={`${video.embedUrl}${video.provider === "youtube" ? "?autoplay=1" : ""}`}
          title={title}
          loading="lazy"
          className="h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      )}
    </div>
  );
}
