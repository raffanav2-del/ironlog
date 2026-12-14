/* Calcoli: biometria, fabbisogno, macro, 1RM, parsing schede */
'use strict';

const Calc = (() => {
  const ACTIVITY = {
    sedentary: { f: 1.2, label: 'Sedentario', desc: 'Lavoro d’ufficio, poco movimento, nessun allenamento' },
    light: { f: 1.375, label: 'Leggero', desc: '1–3 allenamenti a settimana' },
    moderate: { f: 1.55, label: 'Moderato', desc: '3–5 allenamenti a settimana' },
    high: { f: 1.725, label: 'Alto', desc: '6–7 allenamenti a settimana' },
    athlete: { f: 1.9, label: 'Molto alto', desc: 'Lavoro fisico + allenamenti intensi' },
  };

  /* kcal: variazione sul TDEE; prot/fat: g per kg di peso di riferimento */
  const GOALS = {
    cut: { label: 'Dimagrimento', kcal: -0.20, prot: 2.2, fat: 0.8, desc: 'Deficit ~20%: perdi grasso preservando il muscolo' },
    recomp: { label: 'Ricomposizione corporea', kcal: -0.10, prot: 2.2, fat: 0.9, desc: 'Deficit leggero ~10%, proteine alte' },
    maintain: { label: 'Mantenimento', kcal: 0, prot: 1.8, fat: 1.0, desc: 'Calorie pari al fabbisogno' },
    hypertrophy: { label: 'Ipertrofia', kcal: 0.10, prot: 2.0, fat: 1.0, desc: 'Surplus ~10% per costruire muscolo' },
    strength: { label: 'Forza', kcal: 0.05, prot: 2.0, fat: 1.0, desc: 'Surplus leggero ~5%, carboidrati per la performance' },
  };

  const MEAS_FIELDS = [
    { key: 'weight', label: 'Peso', unit: 'kg' },
    { key: 'waist', label: 'Vita', unit: 'cm' },
    { key: 'hips', label: 'Fianchi', unit: 'cm' },
    { key: 'chest', label: 'Petto', unit: 'cm' },
    { key: 'arm', label: 'Braccio', unit: 'cm' },
    { key: 'thigh', label: 'Coscia', unit: 'cm' },
    { key: 'neck', label: 'Collo', unit: 'cm' },
  ];

  /* Ultimo valore disponibile per ogni misura */
  function latest(measurements) {
    const out = {};
    const sorted = [...(measurements || [])].sort((a, b) => a.date.localeCompare(b.date));
    sorted.forEach((m) => MEAS_FIELDS.forEach((f) => { if (m[f.key] != null) { out[f.key] = m[f.key]; out[f.key + 'Date'] = m.date; } }));
    return out;
  }

  function bmi(weight, heightCm) {
    if (!weight || !heightCm) return null;
    const h = heightCm / 100;
    return weight / (h * h);
  }
  function bmiClass(v) {
    if (v == null) return '';
    if (v < 18.5) return 'Sottopeso';
    if (v < 25) return 'Normopeso';
    if (v < 30) return 'Sovrappeso';
    return 'Obesità';
  }
  /* Mifflin-St Jeor */
  function bmr({ sex, age, height, weight }) {
    if (!age || !height || !weight) return null;
    return 10 * weight + 6.25 * height - 5 * age + (sex === 'F' ? -161 : 5);
  }
  /* Stima % grasso (formula U.S. Navy) se ci sono collo e vita (e fianchi per le donne) */
  function bodyFat({ sex, height, waist, neck, hips }) {
    if (!height || !waist || !neck) return null;
    let v;
    if (sex === 'F') {
      if (!hips) return null;
      v = 495 / (1.29579 - 0.35004 * Math.log10(waist + hips - neck) + 0.22100 * Math.log10(height)) - 450;
    } else {
      if (waist - neck <= 0) return null;
      v = 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(height)) - 450;
    }
    return v > 2 && v < 60 ? v : null;
  }

  /**
   * Calcolo completo per un profilo. Ritorna null se mancano dati essenziali.
   */
  function compute(P) {
    const b = P.bio;
    const L = latest(P.measurements);
    const weight = L.weight;
    if (!weight || !b.height || !b.age) return { missing: true, latest: L };
    const BMI = bmi(weight, b.height);
    const BMR = bmr({ sex: b.sex, age: b.age, height: b.height, weight });
    const act = ACTIVITY[b.activity] || ACTIVITY.moderate;
    const TDEE = BMR * act.f;
    const goal = GOALS[b.goal] || GOALS.maintain;
    let kcal = TDEE * (1 + goal.kcal);
    const floor = Math.max(b.sex === 'F' ? 1200 : 1500, BMR);
    if (kcal < floor) kcal = Math.min(floor, TDEE);
    kcal = Math.round(kcal / 10) * 10;

    // peso di riferimento: se BMI > 30 usa il peso a BMI 25 (evita proteine sovrastimate)
    const refW = BMI > 30 ? 25 * Math.pow(b.height / 100, 2) : weight;
    let prot = goal.prot * refW;
    let fat = goal.fat * refW;
    // grassi almeno il 20% delle kcal, al massimo il 35%
    fat = U.clamp(fat, (kcal * 0.20) / 9, (kcal * 0.35) / 9);
    let carb = (kcal - prot * 4 - fat * 9) / 4;
    if (carb < 50) { // caso limite: riduci le proteine fino a 1,6 g/kg
      prot = Math.max(1.6 * refW, prot - (50 - carb) * 4 / 4);
      carb = Math.max(50, (kcal - prot * 4 - fat * 9) / 4);
    }
    const macros = { kcal, p: Math.round(prot), c: Math.round(carb), f: Math.round(fat) };
    const bf = bodyFat({ sex: b.sex, height: b.height, waist: L.waist, neck: L.neck, hips: L.hips });
    return {
      missing: false, latest: L, weight, BMI, bmiClass: bmiClass(BMI), BMR, TDEE, act, goal, macros, bodyFat: bf,
      water: Math.round(weight * 35 / 100) / 10, // litri/giorno
    };
  }

  /* ---------- Forza ---------- */
  function e1rm(w, r) {
    if (!w || !r) return 0;
    if (r === 1) return w;
    return w * (1 + Math.min(r, 15) / 30); // Epley
  }
  function bestSet(sets) {
    let best = null;
    (sets || []).forEach((s) => {
      if (!s.done || !s.w || !s.r) return;
      const v = e1rm(s.w, s.r);
      if (!best || v > best.e1rm) best = { ...s, e1rm: v };
    });
    return best;
  }
  function summarizeSets(sets) {
    const done = (sets || []).filter((s) => s.done && (s.r || s.w));
    if (!done.length) return '';
    const same = done.every((s) => s.w === done[0].w && s.r === done[0].r);
    if (same) {
      const w = done[0].w;
      return `${done.length}×${done[0].r ?? '?'}${w ? ' @ ' + U.fmt(w, 2) + ' kg' : ''}`;
    }
    return done.map((s) => `${s.w ? U.fmt(s.w, 2) : '–'}×${s.r ?? '?'}`).join(' · ');
  }

  /* Storico di un esercizio (per nome normalizzato) */
  function exerciseHistory(P, name, excludeSessionId) {
    const key = U.normName(name);
    const out = [];
    [...P.sessions].sort((a, b) => b.start.localeCompare(a.start)).forEach((s) => {
      if (s.id === excludeSessionId) return;
      s.exercises.forEach((e) => {
        if (U.normName(e.name) === key && e.sets.some((x) => x.done)) out.push({ session: s, ex: e, date: s.start, best: bestSet(e.sets) });
      });
    });
    return out;
  }
  function allExerciseNames(P) {
    const map = new Map();
    P.sessions.forEach((s) => s.exercises.forEach((e) => {
      if (!e.sets.some((x) => x.done)) return;
      const k = U.normName(e.name);
      const cur = map.get(k) || { name: e.name, count: 0, last: '' };
      cur.count++;
      if (s.start > cur.last) { cur.last = s.start; cur.name = e.name; }
      map.set(k, cur);
    }));
    return [...map.values()].sort((a, b) => b.last.localeCompare(a.last));
  }

  /* ---------- Parsing schede ---------- */
  function parseRest(v) {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v === 'number') return Math.round(v);
    const s = String(v).toLowerCase().replace(/\s+/g, '').replace(/’/g, "'").replace(/″|”/g, '"');
    let m;
    if ((m = s.match(/^(\d+):(\d{1,2})$/))) return +m[1] * 60 + +m[2];
    if ((m = s.match(/^(\d+)'(\d{1,2})?("|''|s)?$/))) return +m[1] * 60 + (+m[2] || 0);
    if ((m = s.match(/^(\d+(?:[.,]\d+)?)(min|minuti|m)$/))) return Math.round(parseFloat(m[1].replace(',', '.')) * 60);
    if ((m = s.match(/^(\d+)min(\d+)(s|sec)?$/))) return +m[1] * 60 + +m[2];
    if ((m = s.match(/^(\d+)("|''|s|sec|secondi)?$/))) return +m[1];
    const n = parseInt(s, 10);
    return isNaN(n) ? null : n;
  }

  const pick = (o, ...keys) => { for (const k of keys) if (o[k] !== undefined && o[k] !== null && o[k] !== '') return o[k]; return undefined; };

  function normExercise(e) {
    if (typeof e === 'string') e = { name: e };
    const name = String(pick(e, 'name', 'nome', 'esercizio', 'exercise') || 'Esercizio').trim();
    let sets = pick(e, 'sets', 'serie');
    let reps = pick(e, 'reps', 'ripetizioni', 'rip');
    // formato "4x10"
    const sxr = pick(e, 'scheme', 'schema');
    if (sxr && (!sets || !reps)) {
      const m = String(sxr).match(/(\d+)\s*[x×]\s*(.+)/i);
      if (m) { sets = sets || +m[1]; reps = reps || m[2].trim(); }
    }
    const w = pick(e, 'weight', 'peso', 'carico', 'kg');
    return {
      id: U.uid(),
      name,
      sets: Math.max(1, parseInt(sets, 10) || 3),
      reps: reps != null ? String(reps) : '10',
      rest: parseRest(pick(e, 'rest', 'recupero', 'rec', 'restSeconds')) ?? null,
      weight: w != null && !isNaN(parseFloat(String(w).replace(',', '.'))) ? parseFloat(String(w).replace(',', '.')) : null,
      tempo: pick(e, 'tempo', 'tut') ? String(pick(e, 'tempo', 'tut')) : '',
      rpe: pick(e, 'rpe', 'rir', 'intensity', 'intensita') ? String(pick(e, 'rpe', 'rir', 'intensity', 'intensita')) : '',
      notes: String(pick(e, 'notes', 'note', 'nota') || ''),
      superset: pick(e, 'superset', 'group', 'gruppo') ? String(pick(e, 'superset', 'group', 'gruppo')) : '',
    };
  }
  function normDay(d, i) {
    const exs = pick(d, 'exercises', 'esercizi') || [];
    return { id: U.uid(), name: String(pick(d, 'name', 'nome', 'day', 'giorno') || `Giorno ${String.fromCharCode(65 + i)}`), notes: String(pick(d, 'notes', 'note') || ''), exercises: exs.map(normExercise) };
  }
  function normWorkout(w) {
    let days = pick(w, 'days', 'giorni', 'sessions', 'sedute');
    if (!days && pick(w, 'exercises', 'esercizi')) days = [{ name: pick(w, 'dayName') || 'Giorno A', exercises: pick(w, 'exercises', 'esercizi') }];
    if (!Array.isArray(days) || !days.length) throw new Error('Nessun giorno/esercizio trovato nella scheda.');
    return {
      id: U.uid(),
      name: String(pick(w, 'name', 'nome', 'title', 'titolo') || 'Scheda importata'),
      notes: String(pick(w, 'notes', 'note') || ''),
      weeks: pick(w, 'weeks', 'settimane') || null,
      createdAt: new Date().toISOString(),
      days: days.map(normDay),
    };
  }
  /** Accetta: scheda singola, array di schede, {workouts:[...]}, o un singolo giorno. */
  function parseWorkoutJSON(text) {
    let obj;
    try { obj = JSON.parse(text.trim().replace(/^```(json)?/i, '').replace(/```$/, '')); }
    catch (e) { throw new Error('JSON non valido: ' + e.message); }
    let list;
    if (Array.isArray(obj)) list = obj;
    else if (obj.workouts || obj.schede) list = obj.workouts || obj.schede;
    else list = [obj];
    return list.map(normWorkout);
  }

  /* Rende una scheda in JSON esportabile (stesso formato dell'import) */
  function workoutToJSON(w) {
    return JSON.stringify({
      type: 'ironlog.workout', version: 1, name: w.name, notes: w.notes || undefined,
      days: w.days.map((d) => ({
        name: d.name, notes: d.notes || undefined,
        exercises: d.exercises.map((e) => ({
          name: e.name, sets: e.sets, reps: e.reps, rest: e.rest ?? undefined, weight: e.weight ?? undefined,
          tempo: e.tempo || undefined, rpe: e.rpe || undefined, superset: e.superset || undefined, notes: e.notes || undefined,
        })),
      })),
    }, null, 2);
  }

  const WORKOUT_PROMPT = `Ti allego gli screenshot della mia scheda di allenamento. Estrai TUTTI gli esercizi e restituisci SOLO un blocco JSON valido (niente testo prima o dopo) in questo formato:

{
  "type": "ironlog.workout",
  "version": 1,
  "name": "Nome della scheda",
  "notes": "note generali (opzionale)",
  "days": [
    {
      "name": "Giorno A - Petto e Tricipiti",
      "exercises": [
        { "name": "Panca piana bilanciere", "sets": 4, "reps": "8-10", "rest": 90, "weight": 60, "tempo": "3-0-1", "rpe": "RIR 2", "superset": "", "notes": "fermo al petto" }
      ]
    }
  ]
}

Regole:
- "sets": numero intero di serie (es. 4x10 → sets 4, reps "10").
- "reps": stringa (es. "10", "8-10", "12/10/8", "AMRAP", "30s" per esercizi a tempo).
- "rest": recupero in SECONDI come numero intero (1'30" → 90, 2' → 120). Ometti se non indicato.
- "weight": carico in kg come numero, solo se indicato.
- "superset": stessa lettera (es. "A") per esercizi eseguiti in superserie/circuito.
- "notes": tecnica, varianti, piramidi, drop set, ecc.
- Mantieni l'ordine degli esercizi e i nomi in italiano come scritti nella scheda.
- Se ci sono più giorni (A/B/C, Lunedì/Mercoledì…), crea un elemento in "days" per ciascuno.`;

  return {
    ACTIVITY, GOALS, MEAS_FIELDS, latest, bmi, bmiClass, bmr, bodyFat, compute,
    e1rm, bestSet, summarizeSets, exerciseHistory, allExerciseNames,
    parseRest, parseWorkoutJSON, normExercise, workoutToJSON, WORKOUT_PROMPT,
  };
})();
