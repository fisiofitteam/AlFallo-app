"use client";

import { useEffect, useState } from "react";
import { Download, Loader2, Share2 } from "lucide-react";
import { Capacitor } from "@capacitor/core";

/**
 * En web: descarga HTTP normal. En iOS: genera el PDF autenticado dentro de
 * la WebView y abre el diálogo nativo «Guardar en Archivos / Compartir».
 * Nunca copia el PDF a una ruta pública ni descarga un archivo de otro atleta.
 */
export function DownloadPlanPdfButton({ planId }: { planId: string }) {
  const [busy, setBusy] = useState(false);
  const [native, setNative] = useState(false);
  // Determinar plataforma tras hidratar evita diferencias SSR/WebView.
  useEffect(() => { setNative(Capacitor.isNativePlatform()); }, []);
  const [error, setError] = useState("");
  const path = `/api/cliente/plans/${encodeURIComponent(planId)}/pdf`;

  async function download() {
    if (busy) return;
    if (!native) {
      window.location.assign(path);
      return;
    }

    setBusy(true);
    setError("");
    let written = false;
    const filename = `AlFallo-Plan-${planId.replace(/[^A-Za-z0-9_-]/g, "")}.pdf`;
    try {
      const response = await fetch(path, { credentials: "same-origin", cache: "no-store" });
      if (!response.ok) throw new Error("No hemos podido generar tu plan. Vuelve a iniciar sesión si es necesario.");
      const blob = await response.blob();
      if (blob.type !== "application/pdf" && response.headers.get("content-type")?.includes("application/pdf") !== true) {
        throw new Error("El servidor no ha devuelto un PDF válido.");
      }
      const b64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("No se pudo preparar el archivo."));
        reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
        reader.readAsDataURL(blob);
      });
      if (!b64) throw new Error("El PDF está vacío.");

      const [{ Filesystem, Directory }, { Share }] = await Promise.all([
        import("@capacitor/filesystem"),
        import("@capacitor/share"),
      ]);
      const file = await Filesystem.writeFile({ path: filename, directory: Directory.Cache, data: b64, recursive: false });
      written = true;
      try {
        await Share.share({
          title: "Mi dieta · Al Fallo Nutrition",
          dialogTitle: "Guardar o compartir tu plan",
          url: file.uri,
        });
      } finally {
        if (written) {
          await Filesystem.deleteFile({ path: filename, directory: Directory.Cache }).catch(() => undefined);
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo preparar la descarga.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-w-0">
      <button
        type="button"
        onClick={() => void download()}
        disabled={busy}
        className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-fg transition hover:opacity-90 disabled:opacity-60"
      >
        {busy ? <Loader2 size={16} className="animate-spin" /> : native ? <Share2 size={16} /> : <Download size={16} />}
        {busy ? "Preparando PDF..." : native ? "Guardar o compartir PDF" : "Descargar dieta en PDF"}
      </button>
      {error && <p role="alert" className="mt-2 max-w-xs text-xs text-red-600">{error}</p>}
    </div>
  );
}
