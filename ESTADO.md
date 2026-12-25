# Divider Studio: estado del proyecto

Etapas 1 a 10 del plan terminadas. El APK y el teléfono están sin probar.

## Archivos
- `www/index.html`, `www/css/main.css`, `www/js/app.js`
- `js/core` (state, renderer, history), `js/storage/database.js`, `js/ui/properties.js`
- `js/tools` (shapes, endpoints, paint, borders, patterns), `js/editor/layers.js`
- `js/generators` (random, panel), `js/library` (templates, library), `js/export/export.js`
- `capacitor.config.json`, `.github/workflows/apk.yml`, `android-res/`
- `debug.keystore`: no borrar ni regenerar; permite instalar actualizaciones encima.

## Funciona (probado en navegador de escritorio)
Formas, extremos, rellenos, segmentos, bordes, patrones, capas y simetría, generadores, deshacer/rehacer, biblioteca y plantillas, exportación PNG/SVG/PDF, copias de seguridad.

## Sin comprobar
Compilación del APK, compartir archivos, botón Atrás, arrastre con el dedo, icono y márgenes en Android.

## Pendiente respecto al documento maestro
- Color: degradado cónico, borde exterior y degradado, opacidad por segmento, RGB/HSL, colores y paletas guardados.
- Formas: líquida, irregular, nube, escalonada, bandera; extremo personalizado; adornos complejos (filigranas, arabescos).
- Editor: zoom y desplazamiento del lienzo, reglas, guías, cuadrícula, curvas Bézier, operaciones booleanas, modos de fusión, copiar/pegar objetos, agrupación completa.
- Biblioteca: etiquetas, historial de versiones, lista de exportados.
- Otros: fondo guardado en el proyecto, patrones que se estiren al cambiar el largo, PDF vectorial, ajustes de unidades y accesibilidad, funciones experimentales.

## Siguiente tarea
Instalar el APK, anotar los fallos en el teléfono y corregirlos antes de añadir funciones.
