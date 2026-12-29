/* Progressi: grafici di peso/circonferenze, forza per esercizio (1RM stimato), calcolatore 1RM */
'use strict';

Views.progress = (() => {
  let metric = 'weight';
  let exMetric = 'e1rm';

  function render(el, route) {
    if (route.screen === 'exercise' && route.id) return renderExercise(el, route.id);
    const sub = route.screen === 'strength' ? 'strength' : 'body';
    el.innerHTML = `<div class="seg" style="margin-bottom:12px">
        <button class="${sub === 'body' ? 'on' : ''}" data-sub="">Corpo</button><button class="${sub === 'strength' ? 'on' : ''}" data-sub="strength">Forza</button></div>
      <div id="pBody"></div>`;
    U.$$('[data-sub]', el).forEach((b) => b.onclick = () => App.go('progress', b.dataset.sub, '', { replace: true }));
    const body = U.$('#pBody', el);
    if (sub === 'strength') renderStrength(body); else renderBody(body);
  }

  /* ---------- Corpo ---------- */
  function renderBody(el) {
    const P = Store.P();
    const ms = [...P.measurements].sort((a, b) => a.date.localeCompare(b.date));
    const fields = [...Calc.MEAS_FIELDS, { key: 'bmi', label: 'BMI', unit: '' }, { key: 'bf', label: '% Grasso', unit: '%' }];
    const valueOf = (m, key) => {
      if (key === 'bmi') return m.weight && P.bio.height ? Calc.bmi(m.weight, P.bio.height) : null;
      if (key === 'bf') {
        // usa le ultime circonferenze note fino a quella data
        const upTo = Calc.latest(ms.filter((x) => x.date <= m.date));
        return m.waist || m.neck ? Calc.bodyFat({ sex: P.bio.sex, height: P.bio.height, waist: upTo.waist, neck: upTo.neck, hips: upTo.hips }) : null;
      }
      return m[key];
    };
    const F = fields.find((f) => f.key === metric) || fields[0];
    const series = ms.map((m) => ({ x: m.date, y: valueOf(m, F.key) })).filter((p) => p.y != null);
    const first = series[0], last = series[series.length - 1];
    const cutoff = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
    const base30 = [...series].reverse().find((p) => p.x <= cutoff) || first;
    const delta = (a, b) => (a && b ? b.y - a.y : null);
    const sign = (d) => (d == null ? '–' : `${d > 0 ? '+' : ''}${U.fmt(d, 1)}`);

    el.innerHTML = `
      <div class="scroller" style="margin-bottom:10px">${fields.map((f) => `<button class="chip ${f.key === F.key ? 'on' : ''}" data-m="${f.key}">${f.label}</button>`).join('')}</div>
      <div class="card">
        <div class="row between"><div><h4>${F.label} ${Help.q(F.key === 'bmi' ? 'bmi' : F.key === 'bf' ? 'bf' : F.key === 'weight' ? 'trend' : 'measure')}</h4><div class="hero-number">${last ? U.fmt(last.y, 1) : '–'}<small>${F.unit}</small></div></div>
          <button class="btn sm primary" data-act="add">+ Misura</button></div>
        <div class="stats" style="margin:12px 0">
          <div class="stat"><div class="label">Dall’inizio</div><div class="value" style="font-size:18px">${sign(delta(first, last))}<small>${F.unit}</small></div><div class="sub">${first ? U.fmtDate(first.x) : ''}</div></div>
          <div class="stat"><div class="label">Ultimi 30 gg ${Help.q('trend')}</div><div class="value" style="font-size:18px">${sign(delta(base30, last))}<small>${F.unit}</small></div><div class="sub">${series.length} rilevazioni</div></div>
        </div>
        <div id="chart"></div>
      </div>
      <div class="section-title"><h3>Misurazioni</h3></div>
      ${ms.length ? `<div class="card" style="padding:6px 8px;overflow-x:auto"><table class="table"><thead><tr><th>Data</th><th class="r">Peso</th><th class="r">Vita</th><th class="r">Fianchi</th><th class="r">Petto</th><th class="r">Braccio</th><th class="r">Coscia</th></tr></thead><tbody>
        ${[...ms].reverse().map((m) => `<tr data-id="${m.id}" style="cursor:pointer"><td>${U.fmtDate(m.date, { day: 'numeric', month: 'short', year: '2-digit' })}</td>${['weight', 'waist', 'hips', 'chest', 'arm', 'thigh'].map((k) => `<td class="r">${m[k] != null ? U.fmt(m[k], 1) : '–'}</td>`).join('')}</tr>`).join('')}
        </tbody></table></div><p class="tiny muted" style="margin-top:6px">Tocca una riga per modificarla o eliminarla.</p>` : '<p class="muted small">Nessuna misurazione. Aggiungi la prima per iniziare a tracciare i progressi.</p>'}
    `;
    Charts.line(U.$('#chart', el), series, { unit: F.unit, decimals: 1, emptyText: `Nessun dato per ${F.label.toLowerCase()}. Aggiungi una misurazione.` });
    U.$$('[data-m]', el).forEach((b) => b.onclick = () => { metric = b.dataset.m; renderBody(el); });
    U.$('[data-act="add"]', el).onclick = () => Views.profile.openMeasurement(null, () => renderBody(el));
    U.$$('tr[data-id]', el).forEach((tr) => tr.onclick = () => Views.profile.openMeasurement(P.measurements.find((m) => m.id === tr.dataset.id), () => renderBody(el)));
  }

  /* ---------- Forza ---------- */
  function renderStrength(el) {
    const P = Store.P();
    const names = Calc.allExerciseNames(P);
    const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
    const monthAgo = new Date(Date.now() - 30 * 864e5).toISOString();
    const wk = P.sessions.filter((s) => s.start >= weekAgo).length;
    const mo = P.sessions.filter((s) => s.start >= monthAgo);
    const vol = mo.reduce((v, s) => v + Views.workout.sessionVolume(s), 0);

    el.innerHTML = `
      <div class="stats three">
        <div class="stat"><div class="label">7 giorni</div><div class="value">${wk}<small>allen.</small></div></div>
        <div class="stat"><div class="label">30 giorni</div><div class="value">${mo.length}<small>allen.</small></div></div>
        <div class="stat"><div class="label">Volume ${Help.q('volume')}</div><div class="value">${vol >= 10000 ? U.fmt(vol / 1000, 1) + '<small>t</small>' : U.fmt(vol) + '<small>kg</small>'}</div><div class="sub">30 giorni</div></div>
      </div>
      <button class="btn block sm" style="margin-top:10px" data-act="calc">🧮 Calcolatore massimale (1RM)</button>
      <div class="section-title"><h3>Esercizi ${Help.q('rm')}</h3><span class="muted small">${names.length}</span></div>
      ${names.length ? `<input class="input" id="exq" placeholder="Cerca esercizio…" style="margin-bottom:8px"><div class="list" id="exl"></div>` : '<p class="muted small">Completa un allenamento per vedere qui lo storico di ogni esercizio con il massimale stimato.</p>'}
    `;
    const paint = (q = '') => {
      const nq = U.normName(q);
      U.$('#exl', el).innerHTML = names.filter((n) => !nq || U.normName(n.name).includes(nq)).map((n) => {
        const h = Calc.exerciseHistory(P, n.name);
        const best = h.reduce((m, x) => Math.max(m, x.best ? x.best.e1rm : 0), 0);
        const lastB = h[0] && h[0].best;
        return `<button class="list-item" data-ex="${U.esc(n.name)}"><div class="grow"><b>${U.esc(n.name)}</b>
          <div class="muted small">${n.count} sedut${n.count === 1 ? 'a' : 'e'} · ultima ${U.fmtDate(n.last, { day: 'numeric', month: 'short' })}${lastB ? ` · ${U.esc(Calc.summarizeSets(h[0].ex.sets))}` : ''}</div></div>
          ${best ? `<div class="right"><div class="num" style="font-weight:750">${U.fmt(best, 1)}</div><div class="tiny muted">1RM kg</div></div>` : ''}<span class="chev">›</span></button>`;
      }).join('') || '<p class="muted center">Nessun risultato</p>';
      U.$$('[data-ex]', el).forEach((b) => b.onclick = () => App.go('progress', 'exercise', b.dataset.ex));
    };
    if (names.length) { paint(); U.$('#exq', el).addEventListener('input', (e) => paint(e.target.value)); }
    U.$('[data-act="calc"]', el).onclick = openCalculator;
  }

  function renderExercise(el, name) {
    const P = Store.P();
    const hist = Calc.exerciseHistory(P, name).reverse(); // cronologico
    const metrics = {
      e1rm: { label: '1RM stimato', unit: 'kg', get: (h) => (h.best ? h.best.e1rm : null) },
      maxw: { label: 'Carico max', unit: 'kg', get: (h) => Math.max(0, ...h.ex.sets.filter((s) => s.done && s.w).map((s) => s.w)) || null },
      vol: { label: 'Volume', unit: 'kg', get: (h) => h.ex.sets.reduce((v, s) => v + (s.done && s.w && s.r ? s.w * s.r : 0), 0) || null },
      reps: { label: 'Ripetizioni tot.', unit: 'rip', get: (h) => h.ex.sets.reduce((v, s) => v + (s.done && s.r ? s.r : 0), 0) || null },
    };
    const M = metrics[exMetric];
    const series = hist.map((h) => ({ x: h.date, y: M.get(h), label: Calc.summarizeSets(h.ex.sets) }));
    const bestH = hist.reduce((b, h) => (h.best && (!b || h.best.e1rm > b.best.e1rm) ? h : b), null);
    const maxW = hist.reduce((m, h) => Math.max(m, ...h.ex.sets.filter((s) => s.done && s.w).map((s) => s.w), 0), 0);

    el.innerHTML = `
      <div class="row" style="margin-bottom:10px"><button class="btn sm" data-back>‹ Esercizi</button></div>
      <h2>${U.esc(name)}</h2>
      <div class="stats three">
        <div class="stat"><div class="label">1RM ${Help.q('rm')}</div><div class="value">${bestH ? U.fmt(bestH.best.e1rm, 1) : '–'}<small>kg</small></div><div class="sub">${bestH ? U.fmtDate(bestH.date, { day: 'numeric', month: 'short' }) : ''}</div></div>
        <div class="stat"><div class="label">Top ${Help.q('best')}</div><div class="value" style="font-size:18px">${bestH ? `${U.fmt(bestH.best.w, 2)}×${bestH.best.r}` : '–'}</div><div class="sub">miglior serie</div></div>
        <div class="stat"><div class="label">Carico max</div><div class="value">${maxW ? U.fmt(maxW, 2) : '–'}<small>kg</small></div><div class="sub">${hist.length} sedute</div></div>
      </div>
      <div class="card" style="margin-top:12px">
        <div class="chips" style="margin-bottom:10px">${Object.entries(metrics).map(([k, m]) => `<button class="chip ${k === exMetric ? 'on' : ''}" data-em="${k}">${m.label}</button>`).join('')}</div>
        <div id="chart"></div>
      </div>
      ${bestH ? `<div class="card" style="margin-top:12px"><h4>Percentuali del massimale ${Help.q('pct')}</h4>${pctTable(bestH.best.e1rm)}</div>` : ''}
      <div class="section-title"><h3>Storico</h3></div>
      <div class="card" style="padding:6px 8px"><table class="table"><thead><tr><th>Data</th><th>Serie</th><th class="r">1RM</th></tr></thead><tbody>
        ${[...hist].reverse().map((h) => `<tr><td>${U.fmtDate(h.date, { day: 'numeric', month: 'short', year: '2-digit' })}</td><td class="small">${U.esc(Calc.summarizeSets(h.ex.sets))}</td><td class="r">${h.best ? U.fmt(h.best.e1rm, 1) : '–'}</td></tr>`).join('') || '<tr><td colspan="3" class="muted">Nessun dato</td></tr>'}
      </tbody></table></div>
      <p class="tiny muted" style="margin-top:6px">1RM stimato con la formula di Epley: peso × (1 + ripetizioni/30).</p>`;
    Charts.line(U.$('#chart', el), series, { unit: M.unit, decimals: 1 });
    U.$$('[data-em]', el).forEach((b) => b.onclick = () => { exMetric = b.dataset.em; renderExercise(el, name); });
    U.$('[data-back]', el).onclick = () => App.back('progress');
  }

  function pctTable(rm) {
    const rows = [[100, 1], [95, 2], [90, 4], [85, 6], [80, 8], [75, 10], [70, 12], [65, 15]];
    return `<table class="table"><thead><tr><th>%</th><th class="r">Kg</th><th class="r">Rip. indicative</th></tr></thead><tbody>
      ${rows.map(([p, r]) => `<tr><td>${p}%</td><td class="r"><b>${U.fmt(Math.round(rm * p / 100 / 1.25) * 1.25, 2)}</b></td><td class="r">${r}</td></tr>`).join('')}</tbody></table>`;
  }

  function openCalculator() {
    const s = U.openSheet({
      title: 'Calcolatore 1RM',
      html: `<div class="grid-2"><div class="field"><label>Peso (kg)</label><input class="input" id="cw" type="number" inputmode="decimal" placeholder="80"></div>
        <div class="field"><label>Ripetizioni</label><input class="input" id="cr" type="number" inputmode="numeric" placeholder="6"></div></div>
        <div id="cres" style="margin-top:12px"></div>`,
    });
    const paint = () => {
      const w = U.num(U.$('#cw', s.el).value), r = U.num(U.$('#cr', s.el).value);
      const out = U.$('#cres', s.el);
      if (!w || !r) { out.innerHTML = '<p class="muted small">Inserisci peso e ripetizioni eseguite (idealmente ≤ 10).</p>'; return; }
      const rm = Calc.e1rm(w, r);
      out.innerHTML = `<div class="card accent"><h4>Massimale stimato ${Help.q('rm')}</h4><div class="hero-number">${U.fmt(rm, 1)}<small>kg</small></div></div><div class="card"><h4>Percentuali ${Help.q('pct')}</h4>${pctTable(rm)}</div>`;
    };
    U.$$('input', s.el).forEach((i) => i.addEventListener('input', paint));
    paint();
  }

  return { render };
})();
