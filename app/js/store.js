/* Persistenza locale (IndexedDB con fallback localStorage), multi-profilo, backup JSON */
'use strict';

const Store = (() => {
  const DB_NAME = 'ironlog';
  const KEY = 'db';
  const LS_KEY = 'ironlog-db';
  const SCHEMA = 1;
  const COLORS = ['#b8f03c', '#5cc4ff', '#ff7fa8', '#ffc54d', '#a78bfa', '#4ade80'];

  let db = null;
  let idb = null;
  const listeners = new Set();

  function emptyProfileData() {
    return {
      bio: {
        sex: 'M', age: null, height: null, activity: 'moderate', goal: 'recomp',
        diet: 'omnivore', allergens: [], dislikes: [], dislikesText: '', mealsPerDay: 5,
      },
      measurements: [],     // {id, date, weight, waist, hips, chest, arm, thigh, neck}
      workouts: [],         // schede
      activeWorkoutId: null,
      sessions: [],         // allenamenti completati
      liveSession: null,    // allenamento in corso
      mealPlan: null,       // piano alimentare settimanale
      shoppingChecked: {},
      customFoods: [],
      onboarded: false,
    };
  }

  function emptyDB() {
    const id = U.uid();
    return {
      schema: SCHEMA,
      activeProfileId: id,
      profiles: [{ id, name: 'Profilo 1', color: COLORS[0], createdAt: new Date().toISOString() }],
      data: { [id]: emptyProfileData() },
      settings: { sound: true, vibrate: true, wakeLock: true, restDefault: 90 },
    };
  }

  /* Riempie i campi mancanti (compatibilità backup vecchi / nuove versioni) */
  function migrate(d) {
    if (!d || typeof d !== 'object' || !Array.isArray(d.profiles)) return emptyDB();
    d.schema = SCHEMA;
    d.data = d.data || {};
    d.settings = Object.assign({ sound: true, vibrate: true, wakeLock: true, restDefault: 90 }, d.settings || {});
    if (!d.profiles.length) { const e = emptyDB(); return e; }
    d.profiles.forEach((p, i) => {
      p.color = p.color || COLORS[i % COLORS.length];
      const base = emptyProfileData();
      const cur = d.data[p.id] || {};
      d.data[p.id] = Object.assign(base, cur, { bio: Object.assign(base.bio, cur.bio || {}) });
    });
    if (!d.profiles.find((p) => p.id === d.activeProfileId)) d.activeProfileId = d.profiles[0].id;
    return d;
  }

  /* ---------- IndexedDB ---------- */
  function openIDB() {
    return new Promise((resolve) => {
      if (!('indexedDB' in window)) return resolve(null);
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => req.result.createObjectStore('kv');
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch { resolve(null); }
    });
  }
  function idbGet(key) {
    return new Promise((resolve) => {
      if (!idb) return resolve(undefined);
      const tx = idb.transaction('kv', 'readonly');
      const r = tx.objectStore('kv').get(key);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => resolve(undefined);
    });
  }
  function idbSet(key, val) {
    return new Promise((resolve) => {
      if (!idb) return resolve(false);
      const tx = idb.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(val, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  }

  /* ---------- Foto esercizi ----------
     Salvate a parte (chiave 'photos' in IndexedDB), non nel db: niente localStorage, niente backup.
     Mappa { nome normalizzato: { name, src } } importata da un pacchetto JSON "ironlog.photos". */
  let photos = {};
  const photoKey = (name) => U.normName(name);
  function photo(name) { const p = photos[photoKey(name)]; return p ? p.src : null; }
  function photoCount() { return Object.keys(photos).length; }
  async function importPhotos(text) {
    let obj; try { obj = JSON.parse(text); } catch { throw new Error('File non valido'); }
    if (!obj || obj.type !== 'ironlog.photos' || typeof obj.photos !== 'object') throw new Error('Non è un pacchetto foto di IronLog');
    let n = 0;
    Object.values(obj.photos).forEach((p) => {
      if (p && p.name && typeof p.src === 'string' && p.src.startsWith('data:image/')) { photos[photoKey(p.name)] = { name: p.name, src: p.src }; n++; }
    });
    if (!(await idbSet('photos', photos))) throw new Error('Spazio non disponibile per le foto');
    return n;
  }
  async function clearPhotos() { photos = {}; await idbSet('photos', photos); }

  async function load() {
    idb = await openIDB();
    photos = (await idbGet('photos')) || {};
    let d = await idbGet(KEY);
    if (!d) {
      try { const raw = localStorage.getItem(LS_KEY); if (raw) d = JSON.parse(raw); } catch {}
    }
    db = migrate(d || emptyDB());
    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().catch(() => {});
    }
    return db;
  }

  let saveT = null;
  async function flush() {
    clearTimeout(saveT); saveT = null;
    if (!db) return;
    const ok = await idbSet(KEY, JSON.parse(JSON.stringify(db)));
    // copia di sicurezza in localStorage (se lo spazio lo consente)
    try { localStorage.setItem(LS_KEY, JSON.stringify(db)); } catch { if (!ok) U.toast('⚠️ Impossibile salvare i dati'); }
  }
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(flush, 250);
    listeners.forEach((fn) => fn());
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && saveT) flush(); });
  window.addEventListener('pagehide', () => { if (saveT) flush(); });

  /* ---------- Profili ---------- */
  const profile = () => db.profiles.find((p) => p.id === db.activeProfileId);
  const P = () => db.data[db.activeProfileId];

  function createProfile(name) {
    const id = U.uid();
    const color = COLORS[db.profiles.length % COLORS.length];
    db.profiles.push({ id, name: name || `Profilo ${db.profiles.length + 1}`, color, createdAt: new Date().toISOString() });
    db.data[id] = emptyProfileData();
    db.activeProfileId = id;
    save();
    return id;
  }
  function switchProfile(id) {
    if (db.data[id]) { db.activeProfileId = id; save(); }
  }
  function renameProfile(id, name) {
    const p = db.profiles.find((x) => x.id === id);
    if (p && name) { p.name = name; save(); }
  }
  function setProfileColor(id, color) {
    const p = db.profiles.find((x) => x.id === id);
    if (p) { p.color = color; save(); }
  }
  function deleteProfile(id) {
    if (db.profiles.length <= 1) return false;
    db.profiles = db.profiles.filter((p) => p.id !== id);
    delete db.data[id];
    if (db.activeProfileId === id) db.activeProfileId = db.profiles[0].id;
    save();
    return true;
  }

  /* ---------- Backup ---------- */
  function exportAll() {
    return JSON.stringify({ app: 'IronLog', type: 'backup', version: SCHEMA, exportedAt: new Date().toISOString(), db }, null, 2);
  }
  function exportProfile(id) {
    const p = db.profiles.find((x) => x.id === id);
    return JSON.stringify({ app: 'IronLog', type: 'profile', version: SCHEMA, exportedAt: new Date().toISOString(), profile: p, data: db.data[id] }, null, 2);
  }
  /**
   * mode: 'replace' (sostituisce tutto) | 'merge' (aggiunge i profili del backup come nuovi)
   */
  function importBackup(text, mode = 'merge') {
    let obj;
    try { obj = JSON.parse(text); } catch { throw new Error('File non valido: non è un JSON.'); }
    if (obj && obj.type === 'backup' && obj.db) {
      const incoming = migrate(obj.db);
      if (mode === 'replace') {
        db = incoming;
      } else {
        incoming.profiles.forEach((p) => {
          const nid = U.uid();
          db.profiles.push({ ...p, id: nid, name: uniqueName(p.name) });
          db.data[nid] = incoming.data[p.id];
        });
      }
      db = migrate(db);
      save();
      return incoming.profiles.length;
    }
    if (obj && obj.type === 'profile' && obj.data) {
      const nid = U.uid();
      db.profiles.push({ ...(obj.profile || {}), id: nid, name: uniqueName((obj.profile && obj.profile.name) || 'Profilo importato') });
      db.data[nid] = obj.data;
      db.activeProfileId = nid;
      db = migrate(db);
      save();
      return 1;
    }
    throw new Error('Il file non è un backup IronLog.');
  }
  function uniqueName(name) {
    let n = name, i = 2;
    while (db.profiles.some((p) => p.name === n)) n = `${name} (${i++})`;
    return n;
  }
  function resetAll() {
    db = emptyDB();
    save();
  }

  return {
    load, save, flush, profile, P, createProfile, switchProfile, renameProfile, setProfileColor, deleteProfile,
    exportAll, exportProfile, importBackup, resetAll, COLORS,
    photo, photoCount, importPhotos, clearPhotos,
    get db() { return db; },
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    emptyProfileData,
  };
})();
