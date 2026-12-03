# Eliminación de cuentas y archivos — Al Fallo

## Flujo implementado

1. Dirección mantiene la revisión de la solicitud y de cualquier conservación necesaria.
2. El flujo existente de eliminar cliente mantiene permisos y confirmación de nombre. Antes de borrar la cuenta, una transacción captura las URLs de foto de perfil, adjuntos de publicaciones, PDF de competición y subidas del atleta registradas. El inventario sobrevive a la eliminación.
3. La misma transacción elimina la cuenta y sus relaciones en cascada, incluidas las sesiones. También elimina denuncias y snapshots de generación de planes vinculados que no tenían FK.
4. La limpieza usa el SDK autenticado de Vercel Blob. Comprueba referencias en todos los modelos de la aplicación, incluidos campos JSON. No borra archivos aún usados por otras fichas o recursos.
5. Cada resultado se guarda. Errores, interrupciones o más de seis archivos dejan trabajo pendiente que dirección puede reintentar en Ajustes → Privacidad. No se pierde el inventario.
6. Los archivos externos y compartidos requieren una resolución documentada por dirección; no se borran a ciegas. El formulario de revisión indica expresamente que no elimina esos archivos.
7. El servidor solo acepta el cierre si la cuenta no existe, el inventario se capturó, no quedan archivos pendientes y la verificación está registrada.
8. Las nuevas subidas guardan su propietario desde el callback firmado de Blob. Incluso una subida no publicada se incluye al borrar la cuenta. Si termina después del borrado, reabre la solicitud y se limpia o queda pendiente de reintento.

Los inventarios de archivos y las resoluciones solo se muestran en el panel de dirección. No hay un endpoint público de borrado por URL ni se descargan enlaces externos arbitrarios.

## Alcance

La modificación cubre la cuenta y los archivos vinculados en la aplicación o registrados por el nuevo callback. Los archivos históricos ya desvinculados antes de esta versión no tienen una relación de propiedad recuperable automáticamente. Las copias externas, los registros comerciales conservados y el material editorial con su propia autorización continúan sujetos al procedimiento de revisión de dirección. Esta implementación no certifica por sí sola el cumplimiento legal integral.

Las solicitudes antiguas sin inventario no pueden marcarse automáticamente como completadas. Requieren investigar los archivos en origen.

## Migración

Aplicar `scripts/sql/2026-12-03-client-file-erasure.sql` antes de desplegar. Es aditiva: cuatro columnas en ClientDeletionRequest y las tablas ClientErasureFile y ClientStoredFile. No borra ni transforma cuentas existentes.

## Verificación

```bash
AL_FALLO_QA_ALLOW_DB_WRITES=I_UNDERSTAND node --env-file=.env --env-file=.env.test.local scripts/tests/check-client-erasure.cjs
npm run build
```

La prueba exige autorización explícita, crea un esquema PostgreSQL desechable y comprueba que Prisma lo usa antes de escribir. Cubre fallos del proveedor, duplicados, sesiones, cascadas, referencias compartidas en JSON, URL externas, concurrencia, cierre incompleto, subidas tardías, lotes e inventarios antiguos. Una prueba con el almacén real crea exclusivamente dos archivos sintéticos: comprueba la eliminación de uno y la conservación del otro, y limpia ambos al terminar. No usa cuentas reales ni la demo de Apple.
