/* Ponte verso l'app Android (oggetto IronLogNative iniettato dal WebView).
   Nel browser IronLogNative non esiste e ogni funzione ricade sulle API web. */
'use strict';

const Native = (() => {
  const B = window.IronLogNative || null;
  const call = (fn, ...args) => {
    try { return B && typeof B[fn] === 'function' ? B[fn](...args) : undefined; }
    catch (e) { console.warn('IronLogNative.' + fn, e); return undefined; }
  };
  return {
    isApp: !!B,
    version: () => (B ? call('appVersion') : null),
    vibrate(pattern) {
      if (B) call('vibrate', JSON.stringify([].concat(pattern)));
      else if (navigator.vibrate) navigator.vibrate(pattern);
    },
    keepAwake(on) { call('keepAwake', !!on); },
    /* Timer di recupero: l'app programma un allarme di sistema, così suona e vibra anche a schermo spento */
    timerSet(endAt, label, sound, vibrate) { call('timerSet', endAt, String(label || 'Recupero'), !!sound, !!vibrate); },
    timerCancel() { call('timerCancel'); },
    share(name, text, mime) { call('shareFile', name, text, mime || 'application/json'); },
    save(name, text, mime) { call('saveFile', name, text, mime || 'application/json'); },
    copy(text) { return !!call('copyText', String(text)); },
    paste() { return call('pasteText') || ''; },
    checkUpdate() { call('checkUpdate', true); },
  };
})();
