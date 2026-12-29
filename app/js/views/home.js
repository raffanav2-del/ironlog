/* Home: riepilogo del giorno per il profilo attivo */
'use strict';

Views.home = (() => {
  function render(el) {
    const P = Store.P();
    const prof = Store.profile();
    const R = Calc.compute(P);
    const now = new Date();
    const hour = now.getHours();
    const greet = hour < 12 ? 'Buongiorno' : hour < 18 ? 'Buon pomeriggio' : 'Buonasera';
    const ls = P.liveSession;
    const w = P.workouts.find((x) => x.id === P.activeWorkoutId) || P.workouts[0];
    const nd = w ? Views.workout.nextDay(P, w) : null;

    // settimana corrente (lun-dom)
    const monday = new Date(now); monday.setHours(0, 0, 0, 0); monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    const weekDays = Array.from({ length: 7 }, (_, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return U.todayISO(d); });
    const trained = new Set(P.sessions.map((s) => U.todayISO(new Date(s.start))));
    const today = U.todayISO();

    const plan = P.mealPlan;
    const pDay = plan ? plan.days[Nutri.todayIndex()] : null;
    const st = Store.db.settings;
    const hasData = P.sessions.length || P.measurements.length;
    const backupOld = hasData && (!st.lastBackup || Date.now() - new Date(st.lastBackup) > 14 * 864e5);
    const weights = [...P.measurements].filter((m) => m.weight).sort((a, b) => a.date.localeCompare(b.date));

    el.innerHTML = `
      <div style="margin:4px 2px 14px"><div class="muted small">${now.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
        <h2 style="margin:2px 0 0;font-size:24px">${greet}, ${U.esc(prof.name)} 👋</h2></div>

      ${R.missing ? `<div class="card accent"><h3>Configura il profilo</h3><p class="small muted">Inserisci sesso, età, altezza, peso e obiettivo: calcolo BMI, metabolismo, fabbisogno calorico e macro, e genero il piano alimentare.</p>
        <button class="btn primary" style="margin-top:6px" data-go="profile">Inizia</button></div>` : ''}

      ${ls ? `<div class="card accent"><h4>Allenamento in corso</h4><div class="row"><div class="grow"><b style="font-size:17px">${U.esc(ls.dayName)}</b><div class="muted small">${U.esc(ls.workoutName)}</div></div>
        <button class="btn primary" data-act="resume">Riprendi</button></div></div>`
        : w && nd ? `<div class="card ${R.missing ? '' : 'accent'}"><h4>Prossimo allenamento ${Help.q('next')}</h4><div class="row"><div class="grow"><b style="font-size:17px">${U.esc(nd.name)}</b>
          <div class="muted small">${U.esc(w.name)} · ${nd.exercises.length} esercizi</div></div>
          <button class="btn primary" data-act="start" ${nd.exercises.length ? '' : 'disabled'}>Avvia</button></div>
          <div class="muted small ellipsis" style="margin-top:8px">${nd.exercises.slice(0, 6).map((e) => U.esc(e.name)).join(' · ')}</div></div>`
        : `<div class="card"><h4>Allenamento</h4><p class="small">Nessuna scheda ancora. Importala dagli screenshot o creala a mano.</p><button class="btn sm primary" data-go="workout">Aggiungi scheda</button></div>`}

      <div class="card"><div class="row between"><h4 style="margin:0">Questa settimana</h4><span class="small muted">${weekDays.filter((d) => trained.has(d)).length} allenament${weekDays.filter((d) => trained.has(d)).length === 1 ? 'o' : 'i'}</span></div>
        <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-top:10px;text-align:center">
        ${weekDays.map((d, i) => `<div><div class="tiny muted">${['L', 'M', 'M', 'G', 'V', 'S', 'D'][i]}</div>
          <div style="margin:4px auto 0;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:700;
          ${trained.has(d) ? 'background:var(--accent);color:var(--accent-ink)' : d === today ? 'border:2px solid var(--accent);color:var(--text)' : 'background:var(--bg-2);color:var(--muted)'}">${trained.has(d) ? '✓' : new Date(d + 'T12:00').getDate()}</div></div>`).join('')}</div></div>

      ${!R.missing ? `<div class="card"><div class="row between"><h4 style="margin:0">Nutrizione di oggi ${Help.q('macro')}</h4><button class="btn xs ghost" data-go="nutrition">Piano →</button></div>
        <div class="row" style="margin-top:8px;align-items:flex-end"><div class="hero-number" style="font-size:32px">${U.fmt(R.macros.kcal)}<small>kcal</small></div></div>
        <div style="margin-top:10px">${Charts.macroBar(R.macros.p, R.macros.c, R.macros.f)}</div>
        <div class="macro-legend"><span><span class="dot bg-prot"></span>P ${R.macros.p} g</span><span><span class="dot bg-carb"></span>C ${R.macros.c} g</span><span><span class="dot bg-fat"></span>G ${R.macros.f} g</span></div>
        ${pDay ? `<div class="divider"></div>${pDay.meals.map((m) => `<div class="kv"><span class="muted">${U.esc(m.name)}</span><span class="small ellipsis" style="max-width:62%;font-weight:500">${m.items.slice(0, 3).map((it) => { const f = Foods.get(it.food); return f ? U.esc(f.n.split(' (')[0]) : ''; }).join(', ')}</span></div>`).join('')}`
          : `<button class="btn sm block" style="margin-top:10px" data-go="nutrition">Genera il piano alimentare</button>`}</div>` : ''}

      <div class="card"><div class="row between"><h4 style="margin:0">Peso ${Help.q('trend')}</h4><button class="btn xs" data-act="weigh">+ Registra</button></div>
        ${weights.length ? `<div class="row" style="margin-top:6px"><div class="hero-number" style="font-size:30px">${U.fmt(weights[weights.length - 1].weight, 1)}<small>kg</small></div>
          ${weights.length > 1 ? `<span class="badge" style="margin-left:8px">${(() => { const d = weights[weights.length - 1].weight - weights[0].weight; return `${d > 0 ? '+' : ''}${U.fmt(d, 1)} kg dall’inizio`; })()}</span>` : ''}</div>
          <div id="wChart" style="margin-top:8px"></div>` : '<p class="small muted" style="margin-top:6px">Registra il peso regolarmente (stesse condizioni, al mattino) per vedere l’andamento.</p>'}
      </div>

      ${backupOld ? `<div class="card tight" style="border-color:rgba(255,184,77,.45)"><div class="row"><span class="grow small">💾 ${st.lastBackup ? 'Ultimo backup più di 2 settimane fa.' : 'Non hai ancora fatto un backup.'}</span><button class="btn xs" data-act="backup">Backup</button></div></div>` : ''}
    `;

    if (weights.length) Charts.line(U.$('#wChart', el), weights.slice(-20).map((m) => ({ x: m.date, y: m.weight })), { unit: 'kg', height: 140 });
    U.$$('[data-go]', el).forEach((b) => b.onclick = () => App.go(b.dataset.go));
    const on = (a, fn) => { const b = U.$(`[data-act="${a}"]`, el); if (b) b.onclick = fn; };
    on('resume', () => App.go('workout', 'live'));
    on('start', () => Views.workout.startSession(w.id, nd.id));
    on('backup', () => App.openSettings());
    on('weigh', async () => {
      const v = await U.promptDialog('Peso di oggi (kg)', { type: 'number', value: weights.length ? weights[weights.length - 1].weight : '', ok: 'Salva' });
      const n = U.num(v);
      if (!n) return;
      Views.profile.upsertMeasurement({ date: U.todayISO(), weight: n });
      render(el);
      U.toast('Peso registrato ✓');
    });
  }
  return { render };
})();
