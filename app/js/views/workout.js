/* Allenamento: schede (import JSON / manuale), workout live, timer di recupero, storico */
'use strict';

/* ===================== Timer di recupero ===================== */
const Timer = (() => {
  let state = null; // { endAt, total, label, finished }
  let iv = null;
  let audioCtx = null;
  let hideT = null;

  function unlockAudio() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch {}
  }
  function beep() {
    if (!audioCtx) return;
    const t0 = audioCtx.currentTime;
    [0, 0.28, 0.56].forEach((d, i) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'sine'; o.frequency.value = i === 2 ? 1320 : 880;
      g.gain.setValueAtTime(0.0001, t0 + d);
      g.gain.exponentialRampToValueAtTime(0.5, t0 + d + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + (i === 2 ? 0.45 : 0.2));
      o.connect(g).connect(audioCtx.destination);
      o.start(t0 + d); o.stop(t0 + d + 0.5);
    });
  }
  function persist() {
    const ls = Store.P().liveSession;
    if (ls) { ls.timer = state ? { endAt: state.endAt, total: state.total, label: state.label } : null; Store.save(); }
    syncNative();
  }
  function syncNative() {
    if (!Native.isApp) return;
    const st = Store.db.settings;
    if (state && !state.finished) Native.timerSet(state.endAt, state.label, st.sound, st.vibrate);
    else Native.timerCancel();
  }
  function start(sec, label = 'Recupero') {
    unlockAudio();
    clearTimeout(hideT);
    state = { endAt: Date.now() + sec * 1000, total: sec, label, finished: false };
    persist(); loop(); paint();
  }
  function add(sec) {
    if (!state) return;
    if (state.finished) { start(Math.max(5, sec), state.label); return; }
    state.endAt += sec * 1000; state.total = Math.max(1, state.total + sec);
    if (state.endAt < Date.now()) state.endAt = Date.now();
    persist(); paint();
  }
  function stop() { state = null; clearTimeout(hideT); persist(); paint(); }
  function syncFromProfile() {
    const ls = Store.P().liveSession;
    state = null;
    if (ls && ls.timer && ls.timer.endAt > Date.now() - 5000) state = { ...ls.timer, finished: false };
    syncNative(); loop(); paint();
  }
  function loop() {
    clearInterval(iv);
    if (state) iv = setInterval(tick, 250);
  }
  function tick() {
    if (!state) { clearInterval(iv); return; }
    if (!state.finished && Date.now() >= state.endAt) {
      state.finished = true;
      alarm();
      hideT = setTimeout(() => { if (state && state.finished) stop(); }, 12000);
    }
    paint();
  }
  function alarm() {
    const st = Store.db.settings;
    if (st.sound) beep();
    if (st.vibrate) Native.vibrate([300, 120, 300, 120, 600]);
    if (!Native.isApp && st.notify && document.hidden && 'Notification' in window && Notification.permission === 'granted') {
      const opts = { body: 'Recupero finito: prossima serie! 💪', icon: 'icons/icon-192.png', vibrate: [300, 120, 300], tag: 'rest' };
      if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then((r) => r.showNotification('IronLog', opts));
      else try { new Notification('IronLog', opts); } catch {}
    }
  }
  function paint() {
    const el = U.$('#restTimer');
    const view = U.$('#view');
    if (!state) { el.classList.add('hidden'); el.classList.remove('finished'); view.classList.remove('has-timer'); return; }
    el.classList.remove('hidden'); view.classList.add('has-timer');
    const rem = Math.max(0, state.endAt - Date.now());
    const frac = state.finished ? 1 : 1 - rem / (state.total * 1000);
    el.classList.toggle('finished', state.finished);
    const C = 2 * Math.PI * 23;
    if (!el.dataset.built) {
      el.innerHTML = `<svg class="rest-ring" viewBox="0 0 54 54"><circle cx="27" cy="27" r="23" fill="none" stroke="#323843" stroke-width="5"/>
        <circle class="ring-fg" cx="27" cy="27" r="23" fill="none" stroke="#b8f03c" stroke-width="5" stroke-linecap="round" transform="rotate(-90 27 27)" stroke-dasharray="${C}"/></svg>
        <div class="grow"><div class="rest-time"></div><div class="rest-label"></div></div>
        <button class="btn sm" data-t="-15">−15</button><button class="btn sm" data-t="15">+15</button><button class="btn sm primary" data-t="skip">OK</button>`;
      el.dataset.built = '1';
      el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-t]'); if (!b) return;
        unlockAudio();
        if (b.dataset.t === 'skip') stop(); else add(+b.dataset.t);
      });
    }
    el.querySelector('.ring-fg').setAttribute('stroke-dashoffset', String(C * frac));
    el.querySelector('.rest-time').textContent = state.finished ? 'Via! 💪' : U.fmtDur(rem + 999);
    el.querySelector('.rest-label').textContent = state.finished ? 'Recupero finito — prossima serie' : state.label;
  }
  return { start, stop, add, paint, syncFromProfile, unlockAudio, get active() { return !!state; } };
})();
window.Timer = Timer;

/* ===================== Vista Allenamento ===================== */
Views.workout = (() => {
  let elapsedIv = null;
  let wakeLock = null;

  async function keepAwake(on) {
    if (Native.isApp) { Native.keepAwake(on && Store.db.settings.wakeLock); return; }
    try {
      if (on && Store.db.settings.wakeLock && 'wakeLock' in navigator) {
        if (!wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
      } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch {}
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && App.route.tab === 'workout' && App.route.screen === 'live') keepAwake(true);
    if (!document.hidden) Timer.paint();
  });

  function render(el, route) {
    clearInterval(elapsedIv);
    if (route.screen !== 'live') keepAwake(false);
    if (route.screen === 'edit') return renderEdit(el, route.id);
    if (route.screen === 'live') return renderLive(el);
    return renderList(el);
  }

  /* ---------- Elenco schede ---------- */
  function nextDay(P, w) {
    const last = [...P.sessions].filter((s) => s.workoutId === w.id).sort((a, b) => b.start.localeCompare(a.start))[0];
    if (!last) return w.days[0];
    const i = w.days.findIndex((d) => d.id === last.dayId);
    return w.days[(i + 1) % w.days.length] || w.days[0];
  }

  function renderList(el) {
    const P = Store.P();
    const ls = P.liveSession;
    const workouts = [...P.workouts].sort((a, b) => (b.id === P.activeWorkoutId) - (a.id === P.activeWorkoutId));
    const sessions = [...P.sessions].sort((a, b) => b.start.localeCompare(a.start));

    el.innerHTML = `
      ${ls ? `<div class="card accent"><div class="row"><div class="grow"><h4>In corso</h4><b>${U.esc(ls.workoutName)} · ${U.esc(ls.dayName)}</b>
        <div class="muted small">Iniziato alle ${new Date(ls.start).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</div></div>
        <button class="btn primary" data-act="resume">Riprendi</button></div></div>` : ''}

      <div class="section-title"><h3>Le mie schede ${Help.q('next')}</h3></div>
      ${workouts.length ? workouts.map((w) => {
        const nd = nextDay(P, w);
        const isActive = w.id === P.activeWorkoutId;
        return `<div class="card ${isActive ? '' : ''}" style="margin-bottom:10px">
          <div class="row"><div class="grow"><b style="font-size:16px">${U.esc(w.name)}</b> ${isActive ? '<span class="badge accent">Attiva</span>' : ''}
            <div class="muted small">${w.days.length} giorn${w.days.length === 1 ? 'o' : 'i'} · ${w.days.reduce((s, d) => s + d.exercises.length, 0)} esercizi</div></div>
            <button class="btn sm" data-edit="${w.id}">Modifica</button></div>
          <div class="list" style="margin-top:10px">${w.days.map((d) => `
            <div class="list-item" style="padding:10px 12px">
              <div class="grow" data-preview="${w.id}|${d.id}" style="cursor:pointer"><b>${U.esc(d.name)}</b> ${d.id === nd.id && isActive ? '<span class="badge accent">Prossimo</span>' : ''}
                <div class="muted small ellipsis">${d.exercises.map((e) => U.esc(e.name)).join(' · ') || 'Nessun esercizio'}</div></div>
              <button class="btn sm ${d.id === nd.id && isActive ? 'primary' : ''}" data-start="${w.id}|${d.id}" ${d.exercises.length ? '' : 'disabled'}>Avvia</button>
            </div>`).join('')}</div>
          ${!isActive ? `<button class="btn xs ghost" style="margin-top:8px" data-activate="${w.id}">Imposta come scheda attiva</button>` : ''}
        </div>`;
      }).join('') : `<div class="card empty"><div class="big">📋</div><p><b>Nessuna scheda</b></p><p class="small muted">Importa la tua scheda dagli screenshot (tramite Claude) o creala a mano.</p></div>`}

      <div class="btn-row" style="margin-top:10px">
        <button class="btn primary" data-act="import">Importa da JSON</button>
        <button class="btn" data-act="create">Crea a mano</button>
      </div>
      <button class="btn ghost block sm" style="margin-top:8px" data-act="prompt">📸 Come importare dagli screenshot</button>
      <button class="btn block" style="margin-top:8px" data-act="library">📖 Libreria esercizi e alternative</button>

      <div class="section-title"><h3>Storico allenamenti ${Help.q('volume')}</h3><button class="btn xs ghost" data-act="exercises">Esercizi →</button></div>
      ${sessions.length ? `<div class="list">${sessions.slice(0, 15).map((s) => {
        const sets = s.exercises.reduce((n, e) => n + e.sets.filter((x) => x.done).length, 0);
        const vol = sessionVolume(s);
        return `<button class="list-item" data-session="${s.id}"><div class="grow"><b>${U.esc(s.dayName)}</b> <span class="muted small">· ${U.esc(s.workoutName)}</span>
          <div class="muted small">${U.fmtDate(s.start, { weekday: 'short', day: 'numeric', month: 'short' })} · ${U.fmtDur(new Date(s.end) - new Date(s.start))} · ${sets} serie · ${U.fmt(vol)} kg</div></div><span class="chev">›</span></button>`;
      }).join('')}</div>${sessions.length > 15 ? `<p class="tiny muted center" style="margin-top:8px">Mostrati gli ultimi 15 di ${sessions.length}</p>` : ''}` : '<p class="muted small">Ancora nessun allenamento completato.</p>'}
    `;

    const on = (sel, fn) => U.$$(sel, el).forEach((b) => b.addEventListener('click', () => fn(b)));
    on('[data-act="resume"]', () => App.go('workout', 'live'));
    on('[data-edit]', (b) => App.go('workout', 'edit', b.dataset.edit));
    on('[data-start]', (b) => { const [w, d] = b.dataset.start.split('|'); startSession(w, d); });
    on('[data-preview]', (b) => { const [w, d] = b.dataset.preview.split('|'); openDayPreview(w, d); });
    on('[data-activate]', (b) => { P.activeWorkoutId = b.dataset.activate; Store.save(); renderList(el); });
    on('[data-act="import"]', () => openImport());
    on('[data-act="library"]', () => openLibrary());
    on('[data-act="create"]', async () => {
      const name = await U.promptDialog('Nuova scheda', { placeholder: 'Es. Scheda Ipertrofia A/B', ok: 'Crea' });
      if (name === null) return;
      const w = { id: U.uid(), name: name || 'Nuova scheda', notes: '', createdAt: new Date().toISOString(), days: [{ id: U.uid(), name: 'Giorno A', notes: '', exercises: [] }] };
      P.workouts.push(w);
      if (!P.activeWorkoutId) P.activeWorkoutId = w.id;
      Store.save();
      App.go('workout', 'edit', w.id);
    });
    on('[data-act="prompt"]', openPromptHelp);
    on('[data-act="exercises"]', () => App.go('progress', 'strength'));
    on('[data-session]', (b) => openSessionDetail(b.dataset.session, () => renderList(el)));
  }

  function sessionVolume(s) {
    return s.exercises.reduce((v, e) => v + e.sets.reduce((a, x) => a + (x.done && x.w && x.r ? x.w * x.r : 0), 0), 0);
  }

  /* ---------- Import ---------- */
  function openPromptHelp() {
    const s = U.openSheet({
      title: 'Importa dagli screenshot',
      html: `<ol class="small" style="padding-left:18px;margin:0 0 12px">
          <li>Apri l’app <b>Claude</b> e allega gli screenshot della tua scheda.</li>
          <li>Incolla il prompt qui sotto (tasto “Copia prompt”) e invia.</li>
          <li>Copia il JSON che ricevi e incollalo in <b>Importa da JSON</b>.</li></ol>
        <pre id="promptTxt">${U.esc(Calc.WORKOUT_PROMPT)}</pre>
        <div class="btn-row" style="margin-top:12px"><button class="btn primary" data-copy>Copia prompt</button><button class="btn" data-imp>Importa JSON</button></div>`,
    });
    U.$('[data-copy]', s.el).onclick = async () => { U.toast((await U.copyText(Calc.WORKOUT_PROMPT)) ? 'Prompt copiato ✓' : 'Copia non riuscita'); };
    U.$('[data-imp]', s.el).onclick = () => { s.close(); openImport(); };
  }

  function openImport() {
    const P = Store.P();
    let parsed = null;
    const s = U.openSheet({
      title: 'Importa scheda da JSON',
      html: `<p class="small muted">Incolla il JSON generato da Claude dai tuoi screenshot, oppure carica un file .json.</p>
        <textarea class="input" id="jsonIn" rows="9" placeholder='{ "name": "Scheda A/B", "days": [ ... ] }'></textarea>
        <div class="btn-row" style="margin-top:8px"><button class="btn sm" data-file>📁 Carica file</button><button class="btn sm" data-paste>📋 Incolla</button><button class="btn sm" data-help>❓ Prompt</button><button class="btn sm" data-repo>📚 Schede salvate</button></div>
        <div id="preview" style="margin-top:12px"></div>
        <button class="btn primary block" style="margin-top:12px" data-go disabled>Importa</button>`,
    });
    const ta = U.$('#jsonIn', s.el);
    const prev = U.$('#preview', s.el);
    const go = U.$('[data-go]', s.el);
    const check = () => {
      parsed = null; go.disabled = true;
      if (!ta.value.trim()) { prev.innerHTML = ''; return; }
      try {
        parsed = Calc.parseWorkoutJSON(ta.value);
        prev.innerHTML = parsed.map((w) => `<div class="card tight"><b>${U.esc(w.name)}</b>
          ${w.days.map((d) => `<div style="margin-top:8px"><div class="small"><b>${U.esc(d.name)}</b> <span class="muted">(${d.exercises.length} esercizi)</span></div>
          ${d.exercises.map((e) => `<div class="tiny muted">• ${U.esc(e.name)} — ${e.sets}×${U.esc(e.reps)}${e.rest ? ' · rec ' + U.fmtRest(e.rest) : ''}${e.weight ? ' · ' + U.fmt(e.weight, 2) + ' kg' : ''}${e.superset ? ' · SS ' + U.esc(e.superset) : ''}</div>`).join('')}</div>`).join('')}</div>`).join('');
        go.disabled = false;
      } catch (e) { prev.innerHTML = `<p class="small" style="color:var(--danger)">${U.esc(e.message)}</p>`; }
    };
    ta.addEventListener('input', U.debounce(check, 250));
    U.$('[data-file]', s.el).onclick = async () => { const f = await U.pickFile(); if (f) { ta.value = f.text; check(); } };
    U.$('[data-paste]', s.el).onclick = async () => { if (Native.isApp) { ta.value = Native.paste(); check(); return; } try { ta.value = await navigator.clipboard.readText(); check(); } catch { U.toast('Incolla manualmente nel riquadro'); ta.focus(); } };
    U.$('[data-help]', s.el).onclick = () => { s.close(); openPromptHelp(); };
    /* Schede pubblicate insieme all'app (cartella schede/ del repository GitHub) */
    const loadRepo = async (file) => {
      const res = await fetch('schede/' + encodeURIComponent(file), { cache: 'no-store' });
      if (!res.ok) throw new Error('File non trovato');
      ta.value = await res.text(); check();
    };
    U.$('[data-repo]', s.el).onclick = async () => {
      try {
        const res = await fetch('schede/index.json', { cache: 'no-store' });
        const list = res.ok ? await res.json() : [];
        if (!Array.isArray(list) || !list.length) { U.toast('Nessuna scheda pubblicata nel repository'); return; }
        if (list.length === 1) { await loadRepo(list[0].file); return; }
        prev.innerHTML = `<div class="small muted" style="margin-bottom:6px">Scegli il file da caricare:</div>` +
          list.map((x, i) => `<button class="btn sm block" style="margin-top:6px" data-rf="${i}">${U.esc(x.name || x.file)}</button>`).join('');
        U.$$('[data-rf]', prev).forEach((b) => { b.onclick = () => loadRepo(list[+b.dataset.rf].file).catch((e) => U.toast(e.message)); });
      } catch { U.toast('Schede non raggiungibili: serve la connessione e l’app pubblicata su GitHub Pages'); }
    };
    go.onclick = () => {
      if (!parsed) return;
      parsed.forEach((w) => P.workouts.push(w));
      P.activeWorkoutId = parsed[0].id;
      Store.save();
      s.close();
      U.toast(`Importat${parsed.length > 1 ? 'e ' + parsed.length + ' schede' : 'a “' + parsed[0].name + '”'} ✓`);
      App.render();
    };
  }

  /* ---------- Editor scheda ---------- */
  function renderEdit(el, id) {
    const P = Store.P();
    const w = P.workouts.find((x) => x.id === id);
    if (!w) { App.go('workout', '', '', { replace: true }); return; }
    const save = U.debounce(() => Store.save(), 300);

    el.innerHTML = `
      <div class="row" style="margin-bottom:10px"><button class="btn sm" data-act="back">‹ Schede</button><span class="grow"></span>
        <button class="btn sm" data-act="export">Esporta</button><button class="btn sm" data-act="dup">Duplica</button></div>
      <div class="card stack">
        <div class="field"><label>Nome scheda</label><input class="input" data-w="name" value="${U.esc(w.name)}"></div>
        <div class="field"><label>Note</label><input class="input" data-w="notes" value="${U.esc(w.notes || '')}" placeholder="Es. 8 settimane, deload alla 5ª"></div>
      </div>
      ${w.days.map((d, di) => `
        <div class="section-title"><h3 class="grow"><input class="input" style="height:38px;font-weight:700" data-day="${di}" value="${U.esc(d.name)}"></h3>
          <div class="row" style="margin-left:8px"><button class="icon-btn" data-dmove="${di}|-1" aria-label="Sposta su">↑</button><button class="icon-btn" data-dmove="${di}|1" aria-label="Sposta giù">↓</button><button class="icon-btn" data-ddel="${di}" aria-label="Elimina giorno" style="color:var(--danger)">✕</button></div></div>
        ${d.exercises.map((e, ei) => { const first = ei === 0 && !w.days.slice(0, di).some((x) => x.exercises.length); return `
          <div class="ex-edit">
            <div class="row"><input class="input grow" data-ex="${di}|${ei}|name" list="exNames" value="${U.esc(e.name)}" placeholder="Esercizio">
              <button class="icon-btn" data-emove="${di}|${ei}|-1" aria-label="Su">↑</button><button class="icon-btn" data-emove="${di}|${ei}|1" aria-label="Giù">↓</button><button class="icon-btn" data-edel="${di}|${ei}" style="color:var(--danger)" aria-label="Elimina">✕</button></div>
            <div class="grid-3" style="margin-top:8px;grid-template-columns:repeat(4,1fr)">
              <div class="field"><label>Serie ${first ? Help.q('setsreps') : ''}</label><input class="input" type="number" inputmode="numeric" data-ex="${di}|${ei}|sets" value="${e.sets}"></div>
              <div class="field"><label>Rip.</label><input class="input" data-ex="${di}|${ei}|reps" value="${U.esc(e.reps)}"></div>
              <div class="field"><label>Rec. s ${first ? Help.q('rest') : ''}</label><input class="input" type="number" inputmode="numeric" data-ex="${di}|${ei}|rest" value="${e.rest ?? ''}"></div>
              <div class="field"><label>Kg</label><input class="input" type="number" inputmode="decimal" step="0.5" data-ex="${di}|${ei}|weight" value="${e.weight ?? ''}"></div>
            </div>
            <div class="grid-3" style="margin-top:8px">
              <div class="field"><label>Tempo ${first ? Help.q('tempo') : ''}</label><input class="input" data-ex="${di}|${ei}|tempo" value="${U.esc(e.tempo || '')}" placeholder="3-0-1"></div>
              <div class="field"><label>RPE/RIR ${first ? Help.q('rpe') : ''}</label><input class="input" data-ex="${di}|${ei}|rpe" value="${U.esc(e.rpe || '')}" placeholder="RIR 2"></div>
              <div class="field"><label>Superserie ${first ? Help.q('superset') : ''}</label><input class="input" data-ex="${di}|${ei}|superset" value="${U.esc(e.superset || '')}" placeholder="A"></div>
            </div>
            <input class="input" style="margin-top:8px" data-ex="${di}|${ei}|notes" value="${U.esc(e.notes || '')}" placeholder="Note (tecnica, varianti…)">
          </div>`; }).join('')}
        <button class="btn sm block" style="margin-top:8px" data-addex="${di}">+ Esercizio</button>
      `).join('')}
      <button class="btn block" style="margin-top:18px" data-act="addday">+ Aggiungi giorno</button>
      <button class="btn danger block" style="margin-top:10px" data-act="delete">Elimina scheda</button>
      <datalist id="exNames">${Guide.names().map((n) => `<option value="${U.esc(n)}">`).join('')}</datalist>
    `;

    U.$$('[data-w]', el).forEach((i) => i.addEventListener('input', () => { w[i.dataset.w] = i.value; save(); }));
    U.$$('[data-day]', el).forEach((i) => i.addEventListener('input', () => { w.days[+i.dataset.day].name = i.value; save(); }));
    U.$$('[data-ex]', el).forEach((i) => i.addEventListener('input', () => {
      const [di, ei, k] = i.dataset.ex.split('|');
      const ex = w.days[+di].exercises[+ei];
      if (k === 'sets') ex.sets = Math.max(1, parseInt(i.value, 10) || 1);
      else if (k === 'rest') ex.rest = U.num(i.value);
      else if (k === 'weight') ex.weight = U.num(i.value);
      else ex[k] = i.value;
      save();
    }));
    const rerender = () => { Store.save(); const y = window.scrollY; renderEdit(el, id); window.scrollTo(0, y); };
    const swap = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; };
    const on = (sel, fn) => U.$$(sel, el).forEach((b) => b.addEventListener('click', () => fn(b)));
    on('[data-dmove]', (b) => { const [di, d] = b.dataset.dmove.split('|').map(Number); swap(w.days, di, d); rerender(); });
    on('[data-ddel]', async (b) => {
      const di = +b.dataset.ddel;
      if (!(await U.confirmDialog(`Eliminare “${w.days[di].name}”?`, { ok: 'Elimina', danger: true }))) return;
      w.days.splice(di, 1); rerender();
    });
    on('[data-emove]', (b) => { const [di, ei, d] = b.dataset.emove.split('|').map(Number); swap(w.days[di].exercises, ei, d); rerender(); });
    on('[data-edel]', (b) => { const [di, ei] = b.dataset.edel.split('|').map(Number); w.days[di].exercises.splice(ei, 1); rerender(); });
    on('[data-addex]', (b) => { w.days[+b.dataset.addex].exercises.push(Calc.normExercise({ name: '', sets: 3, reps: '10', rest: Store.db.settings.restDefault })); rerender(); });
    on('[data-act="addday"]', () => { w.days.push({ id: U.uid(), name: `Giorno ${String.fromCharCode(65 + w.days.length)}`, notes: '', exercises: [] }); rerender(); });
    on('[data-act="back"]', () => { Store.save(); App.go('workout'); });
    on('[data-act="export"]', () => U.shareOrDownload(`scheda-${U.normName(w.name).replace(/ /g, '-')}.json`, Calc.workoutToJSON(w)));
    on('[data-act="dup"]', () => {
      const copy = Calc.parseWorkoutJSON(Calc.workoutToJSON(w))[0];
      copy.name = w.name + ' (copia)';
      P.workouts.push(copy); Store.save(); App.go('workout', 'edit', copy.id, { replace: true }); U.toast('Scheda duplicata');
    });
    on('[data-act="delete"]', async () => {
      if (!(await U.confirmDialog(`Eliminare la scheda “${w.name}”? Lo storico degli allenamenti resta salvato.`, { ok: 'Elimina', danger: true }))) return;
      P.workouts = P.workouts.filter((x) => x.id !== w.id);
      if (P.activeWorkoutId === w.id) P.activeWorkoutId = P.workouts[0] ? P.workouts[0].id : null;
      Store.save(); App.go('workout', '', '', { replace: true });
    });
  }

  /* ---------- Sessione live ---------- */
  async function startSession(workoutId, dayId) {
    const P = Store.P();
    if (P.liveSession) {
      const ok = await U.confirmDialog(`C’è già un allenamento in corso (${P.liveSession.dayName}). Vuoi scartarlo e iniziarne uno nuovo?`, { ok: 'Scarta e inizia', danger: true });
      if (!ok) { App.go('workout', 'live'); return; }
    }
    const w = P.workouts.find((x) => x.id === workoutId);
    const d = w.days.find((x) => x.id === dayId);
    Timer.unlockAudio();
    P.liveSession = {
      id: U.uid(), workoutId, workoutName: w.name, dayId, dayName: d.name, start: new Date().toISOString(), timer: null,
      exercises: d.exercises.map((e) => ({ id: U.uid(), name: e.name, target: { ...e }, sets: Array.from({ length: e.sets }, () => ({ w: null, r: null, done: false })) })),
    };
    P.activeWorkoutId = workoutId;
    Store.save();
    Timer.syncFromProfile();
    App.go('workout', 'live');
  }

  function firstInt(s) { const m = String(s || '').match(/\d+/); return m ? +m[0] : null; }

  function renderLive(el) {
    const P = Store.P();
    const ls = P.liveSession;
    if (!ls) { App.go('workout', '', '', { replace: true }); return; }
    keepAwake(true);

    const prevMap = {};
    ls.exercises.forEach((e) => { const h = Calc.exerciseHistory(P, e.name, ls.id); prevMap[e.id] = h; });

    const exHTML = (e, ei) => {
      const t = e.target || {};
      const hist = prevMap[e.id] || [];
      const last = hist[0];
      const prevSets = last ? last.ex.sets.filter((s) => s.done) : [];
      const bestEver = hist.reduce((b, h) => (h.best && (!b || h.best.e1rm > b) ? h.best.e1rm : b), 0);
      const meta = [`${e.sets.length} × ${U.esc(t.reps || '?')}`, t.rest ? `Rec ${U.fmtRest(t.rest)}` : '', t.weight ? `${U.fmt(t.weight, 2)} kg` : '', t.tempo ? `Tempo ${U.esc(t.tempo)}` : '', t.rpe ? U.esc(t.rpe) : ''].filter(Boolean).join(' · ');
      return `<div class="ex-card" data-ei="${ei}">
        <div class="ex-head">
          <div class="row">${thumbSrc(e.name) ? `<img class="ex-thumb" data-photo="${ei}" src="${U.esc(thumbSrc(e.name))}" alt="">` : ''}<div class="ex-title grow" data-photo="${ei}">${U.esc(e.name)} <span class="ex-info" title="Come si esegue">ⓘ</span>${t.superset ? `<span class="superset-tag">SS ${U.esc(t.superset)}</span> ${Help.q('superset')}` : ''}</div>
            <button class="btn xs ghost" data-hist="${ei}">Storico</button></div>
          <div class="ex-meta">${meta}${ei === 0 ? ' ' + Help.q('setsreps') : ''}</div>
          ${t.notes ? `<div class="ex-note">📝 ${U.esc(t.notes)}</div>` : ''}
          <div class="ex-prev">${last ? `↺ Ultima volta (${U.fmtDate(last.date, { day: 'numeric', month: 'short' })}): <b>${U.esc(Calc.summarizeSets(last.ex.sets))}</b>` : '<span class="muted">Prima volta con questo esercizio</span>'}
            ${bestEver ? `<span class="grow right tiny muted" style="white-space:nowrap">1RM ${U.fmt(bestEver, 1)}${ei === 0 ? ' ' + Help.q('rm') : ''}</span>` : ''}</div>
        </div>
        <table class="set-table"><thead><tr><th>#</th><th>Prec. ${ei === 0 ? Help.q('prev') : ''}</th><th>Kg</th><th>Rip</th><th></th></tr></thead><tbody>
        ${e.sets.map((s, si) => {
          const p = prevSets[si] || prevSets[prevSets.length - 1];
          const phW = p && p.w != null ? p.w : (t.weight ?? '');
          const phR = p && p.r != null ? p.r : (firstInt(t.reps) ?? '');
          return `<tr class="${s.done ? 'done' : ''}" data-si="${si}">
            <td class="set-num">${si + 1}</td>
            <td class="set-prev">${p ? `${p.w != null ? U.fmt(p.w, 2) : '–'}×${p.r ?? '–'}` : '–'}</td>
            <td><input class="set-input" inputmode="decimal" data-f="w" value="${s.w ?? ''}" placeholder="${phW}"></td>
            <td><input class="set-input" inputmode="numeric" data-f="r" value="${s.r ?? ''}" placeholder="${phR}"></td>
            <td><button class="set-check" data-check aria-label="Serie completata"><svg width="18" height="18" viewBox="0 0 24 24"><path d="M5 12l5 5 9-10" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button></td>
          </tr>`;
        }).join('')}
        </tbody></table>
        <div class="ex-foot"><button class="btn xs" data-addset>+ Serie</button><button class="btn xs" data-rmset ${e.sets.length > 1 ? '' : 'disabled'}>− Serie</button>
          <span class="grow"></span><button class="btn xs ghost" data-rest="${ei}">⏱ Timer</button><button class="btn xs ghost" data-rmex style="color:var(--danger)">Rimuovi</button></div>
      </div>`;
    };

    const doneSets = () => ls.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0);
    const totSets = () => ls.exercises.reduce((n, e) => n + e.sets.length, 0);

    el.innerHTML = `
      <div class="live-head"><div class="row">
        <div class="grow"><div class="muted small ellipsis">${U.esc(ls.workoutName)}</div><b style="font-size:17px">${U.esc(ls.dayName)}</b></div>
        <div class="right"><div class="elapsed" id="elapsed">${U.fmtDur(Date.now() - new Date(ls.start))}</div><div class="tiny muted" id="setCount">${doneSets()}/${totSets()} serie</div></div>
      </div>
      <div class="progress" style="margin-top:8px"><span id="setBar" style="width:${(doneSets() / Math.max(1, totSets())) * 100}%"></span></div></div>
      <div id="exList">${ls.exercises.map(exHTML).join('')}</div>
      <button class="btn block" style="margin-top:12px" data-act="addex">+ Aggiungi esercizio</button>
      <div class="btn-row" style="margin-top:12px"><button class="btn danger" data-act="discard">Annulla</button><button class="btn primary" data-act="finish">Termina allenamento</button></div>
    `;

    elapsedIv = setInterval(() => {
      const e = U.$('#elapsed'); if (!e) { clearInterval(elapsedIv); return; }
      e.textContent = U.fmtDur(Date.now() - new Date(ls.start));
    }, 1000);

    const updateCounts = () => {
      U.$('#setCount', el).textContent = `${doneSets()}/${totSets()} serie`;
      U.$('#setBar', el).style.width = `${(doneSets() / Math.max(1, totSets())) * 100}%`;
    };
    const rerender = () => { const y = window.scrollY; renderLive(el); window.scrollTo(0, y); };

    el.oninput = (ev) => {
      const inp = ev.target.closest('.set-input'); if (!inp) return;
      const ei = +inp.closest('[data-ei]').dataset.ei, si = +inp.closest('[data-si]').dataset.si;
      ls.exercises[ei].sets[si][inp.dataset.f] = U.num(inp.value);
      Store.save();
    };
    el.onclick = async (ev) => {
      const t = ev.target.closest('button, [data-photo]'); if (!t) return;
      const card = t.closest('[data-ei]');
      const ei = card ? +card.dataset.ei : null;
      const ex = ei != null ? ls.exercises[ei] : null;
      if (t.hasAttribute('data-check')) {
        Timer.unlockAudio();
        const row = t.closest('[data-si]'); const si = +row.dataset.si;
        const s = ex.sets[si];
        if (!s.done) {
          const wI = U.$('[data-f="w"]', row), rI = U.$('[data-f="r"]', row);
          if (s.w == null && wI.placeholder !== '') { s.w = U.num(wI.placeholder); wI.value = s.w ?? ''; }
          if (s.r == null && rI.placeholder !== '') { s.r = U.num(rI.placeholder); rI.value = s.r ?? ''; }
          s.done = true;
          row.classList.add('done');
          // superserie: niente recupero se il prossimo esercizio è nello stesso gruppo
          const next = ls.exercises[ei + 1];
          const ss = ex.target && ex.target.superset;
          if (ss && next && next.target && next.target.superset === ss) U.toast(`Superserie → ${next.name}`);
          else {
            const rest = (ex.target && ex.target.rest) || Store.db.settings.restDefault;
            const remaining = ex.sets.filter((x) => !x.done).length;
            Timer.start(rest, remaining ? `Recupero · ${ex.name}` : `Recupero · prossimo esercizio`);
          }
          Native.vibrate(30);
        } else { s.done = false; row.classList.remove('done'); }
        Store.save(); updateCounts();
      } else if (t.hasAttribute('data-addset')) {
        const last = ex.sets[ex.sets.length - 1];
        ex.sets.push({ w: last ? last.w : null, r: null, done: false }); Store.save(); rerender();
      } else if (t.hasAttribute('data-rmset')) {
        if (ex.sets.length > 1) { ex.sets.pop(); Store.save(); rerender(); }
      } else if (t.hasAttribute('data-rmex')) {
        if (!(await U.confirmDialog(`Rimuovere “${ex.name}” da questo allenamento?`, { ok: 'Rimuovi', danger: true }))) return;
        ls.exercises.splice(ei, 1); Store.save(); rerender();
      } else if (t.hasAttribute('data-rest')) {
        Timer.start((ex.target && ex.target.rest) || Store.db.settings.restDefault, `Recupero · ${ex.name}`);
      } else if (t.hasAttribute('data-hist')) {
        openExerciseHistory(ex.name);
      } else if (t.hasAttribute('data-photo')) {
        openPhoto(ex.name, ex.target, { ei });
      } else if (t.dataset.act === 'addex') {
        openLibrary({ addLive: true });
      } else if (t.dataset.act === 'discard') {
        if (!(await U.confirmDialog('Annullare l’allenamento in corso? Le serie inserite non verranno salvate.', { ok: 'Annulla allenamento', danger: true }))) return;
        P.liveSession = null; Timer.stop(); Store.save(); keepAwake(false); App.go('workout', '', '', { replace: true });
      } else if (t.dataset.act === 'finish') {
        finishSession();
      }
    };
  }

  async function finishSession() {
    const P = Store.P();
    const ls = P.liveSession;
    const done = ls.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0);
    const tot = ls.exercises.reduce((n, e) => n + e.sets.length, 0);
    if (!done) { U.toast('Completa almeno una serie (✓) prima di terminare'); return; }
    if (done < tot && !(await U.confirmDialog(`Hai completato ${done} serie su ${tot}. Terminare comunque?`, { ok: 'Termina', title: 'Terminare l’allenamento?' }))) return;

    // record personali (1RM stimato) rispetto allo storico precedente
    const prs = [];
    ls.exercises.forEach((e) => {
      const b = Calc.bestSet(e.sets); if (!b) return;
      const hist = Calc.exerciseHistory(P, e.name, ls.id);
      const prevBest = hist.reduce((m, h) => Math.max(m, h.best ? h.best.e1rm : 0), 0);
      if (hist.length && b.e1rm > prevBest + 0.01) prs.push({ name: e.name, set: b, prev: prevBest });
    });
    const session = {
      id: ls.id, workoutId: ls.workoutId, workoutName: ls.workoutName, dayId: ls.dayId, dayName: ls.dayName,
      start: ls.start, end: new Date().toISOString(),
      exercises: ls.exercises.filter((e) => e.sets.some((s) => s.done)).map((e) => ({ name: e.name, sets: e.sets.filter((s) => s.done || s.w || s.r) })),
    };
    P.sessions.push(session);
    P.liveSession = null;
    Store.save();
    Timer.stop();
    keepAwake(false);
    App.go('workout', '', '', { replace: true });

    U.openSheet({
      title: 'Allenamento completato 🎉',
      html: `<div class="stats three">
          <div class="stat"><div class="label">Durata</div><div class="value" style="font-size:19px">${U.fmtDur(new Date(session.end) - new Date(session.start))}</div></div>
          <div class="stat"><div class="label">Serie</div><div class="value" style="font-size:19px">${done}</div></div>
          <div class="stat"><div class="label">Volume ${Help.q('volume')}</div><div class="value" style="font-size:19px">${U.fmt(sessionVolume(session))}<small>kg</small></div></div></div>
        ${prs.length ? `<h4 style="margin-top:16px">🏆 Nuovi record (1RM stimato) ${Help.q('pr')}</h4><div class="list">${prs.map((p) => `<div class="list-item"><div class="grow"><b>${U.esc(p.name)}</b><div class="small muted">${U.fmt(p.set.w, 2)} kg × ${p.set.r} → ${U.fmt(p.set.e1rm, 1)} kg (prima ${U.fmt(p.prev, 1)})</div></div><span class="pr-tag">PR</span></div>`).join('')}</div>` : '<p class="muted small" style="margin-top:14px">Ottimo lavoro! Continua ad aumentare gradualmente carichi o ripetizioni.</p>'}`,
    });
  }

  function openSessionDetail(id, onChange) {
    const P = Store.P();
    const s = P.sessions.find((x) => x.id === id);
    if (!s) return;
    const sh = U.openSheet({
      title: s.dayName,
      html: `<p class="muted small">${U.esc(s.workoutName)} · ${U.fmtDate(s.start, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · ${U.fmtDur(new Date(s.end) - new Date(s.start))}</p>
        <table class="table"><thead><tr><th>Esercizio</th><th>Serie</th><th class="r">1RM ${Help.q('rm')}</th></tr></thead><tbody>
        ${s.exercises.map((e) => { const b = Calc.bestSet(e.sets); return `<tr><td><b>${U.esc(e.name)}</b></td><td class="small">${U.esc(Calc.summarizeSets(e.sets))}</td><td class="r">${b ? U.fmt(b.e1rm, 1) : '–'}</td></tr>`; }).join('')}
        </tbody></table>
        <p class="small" style="margin-top:10px">Volume totale: <b>${U.fmt(sessionVolume(s))} kg</b> ${Help.q('volume')}</p>
        <button class="btn danger block" style="margin-top:14px" data-del>Elimina allenamento</button>`,
    });
    U.$('[data-del]', sh.el).onclick = async () => {
      if (!(await U.confirmDialog('Eliminare questo allenamento dallo storico?', { ok: 'Elimina', danger: true }))) return;
      P.sessions = P.sessions.filter((x) => x.id !== id);
      Store.save(); sh.close(); onChange && onChange();
    };
  }

  function openExerciseHistory(name) {
    const P = Store.P();
    const hist = Calc.exerciseHistory(P, name, P.liveSession && P.liveSession.id);
    const s = U.openSheet({
      title: name,
      html: photoHTML(name) + (hist.length ? `<table class="table"><thead><tr><th>Data</th><th>Serie</th><th class="r">1RM</th></tr></thead><tbody>
        ${hist.slice(0, 12).map((h) => `<tr><td>${U.fmtDate(h.date, { day: 'numeric', month: 'short', year: '2-digit' })}</td><td class="small">${U.esc(Calc.summarizeSets(h.ex.sets))}</td><td class="r">${h.best ? U.fmt(h.best.e1rm, 1) : '–'}</td></tr>`).join('')}
        </tbody></table><button class="btn block" style="margin-top:12px" data-chart>Apri grafico progressi</button>` : '<p class="muted">Nessuno storico per questo esercizio.</p>'),
    });
    const b = U.$('[data-chart]', s.el);
    if (b) b.onclick = () => { s.close(); App.go('progress', 'exercise', name); };
  }

  /* ---------- Foto degli esercizi ---------- */
  /* Prima le foto importate dall'utente, poi quelle incluse nell'app (2 fotogrammi che si alternano) */
  function thumbSrc(name) { return Store.photo(name) || (Guide.photos(name) || [])[0] || null; }
  function photoHTML(name) {
    const src = Store.photo(name);
    if (src) return `<div class="photo-big"><img src="${U.esc(src)}" alt="${U.esc(name)}"></div>`;
    const f = Guide.photos(name);
    return f ? `<div class="photo-big anim"><img src="${f[0]}" alt="${U.esc(name)}"><img src="${f[1]}" alt=""></div>
      <p class="small muted photo-credit">Inizio e fine del movimento · foto free-exercise-db (pubblico dominio)</p>` : '';
  }
  function targetMeta(t) {
    if (!t) return '';
    return [t.sets ? `${t.sets} × ${U.esc(t.reps || '?')}` : '', t.rest ? `Rec ${U.fmtRest(t.rest)}` : '', t.weight ? `${U.fmt(t.weight, 2)} kg` : '', t.tempo ? `Tempo ${U.esc(t.tempo)}` : '', t.rpe ? U.esc(t.rpe) : ''].filter(Boolean).join(' · ');
  }
  /* opts.ei: indice dell'esercizio nell'allenamento in corso (le sue alternative possono sostituirlo)
     opts.replaceEi / opts.addLive: azioni per un esercizio aperto come alternativa o dalla libreria */
  function openPhoto(name, t, opts = {}) {
    const meta = targetMeta(t);
    const ls = Store.P().liveSession;
    const ms = Guide.muscles(name, t && t.notes);
    const alts = Guide.alternatives(name, t && t.notes);
    const inPlan = plannedNames();
    const repl = ls && opts.replaceEi != null ? ls.exercises[opts.replaceEi] : null;
    const s = U.openSheet({
      title: name,
      html: (Anim.has(name)
        ? Anim.html(name) + (photoHTML(name) ? `<details class="photo-more"><summary>📷 Foto dell'esercizio</summary>${photoHTML(name)}</details>` : '')
        : (photoHTML(name) || `<p class="small muted">🖼️ Nessuna foto per questo esercizio (⚙️ → Foto esercizi per importarle).</p>`))
        + (meta ? `<p class="small" style="margin-top:10px"><b>${meta}</b></p>` : '')
        + (t && t.notes ? `<p class="small muted">📝 ${U.esc(t.notes)}</p>` : (ms.length ? `<p class="small muted">💪 ${U.esc(ms.join(', '))} ${Anim.has(name) ? Help.q('muscles') : ''}</p>` : ''))
        + (repl ? `<button class="btn primary block" style="margin-top:10px" data-replace>🔁 Sostituisci “${U.esc(repl.name)}” in questo allenamento</button>` : '')
        + (ls && (repl || opts.addLive) ? `<button class="btn block" style="margin-top:8px" data-addlive>＋ Aggiungi all'allenamento in corso</button>` : '')
        + Guide.html(name)
        + (alts.length ? `<h4 class="alt-title">Alternative per ${U.esc(ms.slice(0, 2).join(' e ').toLowerCase())}</h4>
          <p class="tiny muted">Utili se la macchina è occupata o per variare. Per cambiare la scheda in modo stabile sentiti con il tuo istruttore.</p>
          <div class="list">${alts.map((n) => exItemHTML(n, inPlan, true, 'data-alt')).join('')}</div>` : '')
        + `<button class="btn block" style="margin-top:12px" data-hist>Storico e progressi</button>`,
    });
    U.$('[data-hist]', s.el).onclick = () => { s.close(); openExerciseHistory(name); };
    Anim.mount(s.el);
    U.$$('[data-alt]', s.el).forEach((b) => {
      b.onclick = () => openPhoto(b.dataset.alt, null, { replaceEi: opts.ei != null ? opts.ei : opts.replaceEi, addLive: opts.addLive || opts.ei != null });
    });
    const rb = U.$('[data-replace]', s.el);
    if (rb) rb.onclick = () => {
      repl.name = name;
      repl.target = { ...repl.target, name, notes: ms.join(', '), weight: null };
      repl.sets.forEach((x) => { if (!x.done) { x.w = null; x.r = null; } });
      Store.save(); U.closeAllSheets(); App.render(); U.toast(`Sostituito con ${name}`);
    };
    const ab = U.$('[data-addlive]', s.el);
    if (ab) ab.onclick = () => { liveAdd(name, ms.join(', ')); U.closeAllSheets(); App.render(); U.toast(`${name} aggiunto`); };
  }
  function plannedNames() {
    return new Set(Store.P().workouts.flatMap((w) => w.days.flatMap((d) => d.exercises.map((e) => U.normName(e.name)))));
  }
  function exItemHTML(n, inPlan, markNew, attr) {
    const src = thumbSrc(n);
    const tag = inPlan.has(U.normName(n)) ? ' · nelle tue schede' : (markNew ? ' <span class="badge accent">nuovo</span>' : '');
    return `<button class="list-item" ${attr}="${U.esc(n)}">${src ? `<img class="ex-thumb" src="${U.esc(src)}" alt="">` : '<span class="ex-thumb empty">🏋️</span>'}
      <span class="grow"><b>${U.esc(n)}</b><br><span class="muted small">${U.esc(Guide.muscles(n).join(', '))}${tag}</span></span><span class="chev">›</span></button>`;
  }
  function liveAdd(name, notes) {
    const ls = Store.P().liveSession; if (!ls) return;
    ls.exercises.push({ id: U.uid(), name, target: Calc.normExercise({ name, sets: 3, reps: '10', rest: Store.db.settings.restDefault, notes: notes || undefined }), sets: [0, 1, 2].map(() => ({ w: null, r: null, done: false })) });
    Store.save();
  }
  /* Libreria esercizi per gruppo muscolare */
  function openLibrary(opts = {}) {
    let group = opts.group || Guide.GROUPS[0];
    const inPlan = plannedNames();
    const s = U.openSheet({ title: opts.addLive ? 'Aggiungi esercizio' : 'Libreria esercizi', html: '' });
    const paint = () => {
      s.setBody(`<div class="chips">${Guide.GROUPS.map((g) => `<button class="chip ${g === group ? 'on' : ''}" data-g="${g}">${g}</button>`).join('')}</div>
        <div class="list" style="margin-top:10px">${Guide.byGroup(group).map((n) => exItemHTML(n, inPlan, false, 'data-n')).join('')}</div>
        ${opts.addLive ? '<button class="btn ghost block" style="margin-top:10px" data-custom>Scrivi un altro nome…</button>' : ''}`);
      U.$$('[data-g]', s.el).forEach((b) => { b.onclick = () => { group = b.dataset.g; paint(); }; });
      U.$$('[data-n]', s.el).forEach((b) => { b.onclick = () => openPhoto(b.dataset.n, null, { addLive: opts.addLive }); });
      const c = U.$('[data-custom]', s.el);
      if (c) c.onclick = async () => {
        const name = await U.promptDialog('Aggiungi esercizio', { placeholder: 'Nome esercizio', ok: 'Aggiungi' });
        if (!name) return;
        liveAdd(name); U.closeAllSheets(); App.render();
      };
    };
    paint();
  }
  function openDayPreview(wid, did) {
    const w = Store.P().workouts.find((x) => x.id === wid);
    const d = w && w.days.find((x) => x.id === did);
    if (!d) return;
    const s = U.openSheet({
      title: `${d.name} · ${w.name}`,
      html: `<div class="list">${d.exercises.map((e, i) => {
        const src = thumbSrc(e.name);
        return `<button class="list-item" data-i="${i}">${src ? `<img class="ex-thumb" src="${U.esc(src)}" alt="">` : '<span class="ex-thumb empty">🏋️</span>'}
          <span class="grow"><b>${U.esc(e.name)}</b><br><span class="muted small">${targetMeta(e)}</span></span><span class="chev">›</span></button>`;
      }).join('')}</div>
      <button class="btn primary block" style="margin-top:12px" data-go ${d.exercises.length ? '' : 'disabled'}>Avvia ${U.esc(d.name)}</button>`,
    });
    U.$$('[data-i]', s.el).forEach((b) => { b.onclick = () => openPhoto(d.exercises[+b.dataset.i].name, d.exercises[+b.dataset.i]); });
    U.$('[data-go]', s.el).onclick = () => { s.close(); startSession(wid, did); };
  }

  return { render, startSession, nextDay, sessionVolume, openExerciseHistory, openPhoto, openLibrary };
})();
