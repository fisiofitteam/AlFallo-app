"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { StatusBar, Style } from "@capacitor/status-bar";

/**
 * Comportamientos específicos de la app iOS: barra de estado integrada y
 * sincronización del plan/check-ins al regresar a primer plano.
 * En navegadores se omiten, preservando la PWA existente.
 */
export function NativeClientEnhancements() {
  const router = useRouter();
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    void StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined);
    // También funciona si los permisos de puente nativo aún no están listos.
    let disposed = false;
    const listener = App.addListener("resume", () => {
      if (!disposed) router.refresh();
    }).catch(() => null);
    return () => {
      disposed = true;
      void listener.then((handle) => handle?.remove());
    };
  }, [router]);
  return null;
}
