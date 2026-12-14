# IronLog — Allenamento, Progressi & Nutrizione

App Android (PWA installabile) per gestire schede di allenamento, workout live con timer di recupero,
progressi corporei e di forza, e un piano alimentare settimanale personalizzato con sostituzioni equivalenti.
**Tutto offline, tutti i dati in locale, multi-profilo.**

## Stack scelto e perché

**PWA (HTML + CSS + JavaScript puro) + IndexedDB + Service Worker**, senza framework né build.

- **Zero toolchain**: su questo PC non ci sono Node.js né Android SDK. Una PWA non richiede compilazione:
  i file in `app/` *sono* l'app. Nessuna dipendenza da aggiornare o che si rompe.
- **Si installa su Android come app vera**: Chrome per Android crea un *WebAPK* (icona, schermo intero,
  nessuna barra del browser, presente nell'elenco app). Volendo, PWABuilder la trasforma in un file `.apk`/`.aab` firmato.
- **Offline**: il Service Worker mette in cache l'intera app al primo avvio.
- **Persistenza locale**: IndexedDB (con copia di sicurezza in localStorage) + richiesta di storage persistente.
- Alternative valutate: React Native/Expo e Flutter danno un APK nativo ma richiedono Node/Android SDK/Gradle,
  build da decine di minuti e manutenzione delle dipendenze — eccessivo per un'app personale offline.

## Struttura

```
app/
  index.html              shell dell'app
  manifest.webmanifest    metadati di installazione (nome, icone, colori)
  sw.js                   service worker (offline)
  css/app.css             tema scuro
  icons/                  icone (svg + png 192/512 + maskable)
  js/util.js              utility (DOM, formattazione, sheet, toast, file)
  js/store.js             persistenza, profili, backup/ripristino JSON
  js/calc.js              BMI, BMR (Mifflin-St Jeor), TDEE, macro, 1RM (Epley), parser schede
  js/foods.js             database alimenti (valori /100 g) e gruppi di equivalenza
  js/nutrition.js         generatore piano, bilanciamento, sostituzioni, lista spesa
  js/charts.js            grafici SVG
  js/views/*.js           schermate: home, allenamento, nutrizione, progressi, profilo
  js/app.js               router, cambio profilo, impostazioni/backup
schede/                   le tue schede in formato JSON (pubblicate insieme all'app)
esempi/scheda-esempio.json
.github/workflows/pages.yml   pubblicazione automatica su GitHub Pages
```

Gli screenshot originali (`Foto scheda/`) restano solo su Google Drive: sono esclusi dal repository con `.gitignore`.

## Provarla sul PC

```powershell
python -m http.server 8765 --directory app
```

Poi apri http://localhost:8765 (meglio con gli strumenti sviluppatore in modalità smartphone).

## Installarla sul telefono Android

L'app è pubblicata con **GitHub Pages** (HTTPS) dal repository https://github.com/raffanav2-del/ironlog.

Due modi, equivalenti (stessi dati, stessa app):

- **APK**: scarica `IronLog.apk` dall'ultima [Release](https://github.com/raffanav2-del/ironlog/releases/latest)
  (o da `APK/IronLog.apk` su Google Drive), aprilo sul telefono e consenti "Installa app sconosciute".
- **Da Chrome**: apri **https://raffanav2-del.github.io/ironlog/** → menu ⋮ → **Installa app**.

Da quel momento IronLog si apre come un'app e funziona **anche senza connessione**.

L'APK è una *Trusted Web Activity* (cartella `android/`): un guscio Android che apre il sito pubblicato dentro Chrome,
a schermo intero. Per questo le modifiche all'app arrivano da sole e l'APK va reinstallato solo quando cambia il guscio.

> I dati restano sul dispositivo: l'hosting serve solo a scaricare i file dell'app. Nulla viene inviato al server.

## Aggiornamenti e versioni

- **Ogni modifica**: `git commit` e `git push` su `main`. La GitHub Action `pages.yml` ripubblica il sito e cambia da sola
  `VERSION` in `sw.js`, così il telefono scarica la nuova versione alla successiva apertura (visibile alla riapertura dopo).
- **Versione numerata** (come l'app Finanza): dopo il commit, dalla cartella del progetto

  ```powershell
  powershell -ExecutionPolicy Bypass -File .\rilascia.ps1 -Versione 1.1 -Novita "Cosa cambia in questa versione"
  ```

  Lo script crea il tag `v1.1` e lo invia a GitHub. La GitHub Action `android.yml` compila e firma l'APK, crea la Release
  **IronLog 1.1** con `IronLog.apk` e le novità, ripubblica il sito; infine lo script copia l'APK in `APK/IronLog.apk` su Drive.
- Il numero di versione dell'APK viene dal tag (`versionCode` = major×10000 + minor×100 + patch).
  Nell'app: **⚙️ → Novità e versioni** mostra la versione in uso, le note di ogni Release e il link all'APK.
- La chiave di firma è in `firma-android/` (solo su Drive, esclusa dal repository) e nei segreti GitHub
  `ANDROID_KEYSTORE_B64` / `ANDROID_KEYSTORE_PASSWORD`. **Non perderla**: senza, il telefono non accetta gli aggiornamenti dell'APK.

## Le 4 aree

### A. Profilo & parametri biometrici
- Sesso, età, altezza, peso, circonferenze (vita, fianchi, petto, braccio, coscia, collo), attività, obiettivo, dieta, allergie, cibi sgraditi.
- Calcoli automatici: **BMI**, **BMR Mifflin-St Jeor**, **TDEE** (BMR × fattore attività), kcal obiettivo, **macro** in g e kcal.
  - Dimagrimento −20%, Ricomposizione −10%, Mantenimento 0, Ipertrofia +10%, Forza +5%.
  - Proteine 1,8–2,2 g/kg, grassi 0,8–1 g/kg (vincolati tra 20% e 35% delle kcal), il resto carboidrati.
  - Con BMI > 30 i g/kg usano il peso a BMI 25 (evita proteine sovrastimate). Le kcal non scendono mai sotto il BMR.
  - % grasso stimata (formula U.S. Navy) se inserisci collo e vita (+ fianchi per le donne).
- Grafici nel tempo di peso, circonferenze, BMI, % grasso.

### B. Allenamento
- **Importa da JSON** (incolla o carica file), creazione e modifica manuale (serie, ripetizioni, recupero, carico, tempo, RPE/RIR, superserie, note).
- **Workout live**: timer di recupero automatico alla spunta della serie (suono + vibrazione + notifica opzionale),
  schermo sempre acceso, *“Ultima volta: 3×10 @ 50 kg”*, colonna “Prec.” per ogni serie, compilazione automatica dei valori precedenti,
  gestione superserie (niente recupero tra esercizi dello stesso gruppo), aggiunta/rimozione serie ed esercizi.
- Riepilogo a fine sessione con **record personali**; storico per esercizio con **1RM stimato** (Epley), carico max, volume, tabella percentuali.

### C. Nutrizione
- Piano di 7 giorni con 3, 4 o 5 pasti e **grammature esatte**, calcolate con un risolutore ai minimi quadrati sui macro
  di ogni pasto, poi bilanciate sulla giornata (scarto tipico < 3% su kcal e macro).
- Rispetta dieta (onnivora, pescetariana, vegetariana, vegana), allergeni e cibi sgraditi; ruota gli alimenti per varietà.
- **Sostituisci alimento**: propone equivalenti dello stesso gruppo (pollo → tonno/tacchino/albumi, riso → pasta/quinoa/patate…)
  ricalcolando i grammi a parità di macro principale e **compensando** grassi/carboidrati con gli altri alimenti del pasto
  (es. pollo → salmone riduce l'olio). Mostra prima/dopo e può applicare la sostituzione a tutta la settimana.
- **Lista della spesa** automatica (settimana intera o da oggi), con spunte e condivisione.
- Alimenti personalizzati.

### D. Design
Tema scuro, mobile-first, navigazione a schede in basso, cambio profilo rapido dall'intestazione, bottom sheet per le azioni.

## Importare le schede dagli screenshot

1. Nell'app: **Allenamento → Come importare dagli screenshot → Copia prompt**.
2. Invia a Claude gli screenshot della scheda insieme al prompt (oppure mandali in questa chat e te li converto io).
3. Copia il JSON ricevuto → **Importa da JSON** → controlla l'anteprima → **Importa**.

**Schede nel repository**: i file `.json` nella cartella `schede/` vengono pubblicati con l'app. Sul telefono:
**Allenamento → Importa da JSON → 📚 Schede salvate** carica direttamente l'ultima versione da GitHub.
`schede/schede-palestra.json` contiene la *Seconda scheda* (attuale) e la *Prima scheda*, trascritte dagli screenshot.

Formato (vedi `esempi/scheda-esempio.json`):

```json
{
  "type": "ironlog.workout", "version": 1,
  "name": "Scheda Ipertrofia A/B",
  "days": [
    { "name": "Giorno A - Petto", "exercises": [
      { "name": "Panca piana", "sets": 4, "reps": "8-10", "rest": 90, "weight": 60, "superset": "", "notes": "" }
    ]}
  ]
}
```

L'import è tollerante: accetta anche chiavi in italiano (`nome`, `serie`, `ripetizioni`, `recupero`, `peso`, `note`),
recuperi come `"1'30\""`, `"90s"`, `"2 min"`, uno schema `"4x10"`, un array di schede o un singolo giorno.

## Foto degli esercizi

Toccando un esercizio (nel workout live, nell'anteprima di un giorno o nello storico) si apre la sua illustrazione.

- Le illustrazioni sono ritagliate dagli screenshot dell'app della palestra con `strumenti/ritaglia_foto.py`
  e salvate nel pacchetto **`Foto scheda/foto-esercizi-ironlog.json`**, che resta solo su Drive.
  Sono disegni di terzi, quindi **non** vanno nel repository pubblico.
- Sul telefono: **⚙️ → Foto esercizi → Importa pacchetto foto** e scegli il file da Drive. Le foto restano sul telefono
  (in IndexedDB, separate dai dati) e non sono incluse nel backup.
- Nuova scheda? Metti gli screenshot in `Foto scheda/<Nome scheda>/<N> Giorno/`, aggiungi la scheda a `schede/` e rigenera il pacchetto:

  ```powershell
  python strumenti\ritaglia_foto.py "Foto scheda" schede\schede-palestra.json "Foto scheda\foto-esercizi-ironlog.json" anteprime-foto
  ```

  Serve Pillow (`pip install pillow`). Gli esercizi sono abbinati per nome, nell'ordine degli screenshot.

## Backup

Icona ⚙️ in alto a destra → **Esporta backup completo** (tutti i profili) o del solo profilo attivo; **Importa backup**
per ripristinare (sostituendo tutto) o aggiungere profili. La Home ricorda di fare un backup se l'ultimo ha più di 2 settimane.
Salva i backup su Google Drive per non perdere lo storico se cambi telefono.

## Note

I valori nutrizionali sono indicativi (tabelle CREA/USDA) e i calcoli sono stime: non sostituiscono il parere di un medico o di un nutrizionista.
