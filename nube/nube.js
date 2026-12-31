'use strict';

/* Restaurantes compartidos (Firebase). app.js manda; aquí solo está el transporte.
   - Cada restaurante es un documento de `sitios`, con el identificador de Google.
   - Al editar se envía solo lo que ha cambiado: si Marc y Claudia tocan cosas
     distintas de la misma ficha, se quedan las dos. En la misma, vale la última.
   - Sin conexión, Firebase guarda los cambios en el móvil y los envía al volver. */

const Nube = (() => {
  const CORREOS = { Marc: 'marc@foodie.example', Claudia: 'claudia@foodie.example' };
  let fb, auth, db, starting;
  let quien = ''; // 'Marc', 'Claudia' o '' si no se ha entrado

  function start() {
    starting ||= (async () => {
      fb = await import(new URL('nube/firebase.js', document.baseURI));
      const app = fb.initializeApp(NUBE);
      auth = fb.initializeAuth(app, { persistence: [fb.indexedDBLocalPersistence, fb.browserLocalPersistence] });
      db = fb.initializeFirestore(app, { localCache: fb.persistentLocalCache() });
      if (NUBE.emulador) {
        fb.connectAuthEmulator(auth, `http://${NUBE.emulador}:9099`, { disableWarnings: true });
        fb.connectFirestoreEmulator(db, NUBE.emulador, 8080);
      }
      await auth.authStateReady();
      setWho();
    })().catch((e) => { starting = null; throw e; });
    return starting;
  }
  const setWho = () => { quien = Object.keys(CORREOS).find((n) => CORREOS[n] === auth.currentUser?.email) || ''; };

  async function enter(name, code) {
    try {
      await start();
      await fb.signInWithEmailAndPassword(auth, CORREOS[name], code);
    } catch (e) {
      const why = {
        'auth/network-request-failed': 'No hay conexión. Inténtalo otra vez.',
        'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos.',
      }[e.code];
      throw new Error(why || (/^auth\/(invalid|wrong|user-not-found|missing)/.test(e.code) ? `El código de ${name} no es correcto.` : `No se ha podido entrar. ${e.message}`));
    }
    setWho();
  }

  const ref = (id) => fb.doc(db, 'sitios', id);
  const stamp = () => ({ cambiadoPor: quien, cambiadoEn: Date.now() });
  const clean = (p) => JSON.parse(JSON.stringify(p)); // sin undefined, que Firebase rechaza
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // Sube los que faltan, sin tocar los que ya están, y no lo da por bueno hasta
  // volver a leerlos del servidor.
  async function upload(places) {
    const inCloud = async () => new Set((await fb.getDocsFromServer(fb.collection(db, 'sitios'))).docs.map((d) => d.id));
    const there = await inCloud();
    const missing = places.filter((p) => !there.has(p.id));
    for (let i = 0; i < missing.length; i += 200) {
      const batch = fb.writeBatch(db);
      for (const p of missing.slice(i, i + 200)) batch.set(ref(p.id), clean({ creadoPor: quien, creadoEn: Date.now(), ...p }));
      await batch.commit();
    }
    const after = await inCloud();
    const lost = places.filter((p) => !after.has(p.id));
    if (lost.length) throw new Error(`Faltan ${lost.length} por subir.`);
    return { sent: missing.length, total: after.size };
  }

  // Promesas que acaban cuando el servidor contesta. Sin conexión quedan en espera.
  const add = (p) => fb.setDoc(ref(p.id), clean({ creadoPor: quien, creadoEn: Date.now(), ...p }));
  const remove = (id) => fb.deleteDoc(ref(id));
  function change(before, after) {
    const diff = {};
    for (const k of ['name', 'nota', 'food', 'link', 'date', 'categories', 'location', 'locatedAt']) {
      if (after[k] !== undefined && !same(before[k], after[k])) diff[k] = clean({ v: after[k] }).v;
    }
    // Una sola orden por campo: si alguien entra y alguien sale a la vez, se envía entero.
    const came = after.who.filter((n) => !before.who.includes(n)), left = before.who.filter((n) => !after.who.includes(n));
    if (came.length && left.length) diff.who = after.who;
    else if (came.length) diff.who = fb.arrayUnion(...came);
    else if (left.length) diff.who = fb.arrayRemove(...left);
    if (!Object.keys(diff).length) return Promise.resolve();
    // La ubicación se renueva sola: no cuenta como cambio de nadie (lo usan las novedades).
    const byHand = Object.keys(diff).some((k) => k !== 'location' && k !== 'locatedAt');
    return fb.updateDoc(ref(after.id), byHand ? { ...diff, ...stamp() } : diff);
  }

  // `onPlaces` recibe siempre la lista entera. La copia de Firebase en el móvil
  // solo vale si no está vacía al abrir: iOS puede haberla borrado, y entonces
  // hay que esperar al servidor en vez de enseñar una lista vacía.
  function listen(onPlaces, onKey, onError) {
    let trusted = false;
    const stopPlaces = fb.onSnapshot(fb.collection(db, 'sitios'), { includeMetadataChanges: true }, (snap) => {
      if (!snap.metadata.fromCache || (snap.size && !snap.metadata.hasPendingWrites)) trusted = true;
      if (trusted) onPlaces(snap.docs.map((d) => d.data()), !snap.metadata.fromCache);
    }, onError);
    const stopKey = fb.onSnapshot(fb.doc(db, 'ajustes', 'google'), (d) => { if (d.exists()) onKey(d.data().clave); }, onError);
    const stopAuth = fb.onAuthStateChanged(auth, (u) => { if (!u) { setWho(); onError({ code: 'fuera' }); } });
    return () => { stopPlaces(); stopKey(); stopAuth(); };
  }
  const setKey = (clave) => fb.setDoc(fb.doc(db, 'ajustes', 'google'), { clave, ...stamp() });
  async function key() { return (await fb.getDocFromServer(fb.doc(db, 'ajustes', 'google'))).data()?.clave || ''; }

  return { start, enter, upload, add, change, remove, listen, setKey, key, get who() { return quien; } };
})();
