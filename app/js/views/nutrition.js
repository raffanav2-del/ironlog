/* Nutrizione: piano settimanale, gestione pasti, sostituzioni equivalenti, lista spesa, alimenti */
'use strict';

Views.nutrition = (() => {
  let dayIdx = Nutri.todayIndex();
  let shopRange = 'week';

  const macroLine = (m) => `${U.fmt(m.k)} kcal · P ${U.fmt(m.p)} · C ${U.fmt(m.c)} · G ${U.fmt(m.f)}`;

  function render(el, route) {
    const P = Store.P();
    const R = Calc.compute(P);
    const sub = ['shop', 'foods'].includes(route.screen) ? route.screen : 'plan';

    if (R.missing) {
      el.innerHTML = `<div class="card empty"><div class="big">🥗</div><p><b>Completa il profilo</b></p>
        <p class="small muted">Servono sesso, età, altezza e peso per calcolare il fabbisogno e generare il piano alimentare.</p>
        <button class="btn primary" style="margin-top:10px" data-go>Vai al profilo</button></div>`;
      U.$('[data-go]', el).onclick = () => App.go('profile');
      return;
    }

    el.innerHTML = `
      <div class="seg" style="margin-bottom:12px">
        <button class="${sub === 'plan' ? 'on' : ''}" data-sub="">Piano</button>
        <button class="${sub === 'shop' ? 'on' : ''}" data-sub="shop">Lista spesa</button>
        <button class="${sub === 'foods' ? 'on' : ''}" data-sub="foods">Alimenti</button>
      </div>
      <div id="nBody"></div>`;
    U.$$('[data-sub]', el).forEach((b) => b.onclick = () => App.go('nutrition', b.dataset.sub, '', { replace: true }));
    const body = U.$('#nBody', el);
    if (sub === 'shop') return renderShop(body, P);
    if (sub === 'foods') return renderFoods(body, P);
    return renderPlan(body, P, R);
  }

  /* ---------- Piano ---------- */
  function renderPlan(el, P, R) {
    const T = R.macros;
    const plan = P.mealPlan;
    if (!plan) {
      el.innerHTML = `${targetsCard(T, null)}
        <div class="card empty"><div class="big">📅</div><p><b>Nessun piano alimentare</b></p>
        <p class="small muted">Genero un piano di 7 giorni con grammature esatte, calibrato su ${U.fmt(T.kcal)} kcal e sui tuoi macro, rispettando dieta, allergie e cibi sgraditi.</p>
        <button class="btn primary" style="margin-top:10px" data-gen>Genera piano settimanale</button></div>`;
      U.$('[data-gen]', el).onclick = () => { generate(P, T); App.render(); };
      return;
    }
    const day = plan.days[dayIdx];
    const DM = Nutri.dayMacros(day);
    const stale = Math.abs(plan.targets.kcal - T.kcal) / T.kcal > 0.03 || plan.mealsPerDay !== P.bio.mealsPerDay;

    el.innerHTML = `
      ${stale ? `<div class="card tight" style="border-color:rgba(255,184,77,.5);margin-bottom:10px"><div class="row"><span class="grow small">⚠️ Il tuo fabbisogno è cambiato (${U.fmt(plan.targets.kcal)} → ${U.fmt(T.kcal)} kcal).</span><button class="btn xs primary" data-regen>Rigenera</button></div></div>` : ''}
      <div class="scroller" style="margin-bottom:10px">${plan.days.map((d, i) => `<button class="chip ${i === dayIdx ? 'on' : ''}" data-day="${i}">${d.name.slice(0, 3)}${i === Nutri.todayIndex() ? ' •' : ''}</button>`).join('')}</div>
      ${targetsCard(plan.targets, DM, day.name)}
      <div style="margin-top:12px">${day.meals.map((m, mi) => {
        const mm = Nutri.mealMacros(m);
        return `<div class="meal">
          <div class="meal-head"><span class="meal-title">${U.esc(m.name)}</span><span class="meal-kcal">${U.fmt(mm.k)} kcal</span></div>
          ${m.items.map((it) => {
            const f = Foods.get(it.food);
            if (!f) return '';
            const x = Foods.macrosFor(f, it.g);
            const unit = Foods.unitText(f, it.g);
            return `<button class="food-row" style="width:100%;background:none;border:0;text-align:left" data-item="${mi}|${it.id}">
              <div class="grow"><div class="food-name">${U.esc(f.n)}</div><div class="food-macros">${U.fmt(x.k)} kcal · P ${U.fmt(x.p, 1)} · C ${U.fmt(x.c, 1)} · G ${U.fmt(x.f, 1)}${unit ? ' · ' + unit : ''}</div></div>
              <div class="food-grams">${U.fmt(it.g)} g</div></button>`;
          }).join('')}
          <div class="meal-foot"><button class="btn xs" data-addfood="${mi}">+ Alimento</button><span class="grow"></span><span class="tiny muted" style="align-self:center">P ${U.fmt(mm.p)} · C ${U.fmt(mm.c)} · G ${U.fmt(mm.f)}</span></div>
        </div>`;
      }).join('')}</div>
      <div class="btn-row" style="margin-top:14px"><button class="btn" data-regen>Rigenera piano</button><button class="btn" data-act="shop">Lista spesa →</button></div>
      <p class="tiny muted" style="margin-top:10px">Grammature a crudo/peso secco (pasta, riso, legumi secchi, carne, pesce). Tocca un alimento per modificarne i grammi o sostituirlo con un equivalente. ${Help.q('raw')}</p>
    `;

    U.$$('[data-day]', el).forEach((b) => b.onclick = () => { dayIdx = +b.dataset.day; renderPlan(el, P, R); });
    U.$$('[data-regen]', el).forEach((b) => b.onclick = async () => {
      if (!(await U.confirmDialog('Rigenerare il piano? Le modifiche manuali e le sostituzioni andranno perse.', { ok: 'Rigenera' }))) return;
      generate(P, T); renderPlan(el, P, Calc.compute(P)); U.toast('Nuovo piano generato ✓');
    });
    U.$('[data-act="shop"]', el).onclick = () => App.go('nutrition', 'shop', '', { replace: true });
    U.$$('[data-item]', el).forEach((b) => b.onclick = () => {
      const [mi, id] = b.dataset.item.split('|');
      openItem(P, dayIdx, +mi, id, () => renderPlan(el, P, R));
    });
    U.$$('[data-addfood]', el).forEach((b) => b.onclick = () => {
      const mi = +b.dataset.addfood;
      Views.profile.pickFoodSheet(async (f) => {
        const g = await U.promptDialog(`Grammi di ${f.n}`, { type: 'number', value: f.u ? f.u.g : 100, ok: 'Aggiungi' });
        const n = U.num(g);
        if (!n) return;
        plan.days[dayIdx].meals[mi].items.push({ id: U.uid(), food: f.id, g: n });
        Store.save(); renderPlan(el, P, R);
      }, Foods.allowed(P.bio).sort((a, b2) => a.n.localeCompare(b2.n)), 'Aggiungi alimento');
    });
  }

  function generate(P, T) {
    P.mealPlan = Nutri.generate(P, T);
    P.shoppingChecked = {};
    Store.save();
  }

  function targetsCard(T, DM, dayName) {
    if (!DM) {
      return `<div class="card accent" style="margin-bottom:12px"><h4>Il tuo obiettivo ${Help.q('kcal')}</h4><div class="hero-number">${U.fmt(T.kcal)}<small>kcal/giorno</small></div>
        <div style="margin-top:12px">${Charts.macroBar(T.p, T.c, T.f)}</div>
        <div class="macro-legend"><span><span class="dot bg-prot"></span>Proteine ${T.p} g</span><span><span class="dot bg-carb"></span>Carboidrati ${T.c} g</span><span><span class="dot bg-fat"></span>Grassi ${T.f} g</span></div></div>`;
    }
    const row = (label, cls, v, t, unit = 'g') => {
      const pct = t ? v / t : 0;
      const d = Math.abs(1 - pct);
      return `<div class="macro-row"><div class="row"><span class="grow"><span class="dot ${cls}"></span>${label}</span><span class="num"><b>${U.fmt(v)}</b> / ${U.fmt(t)} ${unit}</span>
        <span class="tiny ${d < 0.05 ? 'delta-ok' : d < 0.12 ? 'delta-warn' : 'delta-bad'}" style="width:42px;text-align:right">${(() => { const r = Math.round((pct - 1) * 100); return (r > 0 ? '+' : '') + r; })()}%</span></div>
        <div class="progress"><span style="width:${Math.min(100, pct * 100)}%;${cls ? `background:var(--${cls.replace('bg-', '')})` : ''}"></span></div></div>`;
    };
    return `<div class="card"><div class="row between" style="margin-bottom:10px"><h3 style="margin:0">${U.esc(dayName)} ${Help.q('target')}</h3><span class="badge">${U.fmt(DM.k)} kcal</span></div>
      <div class="macro-rows">${row('Calorie', '', DM.k, T.kcal, 'kcal')}${row('Proteine', 'bg-prot', DM.p, T.p)}${row('Carboidrati', 'bg-carb', DM.c, T.c)}${row('Grassi', 'bg-fat', DM.f, T.f)}</div></div>`;
  }

  /* ---------- Modifica / sostituzione alimento ---------- */
  function openItem(P, di, mi, itemId, onDone) {
    const meal = P.mealPlan.days[di].meals[mi];
    const it = meal.items.find((x) => x.id === itemId);
    const f = Foods.get(it.food);
    const s = U.openSheet({
      title: f.n,
      html: `<div class="field"><label>Grammi</label><div class="row">
          <button class="btn" data-step="-10">−10</button><input class="input center" id="grams" type="number" inputmode="decimal" value="${it.g}"><button class="btn" data-step="10">+10</button></div></div>
        <p class="small muted" id="itemMacros" style="margin-top:8px"></p>
        <div class="btn-row" style="margin-top:12px"><button class="btn primary" data-save>Salva</button></div>
        <div class="btn-row" style="margin-top:8px"><button class="btn" data-sub>⇄ Sostituisci con equivalente</button></div>
        <button class="btn danger block" style="margin-top:8px" data-del>Rimuovi dal pasto</button>`,
    });
    const gi = U.$('#grams', s.el);
    const paint = () => {
      const g = U.num(gi.value) || 0;
      const u = Foods.unitText(f, g);
      U.$('#itemMacros', s.el).textContent = macroLine(Foods.macrosFor(f, g)) + (u ? ` · ${u}` : '');
    };
    gi.addEventListener('input', paint); paint();
    U.$$('[data-step]', s.el).forEach((b) => b.onclick = () => { gi.value = Math.max(0, (U.num(gi.value) || 0) + +b.dataset.step); paint(); });
    U.$('[data-save]', s.el).onclick = () => { const g = U.num(gi.value); if (g > 0) { it.g = g; Store.save(); } s.close(); onDone(); };
    U.$('[data-del]', s.el).onclick = () => { meal.items = meal.items.filter((x) => x.id !== itemId); Store.save(); s.close(); onDone(); };
    U.$('[data-sub]', s.el).onclick = () => { s.close(); openSubstitute(P, di, mi, itemId, onDone); };
  }

  function openSubstitute(P, di, mi, itemId, onDone) {
    const meal = P.mealPlan.days[di].meals[mi];
    const it = meal.items.find((x) => x.id === itemId);
    const from = Foods.get(it.food);
    const opts = Nutri.substituteOptions(it, P.bio);
    const primLabel = { p: 'proteine', c: 'carboidrati', f: 'grassi', k: 'calorie' };
    const fm = Foods.macrosFor(from, it.g);
    const s = U.openSheet({
      title: `Sostituisci ${from.n}`,
      html: `<p class="small muted">${U.fmt(it.g)} g di ${U.esc(from.n)} = ${macroLine(fm)}. I grammi del sostituto sono ricalcolati per mantenere invariato il macro principale; gli altri alimenti del pasto vengono corretti per compensare. ${Help.q('equiv')}</p>
        <input class="input" placeholder="Cerca…" id="sSearch" style="margin:6px 0 10px">
        <div class="list" id="sList"></div>`,
    });
    const paint = (q = '') => {
      const nq = U.normName(q);
      const list = opts.filter((o) => !nq || U.normName(o.food.n).includes(nq));
      let lastSame = null;
      U.$('#sList', s.el).innerHTML = list.slice(0, 40).map((o) => {
        const header = lastSame !== o.same ? `<h4 style="margin:8px 2px 0">${o.same ? 'Equivalenti' : 'Altre alternative'}</h4>` : '';
        lastSame = o.same;
        return `${header}<button class="list-item" data-to="${o.food.id}"><div class="grow"><b>${U.esc(o.food.n)}</b>
          <div class="food-macros">${macroLine(o.macros)} · stesse ${primLabel[o.prim]}</div></div><div class="food-grams">${U.fmt(o.g)} g</div></button>`;
      }).join('') || '<p class="muted center">Nessuna alternativa compatibile con il profilo</p>';
      U.$$('[data-to]', s.el).forEach((b) => b.onclick = () => { const o = opts.find((x) => x.food.id === b.dataset.to); s.close(); confirmSubstitute(P, di, mi, itemId, o, onDone); });
    };
    U.$('#sSearch', s.el).addEventListener('input', (e) => paint(e.target.value));
    paint();
  }

  function confirmSubstitute(P, di, mi, itemId, opt, onDone) {
    const plan = P.mealPlan;
    const meal = plan.days[di].meals[mi];
    const it = meal.items.find((x) => x.id === itemId);
    const from = Foods.get(it.food);
    let compensate = true, allDays = false, grams = opt.g;

    const s = U.openSheet({ title: 'Conferma sostituzione', html: '<div id="cBody"></div>' });
    const paint = () => {
      const res = Nutri.applySubstitution(meal, itemId, opt.food.id, grams, compensate);
      const cell = (a, b) => { const d = b - a; const pct = a ? Math.abs(d) / a : 0; return `<span class="${pct < 0.05 ? 'delta-ok' : pct < 0.12 ? 'delta-warn' : 'delta-bad'}">${U.fmt(b)} (${d >= 0 ? '+' : ''}${U.fmt(d)})</span>`; };
      const others = plan.days.filter((d, i) => i !== di && d.meals.some((m) => m.key === meal.key && m.items.some((x) => x.food === from.id))).length;
      U.$('#cBody', s.el).innerHTML = `
        <div class="row" style="margin-bottom:12px"><div class="grow"><span class="muted small">${U.esc(from.n)}</span><br><b>${U.fmt(it.g)} g</b></div><span style="font-size:20px">→</span>
          <div class="grow right"><span class="muted small">${U.esc(opt.food.n)}</span><br><input class="input center" style="width:100px;height:38px;display:inline-block" id="cg" type="number" inputmode="decimal" value="${grams}"> g</div></div>
        <div class="card tight"><div class="compare">
          <span class="h">${U.esc(meal.name)}</span><span class="h">Prima</span><span class="h">Dopo</span>
          <span>Kcal</span><span>${U.fmt(res.before.k)}</span>${cell(res.before.k, res.after.k)}
          <span>Proteine</span><span>${U.fmt(res.before.p)} g</span>${cell(res.before.p, res.after.p)}
          <span>Carboidrati</span><span>${U.fmt(res.before.c)} g</span>${cell(res.before.c, res.after.c)}
          <span>Grassi</span><span>${U.fmt(res.before.f)} g</span>${cell(res.before.f, res.after.f)}
        </div></div>
        ${res.adjustments.length ? `<p class="small" style="margin-top:8px">Compensazioni: ${res.adjustments.map((a) => `${U.esc(a.name)} ${a.from} → <b>${a.to} g</b>`).join(', ')}</p>` : ''}
        <div class="gap-s" style="margin-top:12px">
          <label class="check"><input type="checkbox" id="cComp" ${compensate ? 'checked' : ''}> <span class="grow">Compensa con gli altri alimenti del pasto</span> ${Help.q('equiv')}</label>
          ${others ? `<label class="check"><input type="checkbox" id="cAll" ${allDays ? 'checked' : ''}> Applica anche agli altri ${others} giorni (stesso pasto)</label>` : ''}
        </div>
        <button class="btn primary block" style="margin-top:14px" data-ok>Sostituisci</button>`;
      U.$('#cComp', s.el).onchange = (e) => { compensate = e.target.checked; paint(); };
      const ca = U.$('#cAll', s.el); if (ca) ca.onchange = (e) => { allDays = e.target.checked; };
      U.$('#cg', s.el).onchange = (e) => { grams = U.num(e.target.value) || grams; paint(); };
      U.$('[data-ok]', s.el).onclick = () => {
        plan.days[di].meals[mi] = res.meal;
        let n = 1;
        if (allDays) {
          plan.days.forEach((d, i) => {
            if (i === di) return;
            d.meals.forEach((m, j) => {
              if (m.key !== meal.key) return;
              m.items.filter((x) => x.food === from.id).forEach((x) => {
                const eq = Nutri.equivalentGrams(from, x.g, opt.food);
                d.meals[j] = Nutri.applySubstitution(d.meals[j], x.id, opt.food.id, eq.g, compensate).meal;
                n++;
              });
            });
          });
        }
        Store.save(); s.close(); onDone();
        U.toast(`Sostituito ${n > 1 ? `in ${n} pasti` : ''} ✓`);
      };
    };
    paint();
  }

  /* ---------- Lista spesa ---------- */
  function renderShop(el, P) {
    const plan = P.mealPlan;
    if (!plan) {
      el.innerHTML = `<div class="card empty"><div class="big">🛒</div><p>Genera prima un piano alimentare.</p><button class="btn primary" data-go>Vai al piano</button></div>`;
      U.$('[data-go]', el).onclick = () => App.go('nutrition', '', '', { replace: true });
      return;
    }
    const t = Nutri.todayIndex();
    const days = shopRange === 'week' ? null : plan.days.map((_, i) => i).filter((i) => i >= t);
    const groups = Nutri.shoppingList(plan, days);
    const key = (id) => `${plan.id}:${shopRange}:${id}`;
    const checked = P.shoppingChecked || (P.shoppingChecked = {});
    const total = Object.values(groups).reduce((n, l) => n + l.length, 0);
    const done = Object.values(groups).reduce((n, l) => n + l.filter((x) => checked[key(x.food.id)]).length, 0);

    el.innerHTML = `
      <div class="seg" style="margin-bottom:10px"><button class="${shopRange === 'week' ? 'on' : ''}" data-r="week">Settimana intera</button><button class="${shopRange === 'rest' ? 'on' : ''}" data-r="rest">Da oggi a domenica</button></div>
      <div class="row between" style="margin-bottom:8px"><span class="small muted">${done}/${total} presi ${Help.q('shop')}</span>
        <div class="row"><button class="btn xs" data-act="share">Condividi</button><button class="btn xs ghost" data-act="clear">Azzera spunte</button></div></div>
      ${Object.entries(groups).map(([g, items]) => `<h4 style="margin:14px 2px 6px">${U.esc(g)}</h4><div class="card" style="padding:0">
        ${items.map((x) => `<label class="shop-item ${checked[key(x.food.id)] ? 'checked' : ''}"><input type="checkbox" class="check" style="width:22px;height:22px;accent-color:var(--accent)" data-id="${x.food.id}" ${checked[key(x.food.id)] ? 'checked' : ''}>
          <span class="grow">${U.esc(x.food.n)}</span><span class="num small" style="font-weight:650">${Nutri.fmtQty(x.food, x.g)}</span></label>`).join('')}</div>`).join('')}
      <p class="tiny muted" style="margin-top:10px">Quantità a crudo, arrotondate per eccesso. Per la verdura considera il 10–20% in più per gli scarti.</p>`;

    U.$$('[data-r]', el).forEach((b) => b.onclick = () => { shopRange = b.dataset.r; renderShop(el, P); });
    U.$$('[data-id]', el).forEach((c) => c.onchange = () => {
      checked[key(c.dataset.id)] = c.checked;
      c.closest('.shop-item').classList.toggle('checked', c.checked);
      Store.save();
    });
    U.$('[data-act="clear"]', el).onclick = () => { Object.keys(checked).forEach((k) => { if (k.startsWith(`${plan.id}:${shopRange}:`)) delete checked[k]; }); Store.save(); renderShop(el, P); };
    U.$('[data-act="share"]', el).onclick = async () => {
      const txt = `🛒 Lista spesa (${shopRange === 'week' ? 'settimana' : 'da oggi'})\n` + Object.entries(groups).map(([g, items]) => `\n${g.toUpperCase()}\n` + items.map((x) => `${checked[key(x.food.id)] ? '✓' : '☐'} ${x.food.n} — ${Nutri.fmtQty(x.food, x.g)}`).join('\n')).join('\n');
      if (navigator.share) { try { await navigator.share({ text: txt }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      U.toast((await U.copyText(txt)) ? 'Lista copiata negli appunti ✓' : 'Copia non riuscita');
    };
  }

  /* ---------- Alimenti (database + personalizzati) ---------- */
  function renderFoods(el, P) {
    el.innerHTML = `
      <div class="row" style="margin-bottom:10px"><input class="input grow" id="fq" placeholder="Cerca alimento…"><button class="btn primary" data-act="add">+ Nuovo</button></div>
      <p class="tiny muted" style="margin-bottom:8px">Valori per 100 g. Gli alimenti esclusi da dieta/allergie/preferenze non vengono usati nel piano. ${Help.q('excluded')}</p>
      <div id="fl"></div>`;
    const allowed = new Set(Foods.allowed(P.bio).map((f) => f.id));
    const paint = (q = '') => {
      const nq = U.normName(q);
      const byG = {};
      Foods.all().filter((f) => !nq || U.normName(f.n).includes(nq)).forEach((f) => (byG[f.g] = byG[f.g] || []).push(f));
      U.$('#fl', el).innerHTML = Object.entries(Foods.GROUPS).filter(([g]) => byG[g]).map(([g, G]) => `<h4 style="margin:14px 2px 6px">${G.label}</h4><div class="card" style="padding:0">
        ${byG[g].sort((a, b) => a.n.localeCompare(b.n)).map((f) => `<div class="food-row" ${allowed.has(f.id) ? '' : 'style="opacity:.45"'}>
          <div class="grow"><div class="food-name">${U.esc(f.n)} ${f.custom ? '<span class="badge">mio</span>' : ''}${allowed.has(f.id) ? '' : ' <span class="badge">escluso</span>'}</div>
          <div class="food-macros">${f.k} kcal · P ${f.p} · C ${f.c} · G ${f.f}</div></div>
          ${f.custom ? `<button class="btn xs ghost" data-delf="${f.id}" style="color:var(--danger)">Elimina</button>` : ''}</div>`).join('')}</div>`).join('') || '<p class="muted center">Nessun risultato</p>';
      U.$$('[data-delf]', el).forEach((b) => b.onclick = async () => {
        if (!(await U.confirmDialog('Eliminare questo alimento personalizzato?', { ok: 'Elimina', danger: true }))) return;
        P.customFoods = P.customFoods.filter((x) => x.id !== b.dataset.delf); Store.save(); Foods.setCustom(P.customFoods); paint(U.$('#fq', el).value);
      });
    };
    U.$('#fq', el).addEventListener('input', (e) => paint(e.target.value));
    U.$('[data-act="add"]', el).onclick = () => {
      const s = U.openSheet({
        title: 'Nuovo alimento',
        html: `<div class="stack"><div class="field"><label>Nome</label><input class="input" id="nn"></div>
          <div class="field"><label>Categoria (per le sostituzioni)</label><select class="input" id="ng">${Object.entries(Foods.GROUPS).map(([k, g]) => `<option value="${k}">${g.label}</option>`).join('')}</select></div>
          <div class="grid-2"><div class="field"><label>Kcal /100 g</label><input class="input" type="number" inputmode="decimal" id="nk"></div>
          <div class="field"><label>Proteine /100 g</label><input class="input" type="number" inputmode="decimal" id="np"></div>
          <div class="field"><label>Carboidrati /100 g</label><input class="input" type="number" inputmode="decimal" id="nc"></div>
          <div class="field"><label>Grassi /100 g</label><input class="input" type="number" inputmode="decimal" id="nf"></div></div>
          <p class="tiny muted">Lascia vuote le kcal per calcolarle da P×4 + C×4 + G×9.</p>
          <button class="btn primary block" data-save>Salva</button></div>`,
      });
      U.$('[data-save]', s.el).onclick = () => {
        const n = U.$('#nn', s.el).value.trim();
        const p = U.num(U.$('#np', s.el).value) || 0, c = U.num(U.$('#nc', s.el).value) || 0, f = U.num(U.$('#nf', s.el).value) || 0;
        const k = U.num(U.$('#nk', s.el).value) || Math.round(p * 4 + c * 4 + f * 9);
        if (!n || !k) { U.toast('Inserisci nome e valori nutrizionali'); return; }
        P.customFoods.push({ id: 'c_' + U.uid(), n, g: U.$('#ng', s.el).value, k, p, c, f, t: [], m: 'bsld' });
        Store.save(); Foods.setCustom(P.customFoods); s.close(); paint(); U.toast('Alimento aggiunto ✓');
      };
    };
    paint();
  }

  return { render };
})();
