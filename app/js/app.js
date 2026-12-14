/* Router, header, cambio profilo, backup, installazione */
'use strict';

const App = (() => {
  const TITLES = { home: 'IronLog', workout: 'Allenamento', nutrition: 'Nutrizione', progress: 'Progressi', profile: 'Profilo' };
  let route = { tab: 'home', screen: '', id: '' };
  let installEvt = null;

  function parseHash() {
    const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    const [tab, screen = '', ...rest] = h.split('/');
    return { tab: TITLES[tab] ? tab : 'home', screen, id: rest.join('/') };
  }
  function go(tab, screen = '', id = '', { replace = false } = {}) {
    const h = '#' + [tab, screen, id ? encodeURIComponent(id) : ''].filter((x, i) => x || i === 0).join('/');
    if (replace) history.replaceState(null, '', h); else if (location.hash !== h) history.pushState(null, '', h);
    route = parseHash();
    render(true);
  }
  function back(fallbackTab) {
    if (history.length > 1) history.back(); else go(fallbackTab || route.tab);
  }

  function renderHeader() {
    const p = Store.profile();
    U.$('#profileName').textContent = p.name;
    const av = U.$('#profileAvatar');
    av.textContent = (p.name.trim()[0] || '?').toUpperCase();
    av.style.background = p.color;
    U.$('#topbarTitle').textContent = TITLES[route.tab];
    U.$$('#tabbar button').forEach((b) => b.classList.toggle('active', b.dataset.tab === route.tab));
  }

  function render(scrollTop = false) {
    Foods.setCustom(Store.P().customFoods);
    renderHeader();
    const view = U.$('#view');
    const v = Views[route.tab];
    view.onclick = null; view.oninput = null; // gli handler delegati appartengono alla vista precedente
    try {
      v.render(view, route);
    } catch (e) {
      console.error(e);
      view.innerHTML = `<div class="card"><h3>Errore</h3><p class="muted small">${U.esc(e.message)}</p></div>`;
    }
    if (scrollTop) window.scrollTo(0, 0);
    if (window.Timer) Timer.paint();
  }

  /* ---------- Cambio profilo ---------- */
  function openProfiles() {
    const db = Store.db;
    const s = U.openSheet({
      title: 'Profili',
      html: `<div class="list">${db.profiles.map((p) => {
        const P = db.data[p.id];
        const sessions = P.sessions.length;
        return `<button class="list-item" data-pid="${p.id}">
          <span class="avatar lg" style="background:${p.color}">${U.esc((p.name[0] || '?').toUpperCase())}</span>
          <span class="grow"><b>${U.esc(p.name)}</b><br><span class="muted small">${sessions} allenamenti · ${P.workouts.length} schede</span></span>
          ${p.id === db.activeProfileId ? '<span class="badge accent">Attivo</span>' : ''}
        </button>`;
      }).join('')}</div>
      <button class="btn block" style="margin-top:12px" data-new>+ Nuovo profilo</button>`,
    });
    U.$$('[data-pid]', s.el).forEach((b) => b.onclick = () => {
      Store.switchProfile(b.dataset.pid);
      s.close();
      if (window.Timer) Timer.syncFromProfile();
      go('home');
      U.toast(`Profilo: ${Store.profile().name}`);
    });
    U.$('[data-new]', s.el).onclick = async () => {
      s.close();
      const name = await U.promptDialog('Nuovo profilo', { placeholder: 'Nome (es. Marco)', ok: 'Crea' });
      if (name === null) return;
      Store.createProfile(name || undefined);
      if (window.Timer) Timer.syncFromProfile();
      go('profile');
      U.toast('Profilo creato: completa i tuoi dati');
    };
  }

  /* ---------- Impostazioni & backup ---------- */
  function openSettings() {
    const st = Store.db.settings;
    const s = U.openSheet({
      title: 'Backup e impostazioni',
      html: `
      <h4>Backup</h4>
      <p class="muted small">I dati restano solo su questo dispositivo. Esporta un backup regolarmente (es. su Google Drive) per non perdere lo storico.</p>
      <div class="list">
        <button class="list-item" data-act="exportAll"><span class="grow"><b>Esporta backup completo</b><br><span class="muted small">Tutti i profili in un file .json</span></span><span class="chev">›</span></button>
        <button class="list-item" data-act="exportProfile"><span class="grow"><b>Esporta solo “${U.esc(Store.profile().name)}”</b><br><span class="muted small">Per spostarlo su un altro telefono</span></span><span class="chev">›</span></button>
        <button class="list-item" data-act="import"><span class="grow"><b>Importa backup</b><br><span class="muted small">Da file .json esportato da IronLog</span></span><span class="chev">›</span></button>
      </div>
      <p class="tiny muted" style="margin-top:6px">Ultimo backup: ${st.lastBackup ? U.fmtDate(st.lastBackup, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'mai'}</p>

      <h4 style="margin-top:18px">Timer di recupero</h4>
      <div class="card tight gap-s">
        <label class="check"><input type="checkbox" data-set="sound" ${st.sound ? 'checked' : ''}> Avviso sonoro a fine recupero</label>
        <label class="check"><input type="checkbox" data-set="vibrate" ${st.vibrate ? 'checked' : ''}> Vibrazione</label>
        <label class="check"><input type="checkbox" data-set="wakeLock" ${st.wakeLock ? 'checked' : ''}> Schermo sempre acceso durante l’allenamento</label>
        <label class="check"><input type="checkbox" data-set="notify" ${st.notify ? 'checked' : ''}> Notifica se l’app è in background</label>
        <div class="row" style="margin-top:6px"><span class="grow small">Recupero predefinito (sec)</span><input class="input" style="width:90px" type="number" inputmode="numeric" data-set="restDefault" value="${st.restDefault}"></div>
      </div>

      <h4 style="margin-top:18px">App</h4>
      <div class="list">
        <button class="list-item ${installEvt ? '' : 'hidden'}" data-act="install"><span class="grow"><b>Installa l’app</b><br><span class="muted small">Aggiungi IronLog alla schermata Home</span></span><span class="chev">›</span></button>
        <button class="list-item" data-act="reset"><span class="grow"><b style="color:var(--danger)">Cancella tutti i dati</b><br><span class="muted small">Elimina profili e storico da questo dispositivo</span></span></button>
      </div>
      <p class="tiny muted center" style="margin-top:14px">IronLog · dati salvati in locale · <span id="storageInfo"></span></p>`,
    });
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage.estimate().then((e) => { const el = U.$('#storageInfo', s.el); if (el) el.textContent = `${U.fmt((e.usage || 0) / 1024, 0)} KB usati`; });
    }
    U.$$('[data-set]', s.el).forEach((inp) => inp.onchange = async () => {
      const k = inp.dataset.set;
      if (inp.type === 'checkbox') {
        st[k] = inp.checked;
        if (k === 'notify' && inp.checked && 'Notification' in window) {
          const perm = await Notification.requestPermission();
          if (perm !== 'granted') { st.notify = false; inp.checked = false; U.toast('Permesso notifiche negato'); }
        }
      } else st[k] = U.clamp(parseInt(inp.value, 10) || 90, 10, 900);
      Store.save();
    });
    const act = (name, fn) => { const b = U.$(`[data-act="${name}"]`, s.el); if (b) b.onclick = fn; };
    act('exportAll', async () => {
      const r = await U.shareOrDownload(`ironlog-backup-${U.todayISO()}.json`, Store.exportAll());
      if (r !== 'aborted') { st.lastBackup = new Date().toISOString(); Store.save(); U.toast('Backup esportato ✓'); }
    });
    act('exportProfile', async () => {
      const p = Store.profile();
      await U.shareOrDownload(`ironlog-${U.normName(p.name).replace(/ /g, '-')}-${U.todayISO()}.json`, Store.exportProfile(p.id));
    });
    act('import', async () => {
      const f = await U.pickFile();
      if (!f) return;
      let obj; try { obj = JSON.parse(f.text); } catch { U.toast('File non valido'); return; }
      let mode = 'merge';
      if (obj.type === 'backup') {
        const n = (obj.db && obj.db.profiles || []).length;
        const replace = await U.confirmDialog(`Il backup contiene ${n} profil${n === 1 ? 'o' : 'i'}. Vuoi SOSTITUIRE tutti i dati attuali? (Annulla = aggiungili come nuovi profili)`, { ok: 'Sostituisci tutto', danger: true, title: 'Importa backup' });
        mode = replace ? 'replace' : 'merge';
      }
      try {
        const n = Store.importBackup(f.text, mode);
        s.close();
        if (window.Timer) Timer.syncFromProfile();
        go('home');
        U.toast(`Importat${n === 1 ? 'o 1 profilo' : `i ${n} profili`} ✓`);
      } catch (e) { U.toast(e.message, 3500); }
    });
    act('install', async () => { if (installEvt) { installEvt.prompt(); await installEvt.userChoice; installEvt = null; s.close(); } });
    act('reset', async () => {
      if (!(await U.confirmDialog('Tutti i profili, le schede, lo storico e i piani verranno eliminati da questo dispositivo. L’operazione non si può annullare. Esporta prima un backup!', { ok: 'Elimina tutto', danger: true }))) return;
      if (!(await U.confirmDialog('Confermi davvero? Non sarà possibile recuperare i dati.', { ok: 'Sì, elimina', danger: true }))) return;
      Store.resetAll();
      s.close();
      go('home');
    });
  }

  async function init() {
    await Store.load();
    route = parseHash();
    U.$$('#tabbar button').forEach((b) => b.onclick = () => go(b.dataset.tab));
    U.$('#profileChip').onclick = openProfiles;
    U.$('#settingsBtn').onclick = openSettings;
    const onNav = () => {
      const r = parseHash();
      if (r.tab === route.tab && r.screen === route.screen && r.id === route.id) return;
      U.closeAllSheets(); route = r; render(true);
    };
    window.addEventListener('popstate', onNav);
    window.addEventListener('hashchange', onNav);
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; });
    if (window.Timer) Timer.syncFromProfile();
    render();
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }

  return { go, back, render, init, get route() { return route; }, openProfiles, openSettings };
})();

App.init();
