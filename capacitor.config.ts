import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Al Fallo Nutrition — primer cliente iOS basado en la arquitectura ya
 * utilizada en FisioFit App. La app web sigue viviendo en Vercel (SSR, Neon,
 * autenticación y API); el proyecto nativo proporciona el contenedor iOS.
 *
 * IMPORTANTE: server.url es una vía inicial de prototipado/TestFlight. La
 * documentación de Capacitor indica que está concebida para live reload y
 * desaconseja usarla en producción. Antes de App Review se debe evaluar una
 * experiencia empaquetada/nativa suficiente para Guideline 4.2 de Apple.
 * El bundle ID todavía debe registrarse y confirmarse en Apple Developer.
 */
const config: CapacitorConfig = {
  appId: "com.alfallonutrition.app",
  appName: "Al Fallo Nutrition",
  webDir: "capacitor-www",
  server: {
    // El prefijo incluye todas las rutas del atleta y sus redirecciones 303.
    // Antes apuntaba a /cliente/login y WKWebView enviaba /cliente a Safari.
    url: "https://al-fallo-app.vercel.app/cliente",
    // Nunca cargar recursos HTTP sin cifrar.
    androidScheme: "https",
    cleartext: false,
  },
  ios: {
    backgroundColor: "#241428",
    contentInset: "always",
    allowsLinkPreview: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1800,
      launchAutoHide: true,
      backgroundColor: "#241428",
      showSpinner: false,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#241428",
    },
  },
};

export default config;
