# foodie, prueba del mapa de restaurantes

Prueba en iPhone de cuatro piezas: mapa, Restaurantes (la lista, por tipo de comida), alta y ficha. El mapa es propio (MapLibre, con datos de OpenStreetMap a través de Overture). Google, con Places UI Kit, solo busca el sitio, da su ubicación y muestra su nota.

- Sin instalación ni compilación: es una web estática (`index.html`, `app.js`, `style.css`).
- La clave de Google no está en el código. Se pega en la app y se guarda en el móvil; si se comparte, llega al otro móvil desde Firebase.
- Los restaurantes se guardan en el móvil (`localStorage`). Si `nube/config.js` tiene un proyecto y se ha entrado con un código, eso es solo una copia: los de verdad están en Firebase y los comparten los dos móviles.
- `nube/nube.js` es el transporte y `app.js` decide. Con `NUBE = null` no se descarga Firebase y la app funciona como antes. Al editar se envían solo los campos que cambian. Al entrar por primera vez se suben los que falten y se dejan los anteriores en `restaurantes-prueba-v1-antes`.
- Cada restaurante tiene una sola nota, `nota` (`null`: quitada), y `who` dice quién ha ido. Hasta la versión 41 había una por persona, en `scores`: no se borran, y `scoreOf` usa su media mientras no se cambie la nota. La fecha de la visita (`date`) ya no se pide ni se enseña desde la 43; las guardadas siguen ahí. Las reglas de Firebase exigen que `scores` siga existiendo, aunque sea vacío.
- `nube/reglas.txt` son las reglas de acceso: se pegan en la consola de Firebase. El registro tiene que estar cerrado allí. Los códigos no van en el código ni en ningún archivo.
- `nube/firebase.js` se genera: `npm i firebase@13.5.1 esbuild` y `npx esbuild nube/entrada-sdk.js --bundle --format=esm --minify --target=safari16 --legal-comments=eof --outfile=nube/firebase.js`.
- Google solo permite guardar las coordenadas 30 días. `renewLocations` las pide de nuevo a los 23 y borra las caducadas. Necesita Places API (New) en la clave.
- El mapa y la lista tienen filtros independientes (`filters` en `app.js`): el del mapa, por visita, categoría, tipo de comida y nota mínima; el de la lista, por visita y nota mínima. Los pendientes no tienen nota y pasan siempre el mínimo. Varias opciones de un grupo suman; los grupos se combinan. Se guardan en `sessionStorage`: aguantan una recarga, no cerrar la app.
- Al publicar, sube el número `?v=` de `app.js`, `mapa.js` y `style.css` en `index.html`. La app lo compara al abrirse y se actualiza sola.
- Los datos del mapa están en `mapa/*.json` y se generan con `mapa/generar.py` (instrucciones al principio del archivo). Al cambiarlos, sube `DATOS` en `mapa.js`.
- Datos del mapa: © OpenStreetMap contributors, Overture Maps Foundation, licencia ODbL. El crédito sale al abrir el mapa, se oculta a los cinco segundos o al mover o tocar el mapa, y queda en «Información» (la ⓘ del mapa). La licencia exige las dos cosas: no quitar ninguna.
- `mapa/suelo.webp` es el fondo de Restaurantes: el mismo mapa, sin nombres ni iconos. Si cambian los colores o las calles del mapa, hay que volver a capturarlo (centro -3.698, 40.4285, zoom 14.1, 1100 x 620 a doble resolución).
- Ese mismo fondo se usa en el alta, con otro encuadre (`.streets` en `style.css`): si se vuelve a capturar, comprueba que detrás de la cruz haya calles.
- La letra de Restaurantes es Jost (`letra/`, licencia OFL), servida desde aquí para no depender de Google Fonts. El resto de la app usa la del móvil.
- `ejemplos.js` son restaurantes inventados para probar la lista larga. No se guardan ni salen en el mapa. Al quitar esta función, borrar también `EXAMPLES` y `showExamples` en `app.js`.
- Al publicar, `ejemplos.js` lleva el mismo `?v=`.
- La app se llama foodie. El logo (`logo/foodie.svg`) sale en las tres pestañas, en el mismo sitio (no en la ficha ni en la edición). En el mapa se aparta si hay un restaurante debajo (`drawLogo` en `app.js`). Está trazado a partir de Parisienne (licencia OFL). Al cambiarlo, sube también su `?v=`.
- iOS difumina la franja de la hora y la pinta encima de la página: medido en una captura, hasta 36 px por debajo de `safe-area-inset-top`. En el mapa, nada fijo debe empezar antes.
- `entrada.js` es la animación de entrada: el logo se escribe, la aceituna cae y bota, y el conjunto va a su sitio. Solo sale al abrir la app desde cero (lo recuerda en `sessionStorage`), un toque la salta y con «Reducir movimiento» no aparece. Para que vaya fluida, nada pesado corre mientras se escribe: los datos del mapa se bajan en un worker, y la librería y el mapa esperan a `entrada.escrito` (la recarga por versión nueva, también). Los trazos salen de `logo/trazos.py`; si cambia el logo, hay que rehacerlos. Lleva el mismo `?v=`.
- El icono de la pantalla de inicio es `icono-foodie.png`: la palabra del logo con el trazo engordado y la aceituna un 16 % mayor, para que se lea en pequeño. iOS guarda icono y nombre al añadir la app y no los cambia después; `icon.png` es el anterior y se queda por las apps ya añadidas.
- Cada app añadida a la pantalla de inicio tiene sus propios datos. Para pasarlos, «Guardar una copia» y «Recuperar una copia» en la ⓘ: un archivo `.json` con los restaurantes, sin la clave de Google. Recuperar solo añade los que faltan.
- Diseño acordado: sin fotos ni dibujos de comida en ninguna pantalla. La única excepción es la aceituna del logo.
