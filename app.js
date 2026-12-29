'use strict';

// El número de versión solo se escribe en index.html, en «?v=». Hay que subirlo
// en cada publicación: es lo que permite a la app detectar que hay una nueva.
const VERSION = new URL(document.currentScript.src).searchParams.get('v');

const MADRID = { lat: 40.4300, lng: -3.6950 };
const CATEGORIES = ['Formal', 'Informal', 'Desayunos', 'Copas', 'Picoteo'];
const FOODS = ['Chino', 'Comida rápida', 'Española', 'Hamburguesa', 'Italiano', 'Mediterránea', 'Mexicano', 'Peruana', 'Poke', 'Saludable', 'Sushi'];
const OTHER = 'Otros';
// Nombres de la primera versión de la prueba.
const RENAMED = { Italiana: 'Italiano', Mexicana: 'Mexicano', Hamburguesas: 'Hamburguesa' };
const STORE = 'restaurantes-prueba-v1';
const KEY = 'restaurantes-prueba-clave';
const $ = (id) => document.getElementById(id);

/* ---------- Datos: solo en este móvil ---------- */

let places = [];
try { places = JSON.parse(localStorage.getItem(STORE)) || []; } catch { places = []; }
for (const p of places) p.food = RENAMED[p.food] || p.food;

function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify(places));
    return true;
  } catch (e) {
    report('No se ha podido guardar en el móvil: ' + e.message);
    return false;
  }
}

/* ---------- Resultado de la prueba ---------- */

const checks = {
  map: ['El mapa carga', null],
  google: ['Google conecta', null],
  search: ['Se puede elegir un resultado', null],
  location: ['La ubicación sale sola', null],
  box: ['El recuadro de Google carga', null],
  saved: ['El alta se guarda', null],
};
const errors = [];

// Se conservan al recargar, para poder copiar el resultado al final.
const CHECKS = 'restaurantes-prueba-resultado';
try {
  const stored = JSON.parse(localStorage.getItem(CHECKS)) || {};
  for (const id in checks) if (id !== 'map' && id !== 'google' && id in stored) checks[id][1] = stored[id];
} catch { /* sin resultados previos */ }

function check(id, ok) {
  checks[id][1] = ok;
  try { localStorage.setItem(CHECKS, JSON.stringify(Object.fromEntries(Object.entries(checks).map(([k, v]) => [k, v[1]])))); } catch { /* solo se pierde el resumen */ }
  drawChecks();
}

function report(message) {
  if (errors.length < 30 && !errors.includes(message)) errors.push(message);
  drawChecks();
}

function drawChecks() {
  $('checks').replaceChildren(...Object.values(checks).map(([label, ok]) => {
    const li = document.createElement('li');
    const b = document.createElement('b');
    b.textContent = ok === null ? 'Sin probar' : ok ? 'Funciona' : 'Falla';
    b.className = ok === null ? '' : ok ? 'ok' : 'bad';
    li.append(b, label);
    return li;
  }));
  $('log').textContent = errors.join('\n\n') || 'Ninguno';
}

// Google explica sus fallos (clave, cuota, API sin activar) solo por consola.
const consoleError = console.error;
console.error = (...args) => { report(args.map(String).join(' ')); consoleError(...args); };
addEventListener('error', (e) => report(e.message || 'Error al cargar un archivo'));
addEventListener('unhandledrejection', (e) => report(String(e.reason)));

/* ---------- Paneles ---------- */

let adding = false; // alta empezada, aunque se esté mirando el mapa
// Lo que queda debajo de los paneles: 'map' o 'list'. Se recuerda para que una
// actualización automática no saque de la lista.
const VIEW = 'vista';
let view = 'map';
try { if (sessionStorage.getItem(VIEW) === 'list') view = 'list'; } catch { /* se abre en el mapa */ }
let waiting = null; // versión nueva pendiente de que se cierre el panel
const sheets = ['key-screen', 'edit-sheet', 'card-sheet', 'about-sheet', 'checks-sheet'];
function show(id) {
  for (const s of sheets) $(s).hidden = s !== id;
  if (id) $(id).scrollTop = 0;
  if (id !== 'edit-sheet' && !adding) $('edit-google').replaceChildren();
  if (id !== 'card-sheet') $('c-google').replaceChildren();
  if (!id) drawView();
  drawTabs(id);
  if (!id && !adding && waiting) autoUpdate(waiting);
}
for (const b of document.querySelectorAll('.close')) b.onclick = () => {
  if (!$('edit-sheet').hidden) adding = false;
  show(null);
};

/* ---------- Barra de navegación ---------- */

function drawView() {
  const inList = view === 'list';
  if (inList) drawList();
  $('list').hidden = !inList;
  document.body.classList.toggle('listing', inList);
  // La lista tapa el mapa y sus botones: tampoco deben recibir el foco.
  for (const id of ['map-frame', 'open-checks', 'update', 'legend']) $(id).inert = inList;
}

// Se ve sobre el mapa, la lista y el alta. Las fichas y los demás paneles la tapan.
function drawTabs(id) {
  const inAdd = adding && id === 'edit-sheet';
  $('tabs').hidden = Boolean(id) && !inAdd;
  document.body.classList.toggle('adding', inAdd);
  for (const t of ['tab-map', 'tab-list', 'tab-add']) $(t).removeAttribute('aria-current');
  $(inAdd ? 'tab-add' : 'tab-' + view).setAttribute('aria-current', 'page');
  const half = adding && !inAdd;
  $('tab-add').classList.toggle('half', half);
  $('tab-add').setAttribute('aria-label', half ? 'Añadir, alta a medias' : 'Añadir');
}

function goTab(to) {
  const fromAdd = !$('edit-sheet').hidden;
  if (!fromAdd && view === to) {
    if (to === 'list') $('list-scroll').scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  if (fromAdd) {
    document.activeElement?.blur();
    adding = Boolean(draft || $('f-name').value.trim());
  }
  view = to;
  try { sessionStorage.setItem(VIEW, view); } catch { /* solo se pierde el recuerdo */ }
  show(null);
  if (fromAdd && adding) notice('El alta se queda a medias. Pulsa + para seguir.');
}
$('tab-map').onclick = () => goTab('map');
$('tab-list').onclick = () => goTab('list');
$('tab-add').onclick = () => {
  if (!$('edit-sheet').hidden) return;
  $('notice').hidden = true;
  if (adding) show('edit-sheet'); else openAdd();
};

let noticeTimer;
function notice(text, stay = false) {
  $('notice').textContent = text;
  $('notice').hidden = false;
  clearTimeout(noticeTimer);
  if (!stay) noticeTimer = setTimeout(() => { $('notice').hidden = true; }, 6000);
}

/* ---------- Iconos ---------- */

function pin(state) {
  const box = document.createElement('div');
  // Texto fijo: aquí no entra ningún dato escrito por el usuario.
  box.innerHTML = pinSvg(state);
  return box.firstElementChild;
}

const stateOf = (p) => ['pending', 'one', 'both'][p.who.length];
const stateText = (p) => p.who.length === 2 ? 'Habéis ido los dos' : p.who.length ? `Solo ha ido ${p.who[0]}` : 'Pendiente';

$('legend').append(...[['pending', 'Pendiente'], ['one', 'Uno'], ['both', 'Los dos']].map(([s, t]) => {
  const span = document.createElement('span');
  span.append(pin(s), t);
  return span;
}));
$('legend').insertAdjacentHTML('beforeend', '<svg class="info" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="M10 9.2v4.6M10 6.3h.01"/></svg>');
$('legend').onclick = () => show('about-sheet');
$('about-pins').append(...[['pending', 'Pendiente: aún no habéis ido'], ['one', 'Solo ha ido uno de los dos'], ['both', 'Habéis ido los dos']].map(([s, t]) => {
  const li = document.createElement('li');
  li.append(pin(s), t);
  return li;
}));

/* ---------- Lista ---------- */

const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();
const byText = (a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' });

// La conjunta solo existe con las dos notas. Con una, se dice de quién es.
function scoreOf({ who, scores: { Marc, Claudia } }) {
  if (Marc !== undefined && Claudia !== undefined) return [(Marc + Claudia) / 2, 'Conjunta'];
  if (Marc !== undefined) return [Marc, 'Solo Marc'];
  if (Claudia !== undefined) return [Claudia, 'Solo Claudia'];
  return [undefined, who.length ? 'Sin nota' : 'Pendiente'];
}

function listRow(p) {
  const el = (tag, className, text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
  const [n, label] = scoreOf(p);
  const row = el('button', 'row');
  row.type = 'button';
  row.dataset.id = p.id;
  const text = el('span', 'what');
  text.append(el('b', '', p.name), el('span', '', p.categories.join(', ')));
  const score = el('span', 'score');
  if (n !== undefined) score.append(el('b', '', number(n)));
  score.append(el('span', '', label));
  row.append(pin(stateOf(p)), text, score);
  row.setAttribute('aria-label', [p.name, p.categories.join(', '), stateText(p), n === undefined ? '' : `Nota ${number(n)}, ${label}`].filter(Boolean).join('. '));
  row.onclick = () => openCard(p.id);
  const li = document.createElement('li');
  li.append(row);
  return li;
}

function drawList() {
  // «Otros» deja escribir el tipo a mano: «japonés» y «Japones» son el mismo grupo.
  const groups = new Map();
  for (const p of places) {
    const food = p.food || 'Sin tipo';
    const key = plain(food);
    if (!groups.has(key)) groups.set(key, { food: food[0].toUpperCase() + food.slice(1), items: [] });
    groups.get(key).items.push(p);
  }
  const pending = places.filter((p) => !p.who.length).length;
  $('list-count').textContent = places.length
    ? `${places.length} ${places.length === 1 ? 'restaurante' : 'restaurantes'}, ${pending} ${pending === 1 ? 'pendiente' : 'pendientes'}`
    : 'Todavía no hay restaurantes. Pulsa + para añadir el primero.';
  $('list-groups').replaceChildren(...[...groups.values()].sort((a, b) => byText(a.food, b.food)).map(({ food, items }) => {
    const group = document.createElement('section');
    const title = document.createElement('h2');
    const count = document.createElement('span');
    count.textContent = items.length;
    title.append(food, count);
    const ul = document.createElement('ul');
    ul.append(...items.sort((a, b) => byText(a.name, b.name)).map(listRow));
    group.append(title, ul);
    return group;
  }));
}

/* ---------- Mapa ---------- */

let map = null;

const pins = () => places.map((p) => ({ id: p.id, ...p.location, state: stateOf(p) }));

async function startMap() {
  const broken = (message) => {
    check('map', false);
    report(message);
    notice('El mapa no se ha cargado. Tus restaurantes están guardados. Pulsa ↻ o abre "Prueba" para ver el error.', true);
  };
  const slow = setTimeout(() => broken(`El mapa no se ha dibujado en 20 segundos (alto: ${$('map').offsetHeight} px).`), 20000);
  try {
    map = await crearMapa($('map'), MADRID, pins(), openCard);
    map.on('error', (e) => report('Mapa: ' + (e.error?.message || 'error desconocido')));
    map.once('idle', () => {
      clearTimeout(slow);
      if ($('map').offsetHeight < 100) return broken(`El mapa no tiene altura (${$('map').offsetHeight} px).`);
      if (checks.map[1] === false) $('notice').hidden = true;
      check('map', true);
      setTimeout(hideCredit, 5000);
      for (const e of ['dragstart', 'zoomstart', 'click']) map.on(e, (ev) => { if (ev.originalEvent) hideCredit(); });
      drawPins(); // por si se ha guardado algo mientras cargaba
    });
  } catch (e) {
    clearTimeout(slow);
    broken(e.message);
  }
}

// La licencia deja ocultar el crédito a los cinco segundos o al mover o tocar el
// mapa, si después se puede consultar: está en «Sobre el mapa», en la leyenda.
function hideCredit() { document.body.classList.add('credit-off'); }

function drawPins() {
  if (map?.getSource('sitios')) pintarSitios(map, pins());
}

/* ---------- Google: buscador, ubicación y recuadro ---------- */

let googleReady = false;

function loadGoogle(key) {
  return new Promise((resolve, reject) => {
    window.mapsReady = resolve;
    const s = document.createElement('script');
    s.src = 'https://maps.googleapis.com/maps/api/js?' + new URLSearchParams({
      key, v: 'weekly', loading: 'async', callback: 'mapsReady', language: 'es', region: 'ES',
    });
    s.onerror = () => reject(new Error('No se ha podido conectar con Google. Comprueba la conexión.'));
    document.head.append(s);
  });
}

// Google llama a esta función cuando rechaza la clave.
window.gm_authFailure = () => {
  check('google', false);
  $('key-error').textContent = 'Google ha rechazado esta clave. Revisa que esté completa y vuelve a pegarla.';
  $('key-error').hidden = false;
  show('key-screen');
};

async function startGoogle(key) {
  show(null);
  try {
    await loadGoogle(key);
    await google.maps.importLibrary('places');
    googleReady = true;
    check('google', true);
  } catch (e) {
    check('google', false);
    report(String(e));
    notice(e.message, true);
  }
}

// La búsqueda usa el texto de nuestro campo: así el nombre que se guarda es el
// que se ha escrito, y no un dato de Google.
function searchGoogle(text) {
  const search = document.createElement('gmp-place-search');
  search.setAttribute('selectable', '');
  const request = document.createElement('gmp-place-text-search-request');
  request.setAttribute('max-result-count', '5');
  request.locationBias = { center: MADRID, radius: 30000 };
  request.textQuery = text;
  const item = document.createElement('template');
  item.slot = 'details-item';
  item.content.append(document.createElement('gmp-place-name'), document.createElement('gmp-place-address'));
  search.append(request, item);
  const current = () => search.isConnected;
  search.addEventListener('gmp-select', (e) => { check('search', true); choose(e.place.id); });
  search.addEventListener('gmp-load', () => {
    if (!current()) return;
    $('search-status').textContent = search.places.length
      ? 'Elige el restaurante correcto.'
      : 'Google no encuentra ninguno con ese nombre. Prueba a añadir la calle o el barrio.';
  });
  search.addEventListener('gmp-error', () => {
    if (!current()) return;
    check('search', false);
    report('El buscador de Google ha devuelto un error.');
    $('search-status').textContent = 'La búsqueda de Google ha fallado. Inténtalo de nuevo.';
  });
  $('search-slot').replaceChildren(search);
}

$('search-form').onsubmit = (e) => {
  e.preventDefault();
  const text = $('f-name').value.trim();
  if ($('f-search').hidden || !text) return;
  document.activeElement?.blur();
  $('edit-form').hidden = true;
  $('search-status').textContent = 'Buscando…';
  searchGoogle(text);
};

// Recuadro oficial de Google, sin fotos. Al cargar entrega también la ubicación.
function googleBox(slot, placeId, parts, onLocation) {
  const box = document.createElement('gmp-place-details');
  const request = document.createElement('gmp-place-details-place-request');
  request.setAttribute('place', placeId);
  box.append(request, ...parts.map((t) => document.createElement('gmp-place-' + t)));
  box.addEventListener('gmp-load', () => {
    check('box', true);
    const l = box.place?.location;
    onLocation(l ? { lat: l.lat(), lng: l.lng() } : null);
  });
  box.addEventListener('gmp-error', () => {
    check('box', false);
    report('El recuadro de Google ha devuelto un error.');
    onLocation(null);
  });
  slot.replaceChildren(box);
}

/* ---------- Alta y edición ---------- */

let draft = null;

function chips(slot, options, selected, multiple, onChange) {
  slot.replaceChildren(...options.map((text) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.setAttribute('aria-pressed', selected.includes(text));
    b.onclick = () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      if (!multiple) for (const other of slot.children) other.setAttribute('aria-pressed', false);
      b.setAttribute('aria-pressed', on);
      onChange([...slot.children].filter((c) => c.getAttribute('aria-pressed') === 'true').map((c) => c.textContent));
    };
    return b;
  }));
}

const number = (n) => String(n).replace('.', ',');

for (const id of ['f-marc', 'f-claudia']) {
  $(id).append(new Option('Sin nota', ''));
  for (let n = 10; n >= 0; n -= 0.5) $(id).append(new Option(number(n), n));
}

function today() {
  const d = new Date();
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function fillForm(p) {
  draft = structuredClone(p);
  $('f-link').value = p.link;
  $('f-date').value = p.date || today();
  $('f-marc').value = p.scores.Marc ?? '';
  $('f-claudia').value = p.scores.Claudia ?? '';
  chips($('f-cats'), CATEGORIES, p.categories, true, (v) => { draft.categories = v; });
  const foods = [...new Set([...FOODS, ...places.map((x) => x.food)])].filter(Boolean).sort((a, b) => a.localeCompare(b, 'es'));
  $('f-food-other').hidden = true;
  $('f-food-other').value = '';
  chips($('f-food'), [...foods, OTHER], [p.food], false, ([v]) => {
    draft.food = v || '';
    $('f-food-other').hidden = v !== OTHER;
  });
  const showVisit = () => {
    $('f-visit').hidden = !draft.who.length;
    $('f-marc-box').hidden = !draft.who.includes('Marc');
    $('f-claudia-box').hidden = !draft.who.includes('Claudia');
  };
  chips($('f-who'), ['Marc', 'Claudia'], p.who, true, (v) => { draft.who = v; showVisit(); });
  showVisit();
  $('edit-error').hidden = true;
  $('edit-form').hidden = false;
}

function openAdd() {
  if (!googleReady) return notice('Google todavía no ha conectado. Hace falta para buscar el restaurante.');
  draft = null;
  adding = true;
  show('edit-sheet');
  $('edit-title').textContent = 'Nuevo restaurante';
  $('f-search').hidden = false;
  $('f-name').value = '';
  $('search-status').textContent = '';
  $('search-slot').replaceChildren();
  $('edit-form').hidden = true;
  $('f-name').focus();
}

// Para comparar con la dirección que Google muestra justo encima.
function whereText(location) {
  if (!dentro(location)) return 'Este sitio queda fuera del mapa: el icono saldrá sin calles debajo.';
  const street = calleDe(location);
  return street ? `En el mapa saldrá en ${street}.` : 'Ubicación encontrada, pero sin ninguna calle con nombre cerca.';
}

function choose(placeId) {
  const existing = places.find((p) => p.id === placeId);
  if (existing) {
    adding = false;
    openCard(existing.id);
    return notice('Este restaurante ya lo teníais dado de alta.');
  }
  $('search-slot').replaceChildren();
  $('search-status').textContent = '';
  // Si se vuelve a buscar, se conserva lo que ya estaba marcado.
  if (draft) Object.assign(draft, { id: placeId, location: null });
  else fillForm({ id: placeId, name: '', categories: [], food: '', link: '', who: [], date: '', scores: {}, location: null });
  $('edit-form').hidden = false;
  $('edit-error').hidden = true;
  $('location-status').textContent = 'Buscando la ubicación…';
  const current = draft;
  googleBox($('edit-google'), placeId, ['name', 'address', 'rating'], (location) => {
    if (draft !== current || current.id !== placeId) return;
    current.location = location;
    current.locatedAt = Date.now();
    check('location', Boolean(location));
    $('location-status').textContent = location
      ? whereText(location)
      : 'Google no ha dado la ubicación de este sitio.';
  });
}

function openEdit(p) {
  adding = false;
  show('edit-sheet');
  $('edit-title').textContent = 'Editar';
  $('f-search').hidden = true;
  $('f-name').value = p.name;
  $('search-status').textContent = '';
  $('search-slot').replaceChildren();
  $('location-status').textContent = '';
  fillForm(p);
}

function cleanLink(text) {
  if (!text.trim()) return '';
  try {
    const url = new URL(/^https?:\/\//i.test(text.trim()) ? text.trim() : 'https://' + text.trim());
    return url.hostname.includes('.') ? url.href : null;
  } catch { return null; }
}

$('edit-form').onsubmit = (e) => {
  e.preventDefault();
  const food = draft.food === OTHER ? $('f-food-other').value.trim() : draft.food;
  const link = cleanLink($('f-link').value);
  const name = $('f-name').value.trim();
  const problem = !name ? 'Escribe el nombre.'
    : !draft.categories.length ? 'Elige al menos una categoría.'
    : !food ? 'Elige el tipo de comida.'
    : link === null ? 'El link de reserva no parece una dirección web.'
    : draft.who.length && !$('f-date').value ? 'Pon la fecha de la visita.'
    : !draft.location ? 'Falta la ubicación de Google. Espera un momento o vuelve a buscarlo.' : '';
  $('edit-error').textContent = problem;
  $('edit-error').hidden = !problem;
  if (problem) return;

  const scores = {};
  for (const [who, id] of [['Marc', 'f-marc'], ['Claudia', 'f-claudia']]) {
    if (draft.who.includes(who) && $(id).value !== '') scores[who] = Number($(id).value);
  }
  const p = { ...draft, name, food, link, scores, date: draft.who.length ? $('f-date').value : '' };
  const before = places;
  places = [...places.filter((x) => x.id !== p.id), p];
  if (!save()) {
    places = before;
    check('saved', false);
    $('edit-error').textContent = 'No se ha podido guardar en este móvil.';
    $('edit-error').hidden = false;
    return;
  }
  check('saved', true);
  adding = false;
  drawPins();
  document.activeElement?.blur();
  show(null);
  map?.easeTo({ center: p.location, zoom: Math.max(map.getZoom(), 16) });
  if (view === 'list') [...document.querySelectorAll('.row')].find((r) => r.dataset.id === p.id)?.scrollIntoView({ block: 'center' });
  notice(`${p.name}: guardado. ${view === 'list' ? 'Tócalo' : 'Toca su icono'} para ver la ficha.`);
};

/* ---------- Ficha ---------- */

let openId = null;

function openCard(id) {
  const p = places.find((x) => x.id === id);
  if (!p) return;
  openId = id;
  show('card-sheet');
  $('c-name').textContent = p.name;
  $('c-kind').textContent = `${p.categories.join(', ')} · ${p.food}`;
  $('c-state').textContent = stateText(p) + (p.date ? `, ${p.date.split('-').reverse().join('/')}` : '');
  const { Marc, Claudia } = p.scores;
  const joint = Marc !== undefined && Claudia !== undefined ? (Marc + Claudia) / 2 : undefined;
  $('c-scores').replaceChildren(...[['Marc', Marc], ['Claudia', Claudia], ['Conjunta', joint]].map(([label, n]) => {
    const d = document.createElement('div');
    const b = document.createElement('b');
    b.textContent = n === undefined ? '–' : number(n);
    d.append(b, label);
    return d;
  }));
  $('c-link').hidden = !p.link;
  if (p.link) $('c-link').href = p.link; else $('c-link').removeAttribute('href');
  $('c-delete').textContent = 'Borrar';
  delete $('c-delete').dataset.sure;
  const street = calleDe(p.location);
  $('c-street').textContent = street && `En el mapa: ${street}`;
  if (!googleReady) return;
  // Google solo deja guardar las coordenadas 30 días: se renuevan al abrir la ficha.
  googleBox($('c-google'), p.id, ['address', 'rating', 'price', 'website'], (location) => {
    const stored = places.find((x) => x.id === id);
    if (!location || !stored) return;
    stored.location = location;
    stored.locatedAt = Date.now();
    save();
    drawPins();
  });
}

$('c-edit').onclick = () => openEdit(places.find((p) => p.id === openId));
$('c-delete').onclick = () => {
  const b = $('c-delete');
  if (!b.dataset.sure) {
    b.dataset.sure = '1';
    b.textContent = 'Sí, borrar';
    return;
  }
  places = places.filter((p) => p.id !== openId);
  save();
  drawPins();
  show(null);
  notice('Restaurante borrado.');
};

/* ---------- Arranque ---------- */

$('open-checks').onclick = () => show('checks-sheet');
$('change-key').onclick = () => { $('key-error').hidden = true; show('key-screen'); };
$('copy').onclick = async () => {
  const lines = Object.values(checks).map(([label, ok]) => `${label}: ${ok === null ? 'sin probar' : ok ? 'funciona' : 'falla'}`);
  // La clave no debe salir del móvil aunque Google la repita en un error.
  const key = localStorage.getItem(KEY);
  let text = [`Versión ${VERSION}`, ...lines, `Modo app: ${navigator.standalone ? 'sí' : 'no'}`, navigator.userAgent, ...errors].join('\n');
  if (key) text = text.replaceAll(key, '[clave]');
  try {
    await navigator.clipboard.writeText(text);
    $('copy').textContent = 'Copiado';
  } catch { $('copy').textContent = 'No se ha podido copiar'; }
};
$('key-form').onsubmit = (e) => {
  e.preventDefault();
  const key = $('key-input').value.trim();
  if (!key) return;
  try { localStorage.setItem(KEY, key); } catch (err) { return report(String(err)); }
  // Google Maps solo se puede cargar una vez por página.
  location.reload();
};

/* ---------- Versión nueva ---------- */

const HOME = location.origin + location.pathname;
let lastCheck = 0;

// GitHub Pages deja guardada la página unos minutos en el móvil. Aquí se pide
// siempre a la red. Devuelve null si no se puede comprobar.
async function latestVersion() {
  lastCheck = Date.now();
  try {
    const r = await fetch(`${HOME}?t=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(4000) });
    return r.ok ? (await r.text()).match(/app\.js\?v=(\d+)/)?.[1] ?? null : null;
  } catch { return null; }
}

// Una dirección distinta evita la copia guardada. No toca los datos del móvil.
const goTo = (version) => location.replace(`${HOME}?v=${version}&t=${Date.now()}`);

// Como mucho tres intentos por versión, separados un minuto: si el servidor aún
// sirve la página vieja, la app no entra en un bucle de recargas.
function autoUpdate(latest) {
  if (!latest || latest === VERSION) return false;
  try {
    const last = JSON.parse(sessionStorage.getItem('intento')) || {};
    const tries = last.version === latest ? last.tries : 0;
    if (tries >= 3 || (tries && Date.now() - last.at < 60000)) return false;
    sessionStorage.setItem('intento', JSON.stringify({ version: latest, tries: tries + 1, at: Date.now() }));
  } catch { return false; }
  goTo(latest);
  return true;
}

$('update').onclick = async () => {
  $('update').disabled = true;
  notice('Buscando una versión nueva…');
  const latest = await latestVersion();
  $('update').disabled = false;
  if (!latest) return notice('No se ha podido comprobar. Revisa la conexión.');
  if (latest === VERSION) {
    // Con el mapa roto, el botón sirve también para reintentar.
    if (checks.map[1] === false) return goTo(latest);
    return notice(`Ya tienes la última versión, la ${VERSION}.`);
  }
  goTo(latest);
};

// Con la app a la vista se comprueba cada minuto, y también al volver a ella. Si
// hay un panel abierto o un alta a medias se espera a que se cierre, para no borrar lo escrito.
async function checkForUpdate() {
  if (document.hidden) return;
  const latest = await latestVersion();
  if (!adding && sheets.every((s) => $(s).hidden)) autoUpdate(latest);
  else if (latest && latest !== VERSION) waiting = latest;
}
setInterval(checkForUpdate, 60000);
document.addEventListener('visibilitychange', () => {
  if (Date.now() - lastCheck > 5000) checkForUpdate();
});

async function boot() {
  show(null);
  $('version').textContent = VERSION;
  drawChecks();
  // Antes de cargar Google, para no gastar dos usos de la clave.
  if (autoUpdate(await latestVersion())) return;
  startMap();
  const savedKey = localStorage.getItem(KEY);
  if (savedKey) startGoogle(savedKey); else show('key-screen');
  const before = localStorage.getItem('restaurantes-prueba-version');
  if (before !== VERSION) {
    localStorage.setItem('restaurantes-prueba-version', VERSION);
    notice(`App actualizada a la versión ${VERSION}.`);
  }
}
boot();
