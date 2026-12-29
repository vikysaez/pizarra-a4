# Pizarra A4

App web para dibujar y escribir en hojas A4, verticales u horizontales, desde la tablet o el móvil. Tiene boli, pincel, rotulador, lápiz, subrayador y goma, texto, fotos, varias hojas y descarga en PDF. Se instala desde el navegador y funciona sin internet.

## Publicarla con GitHub Pages
**Settings > Pages > Deploy from a branch**, rama `main`, carpeta `/ (root)`. Cada cambio en `main` actualiza la app.

## Probarla en el ordenador
No hay nada que compilar: `python3 -m http.server` y abre http://localhost:8000.

## Archivos
- `js/ink.js`: papeles, pinceles y pintado de una hoja. Pantalla, miniatura y PDF usan lo mismo.
- `js/shapes.js`: reconoce líneas y figuras hechas a mano y las vuelve perfectas.
- `js/select.js`: selección a mano alzada, mover y escalar.
- `js/fill.js`: cubo de relleno.
- `js/store.js`: guardado en el propio dispositivo (IndexedDB). Las pizarras nunca salen de él.
- `js/pdf.js`: generador de PDF A4.
- `js/import.js`: abre PDF y Word y los convierte en una imagen por página (librerías en `lib/`).
- `js/app.js`: gestos, texto, fotos, pósits (no salen en el PDF), hojas, capas, deshacer y pantalla de inicio.
- `sw.js`: uso sin internet y actualizaciones. Si añades un archivo, apúntalo en `FILES`.
- `fonts/`: Lexend, Caveat y Lora, con sus licencias.
