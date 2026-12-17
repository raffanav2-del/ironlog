/* IronLog — motore delle animazioni degli esercizi (le definizioni sono in anim-ex.js).
   Un manichino 3D, visto di tre quarti, esegue il movimento in loop.
   Mondo: x = avanti (dove guarda la persona), y = in alto, z = verso la sua sinistra; pavimento a y = 0.
   Le direzioni dei segmenti sono [flessione, abduzione] in gradi:
   flessione 0 = in alto, 90 = avanti, 180 = in basso, 270 = indietro; abduzione = quanto si apre verso l'esterno.
   Tra una posa e l'altra ogni segmento ruota lungo l'arco più breve (slerp), così i movimenti laterali restano laterali.
   Mani e piedi possono essere vincolati (barra, maniglie, pedane, pavimento): gomiti e ginocchia si calcolano
   con la cinematica inversa. "roll" ruota il corpo sul suo asse (es. plank laterale). */
const Anim = (() => {
  const LEN = { torso: 50, neck: 16, headR: 9, sw: 16, hw: 9, ua: 29, fa: 26, th: 42, sh: 40, ft: 14, heel: 4 };
  const COL = { near: '#e3e7ed', far: '#9aa3ae', torso: '#cfd5dd', gear: '#8a93a1', gearTop: '#a3abb8', gearDark: '#4a515c', pad: '#5b6370', floor: '#262b33', accent: '#b8f03c' };

  /* ---------- vettori ---------- */
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = (a) => Math.sqrt(dot(a, a));
  const norm = (a) => { const l = len(a) || 1; return mul(a, 1 / l); };
  const mix = (a, b, t) => add(a, mul(sub(b, a), t));
  const rad = (d) => (d * Math.PI) / 180;
  const lerp = (a, b, t) => a + (b - a) * t;
  /** direzione da [flessione, abduzione]; side +1 = sinistra (z+), -1 = destra */
  function dirv(f, a, side) {
    const cf = Math.cos(rad(f)), sf = Math.sin(rad(f)), ca = Math.cos(rad(a)), sa = Math.sin(rad(a));
    return [sf * ca, cf * ca, side * sa];
  }
  function slerp(a, b, t) {
    const d = Math.max(-1, Math.min(1, dot(a, b)));
    const w = Math.acos(d);
    if (w < 1e-4) return a;
    const s = Math.sin(w);
    return add(mul(a, Math.sin((1 - t) * w) / s), mul(b, Math.sin(t * w) / s));
  }
  /** articolazione intermedia (gomito/ginocchio) tra radice S e estremo H, lunghezze a e b, piegata verso pole */
  function ik(S, H, a, b, pole) {
    let d = sub(H, S); let dl = len(d) || 0.01;
    const max = a + b - 0.3;
    if (dl > max) { H = add(S, mul(d, max / dl)); d = sub(H, S); dl = max; }
    const ax = mul(d, 1 / dl);
    const along = (a * a - b * b + dl * dl) / (2 * dl);
    const h = Math.sqrt(Math.max(0, a * a - along * along));
    const pp = norm(sub(pole, mul(ax, dot(pole, ax))));
    return [add(add(S, mul(ax, along)), mul(pp, h)), H];
  }

  /* ---------- scheletro ---------- */
  const SIDES = [[1, 'L'], [-1, 'R']];
  const segVal = (p, key, X) => p[key + X] ?? p[key];
  function build(e, pa, pb, k, ph) {
    const num = (key) => (key === 'ph' ? ph : lerp(pa[key] ?? 0, pb[key] ?? 0, k));
    const seg = (key, side, X) => {
      const va = segVal(pa, key, X), vb = segVal(pb, key, X);
      if (!va || !vb) return null;
      return slerp(dirv(va[0], va[1] || 0, side), dirv(vb[0], vb[1] || 0, side), k);
    };
    const tf = num('torso'), roll = rad(num('roll')), hd = rad(num('hd'));
    const t = dirv(tf, 0, 1);
    const l0 = [0, 0, 1], f0 = cross(t, l0);
    const l = add(mul(l0, Math.cos(roll)), mul(f0, Math.sin(roll)));
    const face = sub(mul(f0, Math.cos(roll)), mul(l0, Math.sin(roll)));
    const neck = add(mul(t, Math.cos(hd)), mul(face, Math.sin(hd)));
    const j = { tf, v: { t, l, face, head: sub(mul(face, Math.cos(hd)), mul(t, Math.sin(hd))), neck } };
    j.P = [0, 0, 0];
    j.S = mul(t, LEN.torso);
    j.N = add(j.S, mul(neck, LEN.neck));
    SIDES.forEach(([s, X]) => {
      j['S' + X] = add(j.S, mul(l, s * LEN.sw));
      j['H' + X] = mul(l, s * LEN.hw);
      const fd = seg('ft', s, X) || [1, 0, 0];
      j.v['fd' + X] = fd;
      const th = seg('th', s, X), sh = seg('sh', s, X);
      j['K' + X] = add(j['H' + X], mul(th || [0, -1, 0], LEN.th));
      j['A' + X] = add(j['K' + X], mul(sh || [0, -1, 0], LEN.sh));
      j['T' + X] = add(j['A' + X], mul(fd, LEN.ft));
      j['B' + X] = sub(j['A' + X], mul(fd, LEN.heel));
      const ua = seg('ua', s, X), fa = seg('fa', s, X);
      j['E' + X] = add(j['S' + X], mul(ua || [0, -1, 0], LEN.ua));
      j['W' + X] = add(j['E' + X], mul(fa || [0, -1, 0], LEN.fa));
    });
    // ancoraggio: un punto del corpo resta dove dice l'esercizio
    const anc = e.anchor || 'P';
    const ref = anc === 'ankles' ? mix(j.AL, j.AR, 0.5) : anc === 'toes' ? mix(j.TL, j.TR, 0.5) : j[anc];
    const at = typeof e.at === 'function' ? e.at(num) : e.at;
    const o = sub(at, ref);
    Object.keys(j).forEach((key) => { if (key !== 'v' && key !== 'tf') j[key] = add(j[key], o); });
    // piedi vincolati (pedane, pedali, pavimento)
    if (e.feet) {
      const f = e.feet(j, num);
      SIDES.forEach(([s, X]) => {
        if (!f[X]) return;
        [j['K' + X], j['A' + X]] = ik(j['H' + X], f[X], LEN.th, LEN.sh, f.pole ? f.pole(s) : [1, 0.2, s * 0.15]);
        const fd = j.v['fd' + X];
        j['T' + X] = add(j['A' + X], mul(fd, LEN.ft));
        j['B' + X] = sub(j['A' + X], mul(fd, LEN.heel));
      });
    }
    // mani vincolate (barra, manubri guidati, maniglie, appoggi)
    if (e.hands) {
      const h = e.hands(j, num);
      if (h.c) { j.bar = h.c; h.L = add(h.c, [0, 0, h.grip]); h.R = add(h.c, [0, 0, -h.grip]); }
      SIDES.forEach(([s, X]) => {
        if (!h[X]) return;
        [j['E' + X], j['W' + X]] = ik(j['S' + X], h[X], LEN.ua, LEN.fa, h.pole ? h.pole(s) : [0, -1, s]);
      });
    }
    if (e.barAtHands) j.bar = mix(j.WL, j.WR, 0.5);
    return j;
  }

  /* ---------- disegno ---------- */
  function camera(e) {
    const y = rad(e.yaw ?? 30), p = rad(e.pitch ?? 12);
    const cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p);
    return (q) => { const n = q[0] * sy - q[2] * cy; return [q[0] * cy + q[2] * sy, -q[1] * cp + n * sp, n * cp + q[1] * sp]; };
  }
  /* Muscoli evidenziati: fasce del busto (u = da sinistra a destra, v = dalle spalle alle anche) o tratti di un segmento */
  const MUSCLE = {
    petto: { band: [0, 1, 0, 0.42] }, dorsali: { band: [0, 0.32, 0.15, 0.75], band2: [0.68, 1, 0.15, 0.75] },
    addome: { band: [0.28, 0.72, 0.45, 0.95] }, lombari: { band: [0.3, 0.7, 0.62, 1] },
    spalle: { limb: ['S', 'E', 0, 0.35, 9] }, bicipiti: { limb: ['S', 'E', 0.3, 0.92, 9] }, tricipiti: { limb: ['S', 'E', 0.3, 0.92, 9] },
    quadricipiti: { limb: ['H', 'K', 0.2, 0.92, 11] }, femorali: { limb: ['H', 'K', 0.25, 0.92, 11] },
    glutei: { limb: ['H', 'K', 0, 0.28, 11] }, polpacci: { limb: ['K', 'A', 0.12, 0.6, 9] },
  };
  const MUSCLE_NAME = { petto: 'petto', dorso: 'dorsali', spalle: 'spalle', bicipiti: 'bicipiti', tricipiti: 'tricipiti', quadricipiti: 'quadricipiti', femorali: 'femorali', glutei: 'glutei', polpacci: 'polpacci', addome: 'addome', lombari: 'lombari' };

  /** Forme della scena in 3D; poi vengono proiettate e ordinate per profondità */
  function scene(e, j, name, num) {
    const it = [];
    const L = (a, b, w, c, layer = 1, bias = 0, dp) => it.push({ t: 'l', p: [a, b], w, c, layer, bias, dp });
    const Pg = (pts, fill, layer = 1, bias = 0, stroke, dp, sw) => it.push({ t: 'p', p: pts, fill, layer, bias, stroke, dp, sw });
    const Ci = (c, r, fill, layer = 1, bias = 0) => it.push({ t: 'c', p: [c], r, fill, layer, bias });
    const G = {
      line: L, poly: Pg, circle: Ci,
      /** parallelepipedo allineato agli assi: si vedono sopra, davanti e il lato destro */
      box(x0, x1, y0, y1, z0, z1, layer = 1, top = COL.gearTop) {
        Pg([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], top, layer);
        Pg([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], COL.gear, layer);
        Pg([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], COL.gearDark, layer);
      },
      /** disco di raggio r perpendicolare a n (dischi del bilanciere, carrucole, ruote) */
      disc(c, r, n = [0, 0, 1], fill = COL.gearDark, layer = 1, bias = 0) {
        n = norm(n);
        const a = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
        const u = norm(cross(n, a)), v = cross(n, u);
        const pts = [];
        for (let i = 0; i < 18; i++) { const w = (i / 18) * Math.PI * 2; pts.push(add(c, add(mul(u, Math.cos(w) * r), mul(v, Math.sin(w) * r)))); }
        Pg(pts, fill, layer, bias, COL.gear, null, 1.5);
      },
      /** tavola (seduta, schienale, panca inclinata) da p0 a p1, larga 2·hw lungo z, spessa th verso d */
      slab(p0, p1, hw, d = [0, -1, 0], th = 5, layer = 1, fill = COL.pad) {
        const z = (p, s) => add(p, [0, 0, s * hw]);
        const q0 = add(p0, mul(norm(d), th)), q1 = add(p1, mul(norm(d), th));
        Pg([z(p0, -1), z(p1, -1), z(p1, 1), z(p0, 1)], fill, layer);
        Pg([z(p0, -1), z(p1, -1), z(q1, -1), z(q0, -1)], COL.gearDark, layer, -0.5);
      },
      cable(from, to) { G.disc(from, 5, [0, 0, 1], COL.gear); L(from, to, 1.5, COL.gear, 1, -1); },
      dumbbell(c, axis) {
        axis = norm(axis);
        L(add(c, mul(axis, -8)), add(c, mul(axis, 8)), 3.5, COL.gear);
        [-1, 1].forEach((s) => { G.disc(add(c, mul(axis, s * 7)), 6.5, axis); G.disc(add(c, mul(axis, s * 9)), 5.5, axis); });
      },
      barbell(c, half, plateR, grip = 0) {
        const at = (z) => add(c, [0, 0, z]);
        L(at(-half), at(-grip), 4, COL.gear); L(at(-grip), at(grip), 4, COL.gear); L(at(grip), at(half), 4, COL.gear);
        if (plateR) [-1, 1].forEach((s) => { G.disc(at(s * (half - 8)), plateR); G.disc(at(s * (half - 12)), plateR); });
      },
    };
    // pavimento
    const [fx0, fx1, fz] = e.floor || [-38, 42, 30];
    Pg([[fx0, 0, -fz], [fx1, 0, -fz], [fx1, 0, fz], [fx0, 0, fz]], COL.floor, -1);
    if (e.gear) e.gear(G, j, num);
    // corpo
    SIDES.forEach(([s, X]) => {
      const c = s > 0 ? COL.far : COL.near;
      L(j['H' + X], j['K' + X], 11, c); L(j['K' + X], j['A' + X], 9, c); L(j['B' + X], j['T' + X], 6, c);
      L(j['S' + X], j['E' + X], 9, c); L(j['E' + X], j['W' + X], 8, c); Ci(j['W' + X], 4.5, c, 1, 0.5);
    });
    Pg([j.SL, j.SR, j.HR, j.HL], COL.torso, 1, 0, COL.torso, null, 8);
    L(j.S, j.N, 7, COL.torso, 1, -1);
    Ci(j.N, LEN.headR, COL.near);
    Ci(add(add(j.N, mul(j.v.head, 6)), add(mul(j.v.l, -3.5), mul(j.v.neck, 1.5))), 1.8, COL.gearDark, 1, 6);
    // muscoli al lavoro
    (e.muscles || muscleList(name)).forEach((m) => {
      const d = MUSCLE[m]; if (!d) return;
      const band = (b) => {
        const pt = (u, v) => mix(mix(j.SL, j.SR, u), mix(j.HL, j.HR, u), v);
        Pg([pt(b[0], b[2]), pt(b[1], b[2]), pt(b[1], b[3]), pt(b[0], b[3])], COL.accent, 1, 0.3, null, [j.SL, j.SR, j.HR, j.HL]);
      };
      if (d.band) { band(d.band); if (d.band2) band(d.band2); }
      else {
        const [p, q, a, b, w] = d.limb;
        SIDES.forEach(([, X]) => L(mix(j[p + X], j[q + X], a), mix(j[p + X], j[q + X], b), w - 4, COL.accent, 1, 0.3, [j[p + X], j[q + X]]));
      }
    });
    // attrezzi in mano
    if (j.bar && e.bar) G.barbell(j.bar, e.bar.half, e.bar.plateR, e.bar.grip || 0);
    if (e.db) SIDES.forEach(([s, X]) => {
      if (e.db.sides && !e.db.sides.includes(X)) return;
      G.dumbbell(e.db.at ? e.db.at(j, X) : j['W' + X], dbAxis(e.db.axis, j, X, num, s));
    });
    if (e.front) e.front(G, j, num);
    return it;
  }
  function dbAxis(axis, j, X, num, s) {
    if (typeof axis === 'function') return axis(j, X, num, s);
    if (axis === 'x') return [1, 0, 0];
    if (axis === 'y') return [0, 1, 0];
    if (axis === 'neutral') return norm(cross(norm(sub(j['W' + X], j['E' + X])), [0, 0, 1]));
    return [0, 0, 1];
  }
  const musclesCache = {};
  function muscleList(name) {
    if (musclesCache[name]) return musclesCache[name];
    const g = typeof Guide !== 'undefined' && Guide.get(name);
    return (musclesCache[name] = g ? g.m.split(',').map((m) => MUSCLE_NAME[m.trim().toLowerCase()]).filter(Boolean) : []);
  }

  /* ---------- esercizi ---------- */
  const EX = {}, byKey = {};
  function addAll(defs) { Object.entries(defs).forEach(([n, e]) => { e.name = n; EX[n] = e; byKey[U.normName(n)] = e; }); }
  const get = (name) => byKey[U.normName(name)] || null;
  const has = (name) => !!get(name);

  const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);
  const total = (e) => (e.cycle ? e.cycle : e.seq.reduce((s, x) => s + x[1], 0));
  function state(e, t) {
    const T = total(e);
    let tt = ((t % T) + T) % T;
    if (e.cycle) {
      const ph = (tt / T) * 360;
      const p = e.pose(ph);
      const lab = (e.labels || []).filter((x) => ph >= x[0]).pop();
      return { pa: p, pb: p, k: 0, ph, label: lab ? lab[1] : '' };
    }
    for (let i = 0; i < e.seq.length; i++) {
      const [to, d, label, mode] = e.seq[i];
      if (tt <= d) {
        const from = e.seq[(i - 1 + e.seq.length) % e.seq.length][0];
        const x = d ? tt / d : 1;
        return { pa: e.poses[from], pb: e.poses[to], k: mode === 'lin' ? x : ease(x), ph: 0, label };
      }
      tt -= d;
    }
    const p = e.poses[e.seq[0][0]];
    return { pa: p, pb: p, k: 0, ph: 0, label: e.seq[0][2] };
  }
  const r1 = (n) => Math.round(n * 10) / 10;
  function render(e, t) {
    const st = state(e, t);
    const j = build(e, st.pa, st.pb, st.k, st.ph);
    const num = (key) => (key === 'ph' ? st.ph : lerp(st.pa[key] ?? 0, st.pb[key] ?? 0, st.k));
    const proj = camera(e);
    const items = scene(e, j, e.name, num).map((x) => {
      const pp = x.p.map(proj);
      const dq = x.dp ? x.dp.map(proj) : pp; // le evidenziazioni prendono la profondità del segmento su cui stanno
      return { ...x, pp, depth: dq.reduce((s, q) => s + q[2], 0) / dq.length + x.bias };
    });
    items.sort((a, b) => a.layer - b.layer || a.depth - b.depth);
    let svg = '';
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    items.forEach((x) => {
      const pad = x.t === 'c' ? x.r : x.t === 'l' ? x.w / 2 : (x.sw || 0) / 2 + 1;
      if (x.layer >= 0) x.pp.forEach((q) => { box[0] = Math.min(box[0], q[0] - pad); box[1] = Math.min(box[1], q[1] - pad); box[2] = Math.max(box[2], q[0] + pad); box[3] = Math.max(box[3], q[1] + pad); });
      if (x.t === 'l') svg += `<line x1="${r1(x.pp[0][0])}" y1="${r1(x.pp[0][1])}" x2="${r1(x.pp[1][0])}" y2="${r1(x.pp[1][1])}" stroke="${x.c}" stroke-width="${x.w}" stroke-linecap="round"/>`;
      else if (x.t === 'c') svg += `<circle cx="${r1(x.pp[0][0])}" cy="${r1(x.pp[0][1])}" r="${x.r}" fill="${x.fill}"/>`;
      else svg += `<polygon points="${x.pp.map((q) => r1(q[0]) + ',' + r1(q[1])).join(' ')}" fill="${x.fill}"${x.stroke ? ` stroke="${x.stroke}" stroke-width="${x.sw || 1.5}" stroke-linejoin="round"` : ''}/>`;
    });
    return { svg, label: st.label, box };
  }
  /* inquadratura fissa per esercizio: comprende tutto il movimento (il pavimento non la allarga) */
  function viewBox(e) {
    if (e.vb) return e.vb;
    const b = [Infinity, Infinity, -Infinity, -Infinity], T = total(e);
    for (let i = 0; i <= 32; i++) {
      const r = render(e, (i / 32) * T).box;
      b[0] = Math.min(b[0], r[0]); b[1] = Math.min(b[1], r[1]); b[2] = Math.max(b[2], r[2]); b[3] = Math.max(b[3], r[3]);
    }
    let [x, y, w, h] = [b[0] - 10, b[1] - 10, b[2] - b[0] + 20, b[3] - b[1] + 20];
    if (w < h * 1.15) { x -= (h * 1.15 - w) / 2; w = h * 1.15; }
    e.vb = [x, y, w, h].map(r1);
    return e.vb;
  }

  function html(name) {
    const e = get(name); if (!e) return '';
    return `<div class="anim" data-anim="${U.esc(name)}">
      <svg viewBox="${viewBox(e).join(' ')}" role="img" aria-label="Animazione: ${U.esc(name)}"><g></g></svg>
      <div class="anim-bar"><span class="anim-label small"></span>
        <button class="chip" data-slow>🐢 Lento</button><button class="chip" data-pause>⏸</button></div>
    </div>`;
  }
  /* Avvia le animazioni presenti in root; si fermano da sole quando il foglio viene chiuso */
  function mount(root) {
    root.querySelectorAll('[data-anim]').forEach((el) => {
      const e = get(el.dataset.anim); if (!e) return;
      const g = el.querySelector('g'), lab = el.querySelector('.anim-label');
      let t = 0, last = null, speed = 1, paused = false; // parte sempre, anche con le animazioni ridotte: è ciò che si vuole vedere
      const draw = () => { const fr = render(e, t); g.innerHTML = fr.svg; lab.textContent = fr.label; };
      const pb = el.querySelector('[data-pause]'), sb = el.querySelector('[data-slow]');
      const setPause = (v) => { paused = v; pb.textContent = paused ? '▶' : '⏸'; };
      pb.onclick = () => setPause(!paused);
      el.querySelector('svg').onclick = () => setPause(!paused);
      sb.onclick = () => { speed = speed === 1 ? 0.5 : 1; sb.classList.toggle('on', speed !== 1); };
      draw();
      const tick = (now) => {
        if (!el.isConnected) return;
        if (last != null && !paused) { t += ((now - last) / 1000) * speed; draw(); }
        last = now;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }
  /* SVG completo al tempo t (per prove e anteprime) */
  function svg(name, t = 0) {
    const e = get(name); if (!e) return '';
    return `<svg viewBox="${viewBox(e).join(' ')}" xmlns="http://www.w3.org/2000/svg">${render(e, t).svg}</svg>`;
  }
  /** tempi utili per controllare un esercizio: inizio, metà e fine di ogni fase */
  function keyTimes(name) {
    const e = get(name); if (!e) return [];
    if (e.cycle) return [0, 0.25, 0.5, 0.75].map((f) => f * e.cycle);
    const out = []; let acc = 0;
    e.seq.forEach(([, d]) => { if (d > 0.35) out.push(acc + d / 2); acc += d; out.push(acc - 0.001); });
    return out;
  }

  return {
    has, html, mount, svg, keyTimes, add: addAll, names: () => Object.keys(EX),
    lib: { add, sub, mul, mix, norm, cross, dot, rad, lerp, dirv, LEN, COL },
  };
})();
