# Al Fallo · mejoras de Comunidad, PDF y formularios (noviembre de 2026)

## 1. Miniaturas de YouTube en Comunidad

- Las publicaciones con vídeo de YouTube enseñan su **portada original de YouTube** hasta que el atleta pulsa Reproducir. El reproductor no se carga antes del clic (más rápido y muestra la miniatura real).
- Las lecciones también muestran su miniatura en el listado y antes de reproducirlas.
- El panel del equipo muestra las miniaturas originales al crear o editar publicaciones, y al editar, crear o listar lecciones de cursos.
- El parser de URL es compatible con `youtube.com/watch`, `youtu.be`, Shorts, live, youtube-nocookie, YouTube móvil y enlaces con parámetros extra; las URL de dominios falsos no se reconocen. Vimeo conserva su comportamiento embebido.
- No se cambian los registros ni las URL guardadas de Comunidad.

## 2. Descargar dieta como PDF

- En **App del atleta → Mi plan → Detalle** aparece **Descargar dieta en PDF**.
- El endpoint `GET /api/cliente/plans/[id]/pdf` exige sesión válida del atleta y onboarding completado; consulta el plan con un filtro **id + clientId**. Si no tiene autorización, responde 401/403/404 sin revelar datos ajenos.
- Se genera el PDF al solicitarlo con `pdf-lib`, sin almacenamiento público ni API externa. Incluye nombre del plan, descripción, todos los días y comidas, opciones alternativas, cantidades, contextos de entreno, observaciones, suplementación y un resumen de macros para las opciones seleccionadas, cuando los hay.
- Cabeceras `private, no-store` y descarga `attachment`. No se copian documentos de otros clientes ni se envían datos a terceros.
- Librería nueva: `pdf-lib@1.17.1`.

## 3. Formularios separados de check-ins

- El indicador de inicio mal nombrado **«Formularios por revisar»** en realidad contaba `CheckIn` pendientes. Se renombra **«Check-ins por revisar»** y conserva su enlace.
- Se incorpora un KPI diferente **«Formularios respondidos»**, calculado desde `SatisfactionResponse`.
- Nueva pestaña **Panel de control → Formularios**: formularios activos, respuestas recibidas, check-ins pendientes en un bloque *aparte* y últimas 40 respuestas de satisfacción con acceso a la ficha de cada atleta. El equipo puede consultar las respuestas completas allí; configurar formularios sigue en Biblioteca.
- Respeta permisos de clientes y filtra respuestas al nutricionista asignado si el usuario no es CEO/Head Coach. No se añade artificialmente el concepto "sin revisar": ese modelo no tiene campo de revisión de formularios.

## Validación

- `npx tsc --noEmit --incremental false` y `npm run build`.
- Pruebas del parser de YouTube y de la generación de PDF con datos ficticios.
- PDF multipágina abierto con PDFKit y revisado visualmente, incluyendo la última página y sus notas.
- Pruebas de navegación en Panel → Formularios, Comunidad y autorización de descarga sin sesión (HTTP 401).
- Ninguna migración de base de datos y ningún cambio de contenido de clientes, cursos o planes.
