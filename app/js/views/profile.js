/* Profilo: dati biometrici, calcoli (BMI/BMR/TDEE/macro), misurazioni, gestione profilo */
'use strict';

Views.profile = (() => {
  const SEX = { M: 'Uomo', F: 'Donna' };

  function resultsHTML(R) {
    if (R.missing) {
      return `<div class="card"><p class="muted">Inserisci <b>età</b>, <b>altezza</b> e il <b>peso</b> (con una misurazione) per vedere BMI, metabolismo basale, fabbisogno e macronutrienti.</p></div>`;
    }
    const M = R.macros;
    return `<div class="card accent">
      <div class="row between"><div><h4>Obiettivo giornaliero ${Help.q('kcal')}</h4><div class="hero-number">${U.fmt(M.kcal)}<small>kcal</small></div></div>
      <span class="badge accent">${U.esc(R.goal.label)}</span></div>
      <div class="row between small muted" style="margin-top:12px"><span>Macronutrienti</span>${Help.q('macro')}</div>
      <div style="margin-top:6px">${Charts.macroBar(M.p, M.c, M.f)}</div>
      <div class="stats three" style="margin-top:10px">
        <div class="stat"><div class="label"><span class="dot bg-prot"></span>Proteine</div><div class="value">${M.p}<small>g</small></div><div class="sub">${M.p * 4} kcal · ${U.fmt(M.p / R.weight, 1)} g/kg</div></div>
        <div class="stat"><div class="label"><span class="dot bg-carb"></span>Carbo</div><div class="value">${M.c}<small>g</small></div><div class="sub">${M.c * 4} kcal</div></div>
        <div class="stat"><div class="label"><span class="dot bg-fat"></span>Grassi</div><div class="value">${M.f}<small>g</small></div><div class="sub">${M.f * 9} kcal</div></div>
      </div>
    </div>
    <div class="stats" style="margin-top:10px">
      <div class="stat"><div class="label">BMI ${Help.q('bmi')}</div><div class="value">${U.fmt(R.BMI, 1)}</div><div class="sub">${R.bmiClass}</div></div>
      <div class="stat"><div class="label">Metab. basale ${Help.q('bmr')}</div><div class="value">${U.fmt(R.BMR)}<small>kcal</small></div><div class="sub">Mifflin-St Jeor</div></div>
      <div class="stat"><div class="label">Fabbisogno ${Help.q('tdee')}</div><div class="value">${U.fmt(R.TDEE)}<small>kcal</small></div><div class="sub">BMR × ${R.act.f} (${R.act.label.toLowerCase()})</div></div>
      <div class="stat"><div class="label">${R.bodyFat != null ? 'Massa grassa ' + Help.q('bf') : 'Acqua ' + Help.q('water')}</div>
        <div class="value">${R.bodyFat != null ? U.fmt(R.bodyFat, 1) + '<small>%</small>' : U.fmt(R.water, 1) + '<small>L</small>'}</div>
        <div class="sub">${R.bodyFat != null ? 'Formula U.S. Navy' : '35 ml per kg'}</div></div>
    </div>
    <p class="tiny muted" style="margin-top:8px">${U.esc(R.goal.desc)}. I valori sono stime: verifica l’andamento del peso per 2–3 settimane e regola di ±100–200 kcal se necessario.</p>`;
  }

  function render(el) {
    const P = Store.P();
    const b = P.bio;
    const prof = Store.profile();
    const R = Calc.compute(P);
    const L = R.latest;
    const allFoods = Foods.all().slice().sort((a, b2) => a.n.localeCompare(b2.n));

    el.innerHTML = `
      <div class="row" style="margin-bottom:12px">
        <span class="avatar lg" style="background:${prof.color}">${U.esc((prof.name[0] || '?').toUpperCase())}</span>
        <div class="grow"><h2 style="margin:0">${U.esc(prof.name)}</h2><div class="muted small">${SEX[b.sex]}${b.age ? ' · ' + b.age + ' anni' : ''}${b.height ? ' · ' + b.height + ' cm' : ''}${L.weight ? ' · ' + U.fmt(L.weight, 1) + ' kg' : ''}</div></div>
        <button class="btn sm" data-act="manage">Gestisci</button>
      </div>

      <div id="results">${resultsHTML(R)}</div>

      <div class="section-title"><h3>Dati personali</h3></div>
      <div class="card stack">
        <div class="field"><label>Sesso</label><div class="seg" data-seg="sex">${Object.entries(SEX).map(([k, v]) => `<button data-v="${k}" class="${b.sex === k ? 'on' : ''}">${v}</button>`).join('')}</div></div>
        <div class="grid-3">
          <div class="field"><label>Età</label><input class="input" type="number" inputmode="numeric" data-bio="age" value="${b.age ?? ''}" placeholder="anni"></div>
          <div class="field"><label>Altezza (cm)</label><input class="input" type="number" inputmode="decimal" data-bio="height" value="${b.height ?? ''}" placeholder="175"></div>
          <div class="field"><label>Peso (kg)</label><input class="input" type="number" inputmode="decimal" step="0.1" id="quickWeight" value="${L.weight ?? ''}" placeholder="75"></div>
        </div>
        <div class="field"><label>Livello di attività quotidiana ${Help.q('activity')}</label>
          <select class="input" data-bio="activity">${Object.entries(Calc.ACTIVITY).map(([k, a]) => `<option value="${k}" ${b.activity === k ? 'selected' : ''}>${a.label} — ${a.desc}</option>`).join('')}</select></div>
        <div class="field"><label>Obiettivo ${Help.q('goal')}</label>
          <select class="input" data-bio="goal">${Object.entries(Calc.GOALS).map(([k, g]) => `<option value="${k}" ${b.goal === k ? 'selected' : ''}>${g.label}</option>`).join('')}</select></div>
      </div>

      <div class="section-title"><h3>Alimentazione</h3></div>
      <div class="card stack">
        <div class="grid-2">
          <div class="field"><label>Tipo di dieta</label><select class="input" data-bio="diet">${Object.entries(Foods.DIETS).map(([k, d]) => `<option value="${k}" ${b.diet === k ? 'selected' : ''}>${d.label}</option>`).join('')}</select></div>
          <div class="field"><label>Pasti al giorno</label><select class="input" data-bio="mealsPerDay">${[3, 4, 5].map((n) => `<option value="${n}" ${+b.mealsPerDay === n ? 'selected' : ''}>${n} pasti</option>`).join('')}</select></div>
        </div>
        <div class="field"><label>Allergie e intolleranze</label>
          <div class="chips" data-multi="allergens">${Object.entries(Foods.ALLERGENS).map(([k, v]) => `<button class="chip ${b.allergens.includes(k) ? 'on' : ''}" data-v="${k}">${v}</button>`).join('')}</div></div>
        <div class="field"><label>Cibi sgraditi</label>
          <div class="chips" id="dislikeChips">${b.dislikes.map((id) => { const f = Foods.get(id); return f ? `<button class="chip on" data-rm="${id}">${U.esc(f.n)} ✕</button>` : ''; }).join('')}
            <button class="chip" data-act="addDislike">+ Aggiungi</button></div>
          <input class="input" data-bio="dislikesText" value="${U.esc(b.dislikesText)}" placeholder="Altre parole da escludere, separate da virgola (es. funghi, salmone)" style="margin-top:6px"></div>
      </div>

      <div class="section-title"><h3>Misurazioni ${Help.q('measure')}</h3><button class="btn sm primary" data-act="measure">+ Nuova</button></div>
      <div class="card">
        ${Calc.MEAS_FIELDS.map((f) => `<div class="kv"><span class="muted">${f.label}</span><span>${L[f.key] != null ? U.fmt(L[f.key], 1) + ' ' + f.unit : '–'}${L[f.key + 'Date'] ? ` <span class="tiny muted">(${U.fmtDate(L[f.key + 'Date'], { day: 'numeric', month: 'short' })})</span>` : ''}</span></div>`).join('')}
        <button class="btn sm ghost block" style="margin-top:8px" data-act="history">Vedi andamento →</button>
      </div>
    `;

    const recalc = () => { U.$('#results', el).innerHTML = resultsHTML(Calc.compute(Store.P())); };

    U.$$('[data-bio]', el).forEach((inp) => {
      const ev = inp.tagName === 'SELECT' ? 'change' : 'input';
      inp.addEventListener(ev, () => {
        const k = inp.dataset.bio;
        let v = inp.value;
        if (['age', 'height', 'mealsPerDay'].includes(k)) v = U.num(v);
        b[k] = v;
        Store.save();
        recalc();
      });
    });
    const qw = U.$('#quickWeight', el);
    qw.addEventListener('change', () => {
      const w = U.num(qw.value);
      if (!w) return;
      upsertMeasurement({ date: U.todayISO(), weight: w });
      recalc();
      U.toast('Peso registrato per oggi');
    });
    U.$$('[data-seg="sex"] button', el).forEach((btn) => btn.onclick = () => { b.sex = btn.dataset.v; Store.save(); render(el); });
    U.$$('[data-multi="allergens"] .chip', el).forEach((c) => c.onclick = () => {
      const k = c.dataset.v;
      b.allergens = b.allergens.includes(k) ? b.allergens.filter((x) => x !== k) : [...b.allergens, k];
      c.classList.toggle('on'); Store.save();
    });
    U.$$('[data-rm]', el).forEach((c) => c.onclick = () => { b.dislikes = b.dislikes.filter((x) => x !== c.dataset.rm); Store.save(); render(el); });
    U.$('[data-act="addDislike"]', el).onclick = () => pickFoodSheet((f) => { if (!b.dislikes.includes(f.id)) b.dislikes.push(f.id); Store.save(); render(el); }, allFoods);
    U.$('[data-act="measure"]', el).onclick = () => openMeasurement(null, () => render(el));
    U.$('[data-act="history"]', el).onclick = () => App.go('progress');
    U.$('[data-act="manage"]', el).onclick = () => manageProfile(() => render(el));
    P.onboarded = true;
  }

  /* Inserisce o aggiorna la misurazione di una data */
  function upsertMeasurement(m) {
    const P = Store.P();
    let cur = P.measurements.find((x) => x.date === m.date);
    if (!cur) { cur = { id: U.uid(), date: m.date }; P.measurements.push(cur); }
    Object.entries(m).forEach(([k, v]) => { if (k !== 'id' && v !== undefined) cur[k] = v; });
    P.measurements.sort((a, b) => a.date.localeCompare(b.date));
    Store.save();
    return cur;
  }

  function openMeasurement(existing, onDone) {
    const P = Store.P();
    const L = Calc.latest(P.measurements);
    const m = existing || { date: U.todayISO() };
    const s = U.openSheet({
      title: existing ? 'Modifica misurazione' : 'Nuova misurazione',
      html: `<div class="stack">
        <div class="field"><label>Data</label><input class="input" type="date" id="mDate" value="${m.date}" max="${U.todayISO()}"></div>
        <div class="grid-2">${Calc.MEAS_FIELDS.map((f) => `<div class="field"><label>${f.label} (${f.unit})</label>
          <input class="input" type="number" inputmode="decimal" step="0.1" data-m="${f.key}" value="${m[f.key] ?? ''}" placeholder="${L[f.key] != null ? U.fmt(L[f.key], 1) : ''}"></div>`).join('')}</div>
        <p class="tiny muted">Misura le circonferenze al mattino, a digiuno, sempre nello stesso punto. Il collo serve per stimare la % di grasso. ${Help.q('measure')}</p>
        <div class="btn-row">${existing ? '<button class="btn danger" data-del>Elimina</button>' : ''}<button class="btn primary" data-save>Salva</button></div>
      </div>`,
    });
    U.$('[data-save]', s.el).onclick = () => {
      const date = U.$('#mDate', s.el).value || U.todayISO();
      const data = { date };
      let any = false;
      U.$$('[data-m]', s.el).forEach((inp) => { const v = U.num(inp.value); data[inp.dataset.m] = v; if (v != null) any = true; });
      if (!any) { U.toast('Inserisci almeno un valore'); return; }
      if (existing && existing.date !== date) P.measurements = P.measurements.filter((x) => x.id !== existing.id);
      upsertMeasurement(data);
      s.close(); U.toast('Misurazione salvata ✓'); onDone && onDone();
    };
    const del = U.$('[data-del]', s.el);
    if (del) del.onclick = async () => {
      if (!(await U.confirmDialog('Eliminare questa misurazione?', { ok: 'Elimina', danger: true }))) return;
      P.measurements = P.measurements.filter((x) => x.id !== existing.id);
      Store.save(); s.close(); onDone && onDone();
    };
  }

  function pickFoodSheet(onPick, list, title = 'Scegli alimento') {
    const s = U.openSheet({
      title,
      html: `<input class="input" placeholder="Cerca…" id="fSearch"><div class="list" id="fList" style="margin-top:10px"></div>`,
    });
    const paint = (q = '') => {
      const nq = U.normName(q);
      const items = list.filter((f) => !nq || U.normName(f.n).includes(nq)).slice(0, 80);
      U.$('#fList', s.el).innerHTML = items.map((f) => `<button class="list-item" data-id="${f.id}"><span class="grow"><b>${U.esc(f.n)}</b><br><span class="food-macros">${(Foods.GROUPS[f.g] || {}).label || ''} · ${f.k} kcal · P ${f.p} · C ${f.c} · G ${f.f} /100 g</span></span></button>`).join('') || '<p class="muted center">Nessun risultato</p>';
      U.$$('[data-id]', s.el).forEach((b) => b.onclick = () => { s.close(); onPick(Foods.get(b.dataset.id)); });
    };
    U.$('#fSearch', s.el).addEventListener('input', (e) => paint(e.target.value));
    paint();
    return s;
  }

  function manageProfile(onDone) {
    const prof = Store.profile();
    const s = U.openSheet({
      title: 'Gestisci profilo',
      html: `<div class="stack">
        <div class="field"><label>Nome</label><input class="input" id="pName" value="${U.esc(prof.name)}"></div>
        <div class="field"><label>Colore</label><div class="chips">${Store.COLORS.map((c) => `<button class="chip ${prof.color === c ? 'on' : ''}" data-color="${c}"><span class="dot" style="background:${c};margin:0"></span></button>`).join('')}</div></div>
        <button class="btn primary block" data-save>Salva</button>
        <div class="divider"></div>
        <button class="btn block" data-export>Esporta questo profilo (.json)</button>
        <button class="btn danger block" data-del ${Store.db.profiles.length <= 1 ? 'disabled' : ''}>Elimina profilo</button>
        ${Store.db.profiles.length <= 1 ? '<p class="tiny muted center">Non puoi eliminare l’unico profilo.</p>' : ''}
      </div>`,
    });
    let color = prof.color;
    U.$$('[data-color]', s.el).forEach((b) => b.onclick = () => { color = b.dataset.color; U.$$('[data-color]', s.el).forEach((x) => x.classList.toggle('on', x === b)); });
    U.$('[data-save]', s.el).onclick = () => {
      Store.renameProfile(prof.id, U.$('#pName', s.el).value.trim() || prof.name);
      Store.setProfileColor(prof.id, color);
      s.close(); App.render(); onDone && onDone();
    };
    U.$('[data-export]', s.el).onclick = () => U.shareOrDownload(`ironlog-${U.normName(prof.name).replace(/ /g, '-')}-${U.todayISO()}.json`, Store.exportProfile(prof.id));
    U.$('[data-del]', s.el).onclick = async () => {
      if (!(await U.confirmDialog(`Eliminare “${prof.name}” con tutto lo storico, le schede e i piani? Non si può annullare.`, { ok: 'Elimina', danger: true }))) return;
      Store.deleteProfile(prof.id);
      s.close(); if (window.Timer) Timer.syncFromProfile(); App.go('home');
    };
  }

  return { render, openMeasurement, upsertMeasurement, pickFoodSheet };
})();
