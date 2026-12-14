/* IronLog — Guida all'esecuzione degli esercizi.
   Per ogni esercizio: passi dell'esecuzione (s), errori da evitare (x) e, se serve, la ricerca video (q).
   La chiave è il nome normalizzato (U.normName); gli esercizi non presenti mostrano solo il pulsante video. */
const Guide = (() => {
  const G = {
    'Camminata': {
      s: ['Tapis roulant in piano o leggera pendenza (2–5%), passo svelto ma da poter ancora parlare.', 'Busto dritto, braccia che oscillano naturalmente, senza aggrapparsi ai corrimano.', 'Aumenta gradualmente la velocità nei primi 2–3 minuti.'],
      x: ['Tenersi ai corrimano: riduce il lavoro e altera la postura.'],
      q: 'camminata tapis roulant riscaldamento',
    },
    'Belt squat': {
      s: ['Aggancia la cintura in vita, piedi sulla pedana alla larghezza delle spalle, punte leggermente in fuori.', 'Sblocca e scendi piegando anche e ginocchia, busto dritto e mani appoggiate alle maniglie solo per equilibrio.', 'Scendi finché le cosce sono almeno parallele, ginocchia in linea con le punte.', 'Risali spingendo con tutto il piede, senza bloccare del tutto le ginocchia in alto.'],
      x: ['Ginocchia che cedono verso l\'interno.', 'Tirare con le braccia sulle maniglie.'],
      q: 'belt squat machine esecuzione',
    },
    'Leg extension monopodalica': {
      s: ['Regola lo schienale perché il ginocchio sia allineato al perno della macchina e il rullo sopra la caviglia.', 'Lavora con una gamba sola, l\'altra rilassata; impugna le maniglie laterali.', 'Estendi la gamba fino quasi a distenderla, stringi il quadricipite 1 secondo in alto.', 'Torna giù lentamente (2–3 secondi) senza far toccare il pacco pesi.'],
      x: ['Dare il colpo di slancio o sollevare il bacino dalla seduta.'],
      q: 'leg extension una gamba esecuzione',
    },
    'Trazioni alla high-pull a carico libero': {
      s: ['Siediti alla macchina a dischi con le cosce bloccate sotto i cuscinetti, petto alto.', 'Afferra le maniglie in alto con le braccia distese.', 'Tira portando i gomiti in basso e indietro, verso i fianchi, stringendo le scapole.', 'Risali lentamente fino a sentire l\'allungamento dei dorsali.'],
      x: ['Tirare solo con le braccia o oscillare con il busto.', 'Spalle che salgono verso le orecchie.'],
      q: 'high row machine plate loaded esecuzione',
    },
    'Rematore alla dorsy-bench a carico libero': {
      s: ['Appoggia il petto sul cuscinetto della macchina, piedi ben piantati.', 'Afferra le maniglie con le braccia distese verso il basso.', 'Tira portando i gomiti indietro vicino al corpo e stringi le scapole in alto.', 'Scendi controllando fino a braccia distese.'],
      x: ['Staccare il petto dal cuscinetto per aiutarsi.', 'Inarcare la zona lombare.'],
      q: 'chest supported row machine esecuzione',
    },
    'Croci in piedi ai cavi bassi': {
      s: ['Carrucole in basso, un passo avanti al centro dei cavi, busto leggermente inclinato in avanti.', 'Braccia quasi tese con i gomiti appena piegati, palmi rivolti in avanti.', 'Porta le mani in alto e verso il centro, davanti al petto, come un abbraccio dal basso.', 'Torna indietro lentamente fino a sentire l\'allungamento dei pettorali.'],
      x: ['Piegare e distendere i gomiti (diventa una spinta).', 'Usare pesi che costringono a dondolare.'],
      q: 'croci ai cavi bassi in piedi low cable fly',
    },
    'Alzate laterali in piedi': {
      s: ['In piedi, manubri ai lati, gomiti leggermente piegati e busto appena inclinato in avanti.', 'Solleva le braccia lateralmente fino all\'altezza delle spalle, gomiti che guidano il movimento.', 'Mignolo leggermente più alto o allineato al pollice, senza superare le spalle.', 'Scendi lentamente.'],
      x: ['Slancio con il busto.', 'Alzare le spalle verso le orecchie (lavora il trapezio).'],
      q: 'alzate laterali manubri esecuzione corretta',
    },
    'Curl in piedi al cavo basso': {
      s: ['Barra o corda alla carrucola bassa, in piedi a un passo dal cavo.', 'Gomiti fermi ai fianchi, polsi dritti.', 'Fletti i gomiti portando la barra verso le spalle, stringi in alto.', 'Scendi lentamente fino quasi a distendere le braccia.'],
      x: ['Portare i gomiti avanti o dondolare con la schiena.'],
      q: 'curl al cavo basso esecuzione',
    },
    'Crunch al cavo alto': {
      s: ['In ginocchio davanti al cavo alto con la corda, mani ai lati della testa.', 'Fianchi fermi: arrotola il busto portando i gomiti verso le ginocchia.', 'Espira e contrai forte gli addominali in basso.', 'Risali lentamente senza far tornare su il peso di colpo.'],
      x: ['Sedersi sui talloni e tirare con le braccia invece di arrotolare la schiena.'],
      q: 'crunch al cavo alto corda esecuzione',
    },
    'Distensioni alla shoulder press a carico libero': {
      s: ['Regola il sedile perché le maniglie partano all\'altezza delle spalle; schiena ben appoggiata.', 'Spingi verso l\'alto fino quasi a distendere le braccia.', 'Scendi controllando fino all\'altezza delle orecchie/spalle.'],
      x: ['Inarcare la schiena staccandola dallo schienale.', 'Bloccare di colpo i gomiti in alto.'],
      q: 'shoulder press machine plate loaded esecuzione',
    },
    'Rematore tripod': {
      s: ['Una mano e lo stesso ginocchio appoggiati sulla panca, l\'altra gamba a terra; schiena piatta.', 'Manubrio nella mano libera, braccio disteso verso il pavimento.', 'Tira il manubrio verso l\'anca portando il gomito indietro e vicino al corpo.', 'Scendi lentamente allungando il dorsale.'],
      x: ['Ruotare il busto per sollevare il peso.', 'Tirare verso il petto invece che verso l\'anca.'],
      q: 'rematore manubrio una mano panca esecuzione',
    },
    'Lat machine triangolo': {
      s: ['Seduto con le cosce bloccate, impugna il triangolo (presa stretta neutra).', 'Busto appena inclinato indietro, petto alto.', 'Tira il triangolo verso la parte alta del petto, gomiti in basso vicino al corpo.', 'Risali lentamente fino a braccia distese.'],
      x: ['Dondolare indietro con il busto.', 'Tirare dietro la nuca.'],
      q: 'lat machine presa stretta triangolo esecuzione',
    },
    'Estensioni al cavo basso': {
      s: ['Corda alla carrucola bassa, dai le spalle al cavo e porta le mani dietro la testa.', 'Gomiti alti e stretti, rivolti in avanti.', 'Distendi le braccia verso l\'alto muovendo solo gli avambracci.', 'Torna indietro lentamente sentendo l\'allungamento del tricipite.'],
      x: ['Aprire i gomiti verso l\'esterno.', 'Muovere le spalle insieme agli avambracci.'],
      q: 'estensioni tricipiti sopra la testa cavo basso',
    },
    'Leg curl seduto': {
      s: ['Ginocchia allineate al perno, rullo dietro le caviglie, cuscinetto ben stretto sopra le cosce.', 'Fletti le gambe portando i talloni sotto la seduta.', 'Stringi i femorali 1 secondo, poi torna su lentamente.'],
      x: ['Staccare le cosce dalla seduta.', 'Lasciar risalire il peso di colpo.'],
      q: 'leg curl seduto esecuzione',
    },
    'Leg curl': {
      s: ['Sdraiato a pancia in giù, ginocchia appena oltre il bordo, rullo sopra i talloni.', 'Bacino ben premuto sulla panca, mani sulle maniglie.', 'Fletti le gambe portando il rullo verso i glutei.', 'Scendi lentamente fino quasi a distendere le gambe.'],
      x: ['Sollevare il bacino per aiutarsi.'],
      q: 'leg curl sdraiato esecuzione',
    },
    'Calf alla pressa orizzontale': {
      s: ['Alla pressa, appoggia solo l\'avampiede sul bordo basso della pedana, talloni fuori.', 'Gambe distese ma ginocchia non bloccate.', 'Spingi con le punte salendo il più possibile, tieni 1 secondo.', 'Torna indietro lentamente fino al massimo allungamento dei polpacci.'],
      x: ['Movimento corto e veloce, rimbalzando.', 'Piegare le ginocchia.'],
      q: 'calf alla pressa esecuzione',
    },
    'Plank': {
      s: ['Avambracci a terra con i gomiti sotto le spalle, piedi uniti.', 'Corpo in linea retta da testa a talloni: glutei e addominali contratti.', 'Respira normalmente e tieni la posizione fino al cedimento della forma.'],
      x: ['Bacino che scende (schiena inarcata) o sedere troppo alto.'],
      q: 'plank esecuzione corretta',
    },
    'Hack squat': {
      s: ['Schiena e spalle ben appoggiate allo schienale, piedi a metà pedana larghi come le spalle.', 'Sblocca le sicure e scendi piegando le ginocchia, che seguono la direzione delle punte.', 'Scendi almeno fino a cosce parallele alla pedana.', 'Risali spingendo con tutto il piede, senza bloccare le ginocchia.'],
      x: ['Talloni che si staccano.', 'Bacino che si stacca dallo schienale in basso.'],
      q: 'hack squat machine esecuzione',
    },
    'Squat bulgaro panca 2 manubri': {
      s: ['Un manubrio per mano, collo del piede posteriore appoggiato sulla panca, piede anteriore circa un passo avanti.', 'Scendi in verticale piegando la gamba davanti finché la coscia è circa parallela al pavimento.', 'Busto dritto o appena inclinato in avanti (più glutei).', 'Risali spingendo con il tallone della gamba davanti. Completa le ripetizioni e cambia gamba.'],
      x: ['Piede anteriore troppo vicino alla panca.', 'Ginocchio anteriore che cede verso l\'interno.'],
      q: 'squat bulgaro manubri esecuzione',
    },
    'Peck deck machine': {
      s: ['Regola il sedile perché le maniglie siano all\'altezza del petto; schiena appoggiata.', 'Gomiti leggermente piegati, petto alto e spalle basse.', 'Chiudi le braccia davanti al petto e stringi i pettorali 1 secondo.', 'Riapri lentamente fino a sentire l\'allungamento, senza andare oltre.'],
      x: ['Staccare la schiena o spingere in avanti le spalle.'],
      q: 'pectoral machine peck deck esecuzione',
    },
    'Distensioni panca inclinata 2 manubri': {
      s: ['Panca a 30–45°, schiena appoggiata, scapole strette e piedi a terra.', 'Manubri all\'altezza del petto, gomiti a circa 45° dal busto.', 'Spingi verso l\'alto avvicinando i manubri sopra il petto.', 'Scendi lentamente fino a sentire l\'allungamento dei pettorali.'],
      x: ['Gomiti aperti a 90° (stress per le spalle).', 'Staccare il bacino dalla panca.'],
      q: 'distensioni panca inclinata manubri esecuzione',
    },
    'Alzate laterali alla deltoid machine': {
      s: ['Regola il sedile perché le spalle siano allineate al perno della macchina.', 'Braccia contro i cuscinetti, impugna le maniglie senza stringere.', 'Solleva lateralmente fino all\'altezza delle spalle, spingendo con i gomiti.', 'Scendi lentamente.'],
      x: ['Alzare le spalle verso le orecchie.', 'Slancio con il busto.'],
      q: 'lateral raise machine esecuzione',
    },
    'Hyperextension': {
      s: ['Cuscinetto all\'altezza delle anche, talloni bloccati, braccia incrociate sul petto.', 'Scendi piegandoti dalle anche, schiena dritta.', 'Risali fino ad avere il corpo in linea, contraendo glutei e lombari.'],
      x: ['Iperestendere la schiena in alto.', 'Movimento veloce o a scatti.'],
      q: 'hyperextension panca romana esecuzione',
    },
    'Crunch a terra': {
      s: ['Sdraiato a pancia in su, ginocchia piegate, piedi a terra, mani ai lati della testa.', 'Espira e solleva le spalle da terra arrotolando il busto verso il bacino.', 'Contrai 1 secondo in alto, poi scendi lentamente senza appoggiare del tutto la testa.'],
      x: ['Tirare il collo con le mani.', 'Sollevarsi fino a sedersi (lavora il flessore dell\'anca).'],
      q: 'crunch a terra esecuzione corretta',
    },
    'Leg extension': {
      s: ['Regola lo schienale perché il ginocchio sia allineato al perno e il rullo sopra le caviglie.', 'Impugna le maniglie laterali e tieni il bacino fermo.', 'Estendi le gambe fino quasi a distenderle e stringi i quadricipiti 1 secondo.', 'Torna giù lentamente.'],
      x: ['Dare il colpo o sollevare il bacino.'],
      q: 'leg extension esecuzione',
    },
    'Leg press orizzontale': {
      s: ['Schiena e bacino ben appoggiati, piedi a metà pedana larghi come le spalle.', 'Spingi fino quasi a distendere le gambe, senza bloccare le ginocchia.', 'Torna indietro lentamente finché le ginocchia arrivano a circa 90°.'],
      x: ['Bacino che si solleva dallo schienale in fondo al movimento.', 'Ginocchia verso l\'interno.'],
      q: 'leg press orizzontale esecuzione',
    },
    'Lat machine avanti': {
      s: ['Seduto con le cosce bloccate, presa larga (poco più delle spalle) con i palmi in avanti.', 'Petto alto, busto appena inclinato indietro.', 'Tira la barra verso la parte alta del petto portando i gomiti in basso e indietro.', 'Risali lentamente fino a braccia distese.'],
      x: ['Dondolare con il busto.', 'Tirare dietro la nuca.'],
      q: 'lat machine avanti esecuzione corretta',
    },
    'Pulley basso triangolo': {
      s: ['Seduto, piedi sulla pedana con ginocchia leggermente piegate, triangolo in mano.', 'Busto dritto, petto alto.', 'Tira il triangolo verso l\'ombelico portando i gomiti indietro vicino al corpo e stringendo le scapole.', 'Torna avanti lentamente allungando le braccia, senza curvare la schiena.'],
      x: ['Dondolare avanti e indietro con il busto.', 'Spalle che salgono.'],
      q: 'pulley basso triangolo esecuzione',
    },
    'Curl alternato in piedi 2 manubri': {
      s: ['In piedi, manubri ai lati con i palmi verso le cosce.', 'Solleva un manubrio ruotando il palmo verso l\'alto durante la salita, gomito fermo al fianco.', 'Stringi in alto, scendi lentamente e alterna con l\'altro braccio.'],
      x: ['Dondolare con la schiena.', 'Portare il gomito in avanti.'],
      q: 'curl alternato manubri esecuzione',
    },
    'Shoulder press': {
      s: ['Regola il sedile perché le maniglie siano all\'altezza delle spalle; schiena ben appoggiata.', 'Spingi verso l\'alto fino quasi a distendere le braccia.', 'Scendi lentamente fino all\'altezza delle spalle.'],
      x: ['Inarcare la schiena.', 'Scendere troppo poco.'],
      q: 'shoulder press machine esecuzione',
    },
    'Pull down machine': {
      s: ['Seduto con le cosce bloccate, impugna le maniglie con le braccia distese in alto.', 'Petto alto: tira portando i gomiti in basso verso i fianchi.', 'Stringi i dorsali in basso, poi risali lentamente.'],
      x: ['Tirare solo con le braccia.', 'Staccarsi dalla seduta.'],
      q: 'pulldown machine esecuzione',
    },
    'French press panca piana 2 manubri': {
      s: ['Sdraiato sulla panca, manubri sopra il petto con i palmi uno verso l\'altro.', 'Tieni fermi gli omeri (braccia verticali o appena inclinate verso la testa).', 'Piega solo i gomiti portando i manubri ai lati della testa.', 'Distendi le braccia stringendo i tricipiti.'],
      x: ['Aprire i gomiti verso l\'esterno.', 'Muovere le spalle (diventa una spinta).'],
      q: 'french press manubri panca piana esecuzione',
    },
    'Calf machine seduto': {
      s: ['Seduto, avampiedi sulla pedana e cuscinetto ben appoggiato sopra le ginocchia.', 'Sblocca e scendi con i talloni fino al massimo allungamento.', 'Sali sulle punte il più possibile e tieni 1 secondo.'],
      x: ['Rimbalzare in basso.', 'Movimento corto.'],
      q: 'calf seduto macchina esecuzione',
    },
    'Pressa 45°': {
      s: ['Schiena e bacino ben appoggiati, piedi a metà pedana larghi come le spalle.', 'Sblocca le sicure e scendi controllando finché le ginocchia arrivano a circa 90°.', 'Spingi con tutto il piede fino quasi a distendere le gambe, senza bloccarle.'],
      x: ['Scendere tanto da staccare il bacino.', 'Ginocchia verso l\'interno.', 'Spingere con le mani sulle ginocchia.'],
      q: 'leg press 45 gradi esecuzione',
    },
    'Distensioni alla chest-press a carico libero': {
      s: ['Regola il sedile perché le maniglie siano a metà petto; schiena e scapole appoggiate.', 'Spingi in avanti fino quasi a distendere le braccia.', 'Torna indietro lentamente fino a sentire l\'allungamento dei pettorali.'],
      x: ['Staccare la schiena o portare le spalle in avanti.', 'Bloccare di colpo i gomiti.'],
      q: 'chest press machine plate loaded esecuzione',
    },
    'Leg raise alternato a terra gambe tese': {
      s: ['Sdraiato a pancia in su, zona lombare premuta a terra, mani sotto i glutei o lungo i fianchi.', 'Gambe tese: solleva una gamba verso l\'alto mentre l\'altra resta sollevata di pochi centimetri da terra.', 'Alterna le gambe in modo lento e controllato.'],
      x: ['Inarcare la schiena staccando la zona lombare.'],
      q: 'leg raise alternato a terra esecuzione',
    },
  };

  const byKey = {};
  Object.entries(G).forEach(([name, g]) => { byKey[U.normName(name)] = g; });

  function get(name) { return byKey[U.normName(name)] || null; }
  function videoURL(name) {
    const g = get(name);
    const q = (g && g.q) || `${name} esecuzione corretta`;
    return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
  }
  function html(name) {
    const g = get(name);
    const li = (a) => a.map((t) => `<li>${U.esc(t)}</li>`).join('');
    return `<div class="guide">
      ${g ? `<h4>Come si esegue</h4><ol>${li(g.s)}</ol>${g.x && g.x.length ? `<h4>Da evitare</h4><ul class="avoid">${li(g.x)}</ul>` : ''}` : ''}
      <a class="btn block" href="${videoURL(name)}" target="_blank" rel="noopener">▶ Guarda come si esegue (video)</a>
    </div>`;
  }

  return { get, videoURL, html };
})();
