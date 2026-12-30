'use strict';

// Mapa propio de Madrid. Los datos están en mapa/ y se generan con mapa/generar.py.
// Si se regeneran, hay que subir DATOS para que el móvil no use los antiguos.
const DATOS = '1';
const LIMITES = [[-3.84, 40.32], [-3.56, 40.53]];
// Grises con un matiz verde muy leve. El color de verdad queda para los iconos.
const C = {
  tierra: '#ebf0ec', parque: '#d9e5d9', cesped: '#e3ebe3', agua: '#cfdfe2', plaza: '#f6f9f6',
  calle: '#f8fbf8', media: '#ffffff', grande: '#ffffff', autovia: '#ffffff', borde: '#d5ddd7',
  barrio: '#48534c', letra: '#7c8880', verde: '#718a74', halo: '#f1f5f2',
};
const LETRA = ['-apple-system', 'system-ui']; // la del móvil

/* ---------- Iconos ---------- */

// La punta está en (20, 46.5) de un dibujo de 40 x 49.
const PIN = 'M20 45C9 32 4 26 4 18a16 16 0 0 1 32 0c0 8-5 14-16 27z';
const PIN_ESTADOS = { pending: 0, one: 20, both: 40 };
const pinSvg = (state) => `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="98" viewBox="0 0 40 49" aria-hidden="true">
  <path d="${PIN}" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>
  <clipPath id="c-${state}"><path d="M0 0h${PIN_ESTADOS[state]}v49H0z"/></clipPath>
  <path d="${PIN}" fill="#0f5c43" clip-path="url(#c-${state})"/>
  <path d="${PIN}" fill="none" stroke="#0f5c43" stroke-width="${state === 'both' ? 2 : 3.2}" stroke-linejoin="round"/></svg>`;

function pinImage(state) {
  return new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error('No se ha podido dibujar un icono.'));
    i.src = 'data:image/svg+xml,' + encodeURIComponent(pinSvg(state));
  });
}

/* ---------- Estilo ---------- */

const porZoom = (...p) => ['interpolate', ['exponential', 1.5], ['zoom'], ...p];
// De lejos solo se ven los parques y lagos grandes; los pequeños salen al acercarse.
const visible = ['>=', ['get', 'a'], ['step', ['zoom'], 4, 12, 1.2, 13.5, .5, 14.5, 0]];

function linea(id, source, k, color, anchos, minzoom = 0) {
  return { id, type: 'line', source, minzoom, filter: ['==', ['get', 'k'], k],
    layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': porZoom(...anchos) } };
}
function nombre(id, filter, minzoom, maxzoom, size, color) {
  return { id, type: 'symbol', source: 'nombres', filter, minzoom, maxzoom,
    layout: { 'text-field': ['get', 'n'], 'text-font': LETRA, 'text-size': size, 'text-max-width': 7, 'text-padding': 4, 'text-line-height': 1.1,
      // Si un icono tapa el nombre, el nombre se aparta.
      'text-variable-anchor': ['center', 'top', 'bottom', 'left', 'right'], 'text-radial-offset': 1, 'text-justify': 'auto' },
    paint: { 'text-color': color, 'text-halo-color': C.halo, 'text-halo-width': 1.6 } };
}
function nombreCalle(id, source, filter, minzoom, size) {
  return { id, type: 'symbol', source, filter, minzoom,
    layout: { 'symbol-placement': 'line', 'text-field': ['get', 'n'], 'text-font': LETRA, 'text-size': size, 'symbol-spacing': 320, 'text-padding': 8 },
    paint: { 'text-color': C.letra, 'text-halo-color': C.halo, 'text-halo-width': 1.8 } };
}

function estilo(datos, sitios) {
  const fuente = (data) => ({ type: 'geojson', data, tolerance: .3 });
  return {
    version: 8,
    sources: { ...Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, fuente(v)])), sitios: fuente(sitios), huecos: fuente({ type: 'FeatureCollection', features: [] }) },
    layers: [
      { id: 'tierra', type: 'background', paint: { 'background-color': C.tierra } },
      { id: 'cesped', type: 'fill', source: 'parques', filter: ['all', ['==', ['get', 'k'], 's'], visible], paint: { 'fill-color': C.cesped } },
      { id: 'parque', type: 'fill', source: 'parques', filter: ['all', ['==', ['get', 'k'], 'p'], visible], paint: { 'fill-color': C.parque } },
      { id: 'rio', type: 'line', source: 'agua', filter: ['==', ['geometry-type'], 'LineString'], paint: { 'line-color': C.agua, 'line-width': porZoom(10, 1, 14, 5) } },
      { id: 'agua', type: 'fill', source: 'agua', filter: ['all', ['==', ['geometry-type'], 'Polygon'], visible], paint: { 'fill-color': C.agua } },
      { id: 'plaza', type: 'fill', source: 'plazas', minzoom: 13.5, paint: { 'fill-color': C.plaza } },
      linea('peatonal', 'callejero', 6, C.calle, [13, .4, 15, 2.1, 18, 12], 13.8),
      linea('calle', 'callejero', 5, C.calle, [12.6, .25, 14, 1.5, 16, 5.1, 18, 17], 12.6),
      // Un filo gris separa las avenidas blancas del fondo casi blanco.
      linea('principal-b', 'calles', 2, C.borde, [10, 1.2, 13, 4.1, 15, 9.9, 18, 35]),
      linea('autovia-b', 'calles', 1, C.borde, [10, 1.7, 13, 4.6, 15, 9.9, 18, 35]),
      linea('media', 'calles', 4, C.media, [11, .25, 13, .95, 15, 4.8, 18, 23], 11),
      linea('secundaria', 'calles', 3, C.media, [10, .35, 13, 1.9, 15, 6.5, 18, 28]),
      linea('principal', 'calles', 2, C.grande, [10, .6, 13, 2.9, 15, 8.3, 18, 33]),
      linea('autovia', 'calles', 1, C.autovia, [10, 1, 13, 3.4, 15, 8.3, 18, 33]),
      nombreCalle('n-calle', 'callejero', ['has', 'n'], 15.1, 11),
      nombreCalle('n-media', 'calles', ['all', ['has', 'n'], ['>=', ['get', 'k'], 3]], 14.8, 11),
      nombreCalle('n-grande', 'calles', ['all', ['has', 'n'], ['<=', ['get', 'k'], 2]], 14, 11.5),
      nombre('n-plaza', ['==', ['get', 'k'], 'z'], 15.8, 24, 11, C.letra),
      nombre('n-parque', ['all', ['==', ['get', 'k'], 'p'], ['>', ['get', 'a'], ['step', ['zoom'], 100, 13, 40, 14.5, 6]]], 12.5, 24, 11, C.verde),
      nombre('n-barrio3', ['==', ['get', 'k'], 3], 14.2, 16, 12, C.barrio),
      nombre('n-barrio2', ['==', ['get', 'k'], 2], 13, 16.5, porZoom(12, 12, 15, 15), C.barrio),
      nombre('n-distrito', ['==', ['get', 'k'], 1], 9, 14, porZoom(10, 11.5, 13, 15), C.barrio),
      { id: 'sitios', type: 'symbol', source: 'sitios', layout: {
        'icon-image': ['get', 'pin'], 'icon-anchor': 'bottom', 'icon-offset': [0, 2.5], 'icon-size': porZoom(11, .44, 13, .6, 15, .84),
        'icon-allow-overlap': true, 'icon-padding': 0, 'symbol-z-order': 'viewport-y' } },
      // Iconos transparentes bajo el logo y la ⓘ: los nombres se apartan de ellos. La
      // última capa se coloca primero.
      { id: 'huecos', type: 'symbol', source: 'huecos', layout: {
        'icon-image': ['get', 'hueco'], 'icon-allow-overlap': true, 'icon-padding': 0 } },
    ],
  };
}

/* ---------- Mapa ---------- */

const ficheros = ['parques', 'agua', 'plazas', 'calles', 'callejero', 'nombres'];
const fichero = (n) => new URL(`mapa/${n}.json?v=${DATOS}`, location.href).href;

// Los datos pesan 9 MB: leerlos aquí congelaba la pantalla. Se bajan en otro hilo mientras
// se ve la entrada, y luego el mapa los coge de la caché y los lee en su propio hilo.
let descarga = null;
function descargarMapa() {
  descarga = new Promise((resolve, reject) => {
    const codigo = `onmessage = ({ data }) => Promise.all(data.map(async ([n, u]) => {
      const r = await fetch(u);
      if (!r.ok) throw new Error(n + ', ' + r.status);
      await r.arrayBuffer();
    })).then(() => postMessage(''), (e) => postMessage(String(e.message || e)));`;
    const url = URL.createObjectURL(new Blob([codigo], { type: 'text/javascript' })), w = new Worker(url);
    const fin = (error) => {
      w.terminate();
      URL.revokeObjectURL(url);
      if (error) reject(new Error(`No se ha podido descargar el mapa (${error}).`)); else resolve();
    };
    w.onmessage = (e) => fin(e.data);
    w.onerror = () => fin('sin hilo');
    w.postMessage(ficheros.map((n) => [n, fichero(n)]));
  });
  descarga.catch(() => {}); // el error sale en crearMapa
}

// La librería pesa 1 MB: index.html solo la baja, y se ejecuta cuando hace falta.
let libreria = null;
const cargarLibreria = () => libreria ||= new Promise((resolve, reject) => {
  const s = document.createElement('script');
  s.src = 'mapa/maplibre-gl.js';
  s.onload = resolve;
  s.onerror = () => { libreria = null; reject(new Error('No se ha podido descargar el mapa (maplibre-gl.js).')); };
  document.head.append(s);
});

const comoCapa = (sitios) => ({ type: 'FeatureCollection', features: sitios.map((s) => ({
  type: 'Feature', properties: { id: s.id, pin: s.state }, geometry: { type: 'Point', coordinates: [s.lng, s.lat] } })) });

const dentro = (l) => l.lng > LIMITES[0][0] && l.lng < LIMITES[1][0] && l.lat > LIMITES[0][1] && l.lat < LIMITES[1][1];

// Un sitio fuera de Madrid no tiene calles debajo, pero se tiene que poder ver.
function limites(sitios) {
  const b = new maplibregl.LngLatBounds(...LIMITES);
  for (const s of sitios) if (!dentro(s)) { b.extend([s.lng - .02, s.lat - .02]); b.extend([s.lng + .02, s.lat + .02]); }
  return b;
}

async function crearMapa(caja, centro, sitios, alTocar) {
  if (!descarga) descargarMapa();
  await Promise.all([descarga, cargarLibreria()]);
  const imagenes = await Promise.all(Object.keys(PIN_ESTADOS).map(async (s) => [s, await pinImage(s)]));
  const m = new maplibregl.Map({
    container: caja, style: estilo(Object.fromEntries(ficheros.map((n) => [n, fichero(n)])), comoCapa(sitios)), center: centro, zoom: 13, minZoom: 9.5, maxZoom: 18, maxBounds: limites(sitios),
    dragRotate: false, pitchWithRotate: false, touchPitch: false, attributionControl: false, fadeDuration: 150,
  });
  m.touchZoomRotate.disableRotation();
  m.keyboard.disableRotation();
  // La licencia exige que se vea al abrir. Luego lo oculta hideCredit(), en app.js.
  m.addControl(new maplibregl.AttributionControl({ compact: false, customAttribution:
    '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>, <a href="https://overturemaps.org" target="_blank" rel="noopener">Overture</a>' }), 'bottom-left');
  for (const [s, i] of imagenes) m.addImage(s, i, { pixelRatio: 2 });
  m.on('click', ({ point: { x, y } }) => {
    // Con varios iconos bajo el dedo gana el que tiene el centro más cerca.
    const lejos = (f) => { const p = m.project(f.geometry.coordinates); return Math.hypot(p.x - x, p.y - 22 - y); };
    const [f] = m.queryRenderedFeatures([[x - 8, y - 8], [x + 8, y + 8]], { layers: ['sitios'] }).sort((a, b) => lejos(a) - lejos(b));
    if (f) alTocar(f.properties.id);
  });
  return m;
}

// Cada caja es el hueco de un elemento fijo de la pantalla: { id, x, y, width, height }.
function apartarNombres(m, cajas) {
  for (const { id, width, height } of cajas) if (!m.hasImage(id)) {
    const w = Math.round(width), h = Math.round(height);
    m.addImage(id, { width: w, height: h, data: new Uint8Array(w * h * 4) });
  }
  m.getSource('huecos').setData({ type: 'FeatureCollection', features: cajas.map((c) => ({
    type: 'Feature', properties: { hueco: c.id }, geometry: { type: 'Point', coordinates: m.unproject([c.x + c.width / 2, c.y + c.height / 2]).toArray() } })) });
}

// Los límites cuentan también los que oculta el filtro: si no, el mapa saltaría al filtrar.
function pintarSitios(m, sitios, todos) {
  m.setMaxBounds(limites(todos));
  m.getSource('sitios').setData(comoCapa(sitios));
}
