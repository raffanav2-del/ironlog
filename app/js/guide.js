/* IronLog — Guida all'esecuzione degli esercizi.
   Per ogni esercizio: passi dell'esecuzione (s), errori da evitare (x) e, se serve, la ricerca video (q).
   La chiave è il nome normalizzato (U.normName); gli esercizi non presenti mostrano solo il pulsante video. */
const Guide = (() => {
  const G = {
    'Camminata': {
      m: 'Cardio',
      s: ['Tapis roulant in piano o leggera pendenza (2–5%), passo svelto ma da poter ancora parlare.', 'Busto dritto, braccia che oscillano naturalmente, senza aggrapparsi ai corrimano.', 'Aumenta gradualmente la velocità nei primi 2–3 minuti.'],
      x: ['Tenersi ai corrimano: riduce il lavoro e altera la postura.'],
      q: 'camminata tapis roulant riscaldamento',
    },
    'Belt squat': {
      m: 'Quadricipiti, Glutei',
      s: ['Aggancia la cintura in vita, piedi sulla pedana alla larghezza delle spalle, punte leggermente in fuori.', 'Sblocca e scendi piegando anche e ginocchia, busto dritto e mani appoggiate alle maniglie solo per equilibrio.', 'Scendi finché le cosce sono almeno parallele, ginocchia in linea con le punte.', 'Risali spingendo con tutto il piede, senza bloccare del tutto le ginocchia in alto.'],
      x: ['Ginocchia che cedono verso l\'interno.', 'Tirare con le braccia sulle maniglie.'],
      q: 'belt squat machine esecuzione',
    },
    'Leg extension monopodalica': {
      m: 'Quadricipiti',
      s: ['Regola lo schienale perché il ginocchio sia allineato al perno della macchina e il rullo sopra la caviglia.', 'Lavora con una gamba sola, l\'altra rilassata; impugna le maniglie laterali.', 'Estendi la gamba fino quasi a distenderla, stringi il quadricipite 1 secondo in alto.', 'Torna giù lentamente (2–3 secondi) senza far toccare il pacco pesi.'],
      x: ['Dare il colpo di slancio o sollevare il bacino dalla seduta.'],
      q: 'leg extension una gamba esecuzione',
    },
    'Trazioni alla high-pull a carico libero': {
      m: 'Dorso, Bicipiti',
      s: ['Siediti alla macchina a dischi con le cosce bloccate sotto i cuscinetti, petto alto.', 'Afferra le maniglie in alto con le braccia distese.', 'Tira portando i gomiti in basso e indietro, verso i fianchi, stringendo le scapole.', 'Risali lentamente fino a sentire l\'allungamento dei dorsali.'],
      x: ['Tirare solo con le braccia o oscillare con il busto.', 'Spalle che salgono verso le orecchie.'],
      q: 'high row machine plate loaded esecuzione',
    },
    'Rematore alla dorsy-bench a carico libero': {
      m: 'Dorso',
      s: ['Appoggia il petto sul cuscinetto della macchina, piedi ben piantati.', 'Afferra le maniglie con le braccia distese verso il basso.', 'Tira portando i gomiti indietro vicino al corpo e stringi le scapole in alto.', 'Scendi controllando fino a braccia distese.'],
      x: ['Staccare il petto dal cuscinetto per aiutarsi.', 'Inarcare la zona lombare.'],
      q: 'chest supported row machine esecuzione',
    },
    'Croci in piedi ai cavi bassi': {
      m: 'Petto, Spalle',
      s: ['Carrucole in basso, un passo avanti al centro dei cavi, busto leggermente inclinato in avanti.', 'Braccia quasi tese con i gomiti appena piegati, palmi rivolti in avanti.', 'Porta le mani in alto e verso il centro, davanti al petto, come un abbraccio dal basso.', 'Torna indietro lentamente fino a sentire l\'allungamento dei pettorali.'],
      x: ['Piegare e distendere i gomiti (diventa una spinta).', 'Usare pesi che costringono a dondolare.'],
      q: 'croci ai cavi bassi in piedi low cable fly',
    },
    'Alzate laterali in piedi': {
      m: 'Spalle',
      s: ['In piedi, manubri ai lati, gomiti leggermente piegati e busto appena inclinato in avanti.', 'Solleva le braccia lateralmente fino all\'altezza delle spalle, gomiti che guidano il movimento.', 'Mignolo leggermente più alto o allineato al pollice, senza superare le spalle.', 'Scendi lentamente.'],
      x: ['Slancio con il busto.', 'Alzare le spalle verso le orecchie (lavora il trapezio).'],
      q: 'alzate laterali manubri esecuzione corretta',
    },
    'Curl in piedi al cavo basso': {
      m: 'Bicipiti',
      s: ['Barra o corda alla carrucola bassa, in piedi a un passo dal cavo.', 'Gomiti fermi ai fianchi, polsi dritti.', 'Fletti i gomiti portando la barra verso le spalle, stringi in alto.', 'Scendi lentamente fino quasi a distendere le braccia.'],
      x: ['Portare i gomiti avanti o dondolare con la schiena.'],
      q: 'curl al cavo basso esecuzione',
    },
    'Crunch al cavo alto': {
      m: 'Addome',
      s: ['In ginocchio davanti al cavo alto con la corda, mani ai lati della testa.', 'Fianchi fermi: arrotola il busto portando i gomiti verso le ginocchia.', 'Espira e contrai forte gli addominali in basso.', 'Risali lentamente senza far tornare su il peso di colpo.'],
      x: ['Sedersi sui talloni e tirare con le braccia invece di arrotolare la schiena.'],
      q: 'crunch al cavo alto corda esecuzione',
    },
    'Distensioni alla shoulder press a carico libero': {
      m: 'Spalle, Tricipiti',
      s: ['Regola il sedile perché le maniglie partano all\'altezza delle spalle; schiena ben appoggiata.', 'Spingi verso l\'alto fino quasi a distendere le braccia.', 'Scendi controllando fino all\'altezza delle orecchie/spalle.'],
      x: ['Inarcare la schiena staccandola dallo schienale.', 'Bloccare di colpo i gomiti in alto.'],
      q: 'shoulder press machine plate loaded esecuzione',
    },
    'Rematore tripod': {
      m: 'Dorso',
      s: ['Una mano e lo stesso ginocchio appoggiati sulla panca, l\'altra gamba a terra; schiena piatta.', 'Manubrio nella mano libera, braccio disteso verso il pavimento.', 'Tira il manubrio verso l\'anca portando il gomito indietro e vicino al corpo.', 'Scendi lentamente allungando il dorsale.'],
      x: ['Ruotare il busto per sollevare il peso.', 'Tirare verso il petto invece che verso l\'anca.'],
      q: 'rematore manubrio una mano panca esecuzione',
    },
    'Lat machine triangolo': {
      m: 'Dorso, Bicipiti',
      s: ['Seduto con le cosce bloccate, impugna il triangolo (presa stretta neutra).', 'Busto appena inclinato indietro, petto alto.', 'Tira il triangolo verso la parte alta del petto, gomiti in basso vicino al corpo.', 'Risali lentamente fino a braccia distese.'],
      x: ['Dondolare indietro con il busto.', 'Tirare dietro la nuca.'],
      q: 'lat machine presa stretta triangolo esecuzione',
    },
    'Estensioni al cavo basso': {
      m: 'Tricipiti',
      s: ['Corda alla carrucola bassa, dai le spalle al cavo e porta le mani dietro la testa.', 'Gomiti alti e stretti, rivolti in avanti.', 'Distendi le braccia verso l\'alto muovendo solo gli avambracci.', 'Torna indietro lentamente sentendo l\'allungamento del tricipite.'],
      x: ['Aprire i gomiti verso l\'esterno.', 'Muovere le spalle insieme agli avambracci.'],
      q: 'estensioni tricipiti sopra la testa cavo basso',
    },
    'Leg curl seduto': {
      m: 'Femorali',
      s: ['Ginocchia allineate al perno, rullo dietro le caviglie, cuscinetto ben stretto sopra le cosce.', 'Fletti le gambe portando i talloni sotto la seduta.', 'Stringi i femorali 1 secondo, poi torna su lentamente.'],
      x: ['Staccare le cosce dalla seduta.', 'Lasciar risalire il peso di colpo.'],
      q: 'leg curl seduto esecuzione',
    },
    'Leg curl': {
      m: 'Femorali',
      s: ['Sdraiato a pancia in giù, ginocchia appena oltre il bordo, rullo sopra i talloni.', 'Bacino ben premuto sulla panca, mani sulle maniglie.', 'Fletti le gambe portando il rullo verso i glutei.', 'Scendi lentamente fino quasi a distendere le gambe.'],
      x: ['Sollevare il bacino per aiutarsi.'],
      q: 'leg curl sdraiato esecuzione',
    },
    'Calf alla pressa orizzontale': {
      m: 'Polpacci',
      s: ['Alla pressa, appoggia solo l\'avampiede sul bordo basso della pedana, talloni fuori.', 'Gambe distese ma ginocchia non bloccate.', 'Spingi con le punte salendo il più possibile, tieni 1 secondo.', 'Torna indietro lentamente fino al massimo allungamento dei polpacci.'],
      x: ['Movimento corto e veloce, rimbalzando.', 'Piegare le ginocchia.'],
      q: 'calf alla pressa esecuzione',
    },
    'Plank': {
      m: 'Addome',
      s: ['Avambracci a terra con i gomiti sotto le spalle, piedi uniti.', 'Corpo in linea retta da testa a talloni: glutei e addominali contratti.', 'Respira normalmente e tieni la posizione fino al cedimento della forma.'],
      x: ['Bacino che scende (schiena inarcata) o sedere troppo alto.'],
      q: 'plank esecuzione corretta',
    },
    'Hack squat': {
      m: 'Quadricipiti, Glutei',
      s: ['Schiena e spalle ben appoggiate allo schienale, piedi a metà pedana larghi come le spalle.', 'Sblocca le sicure e scendi piegando le ginocchia, che seguono la direzione delle punte.', 'Scendi almeno fino a cosce parallele alla pedana.', 'Risali spingendo con tutto il piede, senza bloccare le ginocchia.'],
      x: ['Talloni che si staccano.', 'Bacino che si stacca dallo schienale in basso.'],
      q: 'hack squat machine esecuzione',
    },
    'Squat bulgaro panca 2 manubri': {
      m: 'Quadricipiti, Glutei',
      s: ['Un manubrio per mano, collo del piede posteriore appoggiato sulla panca, piede anteriore circa un passo avanti.', 'Scendi in verticale piegando la gamba davanti finché la coscia è circa parallela al pavimento.', 'Busto dritto o appena inclinato in avanti (più glutei).', 'Risali spingendo con il tallone della gamba davanti. Completa le ripetizioni e cambia gamba.'],
      x: ['Piede anteriore troppo vicino alla panca.', 'Ginocchio anteriore che cede verso l\'interno.'],
      q: 'squat bulgaro manubri esecuzione',
    },
    'Peck deck machine': {
      m: 'Petto',
      s: ['Regola il sedile perché le maniglie siano all\'altezza del petto; schiena appoggiata.', 'Gomiti leggermente piegati, petto alto e spalle basse.', 'Chiudi le braccia davanti al petto e stringi i pettorali 1 secondo.', 'Riapri lentamente fino a sentire l\'allungamento, senza andare oltre.'],
      x: ['Staccare la schiena o spingere in avanti le spalle.'],
      q: 'pectoral machine peck deck esecuzione',
    },
    'Distensioni panca inclinata 2 manubri': {
      m: 'Petto, Spalle, Tricipiti',
      s: ['Panca a 30–45°, schiena appoggiata, scapole strette e piedi a terra.', 'Manubri all\'altezza del petto, gomiti a circa 45° dal busto.', 'Spingi verso l\'alto avvicinando i manubri sopra il petto.', 'Scendi lentamente fino a sentire l\'allungamento dei pettorali.'],
      x: ['Gomiti aperti a 90° (stress per le spalle).', 'Staccare il bacino dalla panca.'],
      q: 'distensioni panca inclinata manubri esecuzione',
    },
    'Alzate laterali alla deltoid machine': {
      m: 'Spalle',
      s: ['Regola il sedile perché le spalle siano allineate al perno della macchina.', 'Braccia contro i cuscinetti, impugna le maniglie senza stringere.', 'Solleva lateralmente fino all\'altezza delle spalle, spingendo con i gomiti.', 'Scendi lentamente.'],
      x: ['Alzare le spalle verso le orecchie.', 'Slancio con il busto.'],
      q: 'lateral raise machine esecuzione',
    },
    'Hyperextension': {
      m: 'Lombari, Glutei, Femorali',
      s: ['Cuscinetto all\'altezza delle anche, talloni bloccati, braccia incrociate sul petto.', 'Scendi piegandoti dalle anche, schiena dritta.', 'Risali fino ad avere il corpo in linea, contraendo glutei e lombari.'],
      x: ['Iperestendere la schiena in alto.', 'Movimento veloce o a scatti.'],
      q: 'hyperextension panca romana esecuzione',
    },
    'Crunch a terra': {
      m: 'Addome',
      s: ['Sdraiato a pancia in su, ginocchia piegate, piedi a terra, mani ai lati della testa.', 'Espira e solleva le spalle da terra arrotolando il busto verso il bacino.', 'Contrai 1 secondo in alto, poi scendi lentamente senza appoggiare del tutto la testa.'],
      x: ['Tirare il collo con le mani.', 'Sollevarsi fino a sedersi (lavora il flessore dell\'anca).'],
      q: 'crunch a terra esecuzione corretta',
    },
    'Leg extension': {
      m: 'Quadricipiti',
      s: ['Regola lo schienale perché il ginocchio sia allineato al perno e il rullo sopra le caviglie.', 'Impugna le maniglie laterali e tieni il bacino fermo.', 'Estendi le gambe fino quasi a distenderle e stringi i quadricipiti 1 secondo.', 'Torna giù lentamente.'],
      x: ['Dare il colpo o sollevare il bacino.'],
      q: 'leg extension esecuzione',
    },
    'Leg press orizzontale': {
      m: 'Quadricipiti, Glutei',
      s: ['Schiena e bacino ben appoggiati, piedi a metà pedana larghi come le spalle.', 'Spingi fino quasi a distendere le gambe, senza bloccare le ginocchia.', 'Torna indietro lentamente finché le ginocchia arrivano a circa 90°.'],
      x: ['Bacino che si solleva dallo schienale in fondo al movimento.', 'Ginocchia verso l\'interno.'],
      q: 'leg press orizzontale esecuzione',
    },
    'Lat machine avanti': {
      m: 'Dorso, Bicipiti',
      s: ['Seduto con le cosce bloccate, presa larga (poco più delle spalle) con i palmi in avanti.', 'Petto alto, busto appena inclinato indietro.', 'Tira la barra verso la parte alta del petto portando i gomiti in basso e indietro.', 'Risali lentamente fino a braccia distese.'],
      x: ['Dondolare con il busto.', 'Tirare dietro la nuca.'],
      q: 'lat machine avanti esecuzione corretta',
    },
    'Pulley basso triangolo': {
      m: 'Dorso',
      s: ['Seduto, piedi sulla pedana con ginocchia leggermente piegate, triangolo in mano.', 'Busto dritto, petto alto.', 'Tira il triangolo verso l\'ombelico portando i gomiti indietro vicino al corpo e stringendo le scapole.', 'Torna avanti lentamente allungando le braccia, senza curvare la schiena.'],
      x: ['Dondolare avanti e indietro con il busto.', 'Spalle che salgono.'],
      q: 'pulley basso triangolo esecuzione',
    },
    'Curl alternato in piedi 2 manubri': {
      m: 'Bicipiti',
      s: ['In piedi, manubri ai lati con i palmi verso le cosce.', 'Solleva un manubrio ruotando il palmo verso l\'alto durante la salita, gomito fermo al fianco.', 'Stringi in alto, scendi lentamente e alterna con l\'altro braccio.'],
      x: ['Dondolare con la schiena.', 'Portare il gomito in avanti.'],
      q: 'curl alternato manubri esecuzione',
    },
    'Shoulder press': {
      m: 'Spalle, Tricipiti',
      s: ['Regola il sedile perché le maniglie siano all\'altezza delle spalle; schiena ben appoggiata.', 'Spingi verso l\'alto fino quasi a distendere le braccia.', 'Scendi lentamente fino all\'altezza delle spalle.'],
      x: ['Inarcare la schiena.', 'Scendere troppo poco.'],
      q: 'shoulder press machine esecuzione',
    },
    'Pull down machine': {
      m: 'Dorso',
      s: ['Seduto con le cosce bloccate, impugna le maniglie con le braccia distese in alto.', 'Petto alto: tira portando i gomiti in basso verso i fianchi.', 'Stringi i dorsali in basso, poi risali lentamente.'],
      x: ['Tirare solo con le braccia.', 'Staccarsi dalla seduta.'],
      q: 'pulldown machine esecuzione',
    },
    'French press panca piana 2 manubri': {
      m: 'Tricipiti',
      s: ['Sdraiato sulla panca, manubri sopra il petto con i palmi uno verso l\'altro.', 'Tieni fermi gli omeri (braccia verticali o appena inclinate verso la testa).', 'Piega solo i gomiti portando i manubri ai lati della testa.', 'Distendi le braccia stringendo i tricipiti.'],
      x: ['Aprire i gomiti verso l\'esterno.', 'Muovere le spalle (diventa una spinta).'],
      q: 'french press manubri panca piana esecuzione',
    },
    'Calf machine seduto': {
      m: 'Polpacci',
      s: ['Seduto, avampiedi sulla pedana e cuscinetto ben appoggiato sopra le ginocchia.', 'Sblocca e scendi con i talloni fino al massimo allungamento.', 'Sali sulle punte il più possibile e tieni 1 secondo.'],
      x: ['Rimbalzare in basso.', 'Movimento corto.'],
      q: 'calf seduto macchina esecuzione',
    },
    'Pressa 45°': {
      m: 'Quadricipiti, Glutei',
      s: ['Schiena e bacino ben appoggiati, piedi a metà pedana larghi come le spalle.', 'Sblocca le sicure e scendi controllando finché le ginocchia arrivano a circa 90°.', 'Spingi con tutto il piede fino quasi a distendere le gambe, senza bloccarle.'],
      x: ['Scendere tanto da staccare il bacino.', 'Ginocchia verso l\'interno.', 'Spingere con le mani sulle ginocchia.'],
      q: 'leg press 45 gradi esecuzione',
    },
    'Distensioni alla chest-press a carico libero': {
      m: 'Petto, Tricipiti',
      s: ['Regola il sedile perché le maniglie siano a metà petto; schiena e scapole appoggiate.', 'Spingi in avanti fino quasi a distendere le braccia.', 'Torna indietro lentamente fino a sentire l\'allungamento dei pettorali.'],
      x: ['Staccare la schiena o portare le spalle in avanti.', 'Bloccare di colpo i gomiti.'],
      q: 'chest press machine plate loaded esecuzione',
    },
    'Leg raise alternato a terra gambe tese': {
      m: 'Addome',
      s: ['Sdraiato a pancia in su, zona lombare premuta a terra, mani sotto i glutei o lungo i fianchi.', 'Gambe tese: solleva una gamba verso l\'alto mentre l\'altra resta sollevata di pochi centimetri da terra.', 'Alterna le gambe in modo lento e controllato.'],
      x: ['Inarcare la schiena staccando la zona lombare.'],
      q: 'leg raise alternato a terra esecuzione',
    },

    /* ---- Libreria: esercizi nuovi da proporre come alternative ---- */
    'Panca piana bilanciere': {
      m: 'Petto, Tricipiti, Spalle',
      s: ['Sdraiato sulla panca, occhi sotto il bilanciere, scapole strette e piedi ben piantati.', 'Presa poco più larga delle spalle; stacca il bilanciere e portalo sopra il petto.', 'Scendi controllando fino a sfiorare la parte bassa del petto, gomiti a circa 45° dal busto.', 'Spingi verso l\'alto e leggermente verso la testa fino a braccia distese.'],
      x: ['Far rimbalzare il bilanciere sul petto.', 'Staccare i glutei dalla panca.', 'Usare carichi alti senza qualcuno che assista.'],
      q: 'panca piana bilanciere esecuzione corretta',
    },
    'Distensioni panca piana 2 manubri': {
      m: 'Petto, Tricipiti, Spalle',
      s: ['Sdraiato sulla panca con un manubrio per mano appoggiato sulle cosce, poi portali ai lati del petto.', 'Scapole strette, gomiti a circa 45° dal busto.', 'Spingi verso l\'alto avvicinando i manubri sopra il petto.', 'Scendi lentamente fino a sentire l\'allungamento dei pettorali.'],
      x: ['Gomiti aperti a 90°.', 'Scendere troppo poco.'],
      q: 'distensioni panca piana manubri esecuzione',
    },
    'Chest press machine': {
      m: 'Petto, Tricipiti',
      s: ['Regola il sedile perché le maniglie siano a metà petto; schiena appoggiata.', 'Spingi in avanti fino quasi a distendere le braccia.', 'Torna indietro lentamente fino a sentire l\'allungamento dei pettorali.'],
      x: ['Spalle che vanno in avanti.', 'Bloccare di colpo i gomiti.'],
      q: 'chest press machine esecuzione',
    },
    'Croci panca piana 2 manubri': {
      m: 'Petto',
      s: ['Sdraiato sulla panca, manubri sopra il petto con i palmi uno verso l\'altro e i gomiti appena piegati.', 'Apri le braccia lateralmente in un arco ampio, senza cambiare l\'angolo dei gomiti.', 'Scendi fino all\'altezza del petto, poi richiudi come in un abbraccio.'],
      x: ['Scendere troppo in basso con carichi alti (stress per le spalle).', 'Piegare e distendere i gomiti.'],
      q: 'croci con manubri panca piana esecuzione',
    },
    'Croci ai cavi alti': {
      m: 'Petto',
      s: ['Carrucole in alto, un passo avanti al centro dei cavi, busto leggermente inclinato in avanti.', 'Gomiti appena piegati: porta le mani in basso e davanti, fino a farle incontrare all\'altezza dell\'ombelico.', 'Stringi il petto 1 secondo e torna indietro lentamente.'],
      x: ['Trasformarlo in una spinta piegando i gomiti.'],
      q: 'croci ai cavi alti cable crossover esecuzione',
    },
    'Piegamenti sulle braccia': {
      m: 'Petto, Tricipiti, Spalle',
      s: ['Mani a terra poco più larghe delle spalle, corpo in linea da testa a talloni.', 'Scendi piegando i gomiti a circa 45° dal busto finché il petto sfiora il pavimento.', 'Spingi tornando in alto mantenendo addominali e glutei contratti.', 'Se è troppo difficile appoggia le ginocchia o le mani su una panca.'],
      x: ['Bacino che scende o sedere alto.', 'Gomiti completamente aperti.'],
      q: 'piegamenti sulle braccia push up esecuzione corretta',
    },
    'Dip alle parallele': {
      m: 'Petto, Tricipiti',
      s: ['Sostieniti sulle parallele a braccia tese (o usa la macchina dip assistita).', 'Scendi piegando i gomiti, busto leggermente inclinato in avanti, fino a gomiti a circa 90°.', 'Spingi tornando su senza bloccare di scatto i gomiti.'],
      x: ['Scendere troppo in basso se senti fastidio alle spalle.', 'Spalle che salgono verso le orecchie.'],
      q: 'dip alle parallele esecuzione corretta',
    },
    'Trazioni alla sbarra (anche assistite)': {
      m: 'Dorso, Bicipiti',
      s: ['Presa prona poco più larga delle spalle; parti appeso a braccia distese (alla macchina assistita appoggia le ginocchia sulla pedana).', 'Tira portando il petto verso la sbarra e i gomiti in basso verso i fianchi.', 'Supera la sbarra con il mento, poi scendi lentamente fino a braccia distese.'],
      x: ['Slanciarsi con le gambe.', 'Fare mezze ripetizioni senza distendere le braccia.'],
      q: 'trazioni alla sbarra assistite esecuzione',
    },
    'Lat machine presa inversa': {
      m: 'Dorso, Bicipiti',
      s: ['Seduto con le cosce bloccate, presa supina (palmi verso di te) alla larghezza delle spalle.', 'Petto alto: tira la barra verso la parte alta del petto portando i gomiti in basso.', 'Risali lentamente fino a braccia distese.'],
      x: ['Dondolare indietro con il busto.'],
      q: 'lat machine presa inversa supina esecuzione',
    },
    'Rematore con bilanciere': {
      m: 'Dorso, Bicipiti',
      s: ['In piedi, ginocchia leggermente piegate, busto inclinato a circa 45° con la schiena dritta.', 'Bilanciere a braccia distese, presa poco più larga delle spalle.', 'Tira il bilanciere verso l\'ombelico portando i gomiti indietro e stringendo le scapole.', 'Scendi controllando.'],
      x: ['Curvare la schiena.', 'Raddrizzare il busto a ogni ripetizione per aiutarsi.'],
      q: 'rematore con bilanciere esecuzione corretta',
    },
    'Pullover al cavo alto': {
      m: 'Dorso',
      s: ['In piedi davanti al cavo alto con barra dritta o corda, busto leggermente inclinato in avanti.', 'Braccia quasi tese: porta la barra dall\'altezza della testa fino alle cosce con un arco.', 'Stringi i dorsali in basso e risali lentamente.'],
      x: ['Piegare i gomiti trasformandolo in un push down.'],
      q: 'pullover al cavo alto braccia tese esecuzione',
    },
    'Face pull': {
      m: 'Spalle, Dorso',
      s: ['Corda al cavo all\'altezza del viso, presa con i pollici verso di te.', 'Tira la corda verso il viso aprendo le mani ai lati delle orecchie, gomiti alti.', 'Stringi le scapole 1 secondo, poi torna lentamente.'],
      x: ['Gomiti bassi (diventa un rematore).', 'Usare troppo peso e inclinarsi indietro.'],
      q: 'face pull ai cavi esecuzione corretta',
    },
    'Lento avanti seduto 2 manubri': {
      m: 'Spalle, Tricipiti',
      s: ['Seduto su panca con schienale quasi verticale, manubri all\'altezza delle spalle, palmi in avanti.', 'Spingi verso l\'alto fino quasi a distendere le braccia, avvicinando i manubri.', 'Scendi lentamente fino all\'altezza delle orecchie.'],
      x: ['Inarcare la schiena.', 'Far sbattere i manubri in alto.'],
      q: 'lento avanti manubri seduto esecuzione',
    },
    'Alzate laterali al cavo': {
      m: 'Spalle',
      s: ['Di fianco al cavo basso, impugna la maniglia con la mano più lontana.', 'Gomito appena piegato: solleva il braccio lateralmente fino all\'altezza della spalla.', 'Scendi lentamente; completa un lato e cambia.'],
      x: ['Inclinarsi per aiutarsi.', 'Alzare la spalla verso l\'orecchio.'],
      q: 'alzate laterali al cavo basso esecuzione',
    },
    'Alzate posteriori alla reverse peck deck': {
      m: 'Spalle, Dorso',
      s: ['Siediti alla peck deck rivolto verso lo schienale, maniglie all\'altezza delle spalle.', 'Braccia quasi tese: aprile all\'indietro fino ad averle in linea con il corpo.', 'Torna avanti lentamente.'],
      x: ['Stringere troppo le scapole usando il trapezio.', 'Slancio.'],
      q: 'reverse peck deck deltoidi posteriori esecuzione',
    },
    'Curl con bilanciere': {
      m: 'Bicipiti',
      s: ['In piedi, bilanciere (dritto o EZ) con presa supina alla larghezza delle spalle.', 'Gomiti fermi ai fianchi: porta il bilanciere verso le spalle.', 'Stringi in alto, poi scendi lentamente fino a braccia quasi distese.'],
      x: ['Dondolare con la schiena.', 'Portare i gomiti avanti.'],
      q: 'curl con bilanciere esecuzione corretta',
    },
    'Curl a martello 2 manubri': {
      m: 'Bicipiti',
      s: ['In piedi, manubri ai lati con i palmi rivolti verso il corpo (presa neutra).', 'Gomiti fermi: solleva i manubri mantenendo la presa neutra.', 'Scendi lentamente; puoi alternare le braccia.'],
      x: ['Slancio con il busto.'],
      q: 'curl a martello manubri esecuzione',
    },
    'Curl alla panca Scott': {
      m: 'Bicipiti',
      s: ['Regola il sedile perché le ascelle siano appoggiate al bordo del cuscino.', 'Braccia appoggiate, presa supina su bilanciere EZ o maniglie della macchina.', 'Fletti i gomiti fino in alto, poi scendi lentamente fino quasi a distendere le braccia.'],
      x: ['Staccare i gomiti dal cuscino.', 'Lasciar cadere il peso in basso.'],
      q: 'curl panca scott esecuzione',
    },
    'Push down al cavo alto': {
      m: 'Tricipiti',
      s: ['Davanti al cavo alto con barra o corda, gomiti stretti ai fianchi.', 'Spingi verso il basso fino a distendere le braccia, muovendo solo gli avambracci.', 'Torna su lentamente fino a gomiti a circa 90°.'],
      x: ['Gomiti che si allontanano dal corpo.', 'Spingere con il peso del corpo.'],
      q: 'push down tricipiti al cavo alto esecuzione',
    },
    'Estensioni sopra la testa 1 manubrio': {
      m: 'Tricipiti',
      s: ['Seduto con schienale, un manubrio tenuto con due mani sopra la testa.', 'Gomiti stretti e rivolti in avanti: scendi con il manubrio dietro la testa.', 'Distendi le braccia tornando in alto.'],
      x: ['Aprire i gomiti.', 'Inarcare la schiena.'],
      q: 'estensioni tricipiti manubrio sopra la testa esecuzione',
    },
    'Kickback con manubrio': {
      m: 'Tricipiti',
      s: ['Un ginocchio e una mano su una panca, schiena piatta; nell\'altra mano un manubrio, braccio parallelo al pavimento e gomito vicino al fianco.', 'Distendi il braccio all\'indietro muovendo solo l\'avambraccio.', 'Stringi 1 secondo e torna lentamente; poi cambia braccio.'],
      x: ['Muovere la spalla su e giù.', 'Far oscillare il manubrio.'],
      q: 'kickback tricipiti manubrio esecuzione',
    },
    'Squat con bilanciere': {
      m: 'Quadricipiti, Glutei',
      s: ['Bilanciere sui trapezi, piedi alla larghezza delle spalle con le punte un po\' in fuori.', 'Busto teso, addominali contratti: scendi spingendo il bacino indietro e piegando le ginocchia.', 'Scendi almeno fino a cosce parallele, ginocchia nella direzione delle punte.', 'Risali spingendo con tutto il piede.'],
      x: ['Curvare la schiena in basso.', 'Talloni che si staccano.', 'Ginocchia verso l\'interno.'],
      q: 'squat con bilanciere esecuzione corretta',
    },
    'Goblet squat': {
      m: 'Quadricipiti, Glutei',
      s: ['Tieni un manubrio o un kettlebell verticale davanti al petto, piedi poco più larghi delle spalle.', 'Scendi tra le ginocchia mantenendo il busto dritto e i gomiti all\'interno delle ginocchia.', 'Risali spingendo con i talloni.'],
      x: ['Busto che cade in avanti.', 'Ginocchia verso l\'interno.'],
      q: 'goblet squat esecuzione',
    },
    'Affondi camminati 2 manubri': {
      m: 'Quadricipiti, Glutei',
      s: ['Un manubrio per mano, busto dritto.', 'Fai un passo lungo in avanti e scendi finché il ginocchio dietro sfiora il pavimento.', 'Spingi con il piede davanti e porta avanti l\'altra gamba nel passo successivo.'],
      x: ['Passo troppo corto (ginocchio molto avanti).', 'Ginocchio che cede verso l\'interno.'],
      q: 'affondi camminati manubri esecuzione',
    },
    'Step up su panca 2 manubri': {
      m: 'Quadricipiti, Glutei',
      s: ['Un manubrio per mano, davanti a una panca o un box all\'altezza del ginocchio.', 'Appoggia un piede intero sulla panca e sali spingendo con quella gamba, senza darti la spinta con l\'altra.', 'Scendi controllando; completa le ripetizioni e cambia gamba.'],
      x: ['Spingersi con la gamba a terra.'],
      q: 'step up manubri panca esecuzione',
    },
    'Stacco rumeno 2 manubri': {
      m: 'Femorali, Glutei, Lombari',
      s: ['In piedi, manubri davanti alle cosce, ginocchia leggermente piegate.', 'Spingi il bacino indietro scendendo con i manubri lungo le gambe, schiena sempre dritta.', 'Scendi finché senti tirare i femorali (circa metà tibia).', 'Risali spingendo il bacino in avanti e stringendo i glutei.'],
      x: ['Curvare la schiena.', 'Piegare troppo le ginocchia (diventa uno squat).'],
      q: 'stacco rumeno manubri esecuzione corretta',
    },
    'Hip thrust': {
      m: 'Glutei, Femorali',
      s: ['Parte alta della schiena appoggiata a una panca, bilanciere (con protezione) o disco sulle anche, piedi a terra.', 'Spingi con i talloni sollevando il bacino fino ad avere il busto in linea con le cosce.', 'Stringi i glutei 1 secondo in alto, mento verso il petto, poi scendi.'],
      x: ['Inarcare la schiena in alto invece di stringere i glutei.', 'Piedi troppo lontani o troppo vicini.'],
      q: 'hip thrust bilanciere esecuzione corretta',
    },
    'Abductor machine': {
      m: 'Glutei',
      s: ['Seduto, schiena appoggiata, cuscinetti all\'esterno delle ginocchia.', 'Apri le gambe il più possibile e tieni 1 secondo.', 'Richiudi lentamente senza far toccare il pacco pesi.'],
      x: ['Slancio o movimento troppo veloce.'],
      q: 'abductor machine esecuzione',
    },
    'Calf in piedi alla macchina': {
      m: 'Polpacci',
      s: ['Spalle sotto i cuscinetti, avampiedi sul bordo della pedana, talloni fuori.', 'Gambe tese ma ginocchia non bloccate: scendi con i talloni fino al massimo allungamento.', 'Sali sulle punte il più possibile e tieni 1 secondo.'],
      x: ['Rimbalzare.', 'Piegare le ginocchia per aiutarsi.'],
      q: 'calf in piedi macchina esecuzione',
    },
    'Crunch inverso': {
      m: 'Addome',
      s: ['Sdraiato a pancia in su, mani lungo i fianchi, ginocchia piegate a 90° e gambe sollevate.', 'Arrotola il bacino portando le ginocchia verso il petto e staccando i glutei da terra.', 'Torna giù lentamente senza appoggiare i piedi.'],
      x: ['Dare lo slancio con le gambe.'],
      q: 'crunch inverso esecuzione',
    },
    'Dead bug': {
      m: 'Addome',
      s: ['Sdraiato a pancia in su, braccia verso il soffitto, anche e ginocchia piegate a 90°.', 'Zona lombare premuta a terra: allunga un braccio dietro la testa e la gamba opposta in avanti.', 'Torna al centro e alterna i lati, lentamente.'],
      x: ['Staccare la zona lombare da terra.'],
      q: 'dead bug esercizio addominali esecuzione',
    },
    'Ginocchia al petto alle parallele': {
      m: 'Addome',
      s: ['Avambracci sui cuscinetti della stazione (captain\'s chair), schiena appoggiata.', 'Porta le ginocchia verso il petto arrotolando il bacino.', 'Scendi lentamente senza dondolare.'],
      x: ['Slanciare le gambe.', 'Inarcare la schiena in basso.'],
      q: 'ginocchia al petto parallele captain chair esecuzione',
    },
    'Plank laterale': {
      m: 'Addome',
      s: ['Su un fianco, gomito sotto la spalla, gambe distese una sopra l\'altra.', 'Solleva il bacino fino ad avere il corpo in linea.', 'Tieni la posizione, poi cambia lato.'],
      x: ['Bacino che scende o che va indietro.'],
      q: 'plank laterale esecuzione corretta',
    },
    'Bird dog': {
      m: 'Lombari, Addome',
      s: ['A quattro zampe, mani sotto le spalle e ginocchia sotto le anche, schiena neutra.', 'Allunga un braccio in avanti e la gamba opposta indietro fino ad averli in linea con il busto.', 'Tieni 2 secondi senza ruotare il bacino, torna e alterna.'],
      x: ['Inarcare la schiena o ruotare il bacino.'],
      q: 'bird dog esercizio esecuzione',
    },
    'Cyclette': {
      m: 'Cardio',
      s: ['Regola il sellino: con il pedale in basso il ginocchio resta appena piegato.', 'Pedala a ritmo costante con resistenza moderata, busto rilassato.'],
      x: ['Sellino troppo basso (stress per le ginocchia).'],
      q: 'come regolare la cyclette',
    },
    'Ellittica': {
      m: 'Cardio',
      s: ['Piedi ben appoggiati sulle pedane, busto dritto.', 'Spingi e tira le maniglie accompagnando il movimento delle gambe, a ritmo costante.'],
      x: ['Appoggiarsi tutto sulle maniglie.'],
      q: 'ellittica come si usa',
    },
    'Vogatore': {
      m: 'Cardio, Dorso',
      s: ['Piedi bloccati, parti con ginocchia piegate e braccia distese.', 'Spingi prima con le gambe, poi inclina leggermente il busto indietro e tira la maniglia verso lo sterno.', 'Torna in ordine inverso: braccia, busto, gambe.'],
      x: ['Tirare con le braccia prima di spingere con le gambe.', 'Curvare la schiena.'],
      q: 'vogatore tecnica corretta',
    },
  };

  const GROUPS = ['Petto', 'Dorso', 'Spalle', 'Bicipiti', 'Tricipiti', 'Quadricipiti', 'Femorali', 'Glutei', 'Polpacci', 'Addome', 'Lombari', 'Cardio'];
  const WORDS = [[/pettoral|petto/, 'Petto'], [/dorsal|dorso|schiena/, 'Dorso'], [/spall|deltoid/, 'Spalle'], [/bicipit/, 'Bicipiti'], [/tricipit/, 'Tricipiti'],
    [/quadricipit/, 'Quadricipiti'], [/femoral/, 'Femorali'], [/glute/, 'Glutei'], [/polpacc/, 'Polpacci'], [/addom|core/, 'Addome'], [/lombar/, 'Lombari'], [/cardio/, 'Cardio']];


  // Tipo di movimento: a parità di muscoli, le alternative con lo stesso movimento vengono prima
  const PATTERNS = {
    row: ['Rematore alla dorsy-bench a carico libero', 'Rematore tripod', 'Pulley basso triangolo', 'Rematore con bilanciere'],
    vpull: ['Trazioni alla high-pull a carico libero', 'Lat machine triangolo', 'Lat machine avanti', 'Pull down machine', 'Trazioni alla sbarra (anche assistite)', 'Lat machine presa inversa', 'Pullover al cavo alto'],
    hpress: ['Distensioni panca inclinata 2 manubri', 'Distensioni alla chest-press a carico libero', 'Panca piana bilanciere', 'Distensioni panca piana 2 manubri', 'Chest press machine', 'Piegamenti sulle braccia', 'Dip alle parallele'],
    fly: ['Croci in piedi ai cavi bassi', 'Peck deck machine', 'Croci panca piana 2 manubri', 'Croci ai cavi alti'],
    vpress: ['Distensioni alla shoulder press a carico libero', 'Shoulder press', 'Lento avanti seduto 2 manubri'],
    lateral: ['Alzate laterali in piedi', 'Alzate laterali alla deltoid machine', 'Alzate laterali al cavo'],
    rear: ['Face pull', 'Alzate posteriori alla reverse peck deck'],
    squat: ['Belt squat', 'Hack squat', 'Squat bulgaro panca 2 manubri', 'Leg press orizzontale', 'Pressa 45°', 'Squat con bilanciere', 'Goblet squat', 'Affondi camminati 2 manubri', 'Step up su panca 2 manubri'],
    legext: ['Leg extension', 'Leg extension monopodalica'],
    legcurl: ['Leg curl', 'Leg curl seduto'],
    hinge: ['Hyperextension', 'Stacco rumeno 2 manubri', 'Hip thrust'],
  };
  const byKey = {};
  const ALL = Object.entries(G).map(([name, g]) => {
    g.name = name; g.muscles = g.m ? g.m.split(',').map((x) => x.trim()) : [];
    byKey[U.normName(name)] = g; return g;
  });
  Object.entries(PATTERNS).forEach(([pt, list]) => list.forEach((n) => { if (!G[n]) throw new Error('Guide: ' + n); G[n].p = pt; }));

  function get(name) { return byKey[U.normName(name)] || null; }
  // muscoli di un esercizio: dalla libreria, altrimenti dalle note della scheda ("Quadricipiti, glutei")
  function muscles(name, notes) {
    const g = get(name);
    if (g && g.muscles.length) return g.muscles;
    const t = U.normName(`${notes || ''} ${name || ''}`);
    const out = [];
    WORDS.forEach(([re, m]) => { const i = t.search(re); if (i >= 0) out.push([i, m]); });
    return out.sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  }
  // esercizi per gli stessi muscoli: prima quelli con lo stesso muscolo principale
  function alternatives(name, notes, limit = 6) {
    const ms = muscles(name, notes);
    const self = U.normName(name);
    const pat = (get(name) || {}).p;
    if (!ms.length && !pat) return [];
    return ALL.filter((g) => U.normName(g.name) !== self && g.muscles.length && ((pat && g.p === pat) || ms.includes(g.muscles[0])))
      .map((g) => {
        const shared = g.muscles.filter((m) => ms.includes(m)).length;
        return { g, score: (pat && g.p === pat ? 20 : 0) + (g.muscles[0] === ms[0] ? 10 : 0) + shared - (g.muscles.length - shared) * 0.5 };
      })
      .sort((a, b) => b.score - a.score || a.g.name.localeCompare(b.g.name, 'it'))
      .slice(0, limit).map((x) => x.g.name);
  }
  function byGroup(group) {
    return ALL.filter((g) => g.muscles[0] === group).map((g) => g.name).sort((a, b) => a.localeCompare(b, 'it'));
  }
  function names() { return ALL.map((g) => g.name).sort((a, b) => a.localeCompare(b, 'it')); }

  /* Foto incluse nell'app (inizio e fine del movimento) per gli esercizi della libreria.
     Fonte: free-exercise-db (github.com/yuhonas/free-exercise-db), dominio pubblico (Unlicense). */
  const FOTO = {
    'Panca piana bilanciere': 'panca-piana-bilanciere', 'Distensioni panca piana 2 manubri': 'distensioni-panca-piana-manubri',
    'Chest press machine': 'chest-press-machine', 'Croci panca piana 2 manubri': 'croci-panca-piana-manubri',
    'Croci ai cavi alti': 'croci-cavi-alti', 'Piegamenti sulle braccia': 'piegamenti', 'Dip alle parallele': 'dip-parallele',
    'Trazioni alla sbarra (anche assistite)': 'trazioni-sbarra', 'Lat machine presa inversa': 'lat-machine-presa-inversa',
    'Rematore con bilanciere': 'rematore-bilanciere', 'Pullover al cavo alto': 'pullover-cavo-alto', 'Face pull': 'face-pull',
    'Lento avanti seduto 2 manubri': 'lento-avanti-manubri', 'Alzate laterali al cavo': 'alzate-laterali-cavo',
    'Alzate posteriori alla reverse peck deck': 'alzate-posteriori-reverse-peck-deck', 'Curl con bilanciere': 'curl-bilanciere',
    'Curl a martello 2 manubri': 'curl-martello', 'Curl alla panca Scott': 'curl-panca-scott', 'Push down al cavo alto': 'push-down-cavo',
    'Estensioni sopra la testa 1 manubrio': 'estensioni-sopra-testa-manubrio', 'Kickback con manubrio': 'kickback-manubrio',
    'Squat con bilanciere': 'squat-bilanciere', 'Goblet squat': 'goblet-squat', 'Affondi camminati 2 manubri': 'affondi-manubri',
    'Step up su panca 2 manubri': 'step-up-manubri', 'Stacco rumeno 2 manubri': 'stacco-rumeno-manubri', 'Hip thrust': 'hip-thrust',
    'Abductor machine': 'abductor-machine', 'Calf in piedi alla macchina': 'calf-in-piedi-macchina', 'Crunch inverso': 'crunch-inverso',
    'Dead bug': 'dead-bug', 'Ginocchia al petto alle parallele': 'ginocchia-petto-parallele', 'Plank laterale': 'plank-laterale',
    'Cyclette': 'cyclette', 'Ellittica': 'ellittica', 'Vogatore': 'vogatore',
  };
  const fotoKey = {};
  Object.entries(FOTO).forEach(([n, f]) => { fotoKey[U.normName(n)] = f; });
  /** [inizio, fine] del movimento, oppure null */
  function photos(name) {
    const f = fotoKey[U.normName(name)];
    return f ? [0, 1].map((i) => `img/esercizi/${f}-${i}.jpg`) : null;
  }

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

  return { GROUPS, get, muscles, alternatives, byGroup, names, photos, videoURL, html };
})();
