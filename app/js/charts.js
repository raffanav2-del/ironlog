/* Grafico a linea SVG (una serie), con griglia discreta, crosshair e tooltip */
'use strict';

const Charts = (() => {
  function niceTicks(min, max, count = 4) {
    if (min === max) { min -= 1; max += 1; }
    const span = max - min;
    const step0 = span / count;
    const mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const norm = step0 / mag;
    const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
    const lo = Math.floor(min / step) * step;
    const hi = Math.ceil(max / step) * step;
    const ticks = [];
    for (let v = lo; v <= hi + step / 2; v += step) ticks.push(+v.toFixed(6));
    return { lo, hi, ticks, step };
  }

  /**
   * points: [{x: 'YYYY-MM-DD' | ISO, y: number, label?: string}]
   * opts: { unit, decimals, height, emptyText }
   */
  function line(container, points, opts = {}) {
    const { unit = '', decimals = 1, height = 190, emptyText = 'Nessun dato ancora' } = opts;
    const pts = points.filter((p) => p.y != null && !isNaN(p.y))
      .map((p) => ({ ...p, t: new Date(p.x.length <= 10 ? p.x + 'T12:00:00' : p.x).getTime() }))
      .sort((a, b) => a.t - b.t);
    if (!pts.length) { container.innerHTML = `<div class="chart-empty">${U.esc(emptyText)}</div>`; return; }

    const W = Math.max(280, container.clientWidth || 320);
    const H = height;
    const m = { l: 40, r: 14, t: 14, b: 26 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const ys = pts.map((p) => p.y);
    let yMin = Math.min(...ys), yMax = Math.max(...ys);
    const pad = (yMax - yMin) * 0.12 || Math.max(1, Math.abs(yMax) * 0.05);
    const nt = niceTicks(yMin - pad, yMax + pad, 4);
    const t0 = pts[0].t, t1 = pts[pts.length - 1].t;
    const sx = (t) => m.l + (t1 === t0 ? iw / 2 : ((t - t0) / (t1 - t0)) * iw);
    const sy = (v) => m.t + ih - ((v - nt.lo) / (nt.hi - nt.lo)) * ih;

    const path = pts.map((p, i) => `${i ? 'L' : 'M'}${sx(p.t).toFixed(1)},${sy(p.y).toFixed(1)}`).join('');
    const area = `${path}L${sx(t1).toFixed(1)},${(m.t + ih).toFixed(1)}L${sx(t0).toFixed(1)},${(m.t + ih).toFixed(1)}Z`;

    // etichette asse X: inizio, fine (e metà se c'è spazio)
    const xl = [pts[0]];
    if (pts.length > 2 && iw > 260) xl.push(pts[Math.floor(pts.length / 2)]);
    if (pts.length > 1) xl.push(pts[pts.length - 1]);
    const dOpts = (t1 - t0) > 300 * 864e5 ? { month: 'short', year: '2-digit' } : { day: 'numeric', month: 'short' };
    const showPts = pts.length <= 40;
    const last = pts[pts.length - 1];

    container.innerHTML = `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafico: ultimo valore ${U.fmt(last.y, decimals)} ${unit}">
      <defs><linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#b8f03c" stop-opacity=".22"/><stop offset="100%" stop-color="#b8f03c" stop-opacity="0"/></linearGradient></defs>
      <g class="grid">${nt.ticks.map((v) => `<line x1="${m.l}" x2="${W - m.r}" y1="${sy(v)}" y2="${sy(v)}"/>`).join('')}</g>
      <g class="axis">${nt.ticks.map((v) => `<text x="${m.l - 6}" y="${sy(v) + 4}" text-anchor="end">${U.fmt(v, nt.step < 1 ? 1 : 0)}</text>`).join('')}
        ${xl.map((p, i) => `<text x="${sx(p.t)}" y="${H - 6}" text-anchor="${i === 0 && xl.length > 1 ? 'start' : i === xl.length - 1 && xl.length > 1 ? 'end' : 'middle'}">${new Date(p.t).toLocaleDateString('it-IT', dOpts)}</text>`).join('')}</g>
      ${pts.length > 1 ? `<path class="area" d="${area}"/><path class="line" d="${path}"/>` : ''}
      ${showPts ? pts.map((p) => `<circle class="pt" cx="${sx(p.t)}" cy="${sy(p.y)}" r="4"/>`).join('') : `<circle class="pt" cx="${sx(last.t)}" cy="${sy(last.y)}" r="4"/>`}
      <line class="cross hidden" x1="0" x2="0" y1="${m.t}" y2="${m.t + ih}"/>
      <circle class="pt hover hidden" r="5.5"/>
      <rect class="hit" x="${m.l}" y="0" width="${iw}" height="${H}"/>
    </svg><div class="chart-tip hidden"></div></div>`;

    const svg = container.querySelector('svg');
    const tip = container.querySelector('.chart-tip');
    const cross = svg.querySelector('.cross');
    const hov = svg.querySelector('.hover');
    const hit = svg.querySelector('.hit');
    function show(ev) {
      const r = svg.getBoundingClientRect();
      const x = ((ev.clientX - r.left) / r.width) * W;
      let best = pts[0], bd = Infinity;
      pts.forEach((p) => { const d = Math.abs(sx(p.t) - x); if (d < bd) { bd = d; best = p; } });
      const px = sx(best.t), py = sy(best.y);
      cross.setAttribute('x1', px); cross.setAttribute('x2', px); cross.classList.remove('hidden');
      hov.setAttribute('cx', px); hov.setAttribute('cy', py); hov.classList.remove('hidden');
      tip.innerHTML = `<b>${U.fmt(best.y, decimals)} ${U.esc(unit)}</b> · ${new Date(best.t).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })}${best.label ? `<br><span class="muted">${U.esc(best.label)}</span>` : ''}`;
      tip.classList.remove('hidden');
      const cw = container.clientWidth;
      tip.style.left = U.clamp((px / W) * cw, 70, cw - 70) + 'px';
      tip.style.top = (py / H) * (r.height) + 'px';
    }
    function hide() { cross.classList.add('hidden'); hov.classList.add('hidden'); tip.classList.add('hidden'); }
    hit.addEventListener('pointermove', show);
    hit.addEventListener('pointerdown', show);
    hit.addEventListener('pointerleave', hide);
  }

  /* Barra macro proporzionale (P/C/F in kcal) */
  function macroBar(p, c, f) {
    const kp = p * 4, kc = c * 4, kf = f * 9, tot = kp + kc + kf || 1;
    return `<div class="macro-bar" role="img" aria-label="Proteine ${Math.round(kp / tot * 100)}%, carboidrati ${Math.round(kc / tot * 100)}%, grassi ${Math.round(kf / tot * 100)}%">
      <span class="bg-prot" style="width:${kp / tot * 100}%"></span><span class="bg-carb" style="width:${kc / tot * 100}%"></span><span class="bg-fat" style="width:${kf / tot * 100}%"></span></div>`;
  }

  return { line, macroBar };
})();
