/* IronLog — animazioni degli esercizi.
   Un manichino visto di lato, disegnato in SVG, esegue il movimento in loop.
   Ogni posa è un insieme di angoli (gradi, 0 = verso l'alto, 90 = avanti/destra, 180 = in basso, 270 = indietro/sinistra):
   torso (anca→spalla), ua (braccio), fa (avambraccio), th (coscia), sh (gamba), ft (piede), hd (testa rispetto al busto).
   Il manichino è "ancorato" a un punto fermo (caviglia a terra, anca sul sedile o sulla panca). */
const Anim = (() => {
  const L = { torso: 52, neck: 7, head: 10, ua: 30, fa: 27, th: 42, sh: 40, ft: 14 };
  const W = { torso: 13, ua: 9, fa: 8, th: 11, sh: 9, ft: 6 };
  const C = { body: '#d6dbe3', far: '#6b7380', gear: '#8a93a1', gearDark: '#3a414c', accent: 'var(--accent, #b8f03c)', ground: '#2a2f37' };

  const rad = (a) => (a * Math.PI) / 180;
  const add = (p, a, l) => [p[0] + Math.sin(rad(a)) * l, p[1] - Math.cos(rad(a)) * l];
  const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const f = (n) => Math.round(n * 10) / 10;
  const line = (p, q, w, c, extra = '') => `<line x1="${f(p[0])}" y1="${f(p[1])}" x2="${f(q[0])}" y2="${f(q[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${extra}/>`;
  const circle = (p, r, fill, extra = '') => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${r}" fill="${fill}"${extra}/>`;
  const rect = (x, y, w, h, fill, r = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;

  /* Posizione di tutte le articolazioni, già spostate sul punto di ancoraggio */
  function joints(p, anchor, at) {
    const j = {};
    j.H = [0, 0];
    j.S = add(j.H, p.torso, L.torso);
    j.N = add(j.S, p.torso + (p.hd || 0), L.neck + L.head);
    const look = p.torso + (p.hd || 0) + 90;
    const arm = (ua, fa) => { const E = add(j.S, ua, L.ua); return [E, add(E, fa, L.fa)]; };
    const leg = (th, sh, ft) => { const K = add(j.H, th, L.th); const A = add(K, sh, L.sh); return [K, A, add(A, ft, L.ft)]; };
    [j.E, j.Wr] = arm(p.ua, p.fa);
    [j.E2, j.Wr2] = arm(p.ua2 ?? p.ua, p.fa2 ?? p.fa);
    [j.K, j.A, j.T] = leg(p.th, p.sh, p.ft ?? 90);
    [j.K2, j.A2, j.T2] = leg(p.th2 ?? p.th, p.sh2 ?? p.sh, p.ft2 ?? p.ft ?? 90);
    const o = [at[0] - j[anchor][0], at[1] - j[anchor][1]];
    Object.keys(j).forEach((k) => { j[k] = [j[k][0] + o[0], j[k][1] + o[1]]; });
    j.look = look;
    return j;
  }

  /* Gruppi muscolari evidenziati: segmento e tratto (da, a) lungo il segmento */
  const MUSCLE = {
    petto: ['H', 'S', 0.55, 0.95], dorsali: ['H', 'S', 0.3, 0.8], addome: ['H', 'S', 0.1, 0.5],
    bicipiti: ['S', 'E', 0.15, 0.9], tricipiti: ['S', 'E', 0.15, 0.9], spalle: ['S', 'E', 0, 0.3],
    quadricipiti: ['H', 'K', 0.1, 0.9], glutei: ['H', 'K', 0, 0.3], polpacci: ['K', 'A', 0.1, 0.6],
  };

  function figure(j, muscles) {
    const off = [3, -2];
    const sh = (p) => [p[0] + off[0], p[1] + off[1]];
    let s = '';
    // lato lontano (più scuro)
    s += line(sh(j.H), sh(j.K2), W.th, C.far) + line(sh(j.K2), sh(j.A2), W.sh, C.far) + line(sh(j.A2), sh(j.T2), W.ft, C.far);
    s += line(sh(j.S), sh(j.E2), W.ua, C.far) + line(sh(j.E2), sh(j.Wr2), W.fa, C.far);
    // busto e testa
    s += line(j.H, j.S, W.torso, C.body) + circle(j.N, L.head, C.body);
    // gamba vicina
    s += line(j.H, j.K, W.th, C.body) + line(j.K, j.A, W.sh, C.body) + line(j.A, j.T, W.ft, C.body);
    // muscoli al lavoro (quelli del braccio dopo il braccio, così restano visibili)
    const hl = (arm) => muscles.forEach((m) => {
      const d = MUSCLE[m]; if (!d || (d[0] === 'S') !== arm) return;
      const w = { H: W.torso, S: W.ua, K: W.th }[d[0]] - 4;
      s += line(mix(j[d[0]], j[d[1]], d[2]), mix(j[d[0]], j[d[1]], d[3]), w, C.accent, ' opacity=".9"');
    });
    hl(false);
    // occhio: indica da che parte guarda
    s += circle(add(j.N, j.look, 5), 1.8, C.gearDark);
    // braccio vicino
    s += line(j.S, j.E, W.ua, C.body) + line(j.E, j.Wr, W.fa, C.body);
    hl(true);
    return s;
  }

  /* Attrezzi visti di lato: il bilanciere è visto di testa (un disco) */
  const plate = (p, r) => circle(p, r, C.gearDark, ` stroke="${C.gear}" stroke-width="2" opacity=".85"`);
  const barEnd = (p) => circle(p, 4, C.gear, ` stroke="${C.gearDark}" stroke-width="1.5"`);

  const EX = {
    'panca piana bilanciere': {
      anchor: 'H', at: [190, 148], ground: 208, vb: [72, 50, 210, 165],
      muscles: ['petto', 'tricipiti'],
      poses: {
        top: { torso: 270, ua: 0, fa: 0, th: 112, sh: 178, ft: 90 },
        bottom: { torso: 270, ua: 140, fa: 0, th: 112, sh: 178, ft: 90 },
      },
      seq: [['top', 0.5, 'Bilanciere sopra le spalle'], ['bottom', 2, 'Scendi piano fino al petto'], ['bottom', 0.3, 'Sfiora il petto, senza rimbalzare'], ['top', 1, 'Spingi verso l\'alto']],
      back: (j) => rect(98, 154, 120, 8, C.gear) + line([112, 160], [112, 208], 5, C.gear) + line([204, 160], [204, 208], 5, C.gear)
        + line([96, 70], [96, 208], 5, C.gearDark) + line([96, 96], [112, 96], 4, C.gearDark) + plate(j.Wr, 20),
      front: (j) => barEnd(j.Wr),
    },
    'squat con bilanciere': {
      anchor: 'A', at: [150, 204], ground: 209, vb: [45, 24, 210, 192],
      muscles: ['quadricipiti', 'glutei'],
      poses: {
        up: { torso: 0, ua: 200, fa: 8, th: 180, sh: 180, ft: 95 },
        down: { torso: 42, ua: 242, fa: 50, th: 97, sh: 212, ft: 95 },
      },
      seq: [['up', 0.6, 'In piedi, bilanciere sui trapezi'], ['down', 2, 'Scendi: bacino indietro, schiena dritta'], ['down', 0.3, 'Cosce almeno parallele'], ['up', 1.2, 'Risali spingendo con tutto il piede']],
      back: (j) => plate(add(j.S, angleOf(j.H, j.S) - 90, 7), 19),
      front: (j) => barEnd(add(j.S, angleOf(j.H, j.S) - 90, 7)),
    },
    'lat machine avanti': {
      anchor: 'H', at: [150, 165], ground: 210, vb: [40, 6, 250, 210],
      muscles: ['dorsali', 'bicipiti'],
      poses: {
        up: { torso: 348, ua: 12, fa: 8, th: 90, sh: 180, ft: 92 },
        down: { torso: 342, ua: 205, fa: 64, th: 90, sh: 180, ft: 92 },
      },
      seq: [['up', 0.5, 'Braccia distese, presa larga'], ['down', 1.2, 'Tira la barra al petto, gomiti in basso'], ['down', 0.4, 'Stringi le scapole'], ['up', 2, 'Risali controllando']],
      back: (j) => line([240, 12], [240, 210], 6, C.gearDark) + line([149, 14], [240, 14], 6, C.gearDark) + circle([149, 18], 6, C.gear)
        + line([149, 18], j.Wr, 2, C.gear) + rect(122, 171, 50, 8, C.gear) + line([147, 178], [147, 210], 6, C.gear)
        + rect(180, 148, 22, 7, C.gear, 3) + line([196, 155], [240, 155], 4, C.gearDark),
      front: (j) => line([j.Wr[0] - 7, j.Wr[1]], [j.Wr[0] + 7, j.Wr[1]], 5, C.gear),
    },
    'curl con bilanciere': {
      anchor: 'A', at: [150, 204], ground: 209, vb: [45, 24, 210, 192],
      muscles: ['bicipiti'],
      poses: {
        down: { torso: 2, ua: 180, fa: 178, th: 184, sh: 178, ft: 92 },
        up: { torso: 0, ua: 172, fa: 18, th: 184, sh: 178, ft: 92 },
      },
      seq: [['down', 0.4, 'Braccia distese, gomiti ai fianchi'], ['up', 1.2, 'Piega i gomiti senza muoverli'], ['up', 0.3, 'Stringi in alto'], ['down', 2, 'Scendi lentamente']],
      back: (j) => plate(j.Wr, 14),
      front: (j) => barEnd(j.Wr),
    },
  };
  function angleOf(p, q) { return (Math.atan2(q[0] - p[0], -(q[1] - p[1])) * 180) / Math.PI; }

  const byKey = {};
  Object.entries(EX).forEach(([n, e]) => { byKey[U.normName(n)] = e; });
  const get = (name) => byKey[U.normName(name)] || null;
  function has(name) { return !!get(name); }

  const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);
  function lerpPose(a, b, t) {
    const o = {};
    new Set([...Object.keys(a), ...Object.keys(b)]).forEach((k) => { o[k] = (a[k] ?? b[k]) + ((b[k] ?? a[k]) - (a[k] ?? b[k])) * t; });
    return o;
  }
  /* Posa e testo della fase al tempo t (secondi) */
  function at(e, t) {
    const total = e.seq.reduce((s, x) => s + x[1], 0);
    let tt = t % total;
    for (let i = 0; i < e.seq.length; i++) {
      const [to, d, label] = e.seq[i];
      if (tt <= d) {
        const from = e.seq[(i - 1 + e.seq.length) % e.seq.length][0];
        return { pose: lerpPose(e.poses[from], e.poses[to], ease(tt / d)), label };
      }
      tt -= d;
    }
    return { pose: e.poses[e.seq[0][0]], label: e.seq[0][2] };
  }
  function frame(e, t) {
    const { pose, label } = at(e, t);
    const j = joints(pose, e.anchor, e.at);
    return { svg: line([20, e.ground], [280, e.ground], 2, C.ground) + e.back(j) + figure(j, e.muscles) + e.front(j), label };
  }

  function html(name) {
    if (!has(name)) return '';
    return `<div class="anim" data-anim="${U.esc(name)}">
      <svg viewBox="${(get(name).vb || [0, 0, 300, 220]).join(' ')}" role="img" aria-label="Animazione: ${U.esc(name)}"><g></g></svg>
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
      const draw = () => { const fr = frame(e, t); g.innerHTML = fr.svg; lab.textContent = fr.label; };
      const pb = el.querySelector('[data-pause]'), sb = el.querySelector('[data-slow]');
      const setPause = (v) => { paused = v; pb.textContent = paused ? '▶' : '⏸'; };
      pb.onclick = () => setPause(!paused);
      el.querySelector('svg').onclick = () => setPause(!paused);
      sb.onclick = () => { speed = speed === 1 ? 0.5 : 1; sb.classList.toggle('on', speed !== 1); };
      setPause(paused);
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
  function svg(name, t = 0) { const e = get(name); return e ? `<svg viewBox="${(e.vb || [0, 0, 300, 220]).join(' ')}" xmlns="http://www.w3.org/2000/svg">${frame(e, t).svg}</svg>` : ''; }

  return { has, html, mount, svg, names: () => Object.keys(EX) };
})();
