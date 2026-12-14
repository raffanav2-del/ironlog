/* Generazione piano alimentare, sostituzioni equivalenti, lista della spesa */
'use strict';

const Nutri = (() => {
  const DAYS = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];

  const SPLITS = {
    3: [['colazione', 'Colazione', 0.25], ['pranzo', 'Pranzo', 0.40], ['cena', 'Cena', 0.35]],
    4: [['colazione', 'Colazione', 0.22], ['pranzo', 'Pranzo', 0.35], ['merenda', 'Spuntino pomeriggio', 0.13], ['cena', 'Cena', 0.30]],
    5: [['colazione', 'Colazione', 0.20], ['spuntino', 'Spuntino mattina', 0.10], ['pranzo', 'Pranzo', 0.32], ['merenda', 'Spuntino pomeriggio', 0.10], ['cena', 'Cena', 0.28]],
  };

  /* Ordine di preferenza per ogni "slot"; si scorre ruotando sui giorni. Fallback: qualunque alimento ammesso del gruppo. */
  const PREF = {
    bDairy: ['greco', 'skyr', 'latte', 'yogsoia', 'fiocchi', 'lattesoia'],
    bCarb: ['avena', 'fette', 'pane', 'cornflakes', 'gallette', 'cremariso'],
    bFat: ['mandorle', 'burroarachidi', 'noci', 'nocciole', 'semi', 'cioccolato'],
    fruit: ['banana', 'mela', 'bosco', 'kiwi', 'arancia', 'pera', 'fragole', 'ananas'],
    sProt: ['greco', 'bresaola', 'skyr', 'fesa', 'fiocchi', 'crudo', 'yogsoia', 'salmoneaff'],
    sCarb: ['gallette', 'pane', 'fette', 'avena'],
    lCarb: ['pasta', 'riso', 'farro', 'pastaint', 'quinoa', 'couscous', 'risoint', 'orzo', 'saraceno', 'pastasg'],
    lProt: ['pollo', 'tonno', 'tacchino', 'lenticchie', 'manzo', 'salmone', 'uova', 'ceci', 'macinato', 'tofu', 'gamberi', 'seitan', 'fagioli'],
    dProt: ['merluzzo', 'uova', 'salmone', 'pollo', 'orata', 'manzo', 'mozzarella', 'tacchino', 'tonnofresco', 'lonza', 'tofu', 'fiocchi', 'seitan'],
    dCarb: ['patate', 'pane', 'patdolci', 'riso', 'pane', 'patate', 'quinoa'],
    veg: ['zucchine', 'insalata', 'broccoli', 'spinaci', 'fagiolini', 'pomodori', 'peperoni', 'melanzane', 'cavolfiore', 'carote', 'funghi'],
    oil: ['olio'],
  };

  /* Limiti in grammi per ruolo */
  const LIM = { P: [40, 350], C: [25, 450], F: [0, 40], D: [80, 400] };
  /* Porzioni massime realistiche per singolo alimento */
  const MAX = {
    pollo: 300, tacchino: 300, manzo: 250, macinato: 200, lonza: 200, tonno: 240, merluzzo: 300, orata: 300, tonnofresco: 250, gamberi: 300,
    albumi: 300, pea: 60,
    uova: 165, lenticchie: 120, ceci: 250, fagioli: 250, mozzarella: 125, tofu: 250, seitan: 200, salmone: 250,
    greco: 300, skyr: 300, latte: 300, lattesoia: 300, yogsoia: 250, fiocchi: 250, ricotta: 200, whey: 40,
    bresaola: 100, crudo: 90, fesa: 120, salmoneaff: 100,
    pane: 150, gallette: 50, fette: 50, cornflakes: 70, avena: 100, cremariso: 80, miele: 25,
    mandorle: 30, noci: 30, nocciole: 30, burroarachidi: 30, semi: 30, cioccolato: 20, parmigiano: 30, avocado: 100, olio: 30,
  };
  /* Alternative usate solo con dieta vegetariana/vegana o allergie che escludono le scelte classiche */
  const ALT = ['yogsoia', 'lattesoia', 'tofu', 'seitan', 'pastasg'];
  let useAlt = false;

  function pickFood(allowedSet, slot, group, idx, avoid = []) {
    let pref = (PREF[slot] || []).filter((id) => allowedSet.has(id) && !avoid.includes(id));
    if (!useAlt) { const noAlt = pref.filter((id) => !ALT.includes(id)); if (noAlt.length) pref = noAlt; }
    if (pref.length) return Foods.get(pref[idx % pref.length]);
    const any = [...allowedSet].map(Foods.get).filter((f) => f && f.g === group && !avoid.includes(f.id) && !(f.t || []).includes('supplement'));
    return any.length ? any[idx % any.length] : null;
  }

  /* Minimi quadrati pesati sulle kcal: trova i grammi delle variabili che centrano P/C/F */
  function solve(vars, target) {
    const W = [16, 16, 81]; // errore in kcal^2: p*4, c*4, f*9
    let free = vars.map((_, i) => i);
    const x = vars.map((v) => (v.lim[0] + v.lim[1]) / 2 / 100);
    for (let iter = 0; iter < 4; iter++) {
      // residuo target dopo le variabili fissate
      const fixedIdx = vars.map((_, i) => i).filter((i) => !free.includes(i));
      const t = [target.p, target.c, target.f].map((tv, m) => tv - fixedIdx.reduce((s, i) => s + x[i] * [vars[i].food.p, vars[i].food.c, vars[i].food.f][m], 0));
      const n = free.length;
      if (!n) break;
      const A = free.map((i) => [vars[i].food.p, vars[i].food.c, vars[i].food.f]); // n x 3
      const M = Array.from({ length: n }, () => Array(n + 1).fill(0));
      for (let a = 0; a < n; a++) {
        for (let b = 0; b < n; b++) M[a][b] = A[a].reduce((s, val, m) => s + W[m] * val * A[b][m], 0) + (a === b ? 1e-3 : 0);
        M[a][n] = A[a].reduce((s, val, m) => s + W[m] * val * t[m], 0);
      }
      const sol = gauss(M);
      let clamped = false;
      free.forEach((i, k) => {
        const g = sol[k] * 100;
        const [lo, hi] = vars[i].lim;
        if (g < lo || g > hi) { x[i] = U.clamp(g, lo, hi) / 100; clamped = true; }
        else x[i] = sol[k];
      });
      if (!clamped) break;
      free = free.filter((i) => { const g = x[i] * 100; return g > vars[i].lim[0] + 0.01 && g < vars[i].lim[1] - 0.01; });
    }
    return x.map((v) => v * 100);
  }
  function gauss(M) {
    const n = M.length;
    for (let i = 0; i < n; i++) {
      let max = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[max][i])) max = r;
      [M[i], M[max]] = [M[max], M[i]];
      const d = M[i][i] || 1e-9;
      for (let r = 0; r < n; r++) {
        if (r === i) continue;
        const k = M[r][i] / d;
        for (let c = i; c <= n; c++) M[r][c] -= k * M[i][c];
      }
    }
    return M.map((row, i) => row[n] / (row[i] || 1e-9));
  }
  const roundG = (food, g) => (food.k >= 500 ? Math.round(g) : Math.round(g / 5) * 5);

  function buildMeal(key, name, target, allowedSet, d, used) {
    const vars = []; // {food, lim, role}
    const fixed = []; // {food, g}
    const main = key === 'pranzo' || key === 'cena';
    const pushVar = (f, role) => {
      let lim = f.g === 'carb' && f.k < 150 ? [80, 600] : [...LIM[role]];
      if (main && f.g === 'carb' && f.k >= 150) lim[0] = 40;
      if (MAX[f.id]) lim = [Math.min(lim[0], MAX[f.id]), MAX[f.id]];
      vars.push({ food: f, lim, role });
    };
    const add = (slot, group, role, avoid) => {
      const f = pickFood(allowedSet, slot, group, d, avoid);
      if (f) {
        pushVar(f, role);
        // uova: integra con albumi per raggiungere le proteine senza eccedere con i tuorli
        if (f.id === 'uova' && main && allowedSet.has('albumi')) vars.push({ food: Foods.get('albumi'), lim: [0, 250], role });
      }
      return f;
    };
    const fix = (slot, group, g, idxShift = 0) => {
      const f = pickFood(allowedSet, slot, group, d + idxShift);
      if (f) fixed.push({ food: f, g });
    };

    if (key === 'colazione') {
      add('bDairy', 'dairy', 'D');
      add('bCarb', 'bcarb', 'C');
      add('bFat', 'fat', 'F');
      fix('fruit', 'fruit', 120);
    } else if (key === 'spuntino' || key === 'merenda') {
      const alt = (d + (key === 'merenda' ? 1 : 0)) % 2;
      if (alt === 0) { add('sProt', 'dairy', 'D'); fix('fruit', 'fruit', 150, 3); add('bFat', 'fat', 'F'); }
      else {
        if (!add('sProt', 'cured', 'P', ['greco', 'skyr', 'fiocchi', 'yogsoia'])) add('bDairy', 'dairy', 'D');
        add('sCarb', 'bcarb', 'C');
      }
    } else if (key === 'pranzo') {
      add('lCarb', 'carb', 'C');
      used.lunchProt = add('lProt', 'protein', 'P');
      fix('veg', 'veg', 200);
      add('oil', 'fat', 'F');
    } else { // cena
      used.dinnerProt = add('dProt', 'protein', 'P', used.lunchProt ? [used.lunchProt.id] : []);
      add('dCarb', 'carb', 'C');
      fix('veg', 'veg', 250, 4);
      add('oil', 'fat', 'F');
    }
    const fixedM = fixed.reduce((s, it) => { const m = Foods.macrosFor(it.food, it.g); return { p: s.p + m.p, c: s.c + m.c, f: s.f + m.f }; }, { p: 0, c: 0, f: 0 });
    const t = { p: Math.max(0, target.p - fixedM.p), c: Math.max(0, target.c - fixedM.c), f: Math.max(0, target.f - fixedM.f) };
    const grams = vars.length ? solve(vars, t) : [];
    const items = [];
    vars.forEach((v, i) => { const g = roundG(v.food, grams[i]); if (g > 0) items.push({ id: U.uid(), food: v.food.id, g }); });
    fixed.forEach((it) => items.push({ id: U.uid(), food: it.food.id, g: it.g }));
    return { key, name, items };
  }

  function mealMacros(meal) {
    return meal.items.reduce((s, it) => {
      const f = Foods.get(it.food); if (!f) return s;
      const m = Foods.macrosFor(f, it.g);
      return { k: s.k + m.k, p: s.p + m.p, c: s.c + m.c, f: s.f + m.f };
    }, { k: 0, p: 0, c: 0, f: 0 });
  }
  function dayMacros(day) {
    return day.meals.reduce((s, m) => { const x = mealMacros(m); return { k: s.k + x.k, p: s.p + x.p, c: s.c + x.c, f: s.f + x.f }; }, { k: 0, p: 0, c: 0, f: 0 });
  }

  /**
   * Genera il piano settimanale.
   * Colazione e spuntini vengono calcolati prima; il resto dei macro della giornata va a pranzo e cena
   * (in proporzione alle loro quote), così il totale giornaliero centra i target.
   */
  function generate(P, macros) {
    const bio = P.bio;
    const allowedSet = new Set(Foods.allowed(bio).map((f) => f.id));
    useAlt = ['vegetarian', 'vegan'].includes(bio.diet) || (bio.allergens || []).some((a) => ['gluten', 'milk'].includes(a));
    const split = SPLITS[bio.mealsPerDay] || SPLITS[5];
    const days = DAYS.map((name, d) => {
      const used = {};
      const meals = [];
      let eaten = { p: 0, c: 0, f: 0 };
      split.filter(([k]) => k !== 'pranzo' && k !== 'cena').forEach(([key, label, share]) => {
        const target = { p: macros.p * share, c: macros.c * share, f: macros.f * share };
        const m = buildMeal(key, label, target, allowedSet, d, used);
        const mm = mealMacros(m);
        eaten = { p: eaten.p + mm.p, c: eaten.c + mm.c, f: eaten.f + mm.f };
        meals.push(m);
      });
      const main = split.filter(([k]) => k === 'pranzo' || k === 'cena');
      const mainShare = main.reduce((s, x) => s + x[2], 0);
      const rest = { p: macros.p - eaten.p, c: macros.c - eaten.c, f: macros.f - eaten.f };
      main.forEach(([key, label, share]) => {
        const r = share / mainShare;
        meals.push(buildMeal(key, label, { p: rest.p * r, c: rest.c * r, f: rest.f * r }, allowedSet, d, used));
      });
      const order = split.map((x) => x[0]);
      meals.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
      const day = { name, meals };
      balanceDay(day, macros, allowedSet);
      return day;
    });
    return { id: U.uid(), createdAt: new Date().toISOString(), targets: { ...macros }, mealsPerDay: bio.mealsPerDay, days };
  }

  /* ---------- Bilanciamento giornaliero ----------
     Dopo la costruzione dei pasti corregge lo scarto residuo (dovuto a porzioni massime e arrotondamenti)
     ridistribuendo i grammi tra gli alimenti con "spazio"; se le proteine restano basse aggiunge un integratore
     proteico naturale (albumi, fiocchi di latte, skyr…) e, solo se serve, una proteina in polvere. */
  const MACRO_GROUPS = { p: ['protein', 'cured', 'dairy'], c: ['carb', 'bcarb'], f: ['fat'] };
  const TOL = { p: 5, c: 10, f: 4 };
  function caps(f) {
    const hiDef = { protein: 350, cured: 120, dairy: 400, carb: f.k < 150 ? 600 : 200, bcarb: 120, fat: 40 }[f.g] || 0;
    const loDef = { protein: 50, cured: 30, dairy: 80, carb: f.k < 150 ? 80 : 30, bcarb: 25, fat: 0 }[f.g] || 0;
    return [Math.min(loDef, MAX[f.id] || hiDef), MAX[f.id] || hiDef];
  }
  function adjustMacro(day, T, macro) {
    const tgt = { p: T.p, c: T.c, f: T.f }[macro];
    const cur = dayMacros(day)[macro];
    const deficit = tgt - cur;
    if (Math.abs(deficit) < TOL[macro]) return 0;
    const cands = [];
    day.meals.forEach((m) => m.items.forEach((it) => {
      const f = Foods.get(it.food);
      if (!f || !MACRO_GROUPS[macro].includes(f.g) || f[macro] < 3) return;
      const [lo, hi] = caps(f);
      const room = deficit > 0 ? hi - it.g : it.g - lo;
      if (room > 1) cands.push({ it, f, room });
    }));
    if (!cands.length) return deficit;
    // grammi necessari ripartiti in proporzione allo "spazio" disponibile (in unità di macro)
    const capMacro = cands.reduce((s, c) => s + (c.room * c.f[macro]) / 100, 0);
    const share = Math.min(1, Math.abs(deficit) / capMacro);
    cands.forEach((c) => {
      const dg = c.room * share * Math.sign(deficit);
      c.it.g = Math.max(0, roundG(c.f, c.it.g + dg));
    });
    day.meals.forEach((m) => { m.items = m.items.filter((x) => x.g > 0); });
    return tgt - dayMacros(day)[macro];
  }
  const COMPLEMENTS = [
    ['albumi', ['pranzo', 'cena'], 250], ['fiocchi', ['merenda', 'spuntino', 'cena'], 200], ['skyr', ['merenda', 'spuntino', 'colazione'], 250],
    ['greco', ['merenda', 'spuntino', 'colazione'], 250], ['seitan', ['pranzo', 'cena'], 150], ['tofu', ['pranzo', 'cena'], 200],
    ['whey', ['colazione', 'merenda', 'spuntino'], 40], ['pea', ['colazione', 'merenda', 'spuntino'], 60],
  ];
  function balanceDay(day, T, allowedSet) {
    for (let i = 0; i < 3; i++) ['p', 'c', 'f'].forEach((m) => adjustMacro(day, T, m));
    let short = T.p - dayMacros(day).p;
    for (const [id, keys, max] of COMPLEMENTS) {
      if (short < 10) break;
      if (!allowedSet.has(id)) continue;
      const f = Foods.get(id);
      if (day.meals.some((m) => m.items.some((x) => x.food === id))) continue;
      const meal = keys.map((k) => day.meals.find((m) => m.key === k)).find(Boolean) || day.meals[day.meals.length - 1];
      const g = roundG(f, Math.min(max, (short * 100) / f.p));
      if (g < 20) continue;
      meal.items.push({ id: U.uid(), food: id, g });
      for (let i = 0; i < 2; i++) ['c', 'f', 'p'].forEach((m) => adjustMacro(day, T, m));
      short = T.p - dayMacros(day).p;
    }
  }

  /* ---------- Sostituzioni ---------- */
  function equivalentGrams(from, gFrom, to) {
    const key = Foods.GROUPS[from.g] ? Foods.GROUPS[from.g].primary : 'k';
    const keyAlt = Foods.GROUPS[to.g] ? Foods.GROUPS[to.g].primary : 'k';
    let prim = key === keyAlt ? key : 'k';
    // se il nuovo alimento contiene pochissimo del macro principale, usa le calorie
    if (to[prim] < 1 || from[prim] < 1) prim = 'k';
    const g = (gFrom * from[prim]) / to[prim];
    return { g: roundG(to, g), prim };
  }

  /**
   * Opzioni di sostituzione per un alimento di un pasto.
   * Ritorna [{food, g, prim, macros, same}] ordinate: stesso gruppo prima, poi gruppi affini.
   */
  function substituteOptions(item, bio) {
    const from = Foods.get(item.food);
    if (!from) return [];
    const allowedList = Foods.allowed(bio).filter((f) => f.id !== from.id);
    const groups = [from.g, ...(Foods.RELATED[from.g] || [])];
    const out = [];
    allowedList.forEach((f) => {
      const gi = groups.indexOf(f.g);
      if (gi < 0) return;
      const { g, prim } = equivalentGrams(from, item.g, f);
      if (g <= 0 || g > 1500) return;
      out.push({ food: f, g, prim, same: gi === 0, macros: Foods.macrosFor(f, g) });
    });
    const base = Foods.macrosFor(from, item.g);
    const dist = (m) => Math.abs(m.k - base.k) + 4 * (Math.abs(m.p - base.p) + Math.abs(m.c - base.c)) + 9 * Math.abs(m.f - base.f);
    out.sort((a, b) => (b.same - a.same) || dist(a.macros) - dist(b.macros));
    return out;
  }

  /**
   * Applica una sostituzione al pasto. Con compensate=true corregge grassi/carboidrati
   * usando gli altri alimenti del pasto (olio/frutta secca per i grassi, carboidrato per i carbo).
   * Ritorna { meal: nuovoPasto, before, after }.
   */
  function applySubstitution(meal, itemId, toFoodId, grams, compensate = true) {
    const before = mealMacros(meal);
    const newMeal = JSON.parse(JSON.stringify(meal));
    const it = newMeal.items.find((x) => x.id === itemId);
    const fromFood = Foods.get(it.food);
    const oldM = Foods.macrosFor(fromFood, it.g);
    it.food = toFoodId; it.g = grams;
    const toFood = Foods.get(toFoodId);
    const newM = Foods.macrosFor(toFood, grams);
    const adjustments = [];
    if (compensate) {
      const prim = Foods.GROUPS[toFood.g] ? Foods.GROUPS[toFood.g].primary : 'k';
      const tryAdjust = (macro, groupsOk) => {
        const delta = newM[macro] - oldM[macro];
        if (Math.abs(delta) < (macro === 'f' ? 2 : 5)) return;
        const other = newMeal.items.find((x) => x.id !== itemId && groupsOk.includes((Foods.get(x.food) || {}).g) && (Foods.get(x.food) || {})[macro] > 10);
        if (!other) return;
        const of = Foods.get(other.food);
        const ng = Math.max(0, roundG(of, other.g - (delta * 100) / of[macro]));
        if (ng !== other.g) { adjustments.push({ name: of.n, from: other.g, to: ng }); other.g = ng; }
      };
      if (prim !== 'f') tryAdjust('f', ['fat']);
      if (prim !== 'c') tryAdjust('c', ['carb', 'bcarb']);
      newMeal.items = newMeal.items.filter((x) => x.g > 0);
    }
    return { meal: newMeal, before, after: mealMacros(newMeal), adjustments };
  }

  /* ---------- Lista della spesa ---------- */
  function shoppingList(plan, dayIdxs) {
    const tot = new Map();
    (dayIdxs || plan.days.map((_, i) => i)).forEach((di) => plan.days[di].meals.forEach((m) => m.items.forEach((it) => {
      tot.set(it.food, (tot.get(it.food) || 0) + it.g);
    })));
    const byGroup = {};
    tot.forEach((g, id) => {
      const f = Foods.get(id); if (!f) return;
      const grp = (Foods.GROUPS[f.g] || { shop: 'Altro' }).shop;
      (byGroup[grp] = byGroup[grp] || []).push({ food: f, g });
    });
    Object.values(byGroup).forEach((l) => l.sort((a, b) => a.food.n.localeCompare(b.food.n)));
    return byGroup;
  }
  function fmtQty(food, g) {
    const u = Foods.unitText(food, g);
    const base = g >= 1000 ? `${U.fmt(g / 1000, 2)} kg` : `${U.fmt(Math.ceil(g / 5) * 5)} g`;
    return u ? `${base} (${u.replace('≈ ', '')})` : base;
  }

  function todayIndex() { return (new Date().getDay() + 6) % 7; }

  return { DAYS, SPLITS, generate, mealMacros, dayMacros, substituteOptions, applySubstitution, equivalentGrams, shoppingList, fmtQty, todayIndex };
})();
