# Prueba del mapa de restaurantes

Prueba en iPhone de tres piezas: mapa, alta y ficha, con Google Maps y Places UI Kit.

- Sin instalación ni compilación: es una web estática (`index.html`, `app.js`, `style.css`).
- La clave de Google no está en el código. Se pega en la app y se guarda en el móvil.
- Los restaurantes se guardan solo en el móvil (`localStorage`). La app definitiva necesitará una base de datos compartida.
- Al publicar, sube el número `?v=` de `app.js` y `style.css` en `index.html`. La app lo compara al abrirse y se actualiza sola.
