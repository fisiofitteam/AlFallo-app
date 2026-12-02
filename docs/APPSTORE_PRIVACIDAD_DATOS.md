# Declaración de privacidad Apple — Al Fallo Nutrition

**Fecha:** 2 de diciembre de 2026.

**App Store Connect:** `Al Fallo Nutrition`, Apple ID `6842042053`, plataforma iOS. Se ha marcado **«Sí, recopilamos datos de esta app»**; la ficha de privacidad se ha **publicado** desde la cuenta titular, sin enviar la app a revisión pública.

**URL pública de privacidad:** `https://alfallonutrition.vercel.app/politica-de-privacidad`.

**Página de opciones de privacidad:** `https://alfallonutrition.vercel.app/opciones-privacidad` (consulta pública y vías de ejercicio de derechos, con autenticación para gestionar la propia cuenta).

## Categorías declaradas y justificación

Las 13 categorías se han marcado como vinculadas a la identidad del atleta, de acuerdo con su vinculación a la cuenta/ID interno. Se han indicado finalidades de funcionamiento de la aplicación y, cuando corresponde, personalización del servicio. No hemos declarado uso de estos datos para seguimiento publicitario entre aplicaciones o sitios de terceros: es imprescindible mantener esta premisa verificada al incorporar SDKs, analítica, vídeos embebidos o integraciones futuras.

| Tipo de dato de Apple | Base en el proyecto | Finalidades declaradas |
| --- | --- | --- |
| Nombre | `Client.fullName`, fichas, check-ins | Funcionalidad de la app |
| Dirección de correo electrónico | `Client.email`, autenticación | Funcionalidad de la app |
| Número de teléfono | `Client.phone`, contacto del servicio | Funcionalidad de la app |
| Salud | `NutritionProfile.medicalConditions`, alergias, medicación, antropometría, `CheckIn` y registros | Funcionalidad; personalización |
| Forma física | Frecuencia y horarios de entrenamiento, medidas y hábitos | Funcionalidad; personalización |
| Datos sensibles | Restricciones, consideraciones especiales como embarazo, discapacidad cuando se comunique, y datos clínicos en formularios | Funcionalidad; personalización |
| Fotos o vídeos | Imagen del perfil y de Comunidad | Funcionalidad |
| Atención al cliente | Denuncias y consultas sobre el uso de Comunidad, solicitudes de cuenta/privacidad | Funcionalidad |
| Otro contenido del usuario | Publicaciones, comentarios, formularios, notas, respuestas y check-ins | Funcionalidad |
| ID de usuario | `Client.id`, relaciones y sesiones | Funcionalidad |
| Interacción con el producto | Último plan abierto, progreso de lecciones, última entrada en Comunidad | Funcionalidad; personalización |
| Otros datos de diagnóstico | Registros técnicos del servidor y resolución de incidencias | Funcionalidad |
| Otros tipos de datos | DNI/NIE del contrato (`Client.contractDNI`) y otros datos de onboarding no clasificados en categorías anteriores | Funcionalidad |

**No se ha marcado:** pagos por tarjeta, tarjeta de crédito, contactos del móvil, localización precisa, localización aproximada ni identificador publicitario del dispositivo, porque no existe evidencia de recopilación de estos datos desde las funciones de atleta analizadas. Las ventas comerciales del CRM no equivalen automáticamente a recopilar información de pago de la app iOS.

## Advertencias antes de App Review

1. La ficha de privacidad se ha publicado a nivel de datos, pero **la aplicación no ha sido enviada ni aprobada para distribución pública**.
2. La declaración debe revisarse tras cualquier cambio de SDKs, medición, reproductores de YouTube o proveedores: la ausencia de tracking cruzado no se puede suponer si se incorporan funciones de publicidad o análisis de terceros.
3. La aplicación maneja datos de salud: verificar bases legales, consentimiento explícito, permisos y obligaciones de confidencialidad conforme a RGPD.
4. La eliminación de cuentas requiere confirmar el proceso completo, incluidos ficheros en Vercel Blob, registros contractuales conservados y comunicación al usuario.
5. Quedan independientes los requisitos de capturas, contenido de la ficha pública, clasificación por edades, categoría, cuenta demo, y posible revisión Apple 4.2 (wrapper de web remota).
6. La web corporativa externa `alfallonutrition.com` sigue sin sincronizar con el aviso legal de la app. Para Apple y los enlaces dentro de esta aplicación, se usa el dominio `alfallonutrition.vercel.app`.

Referencia oficial: https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy
