# Capturas nativas de Al Fallo Nutrition

Generadas el 3 de diciembre de 2026 desde el ejecutable iOS compilado, versión 1.0 (2), utilizando XCUITest y la cuenta sintética aislada de App Review.

- `native-iphone-6.3/`: iPhone 17 Pro, 1206 × 2622 px.
- `native-iphone-6.9/`: iPhone 17 Pro Max, 1320 × 2868 px.
- Cada carpeta conserva seis PNG originales y un manifiesto con sus hashes. No son capturas de Chrome, ni montajes, ni imágenes redimensionadas.
- Pantallas: Inicio, Mi plan, Plan detalle, Progreso, Comunidad y Recetas.
- En la ficha se propone usar Inicio, Mi plan, Progreso y Comunidad. Plan detalle queda para revisión de calidad (la cabecera muestra los macros acumulados de la semana); Recetas muestra un recurso ilustrativo especial de la cuenta demo.

## Comprobaciones realizadas

El flujo nativo inicia sesión con la cuenta de revisión y abre las seis pantallas sin salir del proceso de la app. Las pruebas pasaron en ambos simuladores. Se inspeccionaron visualmente las imágenes y se comprobaron sus dimensiones. Los datos son ficticios.

No se incluyeron credenciales, contactos privados ni resultados brutos de XCTest en este directorio. La contraseña se introduce mediante el portapapeles del simulador para que XCTest no escriba su contenido en los registros de tecleo.

## Repetir la captura

Con Xcode instalado, un simulador iPhone arrancado y una compilación de la app para simulador:

```bash
python3 scripts/app-review/capture-native.py \
  --udid UUID_DEL_SIMULADOR \
  --app-bundle /ruta/a/Debug-iphonesimulator/App.app \
  --output docs/appstore/native-iphone-6.3
```

La herramienta copia la configuración y las credenciales locales a una carpeta temporal privada, instala la app compilada, ejecuta las pruebas, extrae solo los seis adjuntos esperados y elimina el runner temporal. No crea ni modifica clientes reales. El acceso demo debe haberse preparado previamente con `seed-demo.cjs`.

## Estado verificado en Apple

- Versión 1.0 con compilación 2 asociada y guardada.
- Usuario y contraseña demo, nombre de contacto, teléfono proporcionado por el titular, correo y notas guardados. Se confirmó la persistencia tras recargar.
- La ficha permanece **En preparación para el envío**. No se pulsó **Añadir a revisión**.
- El gestor de medios consultado exige el grupo iPhone con Dynamic Island de pantalla mediana (6,1 / 6,3 pulgadas); el grupo grande es opcional.
- **Carga confirmada el 3 de diciembre de 2026:** cuatro capturas en el grupo mediano (1206 × 2622 px) y cuatro en el grupo grande (1320 × 2868 px), en el orden Inicio, Mi plan, Progreso y Comunidad. Apple muestra «4 de 10» en ambos grupos tras recargar; se comprobaron también las miniaturas. No hay duplicados ni imágenes de clientes reales.
- La interrupción de la subida se resolvió tras habilitar el acceso a URL de archivo de la extensión de Chrome. Se utilizaron los originales ya preparados, sin modificar imágenes.
- El flujo de archivos asociados a la eliminación de cuentas se ha completado con inventario persistente, borrado verificado y revisión de excepciones; ver `docs/ACCOUNT_ERASURE.md`. La decisión de envío público y la evaluación de Apple sobre la experiencia nativa continúan separadas de esta preparación.
