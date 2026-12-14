/* Utility condivise: DOM, formattazione, sheet, toast, file */
'use strict';

/* Registro delle schermate: ogni file in js/views/ aggiunge la sua */
const Views = {};

const U = (() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const round = (v, step = 1) => Math.round(v / step) * step;

  const nf = {};
  function fmt(n, d = 0) {
    if (n === null || n === undefined || n === '' || isNaN(n)) return '–';
    const key = d;
    nf[key] = nf[key] || new Intl.NumberFormat('it-IT', { minimumFractionDigits: 0, maximumFractionDigits: d });
    return nf[key].format(n);
  }
  function num(v) {
    if (v === null || v === undefined) return null;
    const s = String(v).trim().replace(',', '.');
    if (s === '') return null;
    const n = parseFloat(s);
    return isNaN(n) ? null : n;
  }

  const pad = (n) => String(n).padStart(2, '0');
  function todayISO(d = new Date()) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function fmtDate(iso, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
    if (!iso) return '';
    const d = new Date(iso.length <= 10 ? iso + 'T12:00:00' : iso);
    return d.toLocaleDateString('it-IT', opts);
  }
  function fmtDur(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
    return h ? `${h}:${pad(m)}:${pad(ss)}` : `${pad(m)}:${pad(ss)}`;
  }
  function fmtRest(sec) {
    if (!sec) return '–';
    const m = Math.floor(sec / 60), s = sec % 60;
    return m ? (s ? `${m}'${pad(s)}"` : `${m}'`) : `${s}"`;
  }
  const debounce = (fn, ms = 300) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  /* ---------- Toast ---------- */
  let toastT;
  function toast(msg, ms = 2200) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove('show'), ms);
  }

  /* ---------- Bottom sheet ---------- */
  const sheets = [];
  function openSheet({ title = '', html = '', onMount, onClose, wide } = {}) {
    const root = $('#sheetRoot');
    const back = document.createElement('div');
    back.className = 'sheet-backdrop';
    back.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sheet-grip"></div>
      <div class="sheet-head"><h2>${esc(title)}</h2>
        <button class="icon-btn ghost" data-close aria-label="Chiudi"><svg width="20" height="20" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
      </div>
      <div class="sheet-body">${html}</div></div>`;
    root.appendChild(back);
    const sheet = back.querySelector('.sheet');
    const api = {
      el: sheet,
      body: sheet.querySelector('.sheet-body'),
      close() {
        if (!back.isConnected) return;
        back.remove();
        const i = sheets.indexOf(api); if (i >= 0) sheets.splice(i, 1);
        onClose && onClose();
      },
      setBody(h) { api.body.innerHTML = h; },
    };
    sheets.push(api);
    back.addEventListener('click', (e) => { if (e.target === back) api.close(); });
    sheet.querySelector('[data-close]').addEventListener('click', () => api.close());
    onMount && onMount(api);
    return api;
  }
  function closeAllSheets() { [...sheets].forEach((s) => s.close()); }

  function confirmDialog(message, { ok = 'Conferma', danger = false, title = 'Sei sicuro?' } = {}) {
    return new Promise((resolve) => {
      let done = false;
      const s = openSheet({
        title,
        html: `<p class="muted">${esc(message)}</p><div class="btn-row" style="margin-top:16px">
          <button class="btn" data-no>Annulla</button>
          <button class="btn ${danger ? 'danger' : 'primary'}" data-yes>${esc(ok)}</button></div>`,
        onClose: () => { if (!done) resolve(false); },
      });
      s.el.querySelector('[data-no]').onclick = () => { done = true; s.close(); resolve(false); };
      s.el.querySelector('[data-yes]').onclick = () => { done = true; s.close(); resolve(true); };
    });
  }

  function promptDialog(title, { value = '', placeholder = '', ok = 'Salva', type = 'text' } = {}) {
    return new Promise((resolve) => {
      let done = false;
      const s = openSheet({
        title,
        html: `<input class="input" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}">
        <div class="btn-row" style="margin-top:14px"><button class="btn" data-no>Annulla</button><button class="btn primary" data-yes>${esc(ok)}</button></div>`,
        onClose: () => { if (!done) resolve(null); },
      });
      const inp = s.el.querySelector('input');
      setTimeout(() => inp.focus(), 50);
      const yes = () => { done = true; const v = inp.value.trim(); s.close(); resolve(v); };
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') yes(); });
      s.el.querySelector('[data-no]').onclick = () => { done = true; s.close(); resolve(null); };
      s.el.querySelector('[data-yes]').onclick = yes;
    });
  }

  /* ---------- File ---------- */
  function download(filename, text, mime = 'application/json') {
    if (Native.isApp) { Native.save(filename, text, mime); return; }
    const blob = new Blob([text], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  async function shareOrDownload(filename, text, mime = 'application/json') {
    if (Native.isApp) { Native.share(filename, text, mime); return 'shared'; }
    try {
      const file = new File([text], filename, { type: mime });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: filename });
        return 'shared';
      }
    } catch (e) { if (e && e.name === 'AbortError') return 'aborted'; }
    download(filename, text, mime);
    return 'downloaded';
  }
  function pickFile(accept = '.json,application/json') {
    return new Promise((resolve) => {
      const inp = document.createElement('input');
      inp.type = 'file'; inp.accept = accept;
      inp.onchange = () => {
        const f = inp.files[0];
        if (!f) return resolve(null);
        const r = new FileReader();
        r.onload = () => resolve({ name: f.name, text: r.result });
        r.onerror = () => resolve(null);
        r.readAsText(f);
      };
      inp.click();
    });
  }
  async function copyText(text) {
    if (Native.isApp) return Native.copy(text);
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch {}
      ta.remove(); return ok;
    }
  }

  const normName = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

  return { esc, uid, $, $$, clamp, round, fmt, num, todayISO, fmtDate, fmtDur, fmtRest, debounce, toast, openSheet, closeAllSheets, confirmDialog, promptDialog, download, shareOrDownload, pickFile, copyText, normName };
})();
