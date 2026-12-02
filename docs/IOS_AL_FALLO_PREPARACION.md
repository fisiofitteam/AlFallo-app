# Al Fallo Nutrition — preparación de la aplicación iOS

Fecha de preparación: 2 de diciembre de 2026. **Compilación 1.0 (1) subida y activa en TestFlight para pruebas internas. No publicada en App Store.**

## TestFlight: beta privada activada (2 de diciembre de 2026)

- **App Store Connect:** `Al Fallo Nutrition`, App ID **6842042053**. Ficha creada con iOS, idioma español (España), SKU `ALFALLO-IOS-2026` e identificador `com.alfallonutrition.app`.
- **Apple Developer:** identificador registrado, equipo `637572H8CD`, Xcode firmado con `Apple Distribution` y perfil de distribución `iOS Team Store Provisioning Profile: com.alfallonutrition.app`.
- **Compilación:** versión `1.0`, build `1`; archivo IPA firmado, exportado y subido exitosamente por `xcodebuild -exportArchive` con método `app-store-connect` y destino `upload`. Apple confirmó la recepción y lo procesó.
- **Estado en TestFlight:** **En pruebas** dentro del grupo privado `Pruebas privadas Al Fallo`. Solo el titular es tester (estado `Invitado`). No hay testers externos ni beta pública.
- **Metadatos TestFlight:** descripción de la beta, email de comentarios, URL comercial, política de privacidad y guía «Qué se debe probar» guardados en App Store Connect. La URL de privacidad debe apuntar a la política canónica de la aplicación y no a la web principal que sigue desactualizada.
- [Ficha de la app](https://appstoreconnect.apple.com/apps/6842042053)
- [Grupo de prueba interno](https://appstoreconnect.apple.com/teams/8358e15d-c169-4761-94c9-c9521bf72393/apps/6842042053/testflight/groups/45822361-8dd5-4b5b-a855-b5ab083b20e3)
- [Build 1.0 (1)](https://appstoreconnect.apple.com/teams/8358e15d-c169-4761-94c9-c9521bf72393/apps/6842042053/testflight/ios/434d8bc6-6e55-4f5f-a4e0-d2e1930e05e8)

**Para instalar:** abrir el correo de invitación de TestFlight en la cuenta Apple del titular, instalar la app TestFlight en el iPhone si es necesario, aceptar la invitación e instalar Al Fallo. La aceptación y la prueba en un iPhone físico todavía requieren la intervención del usuario; no confundir «Invitado» con «Instalado».

## Corrección de login para TestFlight 1.0 (2) — 2 de diciembre de 2026

- **Incidencia 1.0 (1):** tras enviar credenciales en la pantalla de login, iOS abría Safari en blanco. La causa era el ámbito de navegación de Capacitor: `server.url` era `/cliente/login`; el POST navegaba a `/api/cliente/login`, fuera de ese prefijo, y el framework abría el sistema navegador.
- **Solución:** el contenedor comienza en `https://al-fallo-app.vercel.app/cliente` y todas las transiciones del inicio de sesión siguen el mismo prefijo. `POST /cliente/auth` reutiliza la lógica de validación/creación de sesión ya existente y devuelve las mismas redirecciones HTTP 303 (válido: `/cliente`; inválido: `/cliente/login?error=invalid`). El middleware permite únicamente POST a esa ruta sin cookie.
- El login instalado corresponde **solo a atletas**. Las cuentas de administración no están creadas como atletas y no pueden entrar por ahí; se indica expresamente en pantalla y se enlaza al login web del equipo.
- Se previene que la WebView salga a Safari durante el inicio de sesión, sin añadir permisos a usuarios del equipo ni cambiar tablas, contraseñas o sesiones existentes.
- Tests: código de respuesta 307 de `/cliente`, POST 303 para credenciales de prueba no válidas, pantalla con error legible y TypeScript/Next/Xcode. No se utilizaron contraseñas reales de clientes.
- Incrementada `CURRENT_PROJECT_VERSION` a 2 para TestFlight. La compilación previa 1.0 (1) permanece como referencia histórica.

## Identidad y arquitectura

- Nombre de App Store propuesto: **Al Fallo Nutrition**; nombre bajo icono de iPhone: **Al Fallo**.
- Bundle ID **provisional**: `com.alfallonutrition.app`. **Hay que registrarlo/confirmarlo en Apple Developer** antes de crear el registro de App Store Connect.
- Equipo de Apple Developer ya utilizado para FisioFit: `637572H8CD`, cuenta personal del titular.
- iPhone, orientación vertical, mínimo iOS 15 (Capacitor 8.4.0).
- App icon 1024x1024 y splash generados a partir del logo oficial de Al Fallo (conservar original en `public/gasolina/al-fallo-logo.svg`). Regenerar con `npm run ios:create-assets`.
- Framework: Capacitor 8, Swift/Xcode, plugins de estado, app lifecycle, respuesta háptica, archivos, pantalla de arranque y compartir contenido.
- Inicio para atletas en `https://al-fallo-app.vercel.app/cliente/login`, con el backend Next.js SSR y Neon existentes. No crea una segunda base de datos ni modifica el sistema de clientes.
- La app incluye un HTML offline dentro de `capacitor-www/index.html` como recurso de contingencia. El acceso a los datos sigue necesitando internet.

### Advertencia sobre la estrategia web remota

El proyecto reproduce inicialmente la arquitectura iOS que ya se usa en FisioFit: `server.url` carga el servidor Vercel desde WKWebView. **La documentación oficial de Capacitor reserva `server.url` para desarrollo/live reload y desaconseja usarla en producción.** Además, Apple App Review 4.2 no garantiza aceptar una web empaquetada. El proyecto sirve para probar la integración nativa en un simulador, pero **antes de enviar a App Review hay que valorar si conviene empaquetar un frontend nativo/local o añadir más funcionalidad específica de iOS**. No prometer que una app basada solo en una WebView vaya a ser aprobada.

La aplicación incorpora un par de utilidades específicamente nativas:
- Al reanudarse, refresca la vista para obtener datos actualizados.
- Seleccionar secciones del menú inferior produce respuesta háptica.
- Al descargar una dieta en iOS, obtiene el PDF del servidor con la sesión actual, lo guarda temporalmente en caché y abre la hoja nativa «Guardar en Archivos / Compartir»; después elimina el archivo temporal. En web sigue descargándose por el endpoint protegido habitual.
- Barra de estado y áreas seguras integradas con el fondo oscuro de la app.

## Desarrollo y pruebas locales

En el Mac con Xcode 26.4.1:

```bash
cd ~/Desktop/al-fallo-app
npm ci
npm run build                  # Web existente, no static export
npm run ios:create-assets      # Icono y splash, si se cambió la identidad visual
npm run ios:sync               # Sincronizar los plugins de Capacitor con Swift
npm run ios:build:sim          # Compilación Debug sin firma para iPhone 17 Pro simulator
```

La selección de desarrollador del sistema macOS apunta por defecto a CommandLineTools. El script `scripts/ios/build-simulator.sh` fuerza de forma **local** el Xcode correcto (`DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer`) sin modificar la configuración global de otros proyectos.

Para abrir Xcode manualmente:

```bash
DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer npx cap open ios
```

Proyecto nativo: `ios/App/App.xcodeproj`. Esquema: `App`. ID y `DEVELOPMENT_TEAM` preconfigurados; en Xcode revisar `Signing & Capabilities` y `Automatically manage signing` al preparar la distribución a un iPhone o App Store Connect. El build local de simulador desactiva la firma porque no la necesita.

## Lo que ya se ha comprobado

- Construcción de un proyecto Xcode real con Capacitor 8 y seis plugins nativos.
- Compilación de simulador (`CODE_SIGNING_ALLOWED=NO`) con Xcode 26.4.1.
- Instalación y apertura en el simulador iPhone 17 Pro, cargando la página de acceso de Al Fallo alojada en Vercel.
- Compilación de la aplicación web SSR con Capacitor instalado (sin alterar rutas profesionales).
- El acceso no modifica credenciales, sesiones o datos clínicos existentes. No hemos iniciado sesión con un atleta real.

## Pendiente antes de la publicación pública

1. Probar en iPhone físico (login, cookies, plan, descarga nativa del PDF, fotos/check-ins, vídeos externos, cierre de sesión, accesibilidad). El simulador verifica un primer arranque, no una prueba de calidad funcional completa.
4. **Revisión Apple Guideline 4.2:** la app debe ofrecer una experiencia funcional suficiente más allá de un sitio web. Se recomienda diseñar una experiencia nativa/local más completa antes de publicación general.
5. **Privacidad (5.1.1):** revisar la política oficial `https://alfallonutrition.vercel.app/politica-de-privacidad` para que describa exactamente los datos de salud/nutrición, el uso de proveedores, la conservación y el responsable legal actual; cumplimentar App Privacy en App Store Connect. La app enlaza esta política desde el login y el área autenticada.
6. **Eliminar cuenta (5.1.1(v)):** diseñar/implantar en Ajustes de cliente una solicitud de eliminación sencilla y trazable, atendiendo la retención legal de información sanitaria que corresponda. A día de hoy **no existe** una experiencia completa de eliminación dentro de Al Fallo. Puede requerir respaldo legal.
7. **Comunidad y contenido generado por usuarios (1.2):** verificar mecanismos de denunciar contenidos inadecuados, bloquear usuarios abusivos, moderación y contacto público. La moderación del equipo existente no sustituye todos los requisitos de Apple.
8. Confirmar si existen compras/suscripciones adquiridas desde la app y su compatibilidad con App Review 3.1.
9. Preparar capturas reales de iPhone, descripción, categoría, clasificación por edades, política de privacidad y cuenta demo con datos ficticios para revisión de Apple. No suministrar datos de atletas reales como cuenta demo.
10. Preparar y probar push notifications nativas/APNs si se desean; **este prototipo no incluye todavía envío de push a iOS**.

La compilación está **en pruebas internas de TestFlight**, pero **no está publicada ni aprobada para distribución pública en la App Store**. No solicitar App Review pública sin completar las comprobaciones anteriores.
