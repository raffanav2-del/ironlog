/* IronLog — animazioni degli esercizi.
   Un manichino 3D, visto di tre quarti, esegue il movimento in loop.
   Mondo: x = avanti (dove guarda la persona), y = in alto, z = verso la sua sinistra; pavimento a y = 0.
   Le direzioni dei segmenti sono date come [flessione, abduzione] in gradi:
   flessione 0 = in alto, 90 = avanti, 180 = in basso, 270 = indietro; abduzione = di quanto si apre verso l'esterno.
   Tra una posa e l'altra ogni segmento ruota lungo l'arco più breve (slerp), così i movimenti laterali restano laterali.
   Quando c'è un bilanciere o una barra, le mani stanno sulla barra e i gomiti si calcolano (cinematica inversa). */
const Anim = (() => {
  const LEN = { torso: 50, neck: 16, headR: 9, sw: 16, hw: 9, ua: 29, fa: 26, th: 42, sh: 40, ft: 14, heel: 4 };
  const COL = { near: '#e3e7ed', far: '#9aa3ae', torso: '#cfd5dd', gear: '#8a93a1', gearTop: '#a3abb8', gearDark: '#4a515c', floor: '#262b33', accent: '#b8f03c' };

  /* ---------- vettori ---------- */
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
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
  /** gomito tra spalla S e mano H (lunghezze a, b), piegato verso pole */
  function ik(S, H, a, b, pole) {
    let d = sub(H, S); let dl = len(d);
    const max = a + b - 0.5;
    if (dl > max) { H = add(S, mul(d, max / dl)); d = sub(H, S); dl = max; }
    const ax = mul(d, 1 / dl);
    const along = (a * a - b * b + dl * dl) / (2 * dl);
    const h = Math.sqrt(Math.max(0, a * a - along * along));
    const pp = norm(sub(pole, mul(ax, dot(pole, ax))));
    return [add(add(S, mul(ax, along)), mul(pp, h)), H];
  }

  /* ---------- scheletro ---------- */
  const SIDES = [[1, 'L'], [-1, 'R']];
  function segVal(p, key, X) { return p[key + X] ?? p[key]; }
  function build(e, pa, pb, k) {
    const num = (key) => lerp(pa[key] ?? 0, pb[key] ?? 0, k);
    const seg = (key, side, X) => {
      const va = segVal(pa, key, X), vb = segVal(pb, key, X);
      return slerp(dirv(va[0], va[1] || 0, side), dirv(vb[0], vb[1] || 0, side), k);
    };
    const j = { tf: num('torso') };
    j.P = [0, 0, 0];
    j.S = mul(dirv(j.tf, 0, 1), LEN.torso);
    const hf = j.tf + num('hd');
    j.N = add(j.S, mul(dirv(hf, 0, 1), LEN.neck));
    j.face = dirv(hf + 90, 0, 1);
    SIDES.forEach(([s, X]) => {
      j['S' + X] = add(j.S, [0, 0, s * LEN.sw]);
      j['H' + X] = [0, 0, s * LEN.hw];
      j['K' + X] = add(j['H' + X], mul(seg('th', s, X), LEN.th));
      j['A' + X] = add(j['K' + X], mul(seg('sh', s, X), LEN.sh));
      const fd = seg('ft', s, X);
      j['T' + X] = add(j['A' + X], mul(fd, LEN.ft));
      j['B' + X] = sub(j['A' + X], mul(fd, LEN.heel));
      if (!e.hands) {
        j['E' + X] = add(j['S' + X], mul(seg('ua', s, X), LEN.ua));
        j['W' + X] = add(j['E' + X], mul(seg('fa', s, X), LEN.fa));
      }
    });
    // ancoraggio: un punto del corpo resta fermo nel mondo
    const ref = e.anchor === 'ankles' ? mix(j.AL, j.AR, 0.5) : j.P;
    const o = sub(e.at, ref);
    Object.keys(j).forEach((key) => { if (Array.isArray(j[key]) && key !== 'face') j[key] = add(j[key], o); });
    // mani sulla barra
    if (e.hands) {
      const h = e.hands(j, num);
      j.bar = h.c;
      SIDES.forEach(([s, X]) => {
        [j['E' + X], j['W' + X]] = ik(j['S' + X], add(h.c, [0, 0, s * h.grip]), LEN.ua, LEN.fa, h.pole(s));
      });
    } else if (e.barAtHands) {
      j.bar = mix(j.WL, j.WR, 0.5);
    }
    return j;
  }

  /* ---------- disegno ---------- */
  function camera(e) {
    const y = rad(e.yaw ?? 30), p = rad(e.pitch ?? 12);
    const cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p);
    return (q) => { const n = q[0] * sy - q[2] * cy; return [q[0] * cy + q[2] * sy, -q[1] * cp + n * sp, n * cp + q[1] * sp]; };
  }
  const MUSCLE = {
    petto: { torso: [0, 0.45] }, dorsali: { torso: [0.15, 0.75], side: 0.35 }, addome: { torso: [0.5, 0.95], mid: 0.5 },
    bicipiti: { limb: ['S', 'E', 0.15, 0.9, 9] }, tricipiti: { limb: ['S', 'E', 0.15, 0.9, 9] }, spalle: { limb: ['S', 'E', 0, 0.3, 9] },
    quadricipiti: { limb: ['H', 'K', 0.15, 0.9, 11] }, glutei: { limb: ['H', 'K', 0, 0.3, 11] }, polpacci: { limb: ['K', 'A', 0.1, 0.6, 9] },
  };

  /** Elenco delle forme della scena (in 3D), poi proiettate e ordinate per profondità */
  function scene(e, j) {
    const it = [];
    const L = (a, b, w, c, layer = 1, bias = 0, dp) => it.push({ t: 'l', p: [a, b], w, c, layer, bias, dp });
    const Pg = (pts, fill, layer = 1, bias = 0, stroke, dp) => it.push({ t: 'p', p: pts, fill, layer, bias, stroke, dp });
    const Ci = (c, r, fill, layer = 1, bias = 0) => it.push({ t: 'c', p: [c], r, fill, layer, bias });
    const G = {
      line: L,
      box(x0, x1, y0, y1, z0, z1, layer = 1) {
        Pg([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], COL.gearTop, layer);
        Pg([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], COL.gear, layer);
        Pg([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], COL.gearDark, layer);
      },
      disc(c, r, fill = COL.gearDark, layer = 1) {
        const pts = []; for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; pts.push(add(c, [Math.cos(a) * r, Math.sin(a) * r, 0])); }
        Pg(pts, fill, layer, 0, COL.gear);
      },
    };
    // pavimento
    const [fx0, fx1, fz] = e.floor || [-38, 42, 30];
    Pg([[fx0, 0, -fz], [fx1, 0, -fz], [fx1, 0, fz], [fx0, 0, fz]], COL.floor, -1);
    if (e.gear) e.gear(G, j);
    // corpo
    SIDES.forEach(([s, X]) => {
      const c = s > 0 ? COL.far : COL.near;
      L(j['H' + X], j['K' + X], 11, c); L(j['K' + X], j['A' + X], 9, c); L(j['B' + X], j['T' + X], 6, c);
      L(j['S' + X], j['E' + X], 9, c); L(j['E' + X], j['W' + X], 8, c); Ci(j['W' + X], 4.5, c, 1, 0.5);
    });
    Pg([j.SL, j.SR, j.HR, j.HL], COL.torso, 1, 0, COL.torso);
    L(j.S, j.N, 7, COL.torso, 1, -1);
    Ci(j.N, LEN.headR, COL.near);
    Ci(add(add(j.N, mul(j.face, 6)), [0, 1, -4]), 1.8, COL.gearDark, 1, 6);
    // muscoli al lavoro
    (e.muscles || []).forEach((m) => {
      const d = MUSCLE[m]; if (!d) return;
      if (d.torso) {
        const [a, b] = d.torso;
        // fasce del busto: intera (petto), ai lati (dorsali, a V) o al centro (addome)
        const band = (u0, u1, v0, v1) => {
          const pt = (u, v) => mix(mix(j.SL, j.SR, u), mix(j.HL, j.HR, u), v);
          Pg([pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)], COL.accent, 1, 0.3, null, [j.SL, j.SR, j.HR, j.HL]);
        };
        if (d.side) { band(0, d.side, a, b); band(1 - d.side, 1, a, b); }
        else if (d.mid) band(0.5 - d.mid / 2, 0.5 + d.mid / 2, a, b);
        else band(0, 1, a, b);
      } else {
        const [p, q, a, b, w] = d.limb;
        SIDES.forEach(([, X]) => L(mix(j[p + X], j[q + X], a), mix(j[p + X], j[q + X], b), w - 4, COL.accent, 1, 0.3, [j[p + X], j[q + X]]));
      }
    });
    // bilanciere: barra, dischi
    if (j.bar && e.bar) {
      const { half, plateR, grip = 0 } = e.bar;
      const at = (z) => add(j.bar, [0, 0, z]);
      L(at(-half), at(-grip), 4, COL.gear); L(at(-grip), at(grip), 4, COL.gear); L(at(grip), at(half), 4, COL.gear);
      if (plateR) [-1, 1].forEach((s) => { G.disc(at(s * (half - 8)), plateR); G.disc(at(s * (half - 12)), plateR); });
    }
    if (e.front) e.front(G, j);
    return it;
  }

  /* ---------- esercizi ---------- */
  const EX = {
    'panca piana bilanciere': {
      yaw: 62, pitch: 26, anchor: 'P', at: [15, 50, 0], floor: [-62, 55, 42],
      muscles: ['petto', 'tricipiti'],
      poses: {
        top: { torso: 270, th: [100, 15], sh: [190, 3], ft: [90, 12], barX: -33, barY: 101 },
        bottom: { torso: 270, th: [100, 15], sh: [190, 3], ft: [90, 12], barX: -24, barY: 59 },
      },
      hands: (j, num) => ({ c: [num('barX'), num('barY'), 0], grip: 27, pole: (s) => [0.35, -0.55, s] }),
      bar: { half: 58, plateR: 18, grip: 27 },
      gear(G) {
        G.box(-64, 28, 36, 42, -12, 12, 0);
        G.line([-52, 0, 0], [-52, 36, 0], 5, COL.gear, 0); G.line([18, 0, 0], [18, 36, 0], 5, COL.gear, 0);
        [-1, 1].forEach((s) => { G.line([-40, 0, s * 36], [-40, 112, s * 36], 5, COL.gearDark); G.line([-40, 100, s * 36], [-32, 100, s * 36], 4, COL.gearDark); });
      },
      seq: [['top', 0.5, 'Bilanciere sopra le spalle, braccia distese'], ['bottom', 2, 'Scendi piano verso la parte bassa del petto'], ['bottom', 0.3, 'Gomiti a circa 45° dal busto, sfiora il petto'], ['top', 1, 'Spingi verso l\'alto e un po\' verso la testa']],
    },
    'squat con bilanciere': {
      yaw: 30, pitch: 10, anchor: 'ankles', at: [0, 4, 0],
      muscles: ['quadricipiti', 'glutei'],
      poses: {
        up: { torso: 10, hd: -10, th: [176, 8], sh: [184, 8], ft: [90, 15] },
        down: { torso: 40, hd: -30, th: [95, 22], sh: [205, -6], ft: [90, 15] },
      },
      hands: (j) => {
        const back = [-Math.cos(rad(j.tf)), Math.sin(rad(j.tf)), 0];
        return { c: add(add(j.S, mul(back, 6)), mul(dirv(j.tf, 0, 1), 2)), grip: 30, pole: (s) => [-0.5, -1, s * 0.4] };
      },
      bar: { half: 58, plateR: 20, grip: 30 },
      seq: [['up', 0.6, 'In piedi, bilanciere sui trapezi'], ['down', 2, 'Scendi: bacino indietro, schiena dritta, ginocchia verso le punte'], ['down', 0.3, 'Cosce almeno parallele al pavimento'], ['up', 1.2, 'Risali spingendo con tutto il piede']],
    },
    'lat machine avanti': {
      yaw: 35, pitch: 10, anchor: 'P', at: [0, 44, 0], floor: [-62, 55, 30],
      muscles: ['dorsali', 'bicipiti'],
      poses: {
        up: { torso: -12, hd: 12, th: [90, 10], sh: [180, 0], ft: [90, 10], barX: -3, barY: 140 },
        down: { torso: -20, hd: 20, th: [90, 10], sh: [180, 0], ft: [90, 10], barX: -6, barY: 88 },
      },
      hands: (j, num) => ({ c: [num('barX'), num('barY'), 0], grip: 32, pole: (s) => [-0.25, -0.6, s] }),
      bar: { half: 44, plateR: 0, grip: 32 },
      gear(G, j) {
        G.box(-58, -46, 0, 72, -10, 10, 0);
        G.line([-46, 0, 0], [-46, 186, 0], 6, COL.gearDark, 0); G.line([-46, 186, 0], [-4, 186, 0], 6, COL.gearDark, 0);
        G.disc([-4, 179, 0], 6, COL.gear, 0);
        G.line([-46, 20, 0], [37, 20, 0], 5, COL.gearDark, 0); G.line([37, 20, 0], [37, 50, 0], 5, COL.gearDark, 0);
        G.line([-3, 0, 0], [-3, 32, 0], 6, COL.gear, 0);
        G.box(-22, 14, 32, 37, -15, 15, 0);
        G.box(32, 42, 50, 56, -24, 24);
        G.line([-4, 179, 0], j.bar, 1.5, COL.gear, 1, -2);
      },
      seq: [['up', 0.5, 'Braccia distese, presa larga, busto appena inclinato indietro'], ['down', 1.2, 'Tira la barra al petto: i gomiti scendono verso i fianchi'], ['down', 0.4, 'Stringi le scapole'], ['up', 2, 'Risali controllando fino a braccia distese']],
    },
    'curl con bilanciere': {
      yaw: 30, pitch: 10, anchor: 'ankles', at: [0, 4, 0],
      muscles: ['bicipiti'],
      poses: {
        down: { torso: 2, hd: -2, th: [180, 4], sh: [180, 4], ft: [90, 12], ua: [181, 4], fa: [176, 3] },
        up: { torso: 2, hd: -2, th: [180, 4], sh: [180, 4], ft: [90, 12], ua: [170, 4], fa: [22, 3] },
      },
      barAtHands: true,
      bar: { half: 30, plateR: 8, grip: 19 },
      seq: [['down', 0.4, 'Braccia distese, gomiti vicino ai fianchi'], ['up', 1.2, 'Piega i gomiti senza spostarli in avanti'], ['up', 0.3, 'Stringi in alto'], ['down', 2, 'Scendi lentamente fino a braccia distese']],
    },
  };

  const byKey = {};
  Object.entries(EX).forEach(([n, e]) => { byKey[U.normName(n)] = e; });
  const get = (name) => byKey[U.normName(name)] || null;
  const has = (name) => !!get(name);

  const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);
  const total = (e) => e.seq.reduce((s, x) => s + x[1], 0);
  function state(e, t) {
    let tt = ((t % total(e)) + total(e)) % total(e);
    for (let i = 0; i < e.seq.length; i++) {
      const [to, d, label] = e.seq[i];
      if (tt <= d) {
        const from = e.seq[(i - 1 + e.seq.length) % e.seq.length][0];
        return { pa: e.poses[from], pb: e.poses[to], k: ease(tt / d), label };
      }
      tt -= d;
    }
    const p = e.poses[e.seq[0][0]];
    return { pa: p, pb: p, k: 0, label: e.seq[0][2] };
  }
  const r1 = (n) => Math.round(n * 10) / 10;
  function render(e, t) {
    const st = state(e, t);
    const j = build(e, st.pa, st.pb, st.k);
    const proj = camera(e);
    const items = scene(e, j).map((x) => {
      const pp = x.p.map(proj);
      const dq = x.dp ? x.dp.map(proj) : pp; // le evidenziazioni prendono la profondità del segmento su cui stanno
      return { ...x, pp, depth: dq.reduce((s, q) => s + q[2], 0) / dq.length + x.bias };
    });
    items.sort((a, b) => a.layer - b.layer || a.depth - b.depth);
    let svg = '';
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    items.forEach((x) => {
      const pad = x.t === 'c' ? x.r : x.t === 'l' ? x.w / 2 : 2;
      x.pp.forEach((q) => { box[0] = Math.min(box[0], q[0] - pad); box[1] = Math.min(box[1], q[1] - pad); box[2] = Math.max(box[2], q[0] + pad); box[3] = Math.max(box[3], q[1] + pad); });
      if (x.t === 'l') svg += `<line x1="${r1(x.pp[0][0])}" y1="${r1(x.pp[0][1])}" x2="${r1(x.pp[1][0])}" y2="${r1(x.pp[1][1])}" stroke="${x.c}" stroke-width="${x.w}" stroke-linecap="round"/>`;
      else if (x.t === 'c') svg += `<circle cx="${r1(x.pp[0][0])}" cy="${r1(x.pp[0][1])}" r="${x.r}" fill="${x.fill}"/>`;
      else svg += `<polygon points="${x.pp.map((q) => r1(q[0]) + ',' + r1(q[1])).join(' ')}" fill="${x.fill}"${x.stroke ? ` stroke="${x.stroke}" stroke-width="${x.stroke === COL.torso ? 8 : 1.5}" stroke-linejoin="round"` : ''}/>`;
    });
    return { svg, label: st.label, box };
  }
  /* inquadratura fissa per esercizio: comprende tutto il movimento */
  function viewBox(e) {
    if (e.vb) return e.vb;
    const b = [Infinity, Infinity, -Infinity, -Infinity], T = total(e);
    for (let i = 0; i <= 24; i++) {
      const r = render(e, (i / 24) * T).box;
      b[0] = Math.min(b[0], r[0]); b[1] = Math.min(b[1], r[1]); b[2] = Math.max(b[2], r[2]); b[3] = Math.max(b[3], r[3]);
    }
    let [x, y, w, h] = [b[0] - 8, b[1] - 8, b[2] - b[0] + 16, b[3] - b[1] + 16];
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

  return { has, html, mount, svg, names: () => Object.keys(EX) };
})();
