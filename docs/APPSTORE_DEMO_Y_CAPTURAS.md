# Apple Review — cuenta de demostración aislada y capturas reales

## Cuenta demo

- Correo ficticio: `apple-review-al-fallo@example.invalid`.
- Contraseña: generada aleatoriamente por `scripts/app-review/seed-demo.cjs`, guardada en `.app-review-demo-credentials.json` (modo 0600, ignorado por Git). **No publicar ni enviar esta contraseña por chats, documentos, repositorios o capturas.**
- Identidad ficticia: «Atleta Demo Al Fallo». `Client.status = "app_review_demo"`, sin dirección postal, NIF real, cobros ni datos personales de terceros.
- Plan de alimentación semanal de 7 días, un ejemplo de seguimiento de 6 semanas con comentarios ficticios, publicaciones propias en Comunidad y sin planes/pagos reales.
- Para regenerar los datos idempotentemente: `node --env-file=.env scripts/app-review/seed-demo.cjs`. No desactiva, borra ni resetea clientes reales.

## Aislamiento

- La marca `app_review_demo` identifica la cuenta tanto en la cookie del atleta como en todas las rutas de Comunidad. No hay un modo «demo» controlable por parámetros de URL.
- El feed del revisor **solo muestra sus propias publicaciones**. Los clientes normales no ven publicaciones del revisor. Las rutas de reacciones, comentarios, reportes y bloqueo comprueban también la partición del contenido; un ID directo de otro grupo no concede acceso.
- Recetas y Recursos muestran ejemplos ilustrativos estáticos en el entorno demo; no cargan recetas o materiales del catálogo real que pudieran contener información de clientes.
- Planes, medidas, check-ins y progreso permanecen aislados por `Client.id` en Prisma. Los elementos de práctica escritos por el revisor se vinculan únicamente a su propio ID.
- Los cambios no han necesitado migrar tablas ni copiar datos de clientes reales. Solo se crea una cuenta con `status = app_review_demo`.

## Pruebas

Ejecutar sobre servidor de desarrollo contra el mismo backend sin usar credenciales reales:

```bash
npm run dev -- -p 3449
node --env-file=.env scripts/app-review/test-isolation.cjs
```

La prueba crea un usuario normal ficticio temporal y lo elimina al concluir; confirma el bloqueo de acceso cruzado a publicaciones, comentarios, reacciones, denuncias y SSR. Se obtuvo **13 comprobaciones correctas**, sin exposición de nombres ni contenidos entre particiones.

## Capturas para App Store

Capturar desde iPhone real o simulador mediante el **binario iOS firmado/compilado** y autenticarse con la cuenta demo. Prioridad: Inicio, Mi plan, Plan detalle, Progreso, Check-in y Comunidad. Las imágenes deben representar la interfaz real, sin superponer elementos promocionales ni sustituir datos por capturas de otros atletas. Para una beta `server.url`, confirmar siempre que el simulador apunte al despliegue más reciente de Vercel y que no se abra Safari fuera de la app.

## Información que falta para solicitud pública

- Configurar estas credenciales en el apartado «Información de inicio de sesión» de App Review, solo mediante conexión segura a Apple.
- Adjuntar capturas genuinas en los tamaños que acepta App Store Connect y verificar la legibilidad en el iPhone.
- El estado de la ficha permanece «En preparación para el envío» hasta decisión expresa del titular; **no pulsar «Añadir a revisión»** en este flujo.
- Revisar App Review 4.2 (app basada en servidor remoto de Capacitor) y eliminación integral de datos, incluido almacenamiento externo, antes de enviar públicamente.

## Material visual preparado para revisión de calidad

Se han generado **siete previsualizaciones auténticas de la interfaz web móvil** con la cuenta sintética, bajo `appstore-review-assets/`. Su tamaño es **1179 × 2556 px**, y muestran Inicio, Mi plan, Plan detalle, Progreso, Check-in, Comunidad y Recetas. Se han contrastado para evitar que aparezcan nombres o datos de terceros. Los PNG no se incluyen en el repositorio.

**No son capturas nativas del ejecutable iOS.** Deben revisarse contra el simulador iPhone y reemplazarse o validarse antes de presentarlas como capturas de la aplicación en App Store Connect. No manipularlas para simular una captura que no se ha realizado.

Se ha preparado un simulador nuevo `AlFallo App Review iPhone` para evitar reutilizar sesiones anteriores. La autenticación nativa para capturas definitivas sigue pendiente de validación.

El acceso a App Store Connect sufrió una caducidad de sesión; el formulario de credenciales de revisión no debe considerarse guardado hasta que se confirme con recarga. La contraseña de prueba solo debe guardarse localmente y renovarse si ha quedado expuesta en un registro o herramienta.

## Continuación verificada — 3 de diciembre de 2026

La autenticación nativa ha quedado comprobada mediante XCUITest en iPhone 17 Pro e iPhone 17 Pro Max. Se han generado seis capturas genuinas en cada tamaño, conservadas en `docs/appstore/` con manifiestos y un procedimiento reproducible en `scripts/app-review/capture-native.py`. Ver `docs/appstore/README.md` para el detalle; las previsualizaciones web anteriores ya no son el único material disponible.

La ficha de App Store Connect tiene asociada y guardada la compilación 1.0 (2). Las credenciales de la cuenta demo, las notas y el contacto autorizado por el titular han quedado guardados y se han verificado tras recargar. No se publica aquí ningún dato privado del contacto ni contraseña. La contraseña demo se renovó antes de completar estas pruebas y guardar el acceso en Apple.

La carga de capturas quedó **confirmada el 3 de diciembre de 2026**: ocho imágenes nativas, cuatro por tamaño, en el orden Inicio, Mi plan, Progreso y Comunidad. El gestor multimedia de Apple mantiene «4 de 10» en ambos tamaños tras recargar. La app sigue **En preparación para el envío**, sin solicitud de revisión pública.

La revisión adicional del código de eliminación confirma que `deleteClient` borra la fila de cliente y las relaciones configuradas en Prisma, pero no llama a la eliminación de archivos en Vercel Blob. `confirmAccountErasure` solo comprueba que la cuenta no exista. Por tanto, las capturas y la ficha están preparadas, pero la supresión de archivos externos sigue pendiente antes del envío; no se ha afirmado que ese flujo esté completado ni se han borrado datos reales.


## Cierre técnico del borrado de archivos — 3 de diciembre de 2026

Se implementa un inventario persistente previo a la eliminación, borrado verificado en Vercel Blob, reintentos y revisión explícita de archivos externos o compartidos. El cierre ya no depende únicamente de que la fila de cliente haya desaparecido. Las subidas del atleta registradas por el callback firmado se conservan en el inventario aunque no se publique contenido; si terminan tarde, reabren la solicitud. Ver `docs/ACCOUNT_ERASURE.md` para alcance, migración y pruebas. La ficha de Apple sigue sin enviarse a revisión.
