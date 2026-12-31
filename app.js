'use strict';

// El número de versión solo se escribe en index.html, en «?v=». Hay que subirlo
// en cada publicación: es lo que permite a la app detectar que hay una nueva.
const VERSION = new URL(document.currentScript.src).searchParams.get('v');

const MADRID = { lat: 40.4300, lng: -3.6950 };
const CATEGORIES = ['Formal', 'Informal', 'Desayunos', 'Copas', 'Picoteo'];
// Ojo: la categoría guardada como «Picoteo» es Aperitivo (antes, Tapeo). No tiene que ver
// con el tipo de comida Picoteo, que va en `food`.
const SHOWN = { Picoteo: 'Aperitivo' };
const shown = (category) => SHOWN[category] || category;
const FOODS = ['Chino', 'Comida rápida', 'Española', 'Hamburguesa', 'Italiano', 'Mediterránea', 'Mexicano', 'Peruana', 'Picoteo', 'Poke', 'Saludable', 'Sushi'];
// Con solo estas no se pide el tipo de comida: la categoría hace de tipo.
const NO_FOOD_NEEDED = ['Desayunos', 'Copas'];
const OTHER = 'Otros';
// Nombres de la primera versión de la prueba.
const RENAMED = { Italiana: 'Italiano', Mexicana: 'Mexicano', Hamburguesas: 'Hamburguesa' };
// Solo en la versión 60 Picoteo fue una categoría, guardada como «De picoteo». Al leer se
// quita: el sitio conserva lo demás y, si no tenía otra, sale en «Sin categoría».
function dropRetired(p) {
  if (p.categories?.includes('De picoteo')) p.categories = p.categories.filter((c) => c !== 'De picoteo');
  return p;
}
const STORE = 'restaurantes-prueba-v1';
const KEY = 'restaurantes-prueba-clave';
const $ = (id) => document.getElementById(id);

/* ---------- Datos: los de este móvil, o copia de los compartidos ---------- */

let places = [];
try { places = JSON.parse(localStorage.getItem(STORE)) || []; } catch { places = []; }
for (const p of places) dropRetired(p).food = RENAMED[p.food] || p.food;

function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify(places));
    return true;
  } catch (e) {
    report('No se ha podido guardar en el móvil: ' + e.message);
    return false;
  }
}

// Quién usa este móvil, si ya comparte. Entonces `places` es una copia de lo que
// hay en la nube, y cada cambio va también allí.
const LINKED = 'foodie-compartida';
const linked = () => Boolean(NUBE && localStorage.getItem(LINKED));
const other = () => (localStorage.getItem(LINKED) === 'Claudia' ? 'Marc' : 'Claudia');
let cloudReady = false;

// Guardar solo en el móvil cuando se comparte sería perderlo: lo taparía lo de la nube.
const waitCloud = () => (linked() && !cloudReady ? 'Aún no se ha conectado con los restaurantes compartidos. Espera un momento y vuelve a intentarlo.' : '');

// Sin conexión no contesta hasta que vuelve: por eso no se espera.
function toCloud(send) {
  if (!linked()) return;
  send().catch((e) => {
    report('Compartidos: ' + (e.code || e.message));
    notice(e.code === 'not-found' ? `${other()} había borrado este restaurante.` : 'Ese cambio no se ha podido compartir. Vuelve a intentarlo.');
  });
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
  $('log').textContent = errors.join('\n\n') || 'Sin mensajes de error';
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
const sheets = ['enter-sheet', 'key-screen', 'edit-sheet', 'card-sheet', 'info-sheet'];
function show(id) {
  for (const s of sheets) $(s).hidden = s !== id;
  toggleFilter(false);
  if (id) $(id).scrollTop = 0;
  if (id !== 'edit-sheet' && !adding) $('edit-google').replaceChildren();
  if (id !== 'card-sheet') $('c-google').replaceChildren();
  if (!id) drawView();
  drawTabs(id);
  if (!id && !adding && waiting) autoUpdate(waiting);
}
for (const b of document.querySelectorAll('.close')) b.onclick = () => show(null);

// Un alta empezada no se pierde de un toque: el primero pregunta, el segundo descarta.
const askDiscard = $('edit-close').firstElementChild;
function setAsking(on) {
  askDiscard.hidden = !on;
  $('edit-close').setAttribute('aria-label', on ? 'Descartar el alta' : 'Cerrar');
}
$('edit-close').onclick = () => {
  if (adding && askDiscard.hidden && (draft || $('f-name').value.trim())) return setAsking(true);
  setAsking(false);
  adding = false;
  show(null);
};
document.addEventListener('pointerdown', (e) => { if (!$('edit-close').contains(e.target)) setAsking(false); });

/* ---------- Barra de navegación ---------- */

function drawView() {
  const inList = view === 'list';
  $('list').hidden = !inList;
  if (inList) drawList(); // con la lista a la vista: necesita medir los nombres
  document.body.classList.toggle('listing', inList);
  // La lista tapa el mapa y su botón: tampoco deben recibir el foco.
  for (const id of ['map-frame', 'open-info']) $(id).inert = inList;
}

// Se ve sobre el mapa, la lista y el alta. Las fichas y los demás paneles la tapan.
function drawTabs(id) {
  const inAdd = adding && id === 'edit-sheet';
  $('tabs').hidden = Boolean(id) && !inAdd;
  $('open-filter').hidden = Boolean(id);
  drawFilter();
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
    if (to === 'list') pageTop();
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

$('info-pins').append(...[['pending', 'Pendiente: aún no habéis ido'], ['one', 'Solo ha ido uno de los dos'], ['both', 'Habéis ido los dos']].map(([s, t]) => {
  const li = document.createElement('li');
  li.append(pin(s), t);
  return li;
}));

/* ---------- Filtros ---------- */

// El mapa y la lista tienen cada uno el suyo y no se afectan. Dentro de un grupo basta
// con cumplir una de las opciones; entre grupos, hay que cumplirlos todos. Un grupo
// vacío no filtra. Se recuerdan al recargar, pero no al cerrar la app: un filtro
// olvidado parecería una pérdida de restaurantes.
const FILTERS = 'filtros';
const filters = { map: { state: [], category: [], food: [], nota: [] }, list: { state: [], nota: [] } };
try {
  const stored = JSON.parse(sessionStorage.getItem(FILTERS)) || {};
  for (const w in filters) for (const g in filters[w]) if (Array.isArray(stored[w]?.[g])) filters[w][g] = stored[w][g];
  filters.map.category = filters.map.category.filter((c) => CATEGORIES.includes(c));
} catch { /* sin filtros */ }

const STATES = { both: 'Hemos ido los dos', one: 'Solo ha ido uno', pending: 'Pendiente' };
const valuesOf = {
  state: (p) => [stateOf(p)],
  category: (p) => p.categories || [],
  food: (p) => foodsOf(p).map(plain),
};
// Con una nota puesta solo pasan los que la tienen y llegan: los pendientes, nunca.
const passes = (p, where) => Object.entries(filters[where]).every(([g, chosen]) => !chosen.length || (g === 'nota' ? scoreOf(p) >= Number(chosen[0]) : valuesOf[g](p).some((v) => chosen.includes(v))));
const filtering = (where) => Object.values(filters[where]).some((chosen) => chosen.length);
// Sin ubicación no hay icono: esos no cuentan en el mapa.
const filterable = (where) => (where === 'map' ? places.filter((p) => p.location) : listed());

// Solo los tipos que tengáis: clave sin tildes -> nombre.
function foodOptions() {
  const foods = new Map();
  for (const f of places.flatMap(foodsOf)) if (!foods.has(plain(f))) foods.set(plain(f), f[0].toUpperCase() + f.slice(1));
  return Object.fromEntries([...foods].sort((a, b) => byFood(a[1], b[1])));
}

// El botón, junto a la barra, y el panel sirven a la pestaña que se está viendo.
function changeFilter(group, values) {
  filters[view][group] = values;
  try { sessionStorage.setItem(FILTERS, JSON.stringify(filters)); } catch { /* se pierde al recargar */ }
  if (view === 'map') drawPins(); else drawList();
}

// Pedir nota solo a los pendientes no puede dar nada: se dice por qué.
const NO_RATED = 'Los pendientes no tienen ñams';
const unrated = (where) => filters[where].nota.length > 0 && filters[where].state.join() === 'pending';

function drawFilter() {
  const all = filterable(view), n = all.filter((p) => passes(p, view)).length, on = filtering(view);
  const b = $('open-filter');
  if (on) b.replaceChildren(el('b', '', String(n)), el('span', '', `de ${all.length}`));
  else b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 7h15M7.5 12h9M10.5 17h3"/></svg>';
  b.setAttribute('aria-label', on ? `Filtro: ${n} de ${all.length}` : 'Filtrar');
  $('filter-clear').disabled = !on;
  for (const box of $('filter').querySelectorAll('[data-group]')) {
    const chosen = filters[view][box.dataset.group] || [];
    box.classList.toggle('some', chosen.length > 0);
    for (const o of box.children) o.setAttribute('aria-pressed', chosen.includes(o.dataset.key));
  }
  // La escala: en verde, las notas que pasan. A cero no filtra.
  const min = Number(filters[view].nota[0] || 0);
  $('filter-nota').textContent = unrated(view) ? NO_RATED : 'Ñams mínimos';
  $('filter-min').value = min;
  $('filter-min').setAttribute('aria-valuetext', min ? `${number(min)} ñams o más` : 'Cualquiera');
  $('filter-value').textContent = min ? number(min) : '';
  [...$('filter-ticks').children].forEach((t, i) => { t.className = !min || i / 2 < min ? '' : i / 2 === min ? 'on at' : 'on'; });
}

// Se crea al abrir, no al marcar: así la raya de cada palabra se ve crecer.
function buildFilter() {
  const fill = (group, options, inside) => {
    const box = $('by-' + group);
    box.parentElement.hidden = !(group in filters[view]);
    box.replaceChildren(...Object.entries(options).map(([key, name]) => {
      const b = button(() => {
        const chosen = filters[view][group];
        changeFilter(group, chosen.includes(key) ? chosen.filter((k) => k !== key) : [...chosen, key]);
        showFiltered();
      }, '', inside(key, name));
      b.dataset.key = key;
      b.setAttribute('aria-label', name);
      return b;
    }));
  };
  const word = (key, name) => el('span', '', name);
  fill('state', STATES, (key) => el('span', '', pin(key)));
  fill('category', Object.fromEntries(CATEGORIES.map((c) => [c, shown(c)])), word);
  fill('food', foodOptions(), word);
  drawFilter();
}

function toggleFilter(open) {
  if (open) { $('notice').hidden = true; buildFilter(); }
  $('filter').inert = !open;
  $('open-filter').setAttribute('aria-expanded', open);
}
$('open-filter').onclick = () => toggleFilter($('filter').inert);
$('filter-clear').onclick = () => { for (const g in filters[view]) changeFilter(g, []); };
// Tocar la lista con el panel abierto solo lo cierra. En el mapa, lo hace startMap.
$('list').addEventListener('click', (e) => {
  if ($('filter').inert) return;
  e.stopPropagation();
  e.preventDefault();
  toggleFilter(false);
}, true);
addEventListener('keydown', (e) => { if (e.key === 'Escape') toggleFilter(false); });

// La escala de la nota se arrastra desde cualquier punto. El control de debajo es
// para el teclado y VoiceOver: el de iOS solo responde si se toca justo en su bola.
$('filter-ticks').append(...Array.from({ length: 21 }, () => document.createElement('i')));
const setMin = (n) => { if (n !== Number(filters[view].nota[0] || 0)) changeFilter('nota', n ? [String(n)] : []); };
$('filter-min').oninput = () => { setMin(Number($('filter-min').value)); showFiltered(); };
const minAt = (e) => {
  const r = $('filter-ticks').getBoundingClientRect();
  setMin(Math.max(0, Math.min(20, Math.round((e.clientX - r.left) / r.width * 20))) / 2);
};
$('filter-scale').onpointerdown = (e) => { $('filter-scale').setPointerCapture(e.pointerId); minAt(e); };
$('filter-scale').onpointermove = (e) => { if ($('filter-scale').hasPointerCapture(e.pointerId)) minAt(e); };
$('filter-scale').onpointerup = showFiltered;

// Si nada de lo que cumple el filtro cae en el trozo libre del mapa, el mapa va hasta allí.
function showFiltered() {
  const found = pins();
  if (view !== 'map' || !map || !filtering('map') || !found.length) return;
  const low = $('filter').getBoundingClientRect().top;
  if (found.some((p) => { const { x, y } = map.project([p.lng, p.lat]); return x > 10 && x < innerWidth - 10 && y > 90 && y < low; })) return;
  const b = new maplibregl.LngLatBounds();
  for (const p of found) b.extend([p.lng, p.lat]);
  map.fitBounds(b, { padding: { top: 120, bottom: innerHeight - low + 24, left: 40, right: 40 }, maxZoom: 15 });
}

/* ---------- Lista ---------- */

const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();
const byText = (a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' });

// Una sola nota por restaurante, `nota`, haya ido uno o los dos (eso lo dice `who`).
// Hasta la versión 41 cada uno ponía la suya, en `scores`. Esas no se borran: mientras
// no se cambie la nota, vale su media, o la única que haya. `nota: null` es quitarla.
function scoreOf({ who, nota, scores }) {
  if (!who.length) return undefined;
  if (nota !== undefined) return nota ?? undefined;
  const old = Object.values(scores || {});
  return old.length ? old.reduce((a, b) => a + b) / old.length : undefined;
}

const el = (tag, className, ...content) => {
  const e = document.createElement(tag);
  if (className) e.className = className;
  e.append(...content);
  return e;
};
const button = (onclick, className, ...content) => Object.assign(el('button', className, ...content), { type: 'button', onclick });

function listRow(p) {
  const n = scoreOf(p);
  const label = n !== undefined ? '' : p.who.length ? 'Sin ñams' : 'Pendiente';
  const score = el('span', 'score');
  if (n !== undefined) score.append(el('b', '', number(n)));
  if (label) score.append(el('span', '', label));
  // La raya de debajo mide la nota, de 0 a 10. Sin nota, queda vacía.
  const rule = el('span', 'rule', el('i'));
  rule.firstChild.style.width = `${(n || 0) * 10}%`;
  const row = button(() => (p.example ? notice(`${p.name} es de prueba: no tiene ficha. Al final de la lista puedes quitar todos los de prueba.`) : openCard(p.id)), 'row', el('span', 'what', el('b', '', p.name), ...(p.example ? [' ', el('i', '', 'Prueba')] : [])), score, rule);
  row.dataset.id = p.id;
  row.setAttribute('aria-label', [p.name, p.example ? 'De prueba' : '', p.categories.map(shown).join(', '), stateText(p), n === undefined ? '' : `Ñams: ${number(n)}`].filter(Boolean).join('. '));
  return el('li', '', row);
}

// Apartados de una página, en el orden del alta. Quien tiene varias categorías
// sale en cada una de las suyas.
function byCategory(items) {
  const known = (p) => p.categories.some((c) => CATEGORIES.includes(c));
  return [...CATEGORIES.map((c) => [c, items.filter((p) => p.categories.includes(c))]), ['Sin categoría', items.filter((p) => !known(p))]]
    .filter(([, places]) => places.length);
}

// Los de prueba nunca entran en `places`: ni se guardan ni salen en el mapa.
const EXAMPLES = 'restaurantes-prueba-ejemplos';
let examples = true;
try { examples = localStorage.getItem(EXAMPLES) !== 'no'; } catch { /* se ven */ }
const listed = () => (examples ? [...places, ...EJEMPLOS] : places);

function showExamples(on) {
  examples = on;
  try { localStorage.setItem(EXAMPLES, on ? 'si' : 'no'); } catch { /* vuelven al abrir */ }
  $('examples').textContent = on ? 'Quitar restaurantes de prueba' : 'Poner restaurantes de prueba';
}
$('examples').onclick = () => {
  showExamples(!examples);
  show(null);
  notice(examples ? 'Restaurantes de prueba puestos.' : 'Restaurantes de prueba quitados. Los tuyos siguen igual.');
};
showExamples(examples);

// «Otros» deja escribir el tipo a mano: «japonés» y «Japones» son el mismo.
const NO_FOOD = 'Sin tipo';
const onlyDrinks = (categories) => categories.length > 0 && categories.every((c) => NO_FOOD_NEEDED.includes(c));
// Un desayuno o unas copas tienen por tipo su categoría, aunque quede otro guardado de
// antes; si son las dos, los dos. «Sin tipo» es solo para fichas antiguas incompletas.
function foodsOf({ food, categories = [] }) {
  const own = NO_FOOD_NEEDED.filter((c) => categories.includes(c));
  if (food && food !== NO_FOOD && !onlyDrinks(categories)) return [food];
  return own.length ? own : [NO_FOOD];
}
// Alfabético, con los que no tienen tipo al final.
const byFood = (a, b) => (a === NO_FOOD) - (b === NO_FOOD) || byText(a, b);
function groupByFood() {
  const groups = new Map();
  for (const p of listed().filter((x) => passes(x, 'list'))) {
    for (const food of foodsOf(p)) {
      const key = plain(food);
      if (!groups.has(key)) groups.set(key, { key, food: food[0].toUpperCase() + food.slice(1), items: [] });
      groups.get(key).items.push(p);
    }
  }
  for (const g of groups.values()) g.items.sort((a, b) => byText(a.name, b.name));
  return [...groups.values()].sort((a, b) => byFood(a.food, b.food));
}

// Una página por tipo de comida. `list` guarda lo que hace falta para moverlas.
const FOOD = 'vista-tipo';
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const list = { groups: [], pages: [], rows: [], names: [], left: [], width: 0, now: -1, frame: 0 };
let food = '';
try { food = sessionStorage.getItem(FOOD) || ''; } catch { /* se abre en el primero */ }

function drawList() {
  drawFilter();
  const scrolled = new Map(list.groups.map((g, i) => [g.key, list.pages[i].scrollTop]));
  const before = Math.max(list.now, 0);
  list.groups = groupByFood();
  list.pages = list.groups.map((g) => {
    const page = el('section', 'page', ...(NO_FOOD_NEEDED.includes(g.food) ? [el('ul', '', ...g.items.map(listRow))] : byCategory(g.items).flatMap(([name, items]) => [el('h2', '', shown(name)), el('ul', '', ...items.map(listRow))])));
    if (g.items.some((p) => p.example)) page.append(button(() => $('examples').click(), 'drop', 'Quitar los restaurantes de prueba'));
    page.setAttribute('aria-label', g.food);
    page.onscroll = askMove;
    return page;
  });
  list.rows = list.pages.map((p) => [...p.querySelectorAll('h2,li')].slice(0, 14));
  list.names = list.groups.map((g, i) => button(() => (i === list.now ? pageTop() : goPage(i, true)), '', g.food));
  $('pages').replaceChildren(...list.pages);
  $('titles').replaceChildren(...list.names);
  $('index-list').replaceChildren(...list.groups.map((g, i) => el('li', '', button(() => {
    list.pages[i].scrollTop = 0;
    goPage(i);
    toggleIndex(false);
  }, '', el('span', 'food', g.food), el('span', 'count', String(g.items.length))))));
  $('list-empty').hidden = list.groups.length > 0;
  $('list-empty').textContent = listed().length ? (unrated('list') ? NO_RATED + '.' : 'Ningún restaurante cumple el filtro.') : 'Todavía no hay restaurantes. Pulsa + para añadir el primero.';
  // Una rayita por tipo. Con muchos se juntan, para no llegar al nombre encogido.
  const n = list.groups.length;
  $('open-index').replaceChildren(...list.groups.map(() => el('i')));
  $('open-index').style.gap = `${Math.max(1, Math.min(5, (120 - 2 * n) / Math.max(n - 1, 1)))}px`;
  $('open-index').hidden = n < 2;
  list.now = -1;
  if (!list.groups.length) return;
  list.pages.forEach((p, i) => { p.scrollTop = scrolled.get(list.groups[i].key) || 0; });
  // Si el tipo en el que estaba ha desaparecido, se queda en el que ocupa su sitio.
  const same = list.groups.findIndex((g) => g.key === food);
  measureList(same >= 0 ? same : Math.min(before, list.groups.length - 1));
}

function measureList(page) {
  const width = $('pages').clientWidth;
  if (!width || !list.names.length) return;
  list.width = width;
  for (const n of list.names) {
    n.style.fontSize = n.style.maxWidth = '';
    const fit = (width - 48) / n.offsetWidth;
    if (fit < 1) {
      n.style.fontSize = `${Math.max(30, Math.floor(parseFloat(getComputedStyle(n).fontSize) * fit))}px`;
      n.style.maxWidth = `${width - 48}px`;
    }
  }
  list.left = list.names.map((n) => n.offsetLeft);
  goPage(page);
  moveList();
}

const goPage = (i, smooth) => $('pages').scrollTo({ left: i * list.width, behavior: smooth && !calm.matches ? 'smooth' : 'instant' });
const pageTop = () => list.pages[list.now]?.scrollTo({ top: 0, behavior: calm.matches ? 'instant' : 'smooth' });

function showInList(id) {
  const page = list.groups.findIndex((g) => g.items.some((p) => p.id === id));
  if (page < 0) return;
  goPage(page);
  // Puede salir en varios apartados: se va al que quede más cerca de lo que se veía.
  const far = (r) => { const b = r.getBoundingClientRect(); return Math.abs(b.top + b.height / 2 - innerHeight / 2); };
  [...list.pages[page].querySelectorAll('.row')].filter((r) => r.dataset.id === id).sort((a, b) => far(a) - far(b))[0].scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  moveList();
}

function askMove() { list.frame ||= requestAnimationFrame(moveList); }

// Todo sale de la posición del dedo: los nombres, las filas y las calles del
// fondo avanzan a distinto ritmo, y el nombre encoge al bajar por la página.
function moveList() {
  list.frame = 0;
  const last = list.pages.length - 1;
  if (!list.width || last < 0) return;
  const clamp = (n, low = 0, high = 1) => Math.max(low, Math.min(high, n));
  const mix = (a, b, f) => a + (b - a) * f;
  const x = clamp($('pages').scrollLeft / list.width, 0, last);
  const i = Math.floor(x), j = Math.min(i + 1, last), near = Math.round(x);
  const shrunk = (n) => clamp(list.pages[n].scrollTop / 96);
  const c = mix(shrunk(i), shrunk(j), x - i), size = 1 - c * .48;
  $('titles').style.transform = `translate(${-mix(list.left[i], list.left[j], x - i) * size}px,${-c * 26}px) scale(${size})`;
  list.names.forEach((n, k) => {
    n.style.opacity = k < x - .99 ? 0 : mix(1, k > x ? .14 * (1 - c) : 0, Math.min(1, Math.abs(k - x)));
  });
  [...$('open-index').children].forEach((t, k) => {
    const p = clamp(1 - Math.abs(k - x));
    t.style.transform = `scaleY(${1 + p * 1.1})`;
    t.style.background = `color-mix(in srgb,#0f5c43 ${p * 100}%,#97a59d)`;
  });
  if (near !== list.now) {
    list.now = near;
    food = list.groups[near].key;
    try { sessionStorage.setItem(FOOD, food); } catch { /* solo se pierde el recuerdo */ }
    $('list-now').textContent = list.groups[near].food;
    [...$('index-list').children].forEach((li, k) => li.firstChild.toggleAttribute('aria-current', k === near));
    list.names.forEach((n, k) => { n.tabIndex = Math.abs(k - near) > 1 ? -1 : 0; });
  }
  if (calm.matches) return;
  $('ground').style.transform = `translate(${-x * Math.min(58, Math.max(0, 1100 - list.width) / Math.max(last, 1))}px,${-c * 40}px)`;
  for (const k of new Set([i - 1, i, j, j + 1])) {
    const p = clamp(k - x, -1, 1);
    list.rows[k]?.forEach((li, n) => {
      li.style.transform = p ? `translateX(${p * n * 13}px)` : '';
      li.style.opacity = p ? 1 - Math.abs(p) * .7 : '';
    });
  }
}

$('pages').addEventListener('scroll', askMove, { passive: true });

// Los nombres grandes no reciben el dedo (pointer-events: none en style.css): si
// lo hicieran, no se podría arrastrar desde ellos. El toque se resuelve aquí.
$('pages').addEventListener('click', (e) => {
  if (e.target.closest('button')) return;
  const i = list.names.findIndex((n) => {
    const b = n.getBoundingClientRect();
    return Number(n.style.opacity) > .05 && e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom;
  });
  if (i >= 0) list.names[i].click();
});

// El dedo y el trackpad ya desplazan solos. Con ratón hay que hacerlo a mano.
let drag = null;
$('pages').addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button === 0 && list.width) drag = { x: e.clientX, y: e.clientY, left: $('pages').scrollLeft, from: list.now, at: e.timeStamp, on: false };
});
addEventListener('pointermove', (e) => {
  if (!drag) return;
  if (!e.buttons) return endDrag(e);
  const dx = e.clientX - drag.x;
  if (!drag.on) {
    if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
    drag.on = true;
    $('pages').classList.add('dragging');
  }
  $('pages').scrollLeft = drag.left - dx;
});
function endDrag(e) {
  const d = drag;
  drag = null;
  if (!d?.on) return;
  const dx = e.clientX - d.x, quick = Math.abs(dx) / Math.max(1, e.timeStamp - d.at) > .4;
  const step = Math.abs(dx) > list.width * .3 || (quick && Math.abs(dx) > 30) ? -Math.sign(dx) : 0;
  const to = Math.max(0, Math.min(list.pages.length - 1, d.from + step));
  goPage(to, true);
  // El ajuste a la página vuelve cuando ya ha llegado, para que no dé un salto.
  const settle = () => { if (!drag?.on) $('pages').classList.remove('dragging'); };
  setTimeout(settle, calm.matches ? 0 : 700);
  // Soltar el ratón sobre una fila no debe abrir su ficha.
  const swallow = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
  addEventListener('click', swallow, { capture: true, once: true });
  setTimeout(() => removeEventListener('click', swallow, true), 0);
}
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', endDrag);

// Al girar o cambiar de tamaño se conserva el tipo que se estaba viendo.
new ResizeObserver(() => {
  if ($('pages').clientWidth && $('pages').clientWidth !== list.width) measureList(Math.max(list.now, 0));
}).observe($('pages'));

// La letra llega después que la página: al cargar cambian los anchos de los nombres.
document.fonts?.addEventListener('loadingdone', () => measureList(Math.max(list.now, 0)));

function toggleIndex(open) {
  $('index').inert = !open;
  $('list').inert = $('tabs').inert = $('open-filter').inert = open;
  if (open) {
    $('index-list').children[list.now]?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    $('close-index').focus({ preventScroll: true });
  } else $('open-index').focus({ preventScroll: true });
}
$('open-index').onclick = () => toggleIndex(true);
$('close-index').onclick = () => toggleIndex(false);
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('index').inert) toggleIndex(false);
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (step && view === 'list' && $('index').inert && list.pages[list.now + step] && sheets.every((s) => $(s).hidden)) goPage(list.now + step, true);
});

/* ---------- Mapa ---------- */

let map = null;

const located = () => places.filter((p) => p.location).map((p) => p.location);
const pins = () => places.filter((p) => p.location && passes(p, 'map')).map((p) => ({ id: p.id, ...p.location, state: stateOf(p) }));

async function startMap() {
  const broken = (message) => {
    check('map', false);
    report(message);
    notice('El mapa no se ha cargado. Tus restaurantes están guardados. Toca la ⓘ de arriba para reintentarlo o copiar el error.', true);
  };
  const slow = setTimeout(() => broken(`El mapa no se ha dibujado en 20 segundos (alto: ${$('map').offsetHeight} px).`), 20000);
  try {
    map = await crearMapa($('map'), MADRID, pins(), openCard);
    for (const e of ['move', 'resize']) map.on(e, drawLogo);
    drawLogo();
    map.on('load', clearNames);
    map.once('load', () => window.entrada?.mapa());
    map.on('click', () => toggleFilter(false));
    for (const e of ['moveend', 'resize']) map.on(e, clearNames);
    map.on('move', () => { if (performance.now() - namesAt > 150) clearNames(); });
    map.on('error', (e) => report('Mapa: ' + (e.error?.message || 'error desconocido')));
    map.once('idle', () => {
      clearTimeout(slow);
      if ($('map').offsetHeight < 100) return broken(`El mapa no tiene altura (${$('map').offsetHeight} px).`);
      if (checks.map[1] === false) $('notice').hidden = true;
      check('map', true);
      Promise.resolve(window.entrada?.fin).then(() => setTimeout(hideCredit, 5000)); // cinco segundos a la vista
      for (const e of ['dragstart', 'zoomstart', 'click']) map.on(e, (ev) => { if (ev.originalEvent) hideCredit(); });
      drawPins(); // por si se ha guardado algo mientras cargaba
    });
  } catch (e) {
    clearTimeout(slow);
    broken(e.message);
  }
}

// La licencia deja ocultar el crédito a los cinco segundos o al mover o tocar el
// mapa, si después se puede consultar: está en «Información», en la ⓘ del mapa.
function hideCredit() { document.body.classList.add('credit-off'); }

function drawPins() {
  // Si ya no queda ninguno de un tipo elegido, deja de filtrar: no se podría desmarcar.
  const foods = foodOptions();
  filters.map.food = filters.map.food.filter((k) => k in foods);
  if (view === 'map') drawFilter();
  if (map?.getSource('sitios')) pintarSitios(map, pins(), located());
  drawLogo();
}

// Ningún nombre del mapa sale debajo del logo ni de la ⓘ.
let namesAt = 0;
function clearNames() {
  if (!map.getSource('huecos')) return;
  namesAt = performance.now();
  apartarNombres(map, ['logo', 'open-info'].map((id) => {
    const r = (id === 'logo' ? $(id) : $(id).firstElementChild).getBoundingClientRect();
    return { id, x: r.x - 6, y: r.y - 4, width: r.width + 12, height: r.height + 8 };
  }));
}

// Los restaurantes van antes que el logo: se aparta mientras haya un icono debajo.
function drawLogo() {
  if (!map) return;
  const r = $('logo').getBoundingClientRect();
  $('logo').classList.toggle('off', pins().some((p) => {
    const { x, y } = map.project(p); // la punta del icono, que mide unos 26 x 36
    return x > r.left - 13 && x < r.right + 13 && y > r.top && y < r.bottom + 36;
  }));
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
  showKey();
};

let googleAsked = false; // Google Maps solo se puede cargar una vez por página
async function startGoogle(key) {
  if (googleAsked) return;
  googleAsked = true;
  try {
    await loadGoogle(key);
    await google.maps.importLibrary('places');
    googleReady = true;
    check('google', true);
    renewLocations();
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
  search.setAttribute('attribution-position', 'bottom');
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

// Un nombre largo encoge hasta caber. Por debajo de 24 px, se desplaza.
const pen = document.createElement('canvas').getContext('2d');
function drawName() {
  const input = $('f-name'), text = input.value;
  $('f-search').disabled = !text.trim();
  input.style.fontSize = '';
  if (!text || !input.clientWidth) return;
  pen.font = '300 57px Jost';
  const width = pen.measureText(text).width - text.length * 57 * .035;
  input.style.fontSize = `${Math.max(24, Math.min(57, Math.floor(57 * (input.clientWidth - 6) / width)))}px`;
}
$('f-name').addEventListener('input', () => { setAsking(false); drawName(); });
new ResizeObserver(drawName).observe($('search-form'));
document.fonts?.addEventListener('loadingdone', drawName);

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
// «advanced» es el único que tiene a la vez la web y botones que se eligen.
const ADVANCED = 'gmp-advanced-place-details';
function googleBox(slot, placeId, parts, onLocation, tag) {
  if (tag === ADVANCED && !customElements.get(tag)) tag = 'gmp-place-details';
  const box = document.createElement(tag);
  if (tag === 'gmp-place-details-compact') box.setAttribute('orientation', 'horizontal');
  const request = document.createElement('gmp-place-details-place-request');
  request.setAttribute('place', placeId);
  box.append(request, ...parts.map((t) => document.createElement('gmp-place-' + t)));
  if (tag === ADVANCED) {
    // Icono de Maps: Google lo pinta bajo el precio y el estilo lo baja a la calle.
    const link = document.createElement('gmp-place-link');
    link.setAttribute('action', 'custom');
    link.setAttribute('target', '_blank');
    link.setAttribute('action-aria-label', 'Abrir en Google Maps');
    link.setAttribute('href', 'https://www.google.com/maps/search/?' + new URLSearchParams({ api: 1, query: $('c-name').textContent, query_place_id: placeId }));
    link.innerHTML = '<svg slot="icon-start" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5H5v14h14v-6M14 5h5v5M19 5l-9 9"/></svg>';
    box.append(link);
  }
  box.addEventListener('gmp-load', () => {
    check('box', true);
    const l = box.place?.location;
    onLocation(l ? { lat: l.lat(), lng: l.lng() } : null);
  });
  box.addEventListener('gmp-error', () => {
    if (!box.isConnected) return;
    // Si la clave no admite el avanzado, el normal da los mismos datos.
    if (tag === ADVANCED) {
      report('El recuadro avanzado de Google ha fallado: se usa el normal.');
      return googleBox(slot, placeId, parts, onLocation, 'gmp-place-details');
    }
    check('box', false);
    report('El recuadro de Google ha devuelto un error.');
    onLocation(null);
  });
  slot.replaceChildren(box);
}

// Google solo deja guardar las coordenadas 30 días; el identificador, siempre. Se
// piden de nuevo antes de que caduquen, y las caducadas se borran: ese sitio sigue
// en Restaurantes, pero sin icono en el mapa hasta que Google vuelva a contestar.
const DAY = 86400000;
let renewing = false, renewedAt = 0;
async function renewLocations() {
  if (renewing || !googleReady || waitCloud()) return;
  renewing = true;
  renewedAt = Date.now();
  const age = (p) => (Date.now() - (p.locatedAt || 0)) / DAY;
  for (const { id } of places.filter((p) => !p.location || age(p) > 23).sort((a, b) => age(b) - age(a)).slice(0, 40)) {
    let location = null;
    try {
      const place = new google.maps.places.Place({ id });
      await place.fetchFields({ fields: ['location'] });
      if (place.location) location = { lat: place.location.lat(), lng: place.location.lng() };
    } catch (e) { report('Ubicación: ' + e.message); }
    const p = places.find((x) => x.id === id); // ha podido cambiar mientras tanto
    if (!p) continue;
    if (location) setLocation(p, location);
    else if (p.location && p.locatedAt && age(p) > 30) setLocation(p, null);
  }
  renewing = false;
}
function setLocation(p, location) {
  const before = structuredClone(p);
  p.location = location;
  p.locatedAt = location ? Date.now() : 0;
  save();
  drawPins();
  toCloud(() => Nube.change(before, p));
}

/* ---------- Alta y edición ---------- */

let draft = null;
let editing = null; // la ficha como estaba al abrir la edición

function pickWords(slot, texts, selected, multiple, onChange, name = (text) => text) {
  slot.replaceChildren(...texts.map((text) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.value = text;
    b.append(el('span', '', name(text)));
    b.setAttribute('aria-pressed', selected.includes(text));
    b.onclick = () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      if (!multiple) for (const other of slot.children) other.setAttribute('aria-pressed', false);
      b.setAttribute('aria-pressed', on);
      onChange([...slot.children].filter((c) => c.getAttribute('aria-pressed') === 'true').map((c) => c.value));
    };
    return b;
  }));
}

const number = (n) => String(n).replace('.', ',');

function drawMark() { $('f-score').nextElementSibling.style.width = `${$('f-score').value * 10}%`; }
$('f-score').onchange = drawMark;
// Una media antigua puede no caer en medio punto (7,75): se añade a la lista tal cual.
function fillScore(n) {
  const steps = Array.from({ length: 21 }, (_, i) => 10 - i / 2);
  if (n !== undefined && !steps.includes(n)) steps.push(n);
  $('f-score').replaceChildren(new Option('Sin ñams', ''), ...steps.sort((a, b) => b - a).map((x) => new Option(number(x), x)));
  $('f-score').value = n ?? '';
  drawMark();
}

// El alta se abre por pasos: sin categoría no sale nada más, y el tipo solo sale si alguna
// categoría es de comida.
const showsFood = () => draft.categories.length > 0 && !onlyDrinks(draft.categories);
function drawSteps() {
  $('f-food-step').hidden = !showsFood();
  $('f-rest').hidden = $('f-save').hidden = !draft.categories.length;
}

function fillForm(p) {
  draft = structuredClone(p);
  fillScore(scoreOf(p));
  pickWords($('f-cats'), CATEGORIES, p.categories, true, (v) => { draft.categories = v; drawSteps(); $('edit-error').hidden = true; }, shown);
  drawSteps();
  const foods = [...new Set([...FOODS, ...places.map((x) => x.food)])].filter(Boolean).sort((a, b) => a.localeCompare(b, 'es'));
  $('f-food-other').hidden = true;
  $('f-food-other').value = '';
  // Alfabético de arriba abajo, en dos columnas.
  $('f-food').style.gridTemplateRows = `repeat(${Math.ceil((foods.length + 1) / 2)},auto)`;
  pickWords($('f-food'), [...foods, OTHER], [p.food], false, ([v]) => {
    draft.food = v || '';
    $('f-food-other').hidden = v !== OTHER;
    if (v === OTHER) $('f-food-other').focus();
  });
  const showVisit = () => { $('f-visit').hidden = !draft.who.length; };
  pickWords($('f-who'), ['Marc', 'Claudia'], p.who, true, (v) => { draft.who = v; showVisit(); });
  showVisit();
  $('edit-error').hidden = true;
  $('edit-form').hidden = false;
}

function openAdd() {
  if (waitCloud()) return notice(waitCloud());
  if (!googleReady) return notice('Google todavía no ha conectado. Hace falta para buscar el restaurante.');
  draft = editing = null;
  adding = true;
  show('edit-sheet');
  $('edit-title').textContent = 'Nuevo restaurante';
  $('f-search').hidden = false;
  $('f-name').value = '';
  $('search-status').textContent = '';
  $('search-slot').replaceChildren();
  $('edit-form').hidden = true;
  drawName();
  $('f-name').focus();
}

// Solo se avisa si algo no va bien.
function locationProblem(location) {
  if (!location) return 'Google no ha dado la ubicación de este sitio.';
  return dentro(location) ? '' : 'Este sitio queda fuera del mapa: el icono saldrá sin calles debajo.';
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
  $('location-status').textContent = '';
  const current = draft;
  googleBox($('edit-google'), placeId, ['name', 'address', 'rating'], (location) => {
    if (draft !== current || current.id !== placeId) return;
    current.location = location;
    current.locatedAt = Date.now();
    check('location', Boolean(location));
    $('location-status').textContent = locationProblem(location);
  }, 'gmp-place-details-compact');
}

function openEdit(p) {
  editing = structuredClone(p);
  adding = false;
  show('edit-sheet');
  $('edit-title').textContent = 'Editar';
  $('f-search').hidden = true;
  $('f-name').value = p.name;
  drawName();
  $('search-status').textContent = '';
  $('search-slot').replaceChildren();
  $('location-status').textContent = '';
  fillForm(p);
}

$('edit-form').onsubmit = (e) => {
  e.preventDefault();
  // Sin tipo a la vista no se toca el que hubiera guardado: vuelve si vuelve a ser de comida.
  const other = showsFood() && draft.food === OTHER;
  const food = !showsFood() ? editing?.food || '' : other ? $('f-food-other').value.trim() : draft.food;
  const name = $('f-name').value.trim();
  const problem = !name ? 'Escribe el nombre.'
    : !draft.categories.length ? 'Elige al menos una categoría.'
    : !food && other ? 'Escribe el tipo de comida o desmarca «Otros».'
    : !food && showsFood() ? 'Elige el tipo de comida.'
    : !draft.location && !editing ? 'Falta la ubicación de Google. Espera un momento o vuelve a buscarlo.' : waitCloud();
  $('edit-error').textContent = problem;
  $('edit-error').hidden = !problem;
  if (problem) return;

  // El link y la fecha ya no se piden, pero los que haya se conservan en `draft`.
  const p = { ...draft, name, food };
  // Solo se escribe si ha cambiado: editar otra cosa no convierte las notas antiguas.
  const nota = draft.who.length && $('f-score').value !== '' ? Number($('f-score').value) : null;
  if (nota !== (scoreOf(editing || draft) ?? null)) p.nota = nota;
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
  markSeen([p.id]);
  const from = editing;
  toCloud(() => (from ? Nube.change(from, p) : Nube.add(p)));
  adding = false;
  drawPins();
  document.activeElement?.blur();
  show(null);
  if (p.location && passes(p, 'map')) map?.easeTo({ center: p.location, zoom: Math.max(map.getZoom(), 16) });
  if (view === 'list') showInList(p.id);
  notice(`${p.name}: guardado. ${!passes(p, view) ? 'Ahora no sale porque no cumple el filtro.' : `${view === 'list' ? 'Tócalo' : 'Toca su icono'} para ver la ficha.`}`);
};

/* ---------- Ficha ---------- */

let openId = null;

function openCard(id) {
  const p = places.find((x) => x.id === id);
  if (!p) return;
  openId = id;
  markSeen([id]);
  drawNews();
  show('card-sheet');
  drawCard(p);
  $('c-delete').textContent = 'Borrar';
  delete $('c-delete').dataset.sure;
  if (!googleReady) return;
  // Google solo deja guardar las coordenadas 30 días: abrir la ficha también las renueva.
  googleBox($('c-google'), p.id, ['address', 'rating', 'price', 'website'], (location) => {
    const stored = places.find((x) => x.id === id);
    if (!location || !stored || waitCloud()) return;
    const moved = stored.location?.lat !== location.lat || stored.location?.lng !== location.lng;
    if (moved || Date.now() - (stored.locatedAt || 0) > DAY) setLocation(stored, location);
  }, ADVANCED);
}

// Solo lo nuestro: se repite si el otro la cambia mientras se mira.
function drawCard(p) {
  $('c-food').textContent = foodsOf(p).filter((f) => f !== NO_FOOD).join(', ');
  $('c-name').textContent = p.name;
  // Si no cabe en una línea al tamaño grande, se reduce y se parte en varias.
  $('c-name').classList.remove('long');
  $('c-name').classList.toggle('long', $('c-name').scrollWidth > $('c-name').clientWidth);
  $('c-kind').textContent = p.categories.map(shown).join(', ') || 'Sin categoría';
  $('c-kind').hidden = onlyDrinks(p.categories); // ya sale arriba, como tipo
  $('c-state').textContent = stateText(p);
  // Los ñams, en grande, con su raya de 0 a 10. Los pendientes no los llevan.
  const n = scoreOf(p);
  const measure = el('i');
  measure.style.width = `${(n ?? 0) * 10}%`;
  $('c-score').hidden = !p.who.length;
  $('c-score').replaceChildren(...(n === undefined ? [el('span', 'none', 'Sin ñams')] : [el('b', '', number(n)), ' ', el('span', '', n === 1 ? 'ñam' : 'ñams')]), el('i', '', measure));
  $('c-link').hidden = !p.link;
  if (p.link) $('c-link').href = p.link; else $('c-link').removeAttribute('href');
}

$('c-edit').onclick = () => openEdit(places.find((p) => p.id === openId));
$('c-delete').onclick = () => {
  const b = $('c-delete');
  if (!b.dataset.sure) {
    b.dataset.sure = '1';
    b.textContent = 'Sí, borrar';
    return;
  }
  if (waitCloud()) return notice(waitCloud());
  const id = openId;
  places = places.filter((p) => p.id !== id);
  save();
  markSeen([id]);
  toCloud(() => Nube.remove(id));
  drawPins();
  show(null);
  notice('Restaurante borrado.');
};

/* ---------- Novedades ---------- */

// Qué ha tocado la otra persona desde la última vez. Este móvil recuerda cómo ha visto
// cada sitio y lo compara con lo que llega. Solo cuenta lo que se escribe a mano: la
// ubicación se renueva sola.
const SEEN = 'foodie-visto';
const print = (p) => ({ name: p.name, food: p.food || '', categories: [...p.categories || []].sort(), who: [...p.who].sort(), nota: scoreOf(p) ?? null });
const printAll = (list) => Object.fromEntries(list.map((p) => [p.id, print(p)]));
let seen = null; // null: aún no se ha mirado nunca, y lo primero que llegue no es novedad
try { seen = JSON.parse(localStorage.getItem(SEEN)); Object.values(seen || {}).forEach(dropRetired); } catch { /* se empieza de nuevo */ }
// Al estrenar los avisos, lo que ya había en el móvil está visto.
if (!seen && linked() && places.length) {
  seen = printAll(places);
  markSeen([]); // solo lo guarda
}
let unfolded = false;

function markSeen(ids) {
  if (!linked() || !seen) return;
  for (const id of ids) {
    const p = places.find((x) => x.id === id);
    if (p) seen[id] = print(p); else delete seen[id];
  }
  try { localStorage.setItem(SEEN, JSON.stringify(seen)); } catch { /* volverá a salir */ }
}

const nams = (n) => (n === null ? 'Sin ñams' : `${number(n)} ${n === 1 ? 'ñam' : 'ñams'}`);

// `mine`: hecho por la misma persona desde otro aparato. No es novedad para ella.
function findNews() {
  const me = localStorage.getItem(LINKED), added = [], changed = [];
  const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const p of places) {
    const a = seen[p.id], b = print(p);
    if (!a) {
      added.push({ id: p.id, kind: 'added', name: p.name, what: b.who.length ? nams(b.nota) : 'Pendiente', mine: p.creadoPor === me });
      continue;
    }
    const what = [];
    if (a.name !== b.name) what.push(`Antes, «${a.name}»`);
    if (!equal(a.who, b.who)) what.push(stateText(p));
    if (a.nota !== b.nota && b.who.length) what.push(a.nota === null || b.nota === null ? nams(b.nota) : `De ${number(a.nota)} a ${nams(b.nota)}`);
    const foods = foodsOf(b);
    // Si el tipo es la propia categoría, ya sale en la línea de abajo.
    if (plain(foodsOf(a).join()) !== plain(foods.join()) && !foods.some((f) => b.categories.includes(f))) what.push(foods.join(', '));
    if (!equal(a.categories, b.categories)) what.push(p.categories.map(shown).join(', '));
    if (what.length) changed.push({ id: p.id, kind: 'changed', name: p.name, what: what.join('. '), mine: p.cambiadoPor === me });
  }
  const there = new Set(places.map((p) => p.id));
  const removed = Object.keys(seen).filter((id) => !there.has(id)).map((id) => ({ id, kind: 'removed', name: seen[id].name, what: '' }));
  return [...added, ...changed, ...removed];
}

function drawNews() {
  const box = $('news');
  if (!linked() || !seen) { box.hidden = true; return; }
  const all = findNews(), news = all.filter((x) => !x.mine);
  if (news.length < all.length) markSeen(all.filter((x) => x.mine).map((x) => x.id));
  box.hidden = !news.length;
  if (news.length < 2) unfolded = false;
  box.classList.toggle('open', unfolded);
  if (!news.length) return box.replaceChildren();
  const open = (x) => {
    if (x.kind !== 'removed') return openCard(x.id);
    markSeen([x.id]);
    drawNews();
  };
  const line = (top, name, what, onclick) => button(onclick, 'news-line', el('small', '', top), el('b', '', name), ...(what ? [el('span', '', what)] : []));
  const count = (kind, one, many) => { const n = news.filter((x) => x.kind === kind).length; return n ? [`${n} ${n === 1 ? one : many}`] : []; };
  let inside;
  if (news.length === 1) {
    const [x] = news;
    // De un borrado no queda quién lo hizo: no se le atribuye a nadie.
    inside = [line({ added: `${other()} ha añadido`, changed: `${other()} ha cambiado`, removed: 'Se ha borrado' }[x.kind], x.name, x.what, () => open(x))];
  } else if (!unfolded) {
    inside = [line(other(), `${news.length} novedades`, [...count('added', 'nuevo', 'nuevos'), ...count('changed', 'cambiado', 'cambiados'), ...count('removed', 'borrado', 'borrados')].join(', '), () => { unfolded = true; drawNews(); })];
    inside[0].setAttribute('aria-expanded', 'false');
  } else {
    const detail = { added: (x) => `Nuevo. ${x.what}`, changed: (x) => x.what, removed: () => 'Borrado' };
    inside = [el('p', '', `Novedades de ${other()}`), el('ul', '', ...news.map((x) => el('li', '', button(() => open(x), '', el('b', '', x.name), el('span', '', detail[x.kind](x))))))];
  }
  const close = button(() => { markSeen(news.map((x) => x.id)); drawNews(); }, 'news-close');
  close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/></svg>';
  close.setAttribute('aria-label', 'Cerrar las novedades');
  box.replaceChildren(...inside, close);
}

/* ---------- Arranque ---------- */

$('open-info').onclick = () => {
  $('update').textContent = checks.map[1] === false ? 'Volver a cargar el mapa' : 'Buscar una versión nueva';
  $('copy').textContent = 'Copiar resultado';
  $('copy-key').textContent = 'Copiar la clave de Google';
  $('copy-key').hidden = !localStorage.getItem(KEY);
  $('copy-result').hidden = true;
  $('share').hidden = !NUBE || linked();
  $('where').textContent = linked()
    ? `Compartís los restaurantes: lo que cambies lo ve ${other()}.`
    : 'Los restaurantes se guardan solo en este móvil. Si borras la app se borran con ella: guarda antes una copia.';
  show('info-sheet');
};
const showKey = () => {
  $('key-hint').textContent = linked() ? `Pega aquí la clave. ${other()} la recibirá en su móvil.` : 'Pega aquí tu clave. Se guarda solo en este móvil.';
  show('key-screen');
};
$('change-key').onclick = () => { $('key-error').hidden = true; showKey(); };
// Sin clave guardada también se puede cerrar: el mapa y la lista no la necesitan.
$('key-close').onclick = () => { $('key-input').value = ''; show(null); };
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
  const reload = () => location.reload();
  if (!linked() || !cloudReady) return reload();
  // El otro móvil la recibe solo. Si no contesta, se recarga igual.
  Promise.race([Nube.setKey(key), new Promise((ok) => setTimeout(ok, 5000))]).catch((err) => report('Clave: ' + err.message)).then(reload);
};

/* ---------- Copia de los restaurantes ---------- */

// Para pasarlos a otra app de la pantalla de inicio: iOS da a cada una sus propios
// datos. La copia es un archivo que se queda donde se guarde; no se sube a ningún
// sitio desde aquí. La clave de Google no va dentro: se copia aparte.
const restaurants = (n) => (n === 1 ? '1 restaurante' : `${n} restaurantes`);

function copyResult(text, names = []) {
  const box = $('copy-result');
  box.replaceChildren(el('p', '', text), ...(names.length ? [el('ul', '', ...names.map((n) => el('li', '', n)))] : []));
  box.hidden = false;
}
const byName = (list) => list.map((p) => p.name).sort((a, b) => a.localeCompare(b, 'es'));

$('save-copy').onclick = async () => {
  if (!places.length) return copyResult('No hay restaurantes que guardar.');
  const now = new Date();
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  const copy = { app: 'foodie', formato: 1, fecha: now.toISOString(), total: places.length, ejemplos: examples, restaurantes: places };
  const names = byName(places);
  const file = new File([JSON.stringify(copy, null, 1)], `foodie-${day}.json`, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    // Que se cierre la hoja de compartir no prueba que el archivo esté guardado.
    try { await navigator.share({ files: [file] }); } catch (e) {
      if (e.name === 'AbortError') return copyResult('No se ha guardado la copia.');
      report('Copia: ' + e.message);
      return copyResult('No se ha podido guardar la copia.');
    }
  } else {
    const a = el('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  copyResult(`La copia lleva ${restaurants(names.length)}. Comprueba que ${file.name} está en Archivos.`, names);
};

// Sin exigir más: una ficha antigua puede no tener tipo o ubicación, y la app la admite.
const okPlace = (p) => p && [p.id, p.name].every((v) => typeof v === 'string' && v) && Array.isArray(p.who);

// Solo añade los que faltan: no borra ni cambia los que ya hay. Y no lo da por
// bueno hasta releer del móvil lo guardado.
function restore(text) {
  let copy;
  try { copy = JSON.parse(text); } catch { throw new Error('Este archivo no es una copia de foodie.'); }
  const list = copy?.restaurantes;
  if (copy?.app !== 'foodie' || !Array.isArray(list)) throw new Error('Este archivo no es una copia de foodie.');
  if (copy.formato !== 1) throw new Error('Esta copia es de otra versión de foodie.');
  if (list.length !== copy.total || !list.every(okPlace)) throw new Error('La copia está incompleta o dañada. No se ha cambiado nada.');
  if (waitCloud()) throw new Error(waitCloud());
  list.forEach(dropRetired);
  const before = places;
  const missing = list.filter((p) => !before.some((x) => x.id === p.id));
  places = [...before, ...missing];
  let there = false;
  if (save()) {
    try {
      const stored = new Map(JSON.parse(localStorage.getItem(STORE)).map((p) => [p.id, JSON.stringify(p)]));
      there = before.every((p) => stored.has(p.id)) && list.every((p) => stored.has(p.id)) && missing.every((p) => stored.get(p.id) === JSON.stringify(p));
    } catch { /* no está */ }
  }
  if (!there) {
    places = before;
    save();
    throw new Error('No se han podido guardar en este móvil. No se ha cambiado nada.');
  }
  markSeen(missing.map((p) => p.id));
  if (missing.length) toCloud(() => Nube.upload(missing));
  if (copy.ejemplos === false) showExamples(false);
  drawPins();
  if (view === 'list') drawList();
  return { list, had: list.length - missing.length };
}

$('load-copy').onclick = () => $('copy-file').click();
$('copy-file').onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const { list, had } = restore(await file.text());
    const all = list.length === 1 ? 'Está el restaurante de la copia.' : `Están los ${list.length} restaurantes de la copia.`;
    copyResult(all + (had ? ` ${had} ya ${had === 1 ? 'estaba y se ha' : 'estaban y se han'} quedado como ${had === 1 ? 'estaba' : 'estaban'}.` : ''), byName(list));
  } catch (err) { copyResult(err.message); }
  e.target.value = ''; // para poder elegir otra vez el mismo
};

$('copy-key').onclick = async () => {
  try {
    await navigator.clipboard.writeText(localStorage.getItem(KEY));
    $('copy-key').textContent = 'Clave copiada';
  } catch { $('copy-key').textContent = 'No se ha podido copiar'; }
};

/* ---------- Restaurantes compartidos ---------- */

let entering = '';
$('share').onclick = () => openEnter();
// Tocar otra vez el elegido no lo quita.
const drawWho = () => pickWords($('enter-who'), ['Marc', 'Claudia'], [entering], false, ([v]) => { if (v) entering = v; else drawWho(); });
function openEnter(text = '') {
  entering = localStorage.getItem(LINKED) || entering;
  drawWho();
  $('enter-hint').textContent = text || (places.length
    ? `Al entrar, ${places.length === 1 ? 'el restaurante' : `los ${places.length} restaurantes`} de este móvil ${places.length === 1 ? 'pasa' : 'pasan'} a los compartidos.`
    : 'Elige quién eres y pega tu código. Solo hace falta una vez.');
  $('enter-error').hidden = true;
  show('enter-sheet');
}

$('enter-form').onsubmit = async (e) => {
  e.preventDefault();
  const code = $('enter-code').value.trim(), name = entering;
  const fail = (text) => { $('enter-error').textContent = text; $('enter-error').hidden = false; };
  if (!name) return fail('Elige quién eres.');
  if (!code) return fail('Falta el código.');
  $('enter-error').hidden = true;
  $('enter-go').disabled = true;
  $('enter-go').textContent = 'Entrando…';
  try {
    const empty = !places.length;
    await Nube.enter(name, code);
    if (!linked()) {
      // Copia de lo que había, por si algo sale mal. No se vuelve a tocar.
      if (places.length && !localStorage.getItem(STORE + '-antes')) localStorage.setItem(STORE + '-antes', JSON.stringify(places));
      if (places.length) await Nube.upload(places);
      const mine = localStorage.getItem(KEY), shared = await Nube.key();
      if (shared) localStorage.setItem(KEY, shared); else if (mine) await Nube.setKey(mine);
      localStorage.setItem(LINKED, name);
      if (empty) showExamples(false); // en un móvil nuevo, solo los de verdad
    }
    $('enter-code').value = '';
    show(null);
    await startCloud();
  } catch (err) {
    report('Entrar: ' + (err.code || err.message));
    fail(err.code === 'permission-denied' ? 'El código es correcto, pero los restaurantes compartidos no te dejan pasar. Faltan las reglas.' : /^(El código|No hay|Demasiados)/.test(err.message) ? err.message : 'No se ha podido terminar. Tus restaurantes siguen en este móvil. Inténtalo otra vez.');
  } finally {
    $('enter-go').disabled = false;
    $('enter-go').textContent = 'Entrar';
  }
};
$('enter-close').onclick = () => { $('enter-code').value = ''; show(null); };

let stopCloud = null, starting = false;
async function startCloud() {
  if (!linked() || starting || cloudReady) return;
  starting = true;
  try {
    await Nube.start();
    if (!Nube.who) return openEnter('Hay que volver a entrar en este móvil. Tus restaurantes siguen aquí.');
    stopCloud?.();
    let first = true;
    stopCloud = Nube.listen((list, fromServer) => {
      const was = cloudReady;
      cloudReady = true;
      fromCloud(list);
      if (fromServer && first) { first = false; renewLocations(); }
      if (!was && $('notice').textContent.includes('restaurantes compartidos')) $('notice').hidden = true;
    }, (key) => {
      if (!key) return;
      // Si Google ya está cargado con la anterior, la nueva sirve al volver a abrir.
      localStorage.setItem(KEY, key);
      startGoogle(key);
    }, (e) => {
      cloudReady = false;
      stopCloud?.();
      stopCloud = null;
      report('Compartidos: ' + e.code);
      if (e.code === 'fuera') openEnter('Hay que volver a entrar en este móvil. Tus restaurantes siguen aquí.');
      else notice('No se han podido abrir los restaurantes compartidos. Ves los últimos que tenía este móvil.', true);
    });
  } catch (e) {
    report('Compartidos: ' + (e.code || e.message));
    notice('No se ha podido conectar con los restaurantes compartidos. Ves los últimos que tenía este móvil.', true);
  } finally { starting = false; }
}
addEventListener('online', startCloud);

const asText = (list) => JSON.stringify([...list].sort((a, b) => (a.id < b.id ? -1 : 1)).map((p) => Object.entries(p).sort()));
function fromCloud(list) {
  list.forEach(dropRetired);
  if (!seen) { seen = printAll(list); markSeen([]); }
  if (asText(list) === asText(places)) return;
  places = list;
  save();
  if (!$('card-sheet').hidden) markSeen([openId]); // se está viendo cambiar
  drawNews();
  drawPins();
  if (view === 'list') drawList();
  if (!$('filter').inert) buildFilter();
  if ($('card-sheet').hidden) return;
  const p = places.find((x) => x.id === openId);
  if (p) return drawCard(p);
  show(null);
  notice('Este restaurante ya no está.');
}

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

// Vive en «Información», por si falla la automática. Contesta en el propio botón,
// porque el panel tapa los avisos.
$('update').onclick = async () => {
  const b = $('update');
  b.disabled = true;
  b.textContent = 'Buscando…';
  const latest = await latestVersion();
  b.disabled = false;
  // Con el mapa roto sirve también para reintentar.
  if (latest && (latest !== VERSION || checks.map[1] === false)) return goTo(latest);
  b.textContent = latest ? 'Ya tienes la última versión' : 'Sin conexión. Reintentar';
};

// Con la app a la vista se comprueba cada minuto, y también al volver a ella. Si
// hay un panel abierto o un alta a medias se espera a que se cierre, para no borrar lo escrito.
async function checkForUpdate() {
  if (document.hidden) return;
  const latest = await latestVersion();
  if (!adding && $('index').inert && $('filter').inert && sheets.every((s) => $(s).hidden)) autoUpdate(latest);
  else if (latest && latest !== VERSION) waiting = latest;
}
setInterval(checkForUpdate, 60000);
document.addEventListener('visibilitychange', () => {
  if (Date.now() - lastCheck > 5000) checkForUpdate();
  if (document.hidden) return;
  startCloud();
  if (Date.now() - renewedAt > DAY / 2) renewLocations();
});

async function boot() {
  show(null);
  drawPins();
  $('version').textContent = VERSION;
  drawChecks();
  // Antes de cargar Google, para no gastar dos usos de la clave.
  const latest = await latestVersion();
  // Recargar a media palabra se ve como un parón: se espera a que el logo esté quieto, y la
  // página nueva sigue desde ahí.
  if (latest && latest !== VERSION) await window.entrada?.escrito;
  if (autoUpdate(latest)) return;
  // El mapa y Google dan tirones al arrancar: esperan a que el logo esté escrito y en su sitio.
  // De aquí a `escrito`, nada de trabajo en este hilo: es lo que se ve moverse.
  descargarMapa();
  await window.entrada?.escrito;
  startMap();
  const savedKey = localStorage.getItem(KEY);
  // Móvil nuevo: con el código llegan los restaurantes y la clave.
  if (NUBE && !linked() && !savedKey && !places.length) openEnter();
  else if (!savedKey && !linked()) showKey();
  await window.entrada?.fin;
  drawNews();
  startCloud();
  if (savedKey) startGoogle(savedKey);
  const before = localStorage.getItem('restaurantes-prueba-version');
  if (before !== VERSION) {
    localStorage.setItem('restaurantes-prueba-version', VERSION);
    notice(`App actualizada a la versión ${VERSION}.`);
  }
}
boot();
