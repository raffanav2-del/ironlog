/* Legende e aiuto: il "?" in alto spiega la schermata in cui sei, i "?" piccoli spiegano la singola voce.
   - TERMS: una voce = titolo + spiegazione (HTML). Se cambi una formula in calc.js, aggiorna anche qui.
   - SCREENS: per ogni schermata, cosa si fa e quali voci compaiono nella sua legenda.
   Nelle viste il "?" si inserisce con Help.q('chiave'). */
'use strict';

const Help = (() => {
  const TERMS = {
    /* corpo e fabbisogno */
    kcal: { g: 'Corpo e fabbisogno', t: 'Obiettivo giornaliero (kcal)', d: `<p>Le calorie da mangiare ogni giorno: il tuo fabbisogno (TDEE) corretto in base all’obiettivo.</p>
      <ul><li><b>Dimagrimento</b>: −20%</li><li><b>Ricomposizione corporea</b>: −10%</li><li><b>Mantenimento</b>: invariato</li><li><b>Forza</b>: +5%</li><li><b>Ipertrofia</b>: +10%</li></ul>
      <p>L’app non scende sotto il metabolismo basale né sotto 1500 kcal (uomo) o 1200 kcal (donna), a meno che il tuo fabbisogno non sia già più basso.</p>` },
    macro: { g: 'Corpo e fabbisogno', t: 'Macronutrienti: P, C, G', d: `<p><span class="dot bg-prot"></span><b>P = proteine</b> (4 kcal/g): riparano e costruiscono il muscolo. Da 1,8 a 2,2 g per kg di peso, secondo l’obiettivo.</p>
      <p><span class="dot bg-carb"></span><b>C = carboidrati</b> (4 kcal/g): l’energia per allenarti. Sono le calorie che restano dopo proteine e grassi.</p>
      <p><span class="dot bg-fat"></span><b>G = grassi</b> (9 kcal/g): servono agli ormoni. Tra il 20% e il 35% delle calorie.</p>` },
    bmi: { g: 'Corpo e fabbisogno', t: 'BMI (indice di massa corporea)', d: `<p>Peso (kg) diviso altezza (m) al quadrato.</p>
      <ul><li>meno di 18,5: sottopeso</li><li>18,5 – 24,9: normopeso</li><li>25 – 29,9: sovrappeso</li><li>30 o più: obesità</li></ul>
      <p>Non distingue muscolo e grasso: se sei muscoloso può risultare alto anche con poco grasso. Guardalo insieme alla circonferenza vita.</p>` },
    bmr: { g: 'Corpo e fabbisogno', t: 'Metabolismo basale (BMR)', d: `<p>Le calorie che il corpo consuma in un giorno a riposo completo, solo per funzionare.</p>
      <p>Formula di Mifflin-St Jeor: 10 × peso + 6,25 × altezza (cm) − 5 × età, poi +5 per l’uomo o −161 per la donna.</p>` },
    tdee: { g: 'Corpo e fabbisogno', t: 'Fabbisogno (TDEE)', d: `<p>Le calorie che consumi davvero in una giornata, movimento e allenamenti compresi: metabolismo basale × livello di attività.</p>
      <p>Mangiando queste calorie il peso resta stabile; sotto cala, sopra sale. È una stima: controlla il peso per 2–3 settimane e correggi di 100–200 kcal.</p>` },
    activity: { g: 'Corpo e fabbisogno', t: 'Livello di attività', d: () => `<p>Quanto ti muovi in tutta la giornata, non solo in palestra. Moltiplica il metabolismo basale:</p>
      <ul>${Object.values(Calc.ACTIVITY).map((a) => `<li><b>${a.label}</b> (× ${U.fmt(a.f, 3)}): ${a.desc}</li>`).join('')}</ul><p>Se sei indeciso tra due livelli, scegli il più basso.</p>` },
    goal: { g: 'Corpo e fabbisogno', t: 'Obiettivo', d: () => `<p>Decide calorie e macronutrienti:</p><ul>${Object.values(Calc.GOALS).map((x) => `<li><b>${x.label}</b>: ${x.desc}</li>`).join('')}</ul>
      <p><b>Deficit</b> = mangiare meno di quanto consumi. <b>Surplus</b> = mangiare di più.</p>` },
    bf: { g: 'Corpo e fabbisogno', t: 'Massa grassa stimata (%)', d: `<p>La percentuale di grasso sul peso, stimata con la formula U.S. Navy da altezza, vita e collo (per la donna anche fianchi).</p>
      <p>Può sbagliare di 3–4 punti: conta l’andamento nel tempo, non il singolo numero.</p>` },
    water: { g: 'Corpo e fabbisogno', t: 'Acqua consigliata', d: '<p>Circa 35 ml per ogni kg di peso al giorno. Aumenta se sudi molto o fa caldo. Se inserisci vita e collo, qui compare invece la massa grassa stimata.</p>' },
    measure: { g: 'Corpo e fabbisogno', t: 'Come prendere le misure', d: `<p>Al mattino, a digiuno, metro aderente senza stringere, sempre nello stesso punto.</p>
      <ul><li><b>Vita</b>: all’altezza dell’ombelico (donna: nel punto più stretto)</li><li><b>Fianchi</b>: nel punto più largo dei glutei</li><li><b>Petto</b>: all’altezza dei capezzoli, dopo aver espirato</li><li><b>Braccio</b>: a metà del bicipite, sempre rilassato o sempre contratto</li><li><b>Coscia</b>: a metà tra anca e ginocchio</li><li><b>Collo</b>: appena sotto il pomo d’Adamo</li></ul>` },

    /* allenamento */
    next: { g: 'Allenamento', t: 'Prossimo e scheda attiva', d: '<p><b>Attiva</b> è la scheda che stai seguendo: compare anche nella Home.</p><p><b>Prossimo</b> è il giorno che segue l’ultimo che hai completato in quella scheda; dopo l’ultimo giorno si ricomincia dal primo. Puoi comunque avviare il giorno che vuoi.</p>' },
    setsreps: { g: 'Allenamento', t: 'Serie e ripetizioni (es. 4 × 8-10)', d: '<p><b>Ripetizione</b>: un movimento completo. <b>Serie</b>: un gruppo di ripetizioni senza pausa.</p><p>4 × 8-10 = quattro serie da 8 a 10 ripetizioni. Quando arrivi a 10 in tutte le serie, aumenta un po’ il peso.</p><p><b>80×8</b> o <b>3×8 @ 80 kg</b> nello storico: il primo è peso × ripetizioni, il secondo serie × ripetizioni con il peso.</p>' },
    rest: { g: 'Allenamento', t: 'Recupero (Rec)', d: '<p>La pausa tra una serie e l’altra. Il timer parte da solo quando segni una serie con ✓.</p><p>Se la scheda non lo indica, vale il recupero predefinito che scegli in ⚙️.</p>' },
    tempo: { g: 'Allenamento', t: 'Tempo (es. 3-0-1)', d: '<p>La velocità del movimento, in secondi:</p><ul><li><b>3</b>: scendere (fase di ritorno)</li><li><b>0</b>: pausa in basso</li><li><b>1</b>: salire (fase di sforzo)</li></ul><p>Se c’è un quarto numero, è la pausa in alto.</p>' },
    rpe: { g: 'Allenamento', t: 'RPE e RIR (quanto sforzo)', d: '<p><b>RIR</b>: quante ripetizioni avresti ancora potuto fare. RIR 2 = ti fermi quando te ne restano 2.</p><p><b>RPE</b>: lo sforzo da 1 a 10. È lo stesso concetto al contrario:</p><ul><li>RPE 10 = RIR 0, non ne facevi un’altra</li><li>RPE 9 = RIR 1</li><li>RPE 8 = RIR 2</li><li>RPE 7 = RIR 3</li></ul>' },
    superset: { g: 'Allenamento', t: 'Superserie (SS)', d: '<p>Due o più esercizi fatti di seguito, senza recupero in mezzo.</p><p>Scrivi la stessa lettera (es. A) negli esercizi vicini da unire: dopo la serie del primo l’app ti manda al successivo, e il recupero parte solo dopo l’ultimo.</p>' },
    prev: { g: 'Allenamento', t: 'Prec. (la volta precedente)', d: '<p>Peso × ripetizioni della stessa serie nell’ultimo allenamento con questo esercizio: è il riferimento da battere.</p><p>I numeri in grigio nelle caselle vengono da lì. Se rifai gli stessi, premi solo ✓ senza scrivere niente.</p>' },
    volume: { g: 'Allenamento', t: 'Volume', d: '<p>Il lavoro totale: peso × ripetizioni, sommato su tutte le serie completate.</p><p>Esempio: 3 serie da 10 con 50 kg = 1500 kg (1,5 t). Se nel tempo cresce, stai progredendo. Gli esercizi a corpo libero senza peso non contano.</p>' },
    muscles: { g: 'Allenamento', t: 'Animazione dell’esercizio', d: '<p>In <b style="color:var(--accent)">verde</b> i muscoli che lavorano. La frase sotto descrive la fase del movimento.</p><p>Tocca il disegno o ⏸ per fermarlo, 🐢 per rallentarlo. Gli attrezzi sono semplificati: la macchina della tua palestra può essere diversa.</p>' },

    /* forza */
    rm: { g: 'Forza e progressi', t: '1RM (massimale stimato)', d: '<p>Il peso massimo che potresti sollevare per <b>una</b> sola ripetizione. Non serve provarlo: l’app lo stima dalle tue serie.</p><p>Formula di Epley: peso × (1 + ripetizioni ÷ 30). Esempio: 80 kg × 6 = circa 96 kg.</p><p>È più preciso con serie fino a 10 ripetizioni.</p>' },
    pct: { g: 'Forza e progressi', t: 'Percentuali del massimale', d: '<p>Quanti kg usare in base al tuo 1RM e quante ripetizioni aspettarti.</p><ul><li><b>85–100%</b>: forza (1–6 ripetizioni)</li><li><b>65–85%</b>: massa muscolare (6–15 ripetizioni)</li></ul><p>I kg sono arrotondati a 1,25. Le ripetizioni sono indicative e cambiano da persona a persona.</p>' },
    best: { g: 'Forza e progressi', t: 'Miglior serie e carico max', d: '<p><b>Miglior serie</b>: quella con l’1RM stimato più alto. Non è per forza la più pesante: 80 kg × 8 vale più di 90 kg × 3.</p><p><b>Carico max</b>: il peso più alto usato in una serie completata.</p>' },
    pr: { g: 'Forza e progressi', t: 'PR (record personale)', d: '<p>Compare a fine allenamento quando il tuo 1RM stimato in un esercizio supera il migliore di sempre. Può succedere con più peso oppure con più ripetizioni.</p>' },
    trend: { g: 'Forza e progressi', t: 'Dall’inizio e ultimi 30 giorni', d: '<p><b>Dall’inizio</b>: differenza tra l’ultima misura e la prima.</p><p><b>Ultimi 30 giorni</b>: differenza con la misura di circa un mese fa.</p><p>Il peso oscilla di 1–2 kg da un giorno all’altro per acqua e cibo: guarda la tendenza del grafico, non il singolo giorno.</p>' },

    /* nutrizione */
    target: { g: 'Nutrizione', t: 'Barre e colori del giorno', d: '<p>Per ogni voce: quanto c’è nel piano / quanto dovresti mangiare. La percentuale è lo scarto dall’obiettivo.</p><ul><li><span class="delta-ok">Verde</span>: entro il 5%, perfetto</li><li><span class="delta-warn">Giallo</span>: tra 5 e 12%, va ancora bene</li><li><span class="delta-bad">Rosso</span>: oltre il 12%, meglio correggere le quantità</li></ul>' },
    raw: { g: 'Nutrizione', t: 'Peso a crudo', d: '<p>Le grammature sono dell’alimento crudo e secco, prima della cottura. Pasta e riso cotti pesano più del doppio, carne e pesce cotti circa un quarto in meno.</p>' },
    equiv: { g: 'Nutrizione', t: 'Sostituzione equivalente', d: '<p>Cambi un alimento con un altro e l’app ricalcola i grammi per lasciare uguale il macronutriente principale: per la pasta i carboidrati, per il pollo le proteine, per l’olio i grassi.</p><p><b>Compensa</b>: ritocca anche gli altri alimenti del pasto, così il totale resta vicino a prima.</p>' },
    excluded: { g: 'Nutrizione', t: 'Etichette “mio” ed “escluso”', d: '<p><b>mio</b>: un alimento che hai aggiunto tu.</p><p><b>escluso</b>: non viene usato nel piano per dieta, allergie o cibi sgraditi. Si cambia nel Profilo.</p>' },
    shop: { g: 'Nutrizione', t: 'Quantità della spesa', d: '<p>La somma di ciò che serve per i pasti del piano, a crudo e arrotondata per eccesso. Per la verdura prendi il 10–20% in più per gli scarti.</p><p><b>Settimana intera</b> conta tutti i 7 giorni, <b>Da oggi a domenica</b> solo quelli che restano. Le spunte sono separate.</p>' },
  };

  /* tip = cosa si fa nella schermata; terms = legenda */
  const SCREENS = {
    home: { t: 'Home', tip: ['Avvia il prossimo allenamento o riprendi quello in corso.', 'I cerchi della settimana diventano verdi nei giorni in cui ti sei allenato.', 'Registra il peso con “+ Registra”: meglio al mattino, a digiuno.'], terms: ['next', 'kcal', 'macro', 'trend'] },
    workout: { t: 'Allenamento', tip: ['Tocca “Avvia” per iniziare un giorno, oppure il suo nome per vedere gli esercizi.', 'Nella libreria trovi 73 esercizi con animazione, spiegazione e alternative.', 'Nello storico: data, durata, serie completate e volume.'], terms: ['next', 'setsreps', 'volume', 'muscles'] },
    'workout/live': { t: 'Allenamento in corso', tip: ['Scrivi kg e ripetizioni, poi premi ✓: il recupero parte da solo.', 'Tocca il nome dell’esercizio per vedere come si esegue e le alternative.', 'Puoi chiudere l’app: l’allenamento resta salvato e lo riprendi dalla Home.'], terms: ['prev', 'setsreps', 'rest', 'tempo', 'rpe', 'superset', 'rm'] },
    'workout/edit': { t: 'Modifica scheda', tip: ['Le modifiche si salvano da sole.', 'Con ↑ e ↓ sposti giorni ed esercizi, con ✕ li elimini.', 'Usa i nomi suggeriti mentre scrivi: così l’esercizio ha animazione e guida.'], terms: ['setsreps', 'rest', 'tempo', 'rpe', 'superset'] },
    nutrition: { t: 'Piano alimentare', tip: ['Scegli il giorno in alto: il puntino indica oggi.', 'Tocca un alimento per cambiare i grammi o sostituirlo.', '“Rigenera piano” ne crea uno nuovo e cancella le tue modifiche.'], terms: ['target', 'kcal', 'macro', 'raw', 'equiv'] },
    'nutrition/shop': { t: 'Lista della spesa', tip: ['Spunta quello che hai già preso.', '“Condividi” manda la lista come testo, per esempio su WhatsApp.'], terms: ['shop', 'raw'] },
    'nutrition/foods': { t: 'Alimenti', tip: ['I valori sono per 100 g.', 'Con “+ Nuovo” aggiungi un alimento copiando i valori dall’etichetta.'], terms: ['macro', 'excluded', 'raw'] },
    progress: { t: 'Progressi del corpo', tip: ['Scegli in alto cosa vedere nel grafico.', 'Tocca una riga della tabella per correggerla o eliminarla.'], terms: ['trend', 'measure', 'bmi', 'bf'] },
    'progress/strength': { t: 'Progressi di forza', tip: ['Tocca un esercizio per vedere grafico, record e storico.', 'Il numero a destra è il tuo miglior massimale stimato.'], terms: ['rm', 'volume', 'setsreps'] },
    'progress/exercise': { t: 'Progressi dell’esercizio', tip: ['Con i pulsanti sopra il grafico cambi il dato mostrato.'], terms: ['rm', 'best', 'volume', 'pct', 'pr'] },
    profile: { t: 'Profilo', tip: ['Peso, altezza, età, attività e obiettivo servono a calcolare calorie e macro: aggiornali quando cambiano.', 'Allergie e cibi sgraditi vengono esclusi dal piano alimentare.'], terms: ['kcal', 'macro', 'bmi', 'bmr', 'tdee', 'activity', 'goal', 'bf', 'water', 'measure'] },
  };

  const text = (k) => { const d = TERMS[k].d; return typeof d === 'function' ? d() : d; };
  const q = (k) => `<button type="button" class="q" data-q="${k}" aria-label="Cosa significa: ${U.esc(TERMS[k].t)}">?</button>`;
  const item = (k, open) => `<details class="help-item"${open ? ' open' : ''}><summary>${TERMS[k].t}</summary><div class="help-text">${text(k)}</div></details>`;

  function openTerm(k) {
    if (!TERMS[k]) return;
    const s = U.openSheet({ title: TERMS[k].t, html: `<div class="help-text">${text(k)}</div><button class="btn ghost block sm" style="margin-top:14px" data-all>📖 Tutte le legende</button>` });
    U.$('[data-all]', s.el).onclick = () => { s.close(); openAll(); };
  }

  function openScreen(route) {
    const c = SCREENS[`${route.tab}/${route.screen}`] || SCREENS[route.tab] || SCREENS.home;
    const s = U.openSheet({
      title: `Guida: ${c.t}`,
      html: `<ul class="help-tips">${c.tip.map((x) => `<li>${x}</li>`).join('')}</ul>
        <h4 style="margin:16px 0 8px">Legenda</h4>${c.terms.map((k) => item(k)).join('')}
        <button class="btn ghost block sm" style="margin-top:12px" data-all>📖 Tutte le legende</button>`,
    });
    U.$('[data-all]', s.el).onclick = () => { s.close(); openAll(); };
  }

  function openAll() {
    const s = U.openSheet({ title: 'Tutte le legende', html: '<input class="input" id="hq" placeholder="Cerca una parola (es. RIR, macro…)"><div id="hl"></div>' });
    const plain = (k) => U.normName(TERMS[k].t + ' ' + text(k).replace(/<[^>]+>/g, ' '));
    const paint = (str = '') => {
      const nq = U.normName(str), groups = {};
      Object.keys(TERMS).filter((k) => !nq || plain(k).includes(nq)).forEach((k) => (groups[TERMS[k].g] = groups[TERMS[k].g] || []).push(k));
      U.$('#hl', s.el).innerHTML = Object.entries(groups).map(([g, ks]) => `<h4 style="margin:16px 0 8px">${g}</h4>${ks.map((k) => item(k)).join('')}`).join('') || '<p class="muted center" style="margin-top:14px">Nessun risultato</p>';
    };
    U.$('#hq', s.el).addEventListener('input', (e) => paint(e.target.value));
    paint();
  }

  /* In cattura: il "?" funziona ovunque, anche dentro righe o schede che hanno già un loro tocco */
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('.q[data-q]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    openTerm(b.dataset.q);
  }, true);

  return { q, openTerm, openScreen, openAll, TERMS, SCREENS };
})();
