'use strict';

// Mapa propio de Madrid. Los datos están en mapa/ y se generan con mapa/generar.py.
// Si se regeneran, hay que subir DATOS para que el móvil no use los antiguos.
const DATOS = '1';
const LIMITES = [[-3.84, 40.32], [-3.56, 40.53]];
const C = {
  tierra: '#dfead3', parque: '#b3d198', cesped: '#cbdfb6', agua: '#97cbc6', plaza: '#f0f5e6',
  calle: '#f4f8ec', media: '#fbfdf5', grande: '#ffffff', autovia: '#fffbe9', borde: '#c3d3b3',
  barrio: '#2c5c42', letra: '#4a6a55', verde: '#3d7040', halo: '#eaf2df',
};

/* ---------- Iconos ---------- */

// La punta está en (20, 46.5) de un dibujo de 40 x 49.
const PIN = 'M20 45C9 32 4 26 4 18a16 16 0 0 1 32 0c0 8-5 14-16 27z';
const PIN_ESTADOS = { pending: 0, one: 20, both: 40 };
const pinSvg = (state) => `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="98" viewBox="0 0 40 49" aria-hidden="true">
  <path d="${PIN}" fill="#fff" stroke="#fff" stroke-width="7" stroke-linejoin="round"/>
  <clipPath id="c-${state}"><path d="M0 0h${PIN_ESTADOS[state]}v49H0z"/></clipPath>
  <path d="${PIN}" fill="#0b5d3b" clip-path="url(#c-${state})"/>
  <path d="${PIN}" fill="none" stroke="#0a4a30" stroke-width="${state === 'both' ? 3 : 4.4}" stroke-linejoin="round"/></svg>`;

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
    layout: { 'text-field': ['get', 'n'], 'text-font': ['Figtree'], 'text-size': size, 'text-max-width': 7, 'text-padding': 4, 'text-line-height': 1.1,
      // Si un icono tapa el nombre, el nombre se aparta.
      'text-variable-anchor': ['center', 'top', 'bottom', 'left', 'right'], 'text-radial-offset': 1, 'text-justify': 'auto' },
    paint: { 'text-color': color, 'text-halo-color': C.halo, 'text-halo-width': 1.6 } };
}
function nombreCalle(id, source, filter, minzoom, size) {
  return { id, type: 'symbol', source, filter, minzoom,
    layout: { 'symbol-placement': 'line', 'text-field': ['get', 'n'], 'text-font': ['Figtree'], 'text-size': size, 'symbol-spacing': 320, 'text-padding': 8 },
    paint: { 'text-color': C.letra, 'text-halo-color': C.halo, 'text-halo-width': 1.8 } };
}

function estilo(datos, sitios) {
  const fuente = (data) => ({ type: 'geojson', data, tolerance: .3 });
  return {
    version: 8,
    sources: { ...Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, fuente(v)])), sitios: fuente(sitios) },
    layers: [
      { id: 'tierra', type: 'background', paint: { 'background-color': C.tierra } },
      { id: 'cesped', type: 'fill', source: 'parques', filter: ['all', ['==', ['get', 'k'], 's'], visible], paint: { 'fill-color': C.cesped } },
      { id: 'parque', type: 'fill', source: 'parques', filter: ['all', ['==', ['get', 'k'], 'p'], visible], paint: { 'fill-color': C.parque } },
      { id: 'rio', type: 'line', source: 'agua', filter: ['==', ['geometry-type'], 'LineString'], paint: { 'line-color': C.agua, 'line-width': porZoom(10, 1, 14, 5) } },
      { id: 'agua', type: 'fill', source: 'agua', filter: ['all', ['==', ['geometry-type'], 'Polygon'], visible], paint: { 'fill-color': C.agua } },
      { id: 'plaza', type: 'fill', source: 'plazas', minzoom: 13.5, paint: { 'fill-color': C.plaza } },
      linea('peatonal', 'callejero', 6, C.calle, [13, .5, 15, 2.5, 18, 14], 13),
      linea('calle', 'callejero', 5, C.calle, [12, .35, 14, 1.8, 16, 6, 18, 20], 12),
      linea('media-b', 'calles', 4, C.borde, [12, 0, 13, 1.5, 15, 7, 18, 30], 12),
      linea('secundaria-b', 'calles', 3, C.borde, [11, 0, 13, 3.4, 15, 9.5, 18, 36], 11),
      linea('principal-b', 'calles', 2, C.borde, [10, .8, 13, 5, 15, 12, 18, 42]),
      linea('autovia-b', 'calles', 1, C.borde, [10, 1.8, 13, 5.5, 15, 12, 18, 42]),
      linea('media', 'calles', 4, C.media, [11, .3, 13, 1.1, 15, 5.6, 18, 27], 11),
      linea('secundaria', 'calles', 3, C.media, [10, .4, 13, 2.2, 15, 7.6, 18, 33]),
      linea('principal', 'calles', 2, C.grande, [10, .7, 13, 3.4, 15, 9.8, 18, 39]),
      linea('autovia', 'calles', 1, C.autovia, [10, 1.2, 13, 4, 15, 9.8, 18, 39]),
      nombreCalle('n-calle', 'callejero', ['has', 'n'], 15, 11.5),
      nombreCalle('n-media', 'calles', ['all', ['has', 'n'], ['>=', ['get', 'k'], 3]], 14.2, 12),
      nombreCalle('n-grande', 'calles', ['all', ['has', 'n'], ['<=', ['get', 'k'], 2]], 13.2, 12.5),
      nombre('n-plaza', ['==', ['get', 'k'], 'z'], 15.3, 24, 11.5, C.letra),
      nombre('n-parque', ['all', ['==', ['get', 'k'], 'p'], ['>', ['get', 'a'], ['step', ['zoom'], 100, 12.5, 40, 14, 6]]], 11.5, 24, 12, C.verde),
      nombre('n-barrio3', ['==', ['get', 'k'], 3], 13.2, 16, 13, C.barrio),
      nombre('n-barrio2', ['==', ['get', 'k'], 2], 12.4, 16.5, porZoom(12, 13, 15, 17), C.barrio),
      nombre('n-distrito', ['==', ['get', 'k'], 1], 9, 13.4, porZoom(10, 12, 13, 18), C.barrio),
      { id: 'sitios', type: 'symbol', source: 'sitios', layout: {
        'icon-image': ['get', 'pin'], 'icon-anchor': 'bottom', 'icon-offset': [0, 2.5], 'icon-size': porZoom(11, .5, 13, .68, 15, 1),
        'icon-allow-overlap': true, 'icon-padding': 0, 'symbol-z-order': 'viewport-y' } },
    ],
  };
}

/* ---------- Mapa ---------- */

let datosMapa = null;

async function cargarDatos() {
  const capas = ['parques', 'agua', 'plazas', 'calles', 'callejero', 'nombres'];
  const [pares] = await Promise.all([
    Promise.all(capas.map(async (n) => {
      const r = await fetch(`mapa/${n}.json?v=${DATOS}`);
      if (!r.ok) throw new Error(`No se ha podido descargar el mapa (${n}, ${r.status}).`);
      return [n, await r.json()];
    })),
    document.fonts.load('16px Figtree').catch(() => {}), // sin ella se usa la letra del móvil
  ]);
  datosMapa = Object.fromEntries(pares);
}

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
  await cargarDatos();
  const imagenes = await Promise.all(Object.keys(PIN_ESTADOS).map(async (s) => [s, await pinImage(s)]));
  const m = new maplibregl.Map({
    container: caja, style: estilo(datosMapa, comoCapa(sitios)), center: centro, zoom: 12.7, minZoom: 9.5, maxZoom: 18, maxBounds: limites(sitios),
    dragRotate: false, pitchWithRotate: false, touchPitch: false, attributionControl: false, fadeDuration: 150,
  });
  m.touchZoomRotate.disableRotation();
  m.keyboard.disableRotation();
  // La licencia de los datos exige que este texto se vea.
  m.addControl(new maplibregl.AttributionControl({ compact: false, customAttribution:
    '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>, <a href="https://overturemaps.org" target="_blank" rel="noopener">Overture</a>' }), 'bottom-left');
  for (const [s, i] of imagenes) m.addImage(s, i, { pixelRatio: 2 });
  m.on('click', ({ point: { x, y } }) => {
    // Con varios iconos bajo el dedo gana el que tiene el centro más cerca.
    const lejos = (f) => { const p = m.project(f.geometry.coordinates); return Math.hypot(p.x - x, p.y - 26 - y); };
    const [f] = m.queryRenderedFeatures([[x - 8, y - 8], [x + 8, y + 8]], { layers: ['sitios'] }).sort((a, b) => lejos(a) - lejos(b));
    if (f) alTocar(f.properties.id);
  });
  return m;
}

function pintarSitios(m, sitios) {
  m.setMaxBounds(limites(sitios));
  m.getSource('sitios').setData(comoCapa(sitios));
}

/* ---------- En qué calle cae un punto ---------- */

function distancia(px, py, a, b, kx, ky) {
  const ax = (a[0] - px) * kx, ay = (a[1] - py) * ky, dx = (b[0] - a[0]) * kx, dy = (b[1] - a[1]) * ky;
  const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(ax + t * dx, ay + t * dy);
}

// Se calcula con las mismas líneas que se dibujan. En una esquina da las dos calles.
function calleDe({ lat, lng }) {
  if (!datosMapa || !dentro({ lat, lng })) return '';
  const ky = 110950, kx = 111320 * Math.cos(lat * Math.PI / 180);
  const cerca = new Map();
  for (const capa of ['calles', 'callejero']) for (const f of datosMapa[capa].features) {
    const n = f.properties.n;
    if (!n) continue;
    const lineas = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const l of lineas) for (let i = 1; i < l.length; i++) {
      const d = distancia(lng, lat, l[i - 1], l[i], kx, ky);
      if (d < 60 && d < (cerca.get(n) ?? Infinity)) cerca.set(n, d);
    }
  }
  const [a, b] = [...cerca].sort((x, y) => x[1] - y[1]);
  if (!a) return '';
  return b && b[1] - a[1] < 10 ? `${a[0]}, junto a ${b[0]}` : a[0];
}
