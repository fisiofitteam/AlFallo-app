# Preparación de Al Fallo Nutrition para revisión de Apple

**Fecha de revisión:** 2 de diciembre de 2026. **No se ha solicitado revisión pública.**

## Estado técnico comprobado

- La app iOS `com.alfallonutrition.app` está disponible para pruebas internas en TestFlight (build 1.0 [2]). Los planes, check-ins y comunidad usan el backend de Al Fallo en Vercel/Neon.
- Se han añadido tres tablas en Neon de forma **aditiva**: `ClientDeletionRequest`, `CommunityReport` y `CommunityBlock`. El SQL exacto está en `scripts/sql/2026-12-02-ios-privacy-community.sql` y el schema Prisma ha quedado sincronizado.
- Se han realizado **22 comprobaciones end-to-end con atletas sintéticos**, incluidas: consentimiento de acceso, denuncia de posts/comentarios, bloqueo, desbloqueo, prohibición de interacción entre bloqueados, filtrado de textos de riesgo, fotos pendientes de aprobación, visualización del propio borrador y registro del inicio de solicitud de eliminación. Los datos sintéticos fueron eliminados y los recuentos de clientes/publicaciones reales se conservaron intactos.

## Implementado: eliminación de cuentas (App Review 5.1.1[v])

- **Atleta → Mi cuenta y privacidad** (`/cliente/cuenta`), accesible desde la cabecera y desde onboarding; incluye opción **Solicitar eliminación definitiva** con confirmación del nombre completo y aceptación informada.
- La solicitud se registra en `ClientDeletionRequest` (por cuenta) y puede cancelarse mientras esté pendiente; existe estado «En revisión». No se exige llamar, mandar un correo ni entrar en otra web para iniciar la solicitud.
- **Dirección → Ajustes → Privacidad y solicitudes de supresión** (`/ajustes/privacidad`) muestra el listado privado, fecha, estado, contratos y operaciones relacionadas. Se puede marcar la solicitud «En revisión».
- Por precaución, la app **no ejecuta inmediatamente un borrado irreversible** de anamnesis, documentos contractuales y movimientos: dirección debe revisar los registros sujetos a conservación legal. La ficha de cliente contiene un control de eliminación que borra la cuenta y sus relaciones Prisma; para declarar una solicitud «Completada», el servidor comprueba primero que el cliente ya no exista.
- Se debe completar el procedimiento interno de supresión y comprobar los archivos previamente subidos a **Vercel Blob** (fotos/documentos en almacenamiento externo) y cualquier integración adicional. **No está verificada aún la supresión integral de esos ficheros**, así que este requisito no debe marcarse cerrado desde el punto de vista jurídico o técnico.
- El RGPD, art. 12.3, exige comunicar la respuesta en un mes salvo ampliación legalmente justificada. Al Fallo debe asignar responsables y revisar el cumplimiento en la operativa real.

## Implementado: Comunidad y contenido generado por atletas (App Review 1.2)

- **Denunciar** publicaciones y comentarios, seleccionando motivo y comentarios opcionales. Se guarda la denuncia en una bandeja privada.
- **Bloquear** atleta oculta sus publicaciones/comentarios y evita que interactúen en las publicaciones del otro. Desde **Mi cuenta** se pueden revisar y levantar los bloqueos.
- **Equipo (CEO/Head Coach) → Comunidad → Denuncias y moderación** (`/comunidad/moderacion`) permite resolver denuncias, ocultar publicaciones o eliminar comentarios ofensivos. Solo dirección tiene acceso.
- Se realiza un filtrado automático básico de texto (spam, secuencias automatizadas, amenazas directas) en servidor. **No sustituye una política de moderación activa**; se deben revisar denuncias con prontitud.
- Las nuevas publicaciones **con fotos enviadas por atletas** quedan pendientes de aprobación del equipo antes de hacerse visibles a otras personas. El autor ve la publicación con estado «Pendiente de aprobación». El equipo puede publicar/ocultar desde su panel de Comunidad.
- Contacto publicado en la app: `Jessmoya@alfallonutrition.com` (correo existente en la web oficial del negocio).

## Titularidad legal de la privacidad: aplicación actualizada en diciembre 2026

El titular ha indicado expresamente que debe constar como responsable **Ales Faus Sánchez**. Se creó la política pública canónica de la **aplicación Al Fallo** en `https://alfallonutrition.vercel.app/politica-de-privacidad` y se actualizaron sus enlaces desde login, Mi cuenta, cabecera del atleta y GASOLINA. Contacto de privacidad: `fisiofitteam@fisiofitteam.com`, dirección de trabajo conocida del titular.

La política distingue el tratamiento de datos reales de Al Fallo (Vercel/Neon, Vercel Blob, IA mediante Anthropic, seguimiento nutricional, comunidad y derechos) del texto **desactualizado** de `https://alfallonutrition.com/politica-de-privacidad/`, que identifica a Jess e incluye proveedores de un sistema Premium antiguo (Supabase, OpenAI/Avo, OneSignal, n8n), no representativo de la aplicación actual.

**IMPORTANTE: el sitio principal `alfallonutrition.com` está alojado por un proveedor externo y su código Astro no figura en el repositorio de esta aplicación ni se dispone de acceso de edición. Por tanto, su política antigua continúa públicamente accesible hasta que se actualice el sitio principal.** Esa discrepancia debe resolverse antes de solicitar revisión pública de Apple. No afirmar que está cambiado el sitio web principal.

El RGPD art. 13 requiere identificar correctamente al responsable y facilitar datos de contacto. Queda por documentar la fecha efectiva de la transferencia de responsabilidad desde Jess — el titular anunció que facturará desde enero 2027, pero ha ordenado actualizar la información ya en diciembre 2026 — y validar si corresponde informar específicamente a clientes anteriores del cambio y actualizar contratos, consentimientos y documentos fiscales. Los datos no deben considerarse transferidos jurídicamente solo por cambiar el texto.

**DATOS PARA CERRAR EL AVISO LEGAL DEL SITIO CORPORATIVO:** domicilio fiscal a publicar y NIF del autónomo, sin inventarlos ni exponer datos no verificados. El RGPD no exige siempre exhibir NIF en una política de privacidad, pero un sitio de contratación sujeto a LSSI-CE puede necesitar información adicional de identificación del prestador. Se requiere comprobación fiscal/jurídica.

## Cuestionario de App Privacy (borrador para revisar antes de publicar)

Se recopilan datos cuando el atleta usa la app, por lo que NO corresponde marcar «No recopilamos datos». Revisar y declarar según la operativa real:

- **Contacto**: nombre y dirección de correo electrónico; teléfono cuando se recopile durante onboarding o servicio.
- **Salud y forma física**: datos antropométricos, objetivos, hábitos alimentarios, restricciones, alergias, medicación/condiciones compartidas, check-ins y progreso. Datos especialmente sensibles: verificar base jurídica RGPD.
- **Contenido de usuario**: textos/comentarios y fotos de Comunidad, informes o formularios aportados por el atleta.
- **Identificadores**: identificador interno de cuenta/cliente, tokens de sesión; identificar qué datos técnicos reciben el backend y los proveedores.
- **Datos de uso/diagnóstico**: revisar si Vercel, los servicios de analítica, WebView, SDKs o integraciones recogen datos sujetos a declaración; no marcar «no rastreo» sin auditar todos los SDKs y la web alojada.
- **Compras**: validar si se recoge información de transacciones vinculadas al atleta y qué detalles son visibles en la app; el hecho de que existan ventas en el panel no implica automáticamente que la app iOS procese pagos.

No se ha publicado una declaración de privacidad completa en App Store Connect sin esta revisión. La clasificación errónea podría implicar un rechazo.

## Pendiente antes de solicitar App Review público

1. **Cuenta demo:** configurar un usuario ficticio con onboarding completado, plan nutricional, check-in, contenidos de prueba y acceso estable para el revisor de Apple; no usar datos de clientes reales.
2. **Prueba real de eliminación completa:** dirección debe documentar cómo se suprimen los datos del backend y Blob, cómo se preservan solo los legalmente obligatorios y cómo se notifica al interesado.
3. **Moderación activa:** establecer quién revisa denuncias y publicaciones pendientes y cómo se gestionan comportamientos repetidos. Verificar consentimiento/autorización de imágenes.
4. **Actualizar la política de la web principal** y completar los datos fiscales y de contacto legal, el aviso legal, y la comunicación sobre el cambio efectivo del responsable (apartado anterior).
5. **App Store Connect:** completar App Privacy, clasificación por edades, categoría, URL de soporte, descripción, capturas auténticas de iPhone, información de revisión y datos de login demo.
6. **App Review 4.2 (funcionalidad mínima):** la app actual usa `server.url` remoto en Capacitor para mostrar Next.js; aunque incorpora funciones nativas (háptica, refresco, PDF compartido), Apple puede considerarla una web empaquetada. Evaluar una experiencia nativa/local más completa para producción.
7. **Pagos:** revisar si una futura contratación dentro de la app requiere In-App Purchase conforme a 3.1; no inventar un sistema de pagos para esta preparación.
8. **5.1.1(ix) y titular de distribución:** el ámbito de nutrición y datos de salud puede motivar una revisión adicional de Apple sobre el titular jurídico. Es posible que soliciten documentación o una cuenta de organización.

## Fuentes de referencia

- Apple, [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/): 1.2, 4.2, 5.1.1.
- Apple, [Offering account deletion](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion/).
- Apple, [App Privacy in App Store Connect](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy).
- [RGPD (UE) 2016/679, artículo 12](https://eur-lex.europa.eu/eli/reg/2016/679/).

## Actualización del 2 de diciembre de 2026: dominio y datos fiscales

Se ha vinculado y verificado `alfallonutrition.vercel.app` al proyecto Vercel `al-fallo-app` (sin compra). El responsable ha proporcionado el NIF **20455201J** y el domicilio fiscal **C/ Doña Liduvina Martínez, 20, 46821 Chella (Valencia), España** para los documentos legales. Se muestran en la política canónica y en el nuevo aviso legal. El contrato de futuros atletas pasa a la versión `2026-12-v3`, manteniendo los snapshots de aceptaciones anteriores. La web externa `alfallonutrition.com` queda sin cambios y no se utiliza para la privacidad de la aplicación; no existe acceso de edición a su alojamiento.

## Privacidad de App Store Connect: declaración publicada el 2 de diciembre de 2026

La declaración de **13 tipos de datos** ha sido configurada y **publicada**, con finalidades, enlace con identidad y ausencia de tracking publicitario declarado. Ver `docs/APPSTORE_PRIVACIDAD_DATOS.md` para el desglose fundamentado. La URL pública de privacidad es `https://alfallonutrition.vercel.app/politica-de-privacidad`; se ha creado una página de opciones de privacidad en `https://alfallonutrition.vercel.app/opciones-privacidad`. La ficha pública de la aplicación sigue sin enviarse a revisión.

## Información de App Store Connect y soporte (2 diciembre 2026)

Se ha configurado y verificado la categoría principal **Salud y forma física**, categoría secundaria **Comida y bebida**, subtítulo **Nutrición CrossFit y HYROX** y clasificación de edad generada por el cuestionario de Apple: **13+** (con variaciones regionales según Apple). La declaración de datos de privacidad figura como **Publicada**, con 13 categorías y los enlaces a la política en `alfallonutrition.vercel.app/politica-de-privacidad` y a la página pública de opciones de privacidad en `alfallonutrition.vercel.app/opciones-privacidad`.

Se ha creado una página de ayuda y contacto sin autenticación para App Store: `https://alfallonutrition.vercel.app/soporte` (acceso, PDF, plan, Comunidad y privacidad). Los elementos de revisión pública pendientes son capturas reales, cuenta demo aislada, textos de la versión de App Store y verificación de los requisitos de App Review 4.2 y 5.1.1. **No se ha enviado la app a revisión pública.**


## Actualización del 3 de diciembre de 2026: archivos asociados a cuentas

El borrado ahora captura los archivos antes de eliminar la cuenta, comprueba los resultados en Vercel Blob y registra fallos para reintentar desde dirección. Los archivos compartidos o externos no se eliminan indiscriminadamente y requieren resolución documentada. El servidor impide cerrar una solicitud con archivos pendientes o sin inventario previo. Las nuevas subidas quedan vinculadas al atleta mediante el callback firmado, incluso cuando aún no se han publicado. La implementación y sus límites se describen en `docs/ACCOUNT_ERASURE.md`; el procedimiento de conservación y revisión de dirección se mantiene. No se ha enviado la app a revisión de Apple.
