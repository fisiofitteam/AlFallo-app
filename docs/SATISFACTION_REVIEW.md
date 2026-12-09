# Revisión de formularios de satisfacción

Las respuestas se abren desde Inicio → Formularios. El filtro inicial muestra pendientes, ordenados por fecha de respuesta descendente. Abrir una ficha no modifica el estado.

Al terminar se pulsa **Marcar como revisado**. La revisión se comparte entre el equipo, conserva fecha y profesional, reduce el contador del panel y mueve la respuesta a **Revisados**. **Todos** permite consultar el historial completo. Se puede deshacer con **Marcar como pendiente**.

El enlace **Volver a formularios** conserva filtro y página. Cada fila lleva a la respuesta concreta dentro de la ficha. Las listas están paginadas (40 por página), sin el antiguo límite que ocultaba el resto del historial.

**Cuestionarios del programa** cuenta los modelos activos configurados para enviarse según la semana. No representa respuestas recibidas o pendientes. Los check-ins semanales siguen separados.

## Datos y permisos

- CEO y Head Coach pueden revisar respuestas de cualquier cliente. Nutricionistas, solo de clientes asignados.
- Las escrituras verifican rol, asignación actual y la fecha de envío vista por el profesional.
- Repetir el marcado no sustituye al primer revisor. Una respuesta reenviada por el atleta vuelve a pendiente; una pantalla antigua no puede dar esa nueva versión por revisada.
- Campos aditivos: SatisfactionResponse.reviewedAt, reviewedById (referencia opcional al profesional, SET NULL si se elimina).
- Las respuestas existentes se conservan sin marcar: no se puede inferir quién las leyó antes de incorporar esta función.
- Migración previa al despliegue: scripts/sql/2026-12-09-satisfaction-review.sql. No cambia ni elimina respuestas.

## Comprobaciones

- TypeScript y compilación de producción.
- 28 comprobaciones con esquema PostgreSQL desechable: permisos, contadores, historial, doble marcado concurrente, cambio de asignación, reenvío, fecha obsoleta y paginación.
- Prueba en navegador con datos ficticios: abrir, marcar, bajar contador, historial con autor, deshacer y regreso conservando filtro/página.

Ejecutar pruebas (crea y elimina únicamente su esquema de prueba):

```sh
AL_FALLO_QA_ALLOW_DB_WRITES=I_UNDERSTAND node --env-file=.env.local --env-file=.env scripts/tests/check-satisfaction-review.cjs
```

La opción --serve mantiene el esquema temporal para una prueba manual en http://127.0.0.1:3026, con identidad de desarrollo. Terminar el proceso cierra el servidor y elimina ese esquema. El modo de desarrollo no se usa en producción.
