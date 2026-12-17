/* IronLog — definizioni delle animazioni degli esercizi (motore in anim.js).
   Per ogni esercizio: telecamera (yaw/pitch), punto fermo (anchor/at), pose chiave, vincoli di mani e piedi,
   attrezzi (gear) e sequenza delle fasi [posa di arrivo, secondi, testo, 'lin' = velocità costante].
   Unità: circa 1 cm; persona alta ~170, pavimento a y = 0, x = avanti, z = sinistra. */
(() => {
  const { add, sub, mul, mix, cross, dirv, COL } = Anim.lib;
  const P3 = (j, key, dx = 0, dy = 0, dz = 0) => add(j[key], [dx, dy, dz]);
  const LR = (fn) => ({ L: fn(1), R: fn(-1) });

  /* posture di base */
  const ST = (o) => ({ torso: 0, hd: 0, th: [178, 5], sh: [182, 5], ft: [90, 12], ua: [180, 8], fa: [180, 6], ...o });
  const SIT = (o) => ({ torso: 0, hd: 0, th: [90, 10], sh: [180, 3], ft: [90, 10], ua: [175, 14], fa: [120, 6], ...o });
  const SUP = (o) => ({ torso: 270, hd: 0, th: [100, 15], sh: [190, 3], ft: [90, 12], ...o });

  /* attrezzi ricorrenti */
  const flatBench = (G, x0 = -64, x1 = 28, top = 42) => {
    G.box(x0, x1, top - 6, top, -12, 12, 0);
    G.line([x0 + 12, 0, 0], [x0 + 12, top - 6, 0], 5, COL.gear, 0); G.line([x1 - 10, 0, 0], [x1 - 10, top - 6, 0], 5, COL.gear, 0);
  };
  const seat = (G, top = 37, x0 = -22, x1 = 14) => {
    G.box(x0, x1, top - 5, top, -15, 15, 0); G.line([(x0 + x1) / 2, 0, 0], [(x0 + x1) / 2, top - 5, 0], 6, COL.gear, 0);
  };
  const backUp = (G, x = -12, y0 = 40, y1 = 135) => G.slab([x, y0, 0], [x - 2, y1, 0], 14, [-1, 0, 0], 5, 0);
  const behind = (G, j, from = 0, to = 1.25) => { // schienale dietro al busto, inclinato come il busto
    const b = mul(j.v.face, -9);
    G.slab(add(mix(j.P, j.S, from), b), add(mix(j.P, j.S, to), b), 14, mul(j.v.face, -1), 5, 0);
  };
  const column = (G, x, z = 0, h = 190) => G.line([x, 0, z], [x, h, z], 6, COL.gearDark, 0);
  const handle = (G, p, d = [0, 1, 0]) => G.line(add(p, mul(d, -6)), add(p, mul(d, 6)), 4, COL.gear);

  /* ---------- lat machine e simili ---------- */
  const latGear = (G, j) => {
    G.box(-58, -46, 0, 72, -10, 10, 0);
    G.line([-46, 0, 0], [-46, 186, 0], 6, COL.gearDark, 0); G.line([-46, 186, 0], [-4, 186, 0], 6, COL.gearDark, 0);
    G.line([-46, 20, 0], [37, 20, 0], 5, COL.gearDark, 0); G.line([37, 20, 0], [37, 50, 0], 5, COL.gearDark, 0);
    seat(G); G.box(32, 42, 50, 56, -24, 24);
    G.cable([-4, 179, 0], j.bar);
  };
  const lat = (grip, pole, extra = {}) => ({
    yaw: 35, pitch: 10, anchor: 'P', at: [0, 44, 0], floor: [-62, 55, 30],
    poses: {
      up: SIT({ torso: -12, hd: 12, barX: -3, barY: 140 }),
      down: SIT({ torso: -20, hd: 20, barX: -6, barY: 88 }),
    },
    hands: (j, num) => ({ c: [num('barX'), num('barY'), 0], grip, pole }),
    bar: { half: 44, plateR: 0, grip },
    gear: latGear,
    seq: [['up', 0.5, 'Braccia distese, petto alto, busto appena inclinato indietro'], ['down', 1.2, 'Tira la barra alla parte alta del petto'], ['down', 0.4, 'Gomiti in basso, stringi le scapole'], ['up', 2, 'Risali controllando fino a braccia distese']],
    ...extra,
  });

  /* ---------- presse con maniglie (chest press, shoulder press) ---------- */
  const leverHands = (G, j, pivot, plates) => ['L', 'R'].forEach((X) => {
    const s = X === 'L' ? 1 : -1, h = j['W' + X];
    handle(G, h);
    const pv = add(pivot, [0, 0, s * Math.abs(h[2])]);
    G.line(add(h, [0, 6, 0]), pv, 4, COL.gearDark);
    if (plates) G.disc(add(mix(h, pv, 0.92), [0, 0, s * 12]), 13);
  });
  const chestPress = (plates) => ({
    yaw: 35, pitch: 12, anchor: 'P', at: [0, 44, 0], floor: [-40, 70, 34],
    poses: { back: SIT({ hx: 6, hy: 84 }), front: SIT({ hx: 50, hy: 86 }) },
    hands: (j, num) => ({ ...LR((s) => [num('hx'), num('hy'), s * 24]), pole: (s) => [-0.3, -0.7, s] }),
    gear(G, j) { seat(G); backUp(G); column(G, -24, 0, 175); leverHands(G, j, [-16, 168, 0], plates); },
    seq: [['back', 0.4, 'Maniglie a metà petto, schiena appoggiata'], ['front', 1.1, 'Spingi in avanti fino quasi a distendere le braccia'], ['front', 0.3, 'Senza bloccare i gomiti'], ['back', 2, 'Torna indietro lentamente']],
  });
  const shoulderPress = (plates) => ({
    yaw: 58, pitch: 10, anchor: 'P', at: [0, 44, 0], floor: [-40, 50, 40],
    poses: { down: SIT({ hy: 102, hz: 30 }), up: SIT({ hy: 144, hz: 20 }) },
    hands: (j, num) => ({ ...LR((s) => [6, num('hy'), s * num('hz')]), pole: (s) => [0, -1, s * 0.8] }),
    gear(G, j) { seat(G); backUp(G, -12, 40, 140); column(G, -26, 0, 175); leverHands(G, j, [-34, 125, 0], plates); },
    seq: [['down', 0.4, 'Maniglie all\'altezza delle spalle, schiena appoggiata'], ['up', 1.1, 'Spingi verso l\'alto fino quasi a distendere le braccia'], ['up', 0.3, 'Senza bloccare i gomiti'], ['down', 2, 'Scendi lentamente fino alle spalle']],
  });

  /* ---------- peck deck (macchina con bracci che ruotano dall'alto) ---------- */
  const deckArms = (G, j, pivotX) => ['L', 'R'].forEach((X) => {
    const s = X === 'L' ? 1 : -1, h = j['W' + X], top = 168;
    handle(G, h);
    G.line([pivotX, top, s * 16], [h[0], top, h[2]], 5, COL.gearDark);
    G.line([h[0], top, h[2]], add(h, [0, 6, 0]), 3, COL.gear);
  });

  Anim.add({
    /* ===================== PETTO ===================== */
    'Panca piana bilanciere': {
      yaw: 62, pitch: 26, anchor: 'P', at: [15, 50, 0], floor: [-62, 55, 42],
      poses: { top: SUP({ barX: -33, barY: 101 }), bottom: SUP({ barX: -24, barY: 59 }) },
      hands: (j, num) => ({ c: [num('barX'), num('barY'), 0], grip: 27, pole: (s) => [0.35, -0.55, s] }),
      bar: { half: 58, plateR: 18, grip: 27 },
      gear(G) {
        flatBench(G);
        [-1, 1].forEach((s) => { G.line([-40, 0, s * 36], [-40, 112, s * 36], 5, COL.gearDark); G.line([-40, 100, s * 36], [-32, 100, s * 36], 4, COL.gearDark); });
      },
      seq: [['top', 0.5, 'Bilanciere sopra le spalle, braccia distese'], ['bottom', 2, 'Scendi piano verso la parte bassa del petto'], ['bottom', 0.3, 'Gomiti a circa 45° dal busto, sfiora il petto'], ['top', 1, 'Spingi verso l\'alto e un po\' verso la testa']],
    },
    'Distensioni panca piana 2 manubri': {
      yaw: 62, pitch: 26, anchor: 'P', at: [15, 50, 0], floor: [-62, 55, 42],
      poses: { top: SUP({ hx: -33, hy: 101, hz: 12 }), bottom: SUP({ hx: -27, hy: 60, hz: 30 }) },
      hands: (j, num) => ({ ...LR((s) => [num('hx'), num('hy'), s * num('hz')]), pole: (s) => [0.35, -0.55, s] }),
      db: { axis: 'z' },
      gear: (G) => flatBench(G),
      seq: [['top', 0.5, 'Manubri sopra il petto, braccia distese'], ['bottom', 2, 'Scendi lentamente ai lati del petto'], ['bottom', 0.3, 'Gomiti a circa 45° dal busto'], ['top', 1, 'Spingi verso l\'alto avvicinando i manubri']],
    },
    'Distensioni panca inclinata 2 manubri': {
      yaw: 50, pitch: 16, anchor: 'P', at: [10, 48, 0], floor: [-60, 55, 40],
      poses: { top: SUP({ torso: 305, th: [95, 15], sh: [180, 3], hx: -28, hy: 128, hz: 12 }), bottom: SUP({ torso: 305, th: [95, 15], sh: [180, 3], hx: -20, hy: 82, hz: 30 }) },
      hands: (j, num) => ({ ...LR((s) => [num('hx'), num('hy'), s * num('hz')]), pole: (s) => [0.2, -0.7, s] }),
      db: { axis: 'z' },
      gear(G, j) {
        G.slab([-4, 41, 0], [26, 41, 0], 13, [0, -1, 0], 5, 0); behind(G, j, -0.1, 1.3);
        G.line([10, 0, 0], [10, 36, 0], 6, COL.gear, 0); G.line([-30, 0, 0], [-30, 66, 0], 5, COL.gear, 0);
      },
      seq: [['top', 0.5, 'Panca a 30–45°, manubri sopra il petto'], ['bottom', 2, 'Scendi lentamente all\'altezza del petto'], ['bottom', 0.3, 'Senti l\'allungamento dei pettorali'], ['top', 1, 'Spingi verso l\'alto avvicinando i manubri']],
    },
    'Chest press machine': chestPress(false),
    'Distensioni alla chest-press a carico libero': chestPress(true),
    'Croci panca piana 2 manubri': {
      yaw: 62, pitch: 26, anchor: 'P', at: [15, 50, 0], floor: [-62, 55, 42],
      poses: { top: SUP({ ua: [0, 12], fa: [0, -6] }), open: SUP({ ua: [180, 80], fa: [0, 75] }) },
      db: { axis: 'x' },
      gear: (G) => flatBench(G),
      seq: [['top', 0.5, 'Manubri sopra il petto, palmi uno verso l\'altro'], ['open', 2, 'Apri le braccia in un arco ampio, gomiti appena piegati'], ['open', 0.3, 'Fermati all\'altezza del petto'], ['top', 1.2, 'Richiudi come in un abbraccio']],
    },
    'Croci ai cavi alti': {
      yaw: 50, pitch: 12, anchor: 'ankles', at: [0, 4, 0], floor: [-40, 50, 85],
      poses: {
        open: ST({ torso: 15, hd: -10, thL: [168, 6], shL: [182, 6], thR: [190, 6], shR: [184, 6], ua: [80, 75], fa: [60, 70] }),
        close: ST({ torso: 15, hd: -10, thL: [168, 6], shL: [182, 6], thR: [190, 6], shR: [184, 6], ua: [150, 15], fa: [120, -45] }),
      },
      gear(G, j) { [-1, 1].forEach((s) => { G.line([8, 0, s * 80], [8, 200, s * 80], 6, COL.gearDark, 0); G.cable([8, 190, s * 75], j[s > 0 ? 'WL' : 'WR']); }); },
      seq: [['open', 0.5, 'Un passo avanti, busto un po\' inclinato'], ['close', 1.2, 'Porta le mani in basso e davanti, verso l\'ombelico'], ['close', 0.4, 'Stringi il petto'], ['open', 1.8, 'Torna indietro lentamente']],
    },
    'Croci in piedi ai cavi bassi': {
      yaw: 50, pitch: 12, anchor: 'ankles', at: [0, 4, 0], floor: [-40, 50, 85],
      poses: {
        open: ST({ torso: 10, hd: -6, thL: [168, 6], shL: [182, 6], thR: [190, 6], shR: [184, 6], ua: [170, 40], fa: [170, 35] }),
        close: ST({ torso: 10, hd: -6, thL: [168, 6], shL: [182, 6], thR: [190, 6], shR: [184, 6], ua: [100, 15], fa: [80, -40] }),
      },
      gear(G, j) { [-1, 1].forEach((s) => { G.line([8, 0, s * 80], [8, 200, s * 80], 6, COL.gearDark, 0); G.cable([8, 14, s * 75], j[s > 0 ? 'WL' : 'WR']); }); },
      seq: [['open', 0.5, 'Braccia basse e aperte, gomiti appena piegati'], ['close', 1.2, 'Porta le mani in alto e al centro, davanti al petto'], ['close', 0.4, 'Stringi il petto'], ['open', 1.8, 'Torna giù lentamente']],
    },
    'Peck deck machine': {
      yaw: 55, pitch: 22, anchor: 'P', at: [0, 44, 0], floor: [-40, 45, 45],
      poses: { open: SIT({ ua: [90, 80], fa: [90, 70] }), close: SIT({ ua: [90, 20], fa: [90, -40] }) },
      gear(G, j) { seat(G); backUp(G, -12, 40, 140); column(G, -24, 0, 172); G.line([-24, 168, 0], [-4, 168, 0], 6, COL.gearDark, 0); deckArms(G, j, -4); },
      seq: [['open', 0.5, 'Braccia aperte all\'altezza del petto'], ['close', 1.2, 'Chiudi le braccia davanti al petto'], ['close', 0.4, 'Stringi i pettorali'], ['open', 1.8, 'Riapri lentamente, senza andare oltre']],
    },
    'Dip alle parallele': {
      yaw: 30, pitch: 8, anchor: 'S', at: (num) => [num('sx'), num('sy'), 0], floor: [-40, 50, 40],
      poses: {
        up: { torso: 8, hd: 0, th: [185, 3], sh: [245, 3], ft: [200, 5], sx: 0, sy: 163 },
        down: { torso: 28, hd: -5, th: [185, 3], sh: [245, 3], ft: [200, 5], sx: 6, sy: 137 },
      },
      hands: () => ({ ...LR((s) => [0, 110, s * 24]), pole: (s) => [-1, 0.1, s * 0.25] }),
      gear(G) { [-1, 1].forEach((s) => { G.line([-30, 106, s * 24], [40, 106, s * 24], 5, COL.gear); G.line([-25, 0, s * 24], [-25, 106, s * 24], 5, COL.gearDark, 0); G.line([35, 0, s * 24], [35, 106, s * 24], 5, COL.gearDark); }); },
      seq: [['up', 0.5, 'In appoggio a braccia tese'], ['down', 1.8, 'Scendi piegando i gomiti, busto un po\' in avanti'], ['down', 0.3, 'Gomiti a circa 90°'], ['up', 1.1, 'Spingi tornando su']],
    },
    'Piegamenti sulle braccia': {
      yaw: 25, pitch: 14, anchor: 'toes', at: [0, 0, 0], floor: [-20, 150, 35],
      poses: {
        up: { torso: 70, hd: 0, th: [250, 2], sh: [250, 2], ft: [165, 0] },
        down: { torso: 86, hd: 0, th: [266, 2], sh: [266, 2], ft: [165, 0] },
      },
      hands: () => ({ ...LR((s) => [120, 4, s * 26]), pole: (s) => [-0.6, 0.5, s * 0.8] }),
      seq: [['up', 0.5, 'Corpo in linea da testa a talloni'], ['down', 1.6, 'Scendi piegando i gomiti a circa 45° dal busto'], ['down', 0.3, 'Petto vicino al pavimento'], ['up', 1, 'Spingi tornando su, addominali contratti']],
    },

    /* ===================== DORSO ===================== */
    'Lat machine avanti': lat(32, (s) => [-0.25, -0.6, s]),
    'Lat machine presa inversa': lat(17, (s) => [0.45, -1, s * 0.3], {
      seq: [['up', 0.5, 'Presa supina alla larghezza delle spalle'], ['down', 1.2, 'Tira la barra al petto, gomiti in basso e vicini al corpo'], ['down', 0.4, 'Stringi i dorsali'], ['up', 2, 'Risali lentamente fino a braccia distese']],
    }),
    'Lat machine triangolo': lat(5, (s) => [0.3, -1, s * 0.5], {
      bar: undefined,
      gear(G, j) { latGear(G, j); G.line(j.WL, j.WR, 3, COL.gear); G.line(j.WL, add(j.bar, [0, 9, 0]), 3, COL.gear); G.line(j.WR, add(j.bar, [0, 9, 0]), 3, COL.gear); },
      seq: [['up', 0.5, 'Triangolo in mano, braccia distese'], ['down', 1.2, 'Tira verso la parte alta del petto, gomiti vicini al corpo'], ['down', 0.4, 'Stringi i dorsali'], ['up', 2, 'Risali lentamente']],
    }),
    'Pull down machine': {
      yaw: 35, pitch: 10, anchor: 'P', at: [0, 44, 0], floor: [-50, 55, 34],
      poses: { up: SIT({ torso: -5, hd: 5, hy: 138, hx: 6, hz: 30 }), down: SIT({ torso: -10, hd: 10, hy: 98, hx: 0, hz: 28 }) },
      hands: (j, num) => ({ ...LR((s) => [num('hx'), num('hy'), s * num('hz')]), pole: (s) => [-0.3, -0.6, s] }),
      gear(G, j) { seat(G); G.box(32, 42, 50, 56, -24, 24); column(G, -40, 0, 165); leverHands(G, j, [-40, 158, 0], false); },
      seq: [['up', 0.5, 'Maniglie in alto, braccia distese'], ['down', 1.2, 'Tira portando i gomiti in basso verso i fianchi'], ['down', 0.4, 'Stringi i dorsali'], ['up', 2, 'Risali lentamente']],
    },
    'Trazioni alla high-pull a carico libero': {
      yaw: 30, pitch: 10, anchor: 'P', at: [0, 44, 0], floor: [-50, 60, 34],
      poses: { up: SIT({ torso: -4, hd: 4, hx: 24, hy: 140, hz: 28 }), down: SIT({ torso: -10, hd: 10, hx: -4, hy: 100, hz: 24 }) },
      hands: (j, num) => ({ ...LR((s) => [num('hx'), num('hy'), s * num('hz')]), pole: (s) => [-0.7, -0.5, s] }),
      gear(G, j) { seat(G); G.box(32, 42, 50, 56, -24, 24); column(G, -34, 0, 180); leverHands(G, j, [-30, 176, 0], true); },
      seq: [['up', 0.5, 'Maniglie in alto e avanti, braccia distese'], ['down', 1.2, 'Tira i gomiti in basso e indietro, verso i fianchi'], ['down', 0.4, 'Stringi le scapole'], ['up', 2, 'Risali lentamente fino all\'allungamento']],
    },
    'Trazioni alla sbarra (anche assistite)': {
      yaw: 35, pitch: 6, anchor: 'S', at: (num) => [num('sx'), num('sy'), 0], floor: [-30, 30, 50],
      poses: {
        hang: { torso: -4, hd: 0, th: [185, 3], sh: [235, 3], ft: [200, 5], sx: 0, sy: 147 },
        top: { torso: -14, hd: 8, th: [185, 3], sh: [235, 3], ft: [200, 5], sx: -5, sy: 186 },
      },
      hands: () => ({ ...LR((s) => [0, 200, s * 30]), pole: (s) => [0.15, -1, s] }),
      gear(G) { G.line([0, 202, -48], [0, 202, 48], 4, COL.gear); [-1, 1].forEach((s) => G.line([0, 0, s * 48], [0, 205, s * 48], 5, COL.gearDark, s > 0 ? 0 : 1)); },
      seq: [['hang', 0.6, 'Appeso a braccia distese, presa larga'], ['top', 1.4, 'Tira il petto verso la sbarra, gomiti verso i fianchi'], ['top', 0.3, 'Mento sopra la sbarra'], ['hang', 2, 'Scendi lentamente fino a braccia distese']],
    },
    'Rematore con bilanciere': {
      yaw: 22, pitch: 10, anchor: 'ankles', at: [0, 4, 0], floor: [-45, 55, 40],
      poses: { down: ST({ torso: 45, hd: -35, th: [150, 6], sh: [180, 6], pull: 0 }), up: ST({ torso: 45, hd: -35, th: [150, 6], sh: [180, 6], pull: 1 }) },
      hands: (j, num) => ({ c: mix(P3(j, 'S', -3, -51), add(add(j.P, mul(j.v.t, 15)), mul(j.v.face, 12)), num('pull')), grip: 24, pole: (s) => [-1, 0.3, s * 0.35] }),
      bar: { half: 58, plateR: 20, grip: 24 },
      seq: [['down', 0.5, 'Busto a circa 45°, schiena dritta, braccia distese'], ['up', 1.1, 'Tira il bilanciere verso l\'ombelico, gomiti indietro'], ['up', 0.4, 'Stringi le scapole'], ['down', 1.8, 'Scendi controllando']],
    },
    'Rematore tripod': {
      yaw: 22, pitch: 14, anchor: 'P', at: [0, 84, 0], floor: [-60, 70, 38],
      poses: {
        down: { torso: 78, hd: -10, thL: [180, 3], shL: [270, 0], ftL: [262, 0], ft: [90, 15], pull: 0 },
        up: { torso: 78, hd: -10, thL: [180, 3], shL: [270, 0], ftL: [262, 0], ft: [90, 15], pull: 1 },
      },
      feet: () => ({ R: [-4, 4, -26] }),
      hands: (j, num) => ({
        L: [j.SL[0], 42, 18],
        R: mix(P3(j, 'SR', 2, -52, -2), add(add(add(j.P, mul(j.v.t, 16)), mul(j.v.face, 6)), [0, 0, -22]), num('pull')),
        pole: (s) => (s > 0 ? [1, 0, 0.3] : [-0.6, 0.8, -0.3]),
      }),
      db: { sides: ['R'], axis: 'x' },
      gear(G) { G.box(-48, 60, 30, 38, -2, 26, 0); G.line([-38, 0, 12], [-38, 30, 12], 5, COL.gear, 0); G.line([50, 0, 12], [50, 30, 12], 5, COL.gear, 0); },
      seq: [['down', 0.5, 'Mano e ginocchio sulla panca, schiena piatta'], ['up', 1.1, 'Tira il manubrio verso l\'anca, gomito vicino al corpo'], ['up', 0.4, 'Stringi il dorsale'], ['down', 1.8, 'Scendi lentamente allungando il braccio']],
    },
    'Pulley basso triangolo': {
      yaw: 25, pitch: 14, anchor: 'P', at: [0, 36, 0], floor: [-45, 95, 32],
      poses: { front: { torso: 12, hd: -8, ft: [20, 5], pull: 0 }, back: { torso: -3, hd: 0, ft: [20, 5], pull: 1 } },
      feet: () => ({ ...LR((s) => [66, 16, s * 11]), pole: (s) => [0.2, 1, s * 0.2] }),
      hands: (j, num) => ({ c: mix([62, 74, 0], [14, 58, 0], num('pull')), grip: 4, pole: (s) => [-1, -0.2, s * 0.5] }),
      gear(G, j) {
        G.box(-40, 22, 24, 30, -14, 14, 0); G.line([-30, 0, 0], [-30, 24, 0], 5, COL.gear, 0); G.line([12, 0, 0], [12, 24, 0], 5, COL.gear, 0);
        G.slab([71, 2, 0], [73, 42, 0], 16, [1, 0, 0], 4, 0); G.box(76, 92, 0, 52, -14, 14, 0);
        G.cable([84, 30, 0], add(j.bar, [6, 0, 0]));
        G.line(j.WL, add(j.bar, [6, 0, 0]), 3, COL.gear); G.line(j.WR, add(j.bar, [6, 0, 0]), 3, COL.gear);
      },
      seq: [['front', 0.5, 'Braccia distese, schiena dritta, petto alto'], ['back', 1.1, 'Tira il triangolo verso l\'ombelico, gomiti indietro'], ['back', 0.4, 'Stringi le scapole'], ['front', 1.8, 'Torna avanti lentamente senza curvare la schiena']],
    },
    'Pullover al cavo alto': {
      yaw: 25, pitch: 10, anchor: 'ankles', at: [0, 4, 0], floor: [-35, 90, 32],
      poses: { up: ST({ torso: 25, hd: -15, ua: [25, 8], fa: [25, 4] }), down: ST({ torso: 25, hd: -15, ua: [175, 8], fa: [170, 4] }) },
      barAtHands: true, bar: { half: 24, plateR: 0, grip: 18 },
      gear(G, j) { column(G, 82); G.cable([76, 186, 0], j.bar); },
      seq: [['up', 0.5, 'Braccia quasi tese, barra all\'altezza della testa'], ['down', 1.2, 'Porta la barra fino alle cosce con un arco'], ['down', 0.4, 'Stringi i dorsali'], ['up', 1.8, 'Risali lentamente']],
    },
    'Rematore alla dorsy-bench a carico libero': {
      yaw: 22, pitch: 12, anchor: 'ankles', at: [0, 4, 0], floor: [-45, 75, 40],
      poses: { down: ST({ torso: 45, hd: -25, th: [150, 6], sh: [180, 6], pull: 0 }), up: ST({ torso: 45, hd: -25, th: [150, 6], sh: [180, 6], pull: 1 }) },
      hands: (j, num) => ({ ...LR((s) => mix(P3(j, 'S', 6, -50, s * 22), P3(j, 'S', -14, -24, s * 24), num('pull'))), pole: (s) => [-1, 0.4, s * 0.4] }),
      gear(G, j) {
        const f = mul(j.v.face, 11), p0 = add(mix(j.P, j.S, 0.35), f), p1 = add(mix(j.P, j.S, 0.95), f);
        G.slab(p0, p1, 12, j.v.face, 12);
        G.line(add(p0, mul(j.v.face, 12)), [p0[0] + 8, 0, 0], 6, COL.gear);
        ['L', 'R'].forEach((X) => { const s = X === 'L' ? 1 : -1, h = j['W' + X]; handle(G, h, [0, 0, 1]); G.line(h, [j.S[0] + 46, 24, s * 24], 4, COL.gearDark); G.disc(add(h, [0, 0, s * 12]), 13); });
      },
      seq: [['down', 0.5, 'Petto sul cuscinetto, braccia distese'], ['up', 1.1, 'Tira i gomiti indietro vicino al corpo'], ['up', 0.4, 'Stringi le scapole'], ['down', 1.8, 'Scendi controllando']],
    },

    /* ===================== SPALLE ===================== */
    'Lento avanti seduto 2 manubri': {
      yaw: 60, pitch: 10, anchor: 'P', at: [0, 44, 0], floor: [-40, 45, 40],
      poses: { down: SIT({ hy: 102, hz: 32 }), up: SIT({ hy: 146, hz: 13 }) },
      hands: (j, num) => ({ ...LR((s) => [3, num('hy'), s * num('hz')]), pole: (s) => [0, -1, s * 0.8] }),
      db: { axis: 'z' },
      gear(G) { seat(G); backUp(G, -12, 40, 140); },
      seq: [['down', 0.4, 'Manubri all\'altezza delle orecchie, palmi in avanti'], ['up', 1.1, 'Spingi in alto avvicinando i manubri'], ['up', 0.3, 'Braccia quasi distese'], ['down', 2, 'Scendi lentamente']],
    },
    'Shoulder press': shoulderPress(false),
    'Distensioni alla shoulder press a carico libero': shoulderPress(true),
    'Alzate laterali in piedi': {
      yaw: 68, pitch: 8, anchor: 'ankles', at: [0, 4, 0], floor: [-30, 40, 45],
      poses: { down: ST({ torso: 6, ua: [180, 10], fa: [180, 14] }), up: ST({ torso: 6, ua: [90, 72], fa: [100, 70] }) },
      db: { axis: 'x' },
      seq: [['down', 0.4, 'Manubri ai lati, gomiti appena piegati'], ['up', 1.2, 'Solleva lateralmente fino all\'altezza delle spalle'], ['up', 0.3, 'Non superare le spalle'], ['down', 1.8, 'Scendi lentamente']],
    },
    'Alzate laterali al cavo': {
      yaw: 62, pitch: 10, anchor: 'ankles', at: [0, 4, 0], floor: [-30, 40, 55],
      poses: { down: ST({ uaR: [168, -28], faR: [170, -32] }), up: ST({ uaR: [95, 70], faR: [100, 70] }) },
      hands: (j) => ({ L: P3(j, 'HL', 4, 10, 8), pole: () => [-0.6, 0, 1] }),
      gear(G, j) { G.line([12, 0, 48], [12, 170, 48], 6, COL.gearDark, 0); G.cable([10, 14, 42], j.WR); handle(G, j.WR, [1, 0, 0]); },
      seq: [['down', 0.4, 'Di fianco al cavo, maniglia nella mano più lontana'], ['up', 1.2, 'Solleva il braccio lateralmente fino alla spalla'], ['up', 0.3, 'Gomito appena piegato'], ['down', 1.8, 'Scendi lentamente']],
    },
    'Alzate laterali alla deltoid machine': {
      yaw: 65, pitch: 12, anchor: 'P', at: [0, 44, 0], floor: [-40, 45, 45],
      poses: { down: SIT({ ua: [180, 12], fa: [90, 0] }), up: SIT({ ua: [90, 88], fa: [90, 0] }) },
      gear(G, j) {
        seat(G); backUp(G, -12, 40, 140);
        ['L', 'R'].forEach((X) => {
          const s = X === 'L' ? 1 : -1, d = sub(j['E' + X], j['S' + X]), o = mul(cross(d, [1, 0, 0]), (s * 7) / 29);
          G.line(add(mix(j['S' + X], j['E' + X], 0.35), o), add(j['E' + X], o), 8, COL.pad, 1, 2);
          handle(G, j['W' + X]);
        });
      },
      seq: [['down', 0.4, 'Braccia contro i cuscinetti, spalle allineate al perno'], ['up', 1.2, 'Solleva lateralmente spingendo con i gomiti'], ['up', 0.3, 'Fino all\'altezza delle spalle'], ['down', 1.8, 'Scendi lentamente']],
    },
    'Alzate posteriori alla reverse peck deck': {
      yaw: 40, pitch: 28, anchor: 'P', at: [0, 44, 0], floor: [-40, 50, 45],
      poses: { close: SIT({ torso: 5, ua: [90, -10], fa: [90, -5] }), open: SIT({ torso: 5, ua: [92, 88], fa: [94, 86] }) },
      gear(G, j) { seat(G); G.slab([14, 58, 0], [18, 102, 0], 12, [1, 0, 0], 5); column(G, 40, 0, 172); G.line([40, 168, 0], [26, 168, 0], 6, COL.gearDark); deckArms(G, j, 26); },
      seq: [['close', 0.5, 'Petto contro il cuscinetto, braccia avanti'], ['open', 1.2, 'Apri le braccia all\'indietro, quasi tese'], ['open', 0.4, 'In linea con il corpo, stringi le scapole'], ['close', 1.8, 'Torna avanti lentamente']],
    },
    'Face pull': {
      yaw: 35, pitch: 10, anchor: 'ankles', at: [0, 4, 0], floor: [-30, 95, 32],
      poses: { front: ST({ torso: -4, hx: 48, hy: 130, hz: 6 }), back: ST({ torso: -4, hx: 4, hy: 148, hz: 24 }) },
      hands: (j, num) => ({ ...LR((s) => [num('hx'), num('hy'), s * num('hz')]), pole: (s) => [-0.3, 0.6, s] }),
      gear(G, j) {
        column(G, 88); const r = add(mix(j.WL, j.WR, 0.5), [6, 0, 0]);
        G.cable([82, 140, 0], r); G.line(r, j.WL, 3, COL.gear); G.line(r, j.WR, 3, COL.gear);
      },
      seq: [['front', 0.5, 'Corda all\'altezza del viso, braccia avanti'], ['back', 1.1, 'Tira verso il viso aprendo le mani ai lati delle orecchie'], ['back', 0.4, 'Gomiti alti, stringi le scapole'], ['front', 1.8, 'Torna lentamente']],
    },

    /* ===================== BRACCIA ===================== */
    'Curl con bilanciere': {
      yaw: 30, pitch: 10, anchor: 'ankles', at: [0, 4, 0],
      poses: { down: ST({ torso: 2, hd: -2, th: [180, 4], sh: [180, 4], ua: [181, 4], fa: [176, 3] }), up: ST({ torso: 2, hd: -2, th: [180, 4], sh: [180, 4], ua: [170, 4], fa: [22, 3] }) },
      barAtHands: true, bar: { half: 30, plateR: 8, grip: 19 },
      seq: [['down', 0.4, 'Braccia distese, gomiti vicino ai fianchi'], ['up', 1.2, 'Piega i gomiti senza spostarli in avanti'], ['up', 0.3, 'Stringi in alto'], ['down', 2, 'Scendi lentamente fino a braccia distese']],
    },

    /* ===================== GAMBE ===================== */
    'Squat con bilanciere': {
      yaw: 30, pitch: 10, anchor: 'ankles', at: [0, 4, 0],
      poses: {
        up: { torso: 10, hd: -10, th: [176, 8], sh: [184, 8], ft: [90, 15] },
        down: { torso: 40, hd: -30, th: [95, 22], sh: [205, -6], ft: [90, 15] },
      },
      hands: (j) => ({ c: add(add(j.S, mul([-Math.cos(Anim.lib.rad(j.tf)), Math.sin(Anim.lib.rad(j.tf)), 0], 6)), mul(j.v.t, 2)), grip: 30, pole: (s) => [-0.5, -1, s * 0.4] }),
      bar: { half: 58, plateR: 20, grip: 30 },
      seq: [['up', 0.6, 'In piedi, bilanciere sui trapezi'], ['down', 2, 'Scendi: bacino indietro, schiena dritta, ginocchia verso le punte'], ['down', 0.3, 'Cosce almeno parallele al pavimento'], ['up', 1.2, 'Risali spingendo con tutto il piede']],
    },
  });

  /* ===================== BRACCIA ===================== */
  const neutralAxis = (j, X) => Anim.lib.norm(cross(Anim.lib.norm(sub(j['W' + X], j['E' + X])), [0, 0, 1]));
  const TRIPOD = (o) => ({ torso: 78, hd: -10, thL: [180, 3], shL: [270, 0], ftL: [262, 0], ft: [90, 15], ...o });
  const tripodBench = (G) => { G.box(-48, 60, 30, 38, -2, 26, 0); G.line([-38, 0, 12], [-38, 30, 12], 5, COL.gear, 0); G.line([50, 0, 12], [50, 30, 12], 5, COL.gear, 0); };
  const CURL_DOWN = { torso: 2, hd: -2, th: [180, 4], sh: [180, 4], ua: [181, 6], fa: [178, 6] };
  Anim.add({
    'Curl a martello 2 manubri': {
      yaw: 30, pitch: 10, anchor: 'ankles', at: [0, 4, 0],
      poses: { down: ST(CURL_DOWN), up: ST({ ...CURL_DOWN, ua: [172, 6], fa: [25, 4] }) },
      db: { axis: 'neutral' },
      seq: [['down', 0.4, 'Manubri ai lati, palmi verso il corpo'], ['up', 1.2, 'Solleva i manubri mantenendo la presa neutra'], ['up', 0.3, 'Gomiti fermi ai fianchi'], ['down', 2, 'Scendi lentamente']],
    },
    'Curl alternato in piedi 2 manubri': {
      yaw: 35, pitch: 10, anchor: 'ankles', at: [0, 4, 0],
      poses: {
        down: ST({ ...CURL_DOWN, supL: 0, supR: 0 }),
        upR: ST({ ...CURL_DOWN, uaR: [172, 6], faR: [22, 4], supL: 0, supR: 1 }),
        upL: ST({ ...CURL_DOWN, uaL: [172, 6], faL: [22, 4], supL: 1, supR: 0 }),
      },
      db: { axis: (j, X, num) => { const n = neutralAxis(j, X), k = num('sup' + X); return add(mul(n, 1 - k), [0, 0, k]); } },
      seq: [['down', 0.4, 'Manubri ai lati, palmi verso le cosce'], ['upR', 1.1, 'Solleva un manubrio ruotando il palmo verso l\'alto'], ['upR', 0.2, 'Stringi in alto'], ['down', 1.5, 'Scendi lentamente'], ['upL', 1.1, 'Ora l\'altro braccio, gomito fermo al fianco'], ['upL', 0.2, 'Stringi in alto'], ['down', 1.5, 'Scendi lentamente']],
    },
    'Curl alla panca Scott': {
      yaw: 25, pitch: 12, anchor: 'P', at: [0, 52, 0], floor: [-35, 70, 32],
      poses: { down: SIT({ torso: 14, hd: -10, ua: [135, 10], fa: [140, 4] }), up: SIT({ torso: 14, hd: -10, ua: [135, 10], fa: [22, 4] }) },
      barAtHands: true, bar: { half: 26, plateR: 7, grip: 20 },
      gear(G, j) {
        G.box(-20, 14, 40, 45, -15, 15, 0); G.line([-3, 0, 0], [-3, 40, 0], 6, COL.gear, 0);
        const e = mix(j.EL, j.ER, 0.5), s = mix(j.SL, j.SR, 0.5);
        G.slab(add(mix(s, e, 0.15), [2, -7, 0]), add(e, [6, -7, 0]), 22, [0.7, -0.7, 0], 9);
        G.line(add(e, [0, -14, 0]), [e[0], 0, 0], 6, COL.gear);
      },
      seq: [['down', 0.4, 'Ascelle sul bordo del cuscino, braccia appoggiate'], ['up', 1.2, 'Fletti i gomiti fino in alto'], ['up', 0.3, 'Stringi i bicipiti'], ['down', 2, 'Scendi lentamente fino quasi a distendere']],
    },
    'Curl in piedi al cavo basso': {
      yaw: 30, pitch: 10, anchor: 'ankles', at: [0, 4, 0], floor: [-35, 60, 30],
      poses: { down: ST(CURL_DOWN), up: ST({ ...CURL_DOWN, ua: [172, 6], fa: [24, 4] }) },
      barAtHands: true, bar: { half: 16, plateR: 0, grip: 16 },
      gear(G, j) { column(G, 50, 0, 160); G.cable([44, 12, 0], j.bar); },
      seq: [['down', 0.4, 'A un passo dal cavo, gomiti ai fianchi'], ['up', 1.2, 'Fletti i gomiti portando la barra alle spalle'], ['up', 0.3, 'Stringi in alto'], ['down', 2, 'Scendi lentamente']],
    },
    'Push down al cavo alto': {
      yaw: 30, pitch: 10, anchor: 'ankles', at: [0, 4, 0], floor: [-35, 60, 30],
      poses: { up: ST({ torso: 10, hd: -6, ua: [174, 6], fa: [82, 3] }), down: ST({ torso: 10, hd: -6, ua: [174, 6], fa: [178, 3] }) },
      barAtHands: true, bar: { half: 15, plateR: 0, grip: 15 },
      gear(G, j) { column(G, 40, 0, 205); G.cable([34, 198, 0], j.bar); },
      seq: [['up', 0.4, 'Gomiti stretti ai fianchi, avambracci a circa 90°'], ['down', 1.1, 'Spingi verso il basso muovendo solo gli avambracci'], ['down', 0.3, 'Braccia distese, stringi i tricipiti'], ['up', 1.8, 'Torna su lentamente']],
    },
    'Estensioni al cavo basso': {
      yaw: 28, pitch: 10, anchor: 'ankles', at: [0, 4, 0], floor: [-60, 40, 30],
      poses: {
        down: ST({ torso: 15, hd: -5, thL: [166, 5], shL: [182, 5], thR: [190, 5], shR: [185, 5], ua: [15, 8], fa: [210, 4] }),
        up: ST({ torso: 15, hd: -5, thL: [166, 5], shL: [182, 5], thR: [190, 5], shR: [185, 5], ua: [15, 8], fa: [12, 4] }),
      },
      gear(G, j) { column(G, -58, 0, 160); G.cable([-52, 14, 0], mix(j.WL, j.WR, 0.5)); G.line(j.WL, j.WR, 3, COL.gear); },
      seq: [['down', 0.4, 'Spalle al cavo, corda dietro la testa, gomiti alti'], ['up', 1.1, 'Distendi le braccia verso l\'alto'], ['up', 0.3, 'Muovi solo gli avambracci'], ['down', 1.8, 'Torna indietro lentamente']],
    },
    'Estensioni sopra la testa 1 manubrio': {
      yaw: 30, pitch: 10, anchor: 'P', at: [0, 44, 0], floor: [-40, 45, 32],
      poses: { down: SIT({ ua: [12, 4], fa: [215, -33] }), up: SIT({ ua: [12, 4], fa: [5, -33] }) },
      db: { sides: ['L'], at: (j) => add(mix(j.WL, j.WR, 0.5), mul(Anim.lib.norm(sub(mix(j.WL, j.WR, 0.5), mix(j.EL, j.ER, 0.5))), 4)), axis: (j) => sub(mix(j.WL, j.WR, 0.5), mix(j.EL, j.ER, 0.5)) },
      gear(G) { seat(G); backUp(G, -12, 40, 120); },
      seq: [['up', 0.4, 'Manubrio sopra la testa, tenuto con due mani'], ['down', 1.8, 'Scendi dietro la testa, gomiti stretti in avanti'], ['down', 0.3, 'Senti l\'allungamento del tricipite'], ['up', 1.1, 'Distendi le braccia tornando in alto']],
    },
    'French press panca piana 2 manubri': {
      yaw: 28, pitch: 22, anchor: 'P', at: [15, 50, 0], floor: [-62, 55, 40],
      poses: { up: SUP({ ua: [350, 6], fa: [350, 3] }), down: SUP({ ua: [350, 6], fa: [250, 3] }) },
      db: { axis: 'x' },
      gear: (G) => flatBench(G),
      seq: [['up', 0.4, 'Manubri sopra il petto, braccia quasi verticali'], ['down', 1.8, 'Piega solo i gomiti, manubri ai lati della testa'], ['down', 0.3, 'Omeri fermi'], ['up', 1.1, 'Distendi le braccia stringendo i tricipiti']],
    },
    'Kickback con manubrio': {
      yaw: 22, pitch: 14, anchor: 'P', at: [0, 84, 0], floor: [-60, 70, 38],
      poses: { bent: TRIPOD({ uaR: [262, 4], faR: [180, 2] }), ext: TRIPOD({ uaR: [262, 4], faR: [262, 2] }) },
      feet: () => ({ R: [-4, 4, -26] }),
      hands: (j) => ({ L: [j.SL[0], 42, 18], pole: () => [1, 0, 0.3] }),
      db: { sides: ['R'], axis: 'neutral' },
      gear: tripodBench,
      seq: [['bent', 0.4, 'Ginocchio e mano sulla panca, braccio parallelo al pavimento'], ['ext', 1, 'Distendi il braccio all\'indietro'], ['ext', 0.4, 'Stringi il tricipite'], ['bent', 1.6, 'Torna lentamente, il gomito resta fermo']],
    },
  });

  /* ===================== GAMBE ===================== */
  const LRX = (fn) => ({ L: fn(1, 'L'), R: fn(-1, 'R') });
  const footAt = (num) => LRX((s, X) => [num(X.toLowerCase() + 'x'), num(X.toLowerCase() + 'y') || 4, s * 10]);
  const SQ_UP = { torso: 8, hd: -8, th: [176, 9], sh: [184, 9], ft: [90, 15] };
  const SQ_DOWN = { torso: 28, hd: -20, th: [100, 24], sh: [212, -6], ft: [90, 15] };
  const machineSeat = (G, j, x1 = 38) => { seat(G, 37, -22, x1); behind(G, j, -0.1, 1.15); };
  const roller = (G, A, n, side) => G.line(add(add(A, mul(n, 7)), [0, 0, side ? side * 10 : 18]), add(add(A, mul(n, 7)), [0, 0, side ? side * 2 : -18]), 10, COL.pad);
  const backOfShin = (j, X) => { const d = Anim.lib.norm(sub(j['A' + X], j['K' + X])); return [d[1], -d[0], 0]; };
  Anim.add({
    'Goblet squat': {
      yaw: 40, pitch: 22, anchor: 'ankles', at: [0, 4, 0], floor: [-40, 45, 32],
      poses: { up: SQ_UP, down: { ...SQ_DOWN, torso: 22 } },
      hands: (j) => { const c = add(add(j.S, mul(j.v.face, 19)), mul(j.v.t, -8)); return { ...LR((s) => add(c, [0, 5, s * 5])), pole: (s) => [0, -1, s * 0.4] }; },
      db: { sides: ['L'], at: (j) => add(mix(j.WL, j.WR, 0.5), [2, -9, 0]), axis: 'y' },
      seq: [['up', 0.5, 'Manubrio verticale davanti al petto, piedi poco più larghi delle spalle'], ['down', 2, 'Scendi tra le ginocchia, busto dritto'], ['down', 0.3, 'Gomiti verso l\'interno delle ginocchia'], ['up', 1.2, 'Risali spingendo con tutto il piede']],
    },
    'Hack squat': {
      yaw: 30, pitch: 10, anchor: 'P', at: (num) => add([-8, 80, 0], mul([-0.57, 0.82, 0], -num('d'))), floor: [-60, 55, 34],
      poses: { up: { torso: -35, hd: 30, ft: [80, 12], d: 0 }, down: { torso: -35, hd: 30, ft: [80, 12], d: 30 } },
      feet: () => ({ ...LR((s) => [30, 12, s * 14]), pole: (s) => [1, 0.3, s * 0.3] }),
      hands: (j) => ({ ...LRX((s, X) => add(add(j['S' + X], mul(j.v.face, 9)), mul(j.v.t, -4))), pole: (s) => [0, -1, s * 0.5] }),
      gear(G, j) {
        G.slab([12, 4, 0], [48, 14, 0], 26, [0.25, -1, 0], 4, 0);
        const b = add([-8, 80, 0], mul(j.v.face, -17));
        G.line(add(b, mul(j.v.t, -80)), add(b, mul(j.v.t, 75)), 6, COL.gearDark, 0);
        G.line([-50, 0, 0], [40, 0, 0], 6, COL.gearDark, 0);
        behind(G, j, -0.1, 1.1);
        LRX((s, X) => G.line(add(j['S' + X], [0, 6, 0]), add(add(j['S' + X], [0, 6, 0]), mul(j.v.face, 8)), 9, COL.pad));
      },
      seq: [['up', 0.5, 'Schiena e spalle appoggiate, piedi a metà pedana'], ['down', 2, 'Scendi piegando le ginocchia nella direzione delle punte'], ['down', 0.3, 'Fino a circa 90° o poco più'], ['up', 1.2, 'Spingi con tutto il piede senza bloccare le ginocchia']],
    },
    'Belt squat': {
      yaw: 30, pitch: 10, anchor: 'ankles', at: [0, 12, 0], floor: [-45, 55, 45],
      poses: { up: { ...SQ_UP, torso: 6 }, down: { ...SQ_DOWN, torso: 24 } },
      hands: () => ({ ...LR((s) => [30, 108, s * 26]), pole: (s) => [-0.3, -1, s * 0.6] }),
      gear(G) {
        G.box(-38, 38, 0, 8, -40, 40, 0);
        LR((s) => { G.line([40, 8, s * 30], [40, 104, s * 30], 5, COL.gearDark, 0); G.line([40, 104, s * 30], [28, 106, s * 26], 5, COL.gear); });
      },
      front(G, j) { G.line(add(j.HL, [0, 2, 3]), add(j.HR, [0, 2, -3]), 6, COL.gearDark); G.line(add(j.P, mul(j.v.face, 6)), [6, 8, 0], 2, COL.gear); },
      seq: [['up', 0.5, 'Cintura agganciata in vita, mani sulle maniglie'], ['down', 2, 'Scendi piegando anche e ginocchia, busto dritto'], ['down', 0.3, 'Cosce parallele al pavimento'], ['up', 1.2, 'Risali spingendo con tutto il piede']],
    },
    'Leg press orizzontale': {
      yaw: 35, pitch: 18, anchor: 'P', at: [0, 40, 0], floor: [-50, 100, 34],
      poses: { in: { torso: -25, hd: 20, ft: [8, 12], ax: 52 }, out: { torso: -25, hd: 20, ft: [8, 12], ax: 77 } },
      feet: (j, num) => ({ ...LR((s) => [num('ax'), 64, s * 14]), pole: (s) => [0.2, 1, s * 0.35] }),
      hands: () => ({ ...LR((s) => [4, 36, s * 28]), pole: (s) => [-1, 0, s * 0.3] }),
      gear(G, j) {
        G.slab([-14, 33, 0], [20, 33, 0], 16, [0, -1, 0], 5, 0); behind(G, j, -0.05, 1.2);
        G.line([0, 0, 0], [0, 28, 0], 6, COL.gear, 0); G.line([-40, 4, 0], [100, 4, 0], 6, COL.gearDark, 0);
        const x = mix(j.TL, j.TR, 0.5)[0] + 2;
        G.slab([x, 38, 0], [x, 100, 0], 26, [1, 0, 0], 5, 0); G.line([x + 5, 60, 0], [x + 20, 4, 0], 5, COL.gearDark, 0);
        LR((s) => G.line([4, 36, s * 28], [4, 28, s * 28], 4, COL.gear));
      },
      seq: [['in', 0.5, 'Schiena e bacino appoggiati, piedi a metà pedana'], ['out', 1.1, 'Spingi fino quasi a distendere le gambe'], ['out', 0.3, 'Senza bloccare le ginocchia'], ['in', 2, 'Torna indietro lentamente fino a circa 90°']],
    },
    'Pressa 45°': {
      yaw: 35, pitch: 14, anchor: 'P', at: [0, 30, 0], floor: [-60, 110, 34],
      poses: { up: { torso: -55, hd: 40, ft: [315, 12], d: 30 }, down: { torso: -55, hd: 40, ft: [315, 12], d: 0 } },
      feet: (j, num) => ({ ...LR((s) => [32 + 0.707 * num('d'), 66 + 0.707 * num('d'), s * 14]), pole: (s) => [-0.5, 1, s * 0.4] }),
      hands: () => ({ ...LR((s) => [6, 26, s * 28]), pole: (s) => [-1, 0, s * 0.3] }),
      gear(G, j) {
        G.slab([-12, 22, 0], [22, 26, 0], 17, [0, -1, 0], 5, 0); behind(G, j, -0.05, 1.2);
        G.line([0, 0, 0], [0, 20, 0], 6, COL.gear, 0);
        G.line([20, 20, 0], [100, 100, 0], 6, COL.gearDark, 0); G.line([100, 100, 0], [100, 0, 0], 6, COL.gearDark, 0);
        const a = mix(j.AL, j.AR, 0.5), u = [0.707, 0.707, 0], v = [-0.707, 0.707, 0], c = add(a, mul(u, 4));
        G.slab(add(c, mul(v, -12)), add(c, mul(v, 30)), 26, u, 5, 0);
        G.disc(add(add(c, mul(u, 18)), [0, 0, -30]), 16, [0, 0, 1], COL.gearDark, 0);
      },
      seq: [['up', 0.5, 'Schiena e bacino appoggiati, gambe quasi distese'], ['down', 2, 'Scendi controllando'], ['down', 0.3, 'Ginocchia a circa 90°, bacino sempre appoggiato'], ['up', 1.1, 'Spingi con tutto il piede senza bloccare le ginocchia']],
    },
    'Leg extension': {
      yaw: 30, pitch: 12, anchor: 'P', at: [0, 44, 0], floor: [-40, 80, 34],
      poses: { down: SIT({ ua: [190, 30], fa: [190, 0], sh: [178, 3] }), up: SIT({ ua: [190, 30], fa: [190, 0], sh: [94, 3] }) },
      hands: () => ({ ...LR((s) => [6, 40, s * 26]), pole: (s) => [-1, 0, s * 0.4] }),
      gear(G, j) {
        machineSeat(G, j); LR((s) => G.line([6, 40, s * 26], [6, 34, s * 26], 4, COL.gear));
        const n = backOfShin(j, 'R'), A = mix(j.AL, j.AR, 0.5), r = add(add(A, mul(n, -7)), [0, 2, 0]);
        G.line(add(r, [0, 0, 18]), add(r, [0, 0, -18]), 10, COL.pad);
        G.line(add(r, [0, 0, -18]), [j.KR[0], j.KR[1], -24], 5, COL.gearDark);
        G.disc([j.KR[0], j.KR[1], -26], 6, [0, 0, 1]);
      },
      seq: [['down', 0.5, 'Ginocchia allineate al perno, rullo sulle caviglie'], ['up', 1.1, 'Estendi le gambe fino quasi a distenderle'], ['up', 0.4, 'Stringi i quadricipiti'], ['down', 2, 'Scendi lentamente']],
    },
    'Leg extension monopodalica': {
      yaw: 30, pitch: 12, anchor: 'P', at: [0, 44, 0], floor: [-40, 80, 34],
      poses: { down: SIT({ ua: [190, 30], fa: [190, 0], sh: [178, 3] }), up: SIT({ ua: [190, 30], fa: [190, 0], shL: [178, 3], shR: [94, 3] }) },
      hands: () => ({ ...LR((s) => [6, 40, s * 26]), pole: (s) => [-1, 0, s * 0.4] }),
      gear(G, j) {
        machineSeat(G, j); LR((s) => G.line([6, 40, s * 26], [6, 34, s * 26], 4, COL.gear));
        const n = backOfShin(j, 'R'), r = add(add(j.AR, mul(n, -7)), [0, 2, 0]);
        G.line(add(r, [0, 0, 18]), add(r, [0, 0, -18]), 10, COL.pad);
        G.line(add(r, [0, 0, -18]), [j.KR[0], j.KR[1], -24], 5, COL.gearDark);
        G.disc([j.KR[0], j.KR[1], -26], 6, [0, 0, 1]);
      },
      seq: [['down', 0.5, 'Una gamba sola sotto il rullo, l\'altra rilassata'], ['up', 1.1, 'Estendi la gamba fino quasi a distenderla'], ['up', 0.4, 'Stringi il quadricipite'], ['down', 2, 'Scendi lentamente; poi cambia gamba']],
    },
    'Leg curl': {
      yaw: 22, pitch: 18, anchor: 'P', at: [0, 56, 0], floor: [-90, 80, 34],
      poses: { down: { torso: 90, hd: 10, th: [270, 4], sh: [270, 2], ft: [200, 8], ua: [60, 30], fa: [150, 10] }, up: { torso: 90, hd: 10, th: [270, 4], sh: [22, 2], ft: [300, 8], ua: [60, 30], fa: [150, 10] } },
      hands: () => ({ ...LR((s) => [70, 40, s * 22]), pole: (s) => [0, 1, s] }),
      gear(G, j) {
        G.box(-36, 72, 42, 49, -15, 15, 0); G.line([-20, 0, 0], [-20, 42, 0], 6, COL.gear, 0); G.line([60, 0, 0], [60, 42, 0], 6, COL.gear, 0);
        LR((s) => G.line([70, 40, s * 22], [70, 30, s * 22], 4, COL.gear));
        const n = backOfShin(j, 'R'), A = mix(j.AL, j.AR, 0.5), r = add(A, mul(n, 7));
        G.line(add(r, [0, 0, 18]), add(r, [0, 0, -18]), 10, COL.pad);
        G.line(add(r, [0, 0, -18]), [j.KR[0], j.KR[1], -24], 5, COL.gearDark);
        G.disc([j.KR[0], j.KR[1], -26], 6, [0, 0, 1]);
      },
      seq: [['down', 0.5, 'A pancia in giù, ginocchia appena oltre il bordo'], ['up', 1.1, 'Fletti le gambe portando i talloni verso i glutei'], ['up', 0.4, 'Bacino premuto sulla panca'], ['down', 2, 'Torna giù lentamente']],
    },
    'Leg curl seduto': {
      yaw: 30, pitch: 14, anchor: 'P', at: [0, 44, 0], floor: [-40, 90, 34],
      poses: { out: SIT({ torso: -12, hd: 10, sh: [100, 3], ft: [10, 10], hx: 30, hy: 62 }), in: SIT({ torso: -12, hd: 10, sh: [205, 3], ft: [110, 10], hx: 30, hy: 62 }) },
      hands: (j, num) => ({ ...LR((s) => [num('hx'), num('hy'), s * 26]), pole: (s) => [-0.5, -1, s * 0.5] }),
      gear(G, j) {
        machineSeat(G, j);
        G.box(18, 44, 56, 62, -24, 24);
        LR((s) => G.line([30, 62, s * 26], [30, 56, s * 26], 4, COL.gear));
        const n = backOfShin(j, 'R'), A = mix(j.AL, j.AR, 0.5), r = add(A, mul(n, 7));
        G.line(add(r, [0, 0, 18]), add(r, [0, 0, -18]), 10, COL.pad);
        G.line(add(r, [0, 0, -18]), [j.KR[0], j.KR[1], -24], 5, COL.gearDark);
        G.disc([j.KR[0], j.KR[1], -26], 6, [0, 0, 1]);
      },
      seq: [['out', 0.5, 'Ginocchia allineate al perno, rullo dietro le caviglie'], ['in', 1.1, 'Fletti le gambe portando i talloni sotto la seduta'], ['in', 0.4, 'Stringi i femorali'], ['out', 2, 'Torna lentamente in avanti']],
    },
    'Abductor machine': {
      yaw: 75, pitch: 16, anchor: 'P', at: [0, 44, 0], floor: [-40, 60, 45],
      poses: { close: SIT({ th: [90, 6], sh: [180, 6], ft: [90, 6] }), open: SIT({ th: [90, 38], sh: [180, 30], ft: [90, 30] }) },
      hands: () => ({ ...LR((s) => [2, 40, s * 28]), pole: (s) => [-1, 0, s * 0.5] }),
      gear(G, j) {
        machineSeat(G, j); LR((s) => G.line([2, 40, s * 28], [2, 34, s * 28], 4, COL.gear));
        LRX((s, X) => { const k = add(j['K' + X], [-4, 0, s * 8]); G.line(add(k, [-8, 0, 0]), add(k, [8, 0, 0]), 9, COL.pad); G.line(add(k, [0, -5, 0]), [k[0], 18, s * 10], 4, COL.gearDark); });
      },
      seq: [['close', 0.5, 'Schiena appoggiata, cuscinetti all\'esterno delle ginocchia'], ['open', 1.1, 'Apri le gambe il più possibile'], ['open', 0.8, 'Tieni 1 secondo'], ['close', 1.8, 'Richiudi lentamente']],
    },
    'Calf in piedi alla macchina': {
      yaw: 12, pitch: 4, anchor: 'toes', at: [22, 12, 0], floor: [-40, 50, 34],
      poses: { low: ST({ ft: [62, 10] }), high: ST({ ft: [135, 10] }) },
      hands: (j) => ({ ...LRX((s, X) => add(j['S' + X], [10, 10, s * 6])), pole: (s) => [0, -1, s * 0.6] }),
      gear(G, j) {
        G.box(8, 50, 0, 12, -26, 26, 0);
        column(G, -30, 0, 175);
        LRX((s, X) => G.line(add(j['S' + X], [-2, 6, 0]), add(j['S' + X], [12, 6, 0]), 9, COL.pad));
        G.line([-30, j.S[1] + 8, 0], add(j.S, [-2, 8, 0]), 5, COL.gearDark, 0);
      },
      seq: [['low', 0.6, 'Avampiedi sul bordo, talloni giù al massimo allungamento'], ['high', 1, 'Sali sulle punte il più in alto possibile'], ['high', 0.6, 'Tieni 1 secondo in alto'], ['low', 1.8, 'Scendi lentamente']],
    },
    'Calf machine seduto': {
      yaw: 28, pitch: 12, anchor: 'P', at: [0, 44, 0], floor: [-40, 75, 34],
      poses: { low: SIT({ ft: [62, 8], ua: [175, 10], fa: [140, 6] }), high: SIT({ ft: [130, 8], ua: [175, 10], fa: [140, 6] }) },
      feet: (j) => ({ ...LRX((s, X) => sub([58, 14, s * 10], mul(j.v['fd' + X], 14))), pole: (s) => [1, 0.4, s * 0.2] }),
      hands: (j) => ({ ...LRX((s, X) => add(j['K' + X], [-12, 10, s * 14])), pole: (s) => [-1, 0, s * 0.4] }),
      gear(G, j) {
        seat(G, 37, -22, 30);
        G.box(44, 80, 0, 14, -20, 20, 0);
        const k = mix(j.KL, j.KR, 0.5);
        G.line(add(k, [-4, 7, 16]), add(k, [-4, 7, -16]), 9, COL.pad, 1);
        G.line(add(k, [-4, 7, -16]), [-14, k[1] + 4, -22], 5, COL.gearDark);
      },
      seq: [['low', 0.6, 'Avampiedi sulla pedana, cuscinetto sopra le ginocchia'], ['high', 1, 'Sali sulle punte il più in alto possibile'], ['high', 0.6, 'Tieni 1 secondo'], ['low', 1.8, 'Scendi lentamente fino al massimo allungamento']],
    },
    'Calf alla pressa orizzontale': {
      yaw: 35, pitch: 18, anchor: 'P', at: [0, 40, 0], floor: [-50, 105, 34],
      poses: { low: { torso: -25, hd: 20, ft: [340, 12] }, high: { torso: -25, hd: 20, ft: [38, 12] } },
      feet: () => ({ ...LR((s) => [74, 62, s * 14]), pole: (s) => [0.2, 1, s * 0.35] }),
      hands: () => ({ ...LR((s) => [4, 36, s * 28]), pole: (s) => [-1, 0, s * 0.3] }),
      gear(G, j) {
        G.slab([-14, 33, 0], [20, 33, 0], 16, [0, -1, 0], 5, 0); behind(G, j, -0.05, 1.2);
        G.line([0, 0, 0], [0, 28, 0], 6, COL.gear, 0); G.line([-40, 4, 0], [110, 4, 0], 6, COL.gearDark, 0);
        const x = mix(j.TL, j.TR, 0.5)[0] + 2;
        G.slab([x, 64, 0], [x, 126, 0], 26, [1, 0, 0], 5, 0); G.line([x + 5, 90, 0], [x + 20, 4, 0], 5, COL.gearDark, 0);
        LR((s) => G.line([4, 36, s * 28], [4, 28, s * 28], 4, COL.gear));
      },
      seq: [['low', 0.6, 'Solo l\'avampiede sul bordo basso della pedana'], ['high', 1, 'Spingi con le punte, gambe distese'], ['high', 0.6, 'Tieni 1 secondo'], ['low', 1.8, 'Torna indietro lentamente fino all\'allungamento']],
    },
    'Affondi camminati 2 manubri': (() => {
      const P = (o) => ({ torso: 4, hd: -4, ua: [180, 8], fa: [180, 6], ft: [90, 10], ...o });
      // coordinate relative al bacino: la telecamera lo segue e il pavimento scorre
      const half = (A, B, off) => ({
        [off + 'a']: P({ px: off ? 80 : 0, py: 84, [A + 'x']: 0, [B + 'x']: 0 }),
        [off + 'b']: P({ px: (off ? 80 : 0) + 15, py: 84, [A + 'x']: 25, [A + 'y']: 18, [B + 'x']: -15, ['ft' + A.toUpperCase()]: [110, 10] }),
        [off + 'c']: P({ px: (off ? 80 : 0) + 35, py: 80, [A + 'x']: 45, [B + 'x']: -35, ['ft' + B.toUpperCase()]: [110, 10] }),
        [off + 'd']: P({ px: (off ? 80 : 0) + 40, py: 49, torso: 8, [A + 'x']: 40, [B + 'x']: -40, [B + 'y']: 11, ['ft' + B.toUpperCase()]: [128, 10] }),
        [off + 'e']: P({ px: (off ? 80 : 0) + 58, py: 80, [A + 'x']: 22, [B + 'x']: -28, [B + 'y']: 22, ['ft' + B.toUpperCase()]: [150, 10] }),
      });
      const poses = { ...half('l', 'r', ''), ...half('r', 'l', 'R'), end: P({ px: 160, py: 84, lx: 0, rx: 0 }) };
      poses.Ra = { ...poses.Ra, px: 80 };
      return {
        yaw: 18, pitch: 12, anchor: 'P', at: (num) => [0, num('py'), 0], floor: [-75, 75, 30],
        poses,
        feet: (j, num) => ({ ...footAt(num), pole: (s) => [1, 0, s * 0.1] }),
        db: { axis: 'x' },
        gear(G, j, num) {
          const o = ((num('px') % 40) + 40) % 40;
          for (let i = -2; i <= 2; i++) G.line([i * 40 - o, 0, -28], [i * 40 - o, 0, 28], 2, '#323843', -0.5);
        },
        seq: [['a', 0, 'In piedi, un manubrio per mano'], ['b', 0.5, 'Fai un passo lungo in avanti'], ['c', 0.4, 'Fai un passo lungo in avanti'], ['d', 1.3, 'Scendi finché il ginocchio dietro sfiora il pavimento'], ['d', 0.25, 'Busto dritto, ginocchio davanti sopra il piede'], ['e', 0.8, 'Spingi con il piede davanti'], ['Ra', 0.5, 'e porta avanti l\'altra gamba'], ['Rb', 0.5, 'Ora con l\'altra gamba'], ['Rc', 0.4, 'Ora con l\'altra gamba'], ['Rd', 1.3, 'Scendi finché il ginocchio dietro sfiora il pavimento'], ['Rd', 0.25, 'Busto dritto, ginocchio davanti sopra il piede'], ['Re', 0.8, 'Spingi con il piede davanti'], ['end', 0.5, 'e porta avanti l\'altra gamba']],
      };
    })(),
    'Step up su panca 2 manubri': {
      yaw: 28, pitch: 10, anchor: 'P', at: (num) => [num('px'), num('py'), 0], floor: [-40, 85, 34],
      poses: {
        s0: { torso: 3, ft: [90, 8], px: 0, py: 84, lx: 0, ly: 4, rx: 0, ry: 4 },
        s1: { torso: 6, ft: [90, 8], px: 4, py: 84, lx: 38, ly: 58, rx: 0, ry: 4 },
        s2: { torso: 14, hd: -8, ft: [90, 8], px: 12, py: 82, lx: 46, ly: 46, rx: 0, ry: 4 },
        s3: { torso: 6, ft: [90, 8], ftR: [120, 8], px: 40, py: 124, lx: 46, ly: 46, rx: 24, ry: 56 },
        s4: { torso: 3, ft: [90, 8], px: 46, py: 128, lx: 46, ly: 46, rx: 46, ry: 46 },
        s5: { torso: 14, hd: -8, ft: [90, 8], px: 12, py: 82, lx: 46, ly: 46, rx: 0, ry: 4 },
      },
      feet: (j, num) => ({ ...footAt(num), pole: (s) => [1, 0.2, s * 0.15] }),
      db: { axis: 'x' },
      gear: (G) => G.box(30, 72, 0, 42, -26, 26, 0),
      seq: [['s0', 0.4, 'Davanti alla panca, un manubrio per mano'], ['s1', 0.5, 'Appoggia tutto il piede sulla panca'], ['s2', 0.3, 'Appoggia tutto il piede sulla panca'], ['s3', 1, 'Sali spingendo con la gamba sopra, senza darti lo slancio'], ['s4', 0.4, 'In piedi sulla panca'], ['s5', 1.2, 'Scendi controllando con la stessa gamba'], ['s0', 0.5, 'Scendi controllando con la stessa gamba']],
    },
    'Stacco rumeno 2 manubri': {
      yaw: 25, pitch: 10, anchor: 'ankles', at: [0, 4, 0], floor: [-45, 50, 30],
      poses: { up: ST({ torso: 3, th: [176, 5], sh: [184, 5], ua: [182, 8], fa: [182, 6] }), down: ST({ torso: 62, hd: -40, th: [148, 5], sh: [184, 5], ua: [200, 8], fa: [200, 6] }) },
      db: { axis: 'z' },
      seq: [['up', 0.5, 'Manubri davanti alle cosce, ginocchia appena piegate'], ['down', 2, 'Spingi il bacino indietro, manubri vicini alle gambe'], ['down', 0.3, 'Schiena dritta: fermati quando senti tirare i femorali'], ['up', 1.2, 'Risali spingendo il bacino in avanti']],
    },
    'Hip thrust': {
      yaw: 22, pitch: 16, anchor: 'S', at: [-20, 45, 0], floor: [-60, 85, 45],
      poses: { down: { torso: 302, hd: 10, ft: [90, 10] }, up: { torso: 271, hd: 35, ft: [90, 10] } },
      feet: () => ({ ...LR((s) => [66, 5, s * 16]), pole: (s) => [0.2, 1, s * 0.25] }),
      hands: (j) => ({ c: add(j.P, mul(j.v.face, 12)), grip: 30, pole: (s) => [0, -1, s] }),
      bar: { half: 56, plateR: 15, grip: 30 },
      gear(G) { G.box(-48, -12, 32, 38, -50, 50, 0); LR((s) => G.line([-30, 0, s * 42], [-30, 32, s * 42], 5, COL.gear, 0)); },
      seq: [['down', 0.5, 'Parte alta della schiena sulla panca, bilanciere sulle anche'], ['up', 1.1, 'Spingi con i talloni sollevando il bacino'], ['up', 0.6, 'Busto parallelo al pavimento, stringi i glutei'], ['down', 1.6, 'Scendi controllando']],
    },
    'Squat bulgaro panca 2 manubri': {
      yaw: 28, pitch: 10, anchor: 'P', at: (num) => [num('px'), num('py'), 0], floor: [-85, 50, 32],
      poses: { up: { torso: 8, hd: -6, ftR: [90, 8], ftL: [250, 0], px: 0, py: 78 }, down: { torso: 18, hd: -12, ftR: [90, 8], ftL: [250, 0], px: -2, py: 50 } },
      feet: () => ({ R: [30, 4, -10], L: [-45, 48, 10], pole: (s) => (s > 0 ? [0.2, -1, s * 0.1] : [1, 0.2, s * 0.1]) }),
      db: { axis: 'x' },
      gear(G) { G.box(-84, -38, 36, 42, -18, 22, 0); G.line([-74, 0, 2], [-74, 36, 2], 5, COL.gear, 0); G.line([-46, 0, 2], [-46, 36, 2], 5, COL.gear, 0); },
      seq: [['up', 0.5, 'Collo del piede dietro sulla panca, piede davanti un passo avanti'], ['down', 1.8, 'Scendi in verticale piegando la gamba davanti'], ['down', 0.3, 'Coscia davanti quasi parallela al pavimento'], ['up', 1.1, 'Risali spingendo con il tallone davanti']],
    },
    'Hyperextension': {
      yaw: 25, pitch: 10, anchor: 'ankles', at: [-30, 20, 0], floor: [-50, 75, 32],
      poses: { up: { torso: 45, hd: 0, th: [225, 5], sh: [225, 5], ft: [135, 8] }, down: { torso: 150, hd: -20, th: [225, 5], sh: [225, 5], ft: [135, 8] } },
      hands: (j) => ({ L: add(add(j.SR, mul(j.v.face, 8)), mul(j.v.t, -6)), R: add(add(j.SL, mul(j.v.face, 10)), mul(j.v.t, -4)), pole: () => add(j.v.face, mul(j.v.t, -1)) }),
      gear(G, j) {
        const u = [-0.707, -0.707, 0], n = [0.707, -0.707, 0];
        G.slab(add(add(j.P, mul(n, 9)), mul(u, 16)), add(add(j.P, mul(n, 9)), mul(u, -4)), 16, n, 6, 0);
        const a = mix(j.AL, j.AR, 0.5);
        G.line(add(add(a, mul(n, -8)), [0, 0, 16]), add(add(a, mul(n, -8)), [0, 0, -16]), 8, COL.pad, 0);
        G.slab(add(a, [-4, -6, 0]), add(a, [12, -2, 0]), 16, [0, -1, 0], 4, 0);
        G.line(add(add(j.P, mul(n, 15)), mul(u, 6)), [-14, 0, 0], 6, COL.gearDark, 0); G.line([-50, 0, 0], [30, 0, 0], 6, COL.gearDark, 0);
      },
      seq: [['up', 0.5, 'Anche sul cuscinetto, corpo in linea, braccia incrociate'], ['down', 1.8, 'Scendi piegandoti dalle anche, schiena dritta'], ['down', 0.3, 'Fin dove mantieni la schiena neutra'], ['up', 1.2, 'Risali fino ad avere il corpo in linea, non oltre']],
    },
  });

  /* ===================== ADDOME E LOMBARI ===================== */
  const mat = (G, x0 = -75, x1 = 55) => G.slab([x0, 1, 0], [x1, 1, 0], 24, [0, -1, 0], 1, 0);
  const headHands = (j) => ({ ...LRX((s, X) => add(add(j.N, mul(j.v.l, s * 10)), mul(j.v.t, -2))), pole: (s) => add(mul(j.v.l, s), mul(j.v.face, 0.25)) });
  const SUPF = (o) => ({ torso: 270, hd: 0, ft: [90, 8], ua: [90, 12], fa: [90, 6], ...o });
  Anim.add({
    'Crunch a terra': {
      yaw: 22, pitch: 20, anchor: 'P', at: [0, 8, 0], floor: [-75, 60, 30],
      poses: { down: SUPF({ hd: 10 }), up: SUPF({ torso: 296, hd: 28 }) },
      feet: () => ({ ...LR((s) => [42, 6, s * 11]), pole: (s) => [0.3, 1, s * 0.2] }),
      hands: headHands,
      gear: (G) => mat(G),
      seq: [['down', 0.5, 'Ginocchia piegate, mani ai lati della testa'], ['up', 0.9, 'Espira e solleva le spalle arrotolando il busto'], ['up', 0.5, 'Zona lombare a terra, collo rilassato'], ['down', 1.3, 'Scendi lentamente']],
    },
    'Crunch al cavo alto': {
      yaw: 30, pitch: 12, anchor: 'P', at: [0, 48, 0], floor: [-60, 90, 30],
      poses: {
        up: { torso: 12, hd: -5, th: [180, 6], sh: [270, 3], ft: [200, 5] },
        down: { torso: 68, hd: 32, th: [184, 6], sh: [270, 3], ft: [200, 5] },
      },
      hands: (j) => ({ ...LRX((s, X) => add(add(add(j.N, mul(j.v.l, s * 9)), mul(j.v.face, 4)), mul(j.v.t, -3))), pole: (s) => add(add(j.v.face, mul(j.v.t, -0.8)), mul(j.v.l, s * 0.3)) }),
      gear(G, j) { mat(G, -55, 40); column(G, 84, 0, 200); const r = add(mix(j.WL, j.WR, 0.5), mul(j.v.t, 6)); G.cable([78, 192, 0], r); G.line(r, j.WL, 3, COL.gear); G.line(r, j.WR, 3, COL.gear); },
      seq: [['up', 0.5, 'In ginocchio, corda ai lati della testa'], ['down', 1.1, 'Arrotola il busto portando i gomiti verso le ginocchia'], ['down', 0.4, 'Fianchi fermi, espira e contrai'], ['up', 1.6, 'Torna su lentamente']],
    },
    'Crunch inverso': {
      yaw: 22, pitch: 20, anchor: 'S', at: [-45, 8, 0], floor: [-75, 55, 30],
      poses: { down: SUPF({ th: [0, 6], sh: [90, 4], ft: [20, 6] }), up: SUPF({ torso: 262, th: [312, 6], sh: [42, 4], ft: [330, 6] }) },
      gear: (G) => mat(G),
      seq: [['down', 0.5, 'Ginocchia a 90°, gambe sollevate, mani lungo i fianchi'], ['up', 1, 'Arrotola il bacino portando le ginocchia al petto'], ['up', 0.4, 'Stacca il bacino da terra senza slancio'], ['down', 1.5, 'Torna giù lentamente']],
    },
    'Dead bug': {
      yaw: 28, pitch: 24, anchor: 'P', at: [0, 8, 0], floor: [-90, 75, 30],
      poses: {
        base: SUPF({ ua: [0, 6], fa: [0, 6], th: [0, 6], sh: [90, 4], ft: [20, 6] }),
        a: SUPF({ uaL: [282, 6], faL: [282, 6], uaR: [0, 6], faR: [0, 6], thL: [0, 6], shL: [90, 4], thR: [80, 4], shR: [82, 4], ft: [20, 6], ftR: [350, 6] }),
        b: SUPF({ uaR: [282, 6], faR: [282, 6], uaL: [0, 6], faL: [0, 6], thR: [0, 6], shR: [90, 4], thL: [80, 4], shL: [82, 4], ft: [20, 6], ftL: [350, 6] }),
      },
      gear: (G) => mat(G, -90, 70),
      seq: [['base', 0.5, 'Braccia verso il soffitto, anche e ginocchia a 90°'], ['a', 1.2, 'Allunga un braccio dietro la testa e la gamba opposta'], ['a', 0.3, 'Zona lombare premuta a terra'], ['base', 1, 'Torna al centro'], ['b', 1.2, 'Ora l\'altro braccio e l\'altra gamba'], ['b', 0.3, 'Zona lombare premuta a terra'], ['base', 1, 'Torna al centro']],
    },
    'Ginocchia al petto alle parallele': {
      yaw: 35, pitch: 10, anchor: 'S', at: [0, 140, 0], floor: [-40, 60, 40],
      poses: {
        down: { torso: 0, hd: 0, th: [180, 4], sh: [180, 4], ft: [120, 8], ua: [180, 6], fa: [90, 0] },
        up: { torso: -6, hd: 5, th: [48, 6], sh: [165, 4], ft: [120, 8], ua: [180, 6], fa: [90, 0] },
      },
      gear(G, j) {
        G.slab([-12, 72, 0], [-12, 150, 0], 14, [-1, 0, 0], 5, 0);
        LRX((s, X) => { const e = j['E' + X]; G.slab(add(e, [-6, -5, 0]), add(e, [30, -5, 0]), 6, [0, -1, 0], 4, 0); G.line([-20, 0, s * 26], [-20, e[1] - 6, s * 26], 5, COL.gearDark, 0); G.line([-20, e[1] - 6, s * 26], [e[0] + 30, e[1] - 6, s * 24], 4, COL.gearDark, 0); });
      },
      seq: [['down', 0.5, 'Avambracci sui cuscinetti, schiena appoggiata'], ['up', 1.1, 'Porta le ginocchia verso il petto arrotolando il bacino'], ['up', 0.4, 'Senza dondolare'], ['down', 1.6, 'Scendi lentamente senza slancio']],
    },
    'Leg raise alternato a terra gambe tese': {
      yaw: 22, pitch: 20, anchor: 'P', at: [0, 8, 0], floor: [-75, 95, 30],
      poses: {
        a: SUPF({ thL: [15, 4], shL: [15, 4], ftL: [285, 4], thR: [86, 4], shR: [86, 4], ftR: [356, 4] }),
        b: SUPF({ thR: [15, 4], shR: [15, 4], ftR: [285, 4], thL: [86, 4], shL: [86, 4], ftL: [356, 4] }),
      },
      gear: (G) => mat(G, -75, 95),
      seq: [['a', 0.3, 'Gambe tese, zona lombare premuta a terra'], ['b', 1.4, 'Una gamba sale mentre l\'altra scende senza toccare terra'], ['b', 0.3, 'Movimento lento e controllato'], ['a', 1.4, 'Inverti le gambe'], ['a', 0.3, 'Movimento lento e controllato']],
    },
    'Plank': {
      yaw: 22, pitch: 14, anchor: 'toes', at: [0, 1, 0], floor: [-10, 130, 30],
      poses: {
        a: { torso: 81, hd: 0, th: [261, 3], sh: [261, 3], ft: [165, 0], ua: [180, 6], fa: [90, -10] },
        b: { torso: 82, hd: 0, th: [262, 3], sh: [262, 3], ft: [165, 0], ua: [180, 6], fa: [90, -10] },
      },
      gear: (G) => mat(G, -10, 130),
      seq: [['a', 1.5, 'Avambracci a terra, gomiti sotto le spalle'], ['b', 1.5, 'Corpo in linea da testa a talloni'], ['a', 1.5, 'Glutei e addominali contratti'], ['b', 1.5, 'Respira normalmente e tieni']],
    },
    'Plank laterale': {
      yaw: 15, pitch: 12, anchor: 'EL', at: [60, 4, 0], floor: [-80, 80, 30],
      poses: {
        down: { torso: 62, roll: 90, hd: 0, uaL: [180, 0], faL: [90, -90], ftL: [90, -90], ftR: [90, 90] },
        up: { torso: 74, roll: 90, hd: 0, uaL: [180, 0], faL: [90, -90], ftL: [90, -90], ftR: [90, 90] },
      },
      feet: () => ({ L: [-67, 4, 0], R: [-67, 21, 0], pole: () => [0, 0, -1] }),
      hands: (j) => ({ R: add(j.HR, [4, 7, -5]), pole: () => [0, 1, -0.4] }),
      gear: (G) => mat(G, -80, 80),
      seq: [['down', 0.4, 'Su un fianco, gomito sotto la spalla'], ['up', 1, 'Solleva il bacino fino ad avere il corpo in linea'], ['up', 2.5, 'Tieni la posizione, addominali contratti'], ['down', 1, 'Scendi, poi cambia lato']],
    },
    'Bird dog': {
      yaw: 25, pitch: 16, anchor: 'P', at: [0, 47, 0], floor: [-75, 95, 30],
      poses: {
        base: { torso: 75, hd: 0, th: [180, 4], sh: [270, 2], ft: [265, 2], ua: [180, 4], fa: [180, 4] },
        a: { torso: 75, hd: 0, th: [180, 4], sh: [270, 2], ft: [265, 2], ua: [180, 4], fa: [180, 4], uaL: [88, 4], faL: [88, 4], thR: [272, 2], shR: [272, 2], ftR: [200, 2] },
        b: { torso: 75, hd: 0, th: [180, 4], sh: [270, 2], ft: [265, 2], ua: [180, 4], fa: [180, 4], uaR: [88, 4], faR: [88, 4], thL: [272, 2], shL: [272, 2], ftL: [200, 2] },
      },
      gear: (G) => mat(G, -75, 95),
      seq: [['base', 0.5, 'A quattro zampe, schiena neutra'], ['a', 1.2, 'Allunga un braccio avanti e la gamba opposta indietro'], ['a', 0.8, 'In linea con il busto, tieni 1–2 secondi'], ['base', 1, 'Torna giù'], ['b', 1.2, 'Ora l\'altro lato'], ['b', 0.8, 'In linea con il busto, tieni 1–2 secondi'], ['base', 1, 'Torna giù']],
    },
  });

  /* ===================== CARDIO ===================== */
  const D = Math.PI / 180;
  Anim.add({
    'Camminata': {
      yaw: 25, pitch: 10, anchor: 'P', at: (num) => [0, num('py'), 0], floor: [-55, 70, 32], cycle: 1.2,
      pose(ph) {
        const foot = (p) => { p = ((p % 360) + 360) % 360; return p < 180 ? [22 - (44 * p) / 180, 9] : [-22 + (44 * (p - 180)) / 180, 9 + 9 * Math.sin(((p - 180) / 180) * Math.PI)]; };
        const [lx, ly] = foot(ph), [rx, ry] = foot(ph + 180);
        return { torso: 4, hd: -3, py: 88 + 1.5 * Math.cos(2 * ph * D), lx, ly, rx, ry, ft: [90, 6], uaL: [180 + lx * 0.7, 6], faL: [155 + lx * 0.7, 4], uaR: [180 + rx * 0.7, 6], faR: [155 + rx * 0.7, 4] };
      },
      feet: (j, num) => ({ ...footAt(num), pole: (s) => [1, 0.2, s * 0.1] }),
      gear(G, j, num) {
        G.box(-48, 58, 0, 5, -24, 24, 0);
        const o = (num('ph') / 360) * 88 % 22;
        for (let x = -44 + 22 - o; x < 58; x += 22) G.line([x, 5.2, -22], [x, 5.2, 22], 1.5, COL.gearDark, 0);
        LR((s) => G.line([56, 5, s * 24], [64, 112, s * 24], 5, COL.gearDark, 0));
        G.box(56, 72, 108, 118, -26, 26, 0);
      },
      labels: [[0, 'Passo svelto ma da poter ancora parlare'], [180, 'Busto dritto, braccia che oscillano senza aggrapparsi']],
    },
    'Cyclette': {
      yaw: 25, pitch: 10, anchor: 'P', at: [-5, 75, 0], floor: [-40, 70, 30], cycle: 1.1,
      pose: (ph) => ({ torso: 20, hd: -12, ft: [100, 4] }),
      feet: (j, num) => {
        const ph = num('ph') * D, ped = (a) => [24 + 17 * Math.sin(a) - 5, 26 + 17 * Math.cos(a) + 5];
        const [lx, ly] = ped(ph), [rx, ry] = ped(ph + Math.PI);
        return { L: [lx, ly, 12], R: [rx, ry, -12], pole: (s) => [1, 0.5, s * 0.1] };
      },
      hands: () => ({ ...LR((s) => [36, 100, s * 18]), pole: (s) => [-0.3, -1, s * 0.6] }),
      gear(G, j, num) {
        const ph = num('ph') * D, C = [24, 26, 0];
        G.disc([42, 30, 0], 17, [0, 0, 1], COL.gearDark, 0);
        G.line([-28, 2, 0], [60, 2, 0], 6, COL.gearDark, 0);
        G.line([-6, 66, 0], [4, 26, 0], 6, COL.gear, 0); G.line([4, 26, 0], [-22, 2, 0], 6, COL.gear, 0); G.line([4, 26, 0], C, 6, COL.gear, 0);
        G.line(C, [40, 30, 0], 6, COL.gear, 0); G.line([40, 30, 0], [34, 96, 0], 6, COL.gear, 0); G.line([34, 96, -20], [34, 96, 20], 5, COL.gearDark, 0);
        G.box(-16, 6, 66, 72, -8, 8, 0);
        [[1, 0], [-1, Math.PI]].forEach(([s, o]) => { const p = add(C, [17 * Math.sin(ph + o), 17 * Math.cos(ph + o), s * 8]); G.line(add(C, [0, 0, s * 8]), p, 3, COL.gear, s > 0 ? 0 : 1); G.line(add(p, [-5, 0, s * 2]), add(p, [5, 0, s * 2]), 4, COL.gearDark, s > 0 ? 0 : 1); });
      },
      labels: [[0, 'Pedala a ritmo costante, resistenza moderata'], [180, 'Pedale in basso: ginocchio appena piegato']],
    },
    'Ellittica': {
      yaw: 25, pitch: 10, anchor: 'P', at: (num) => [0, num('py'), 0], floor: [-50, 80, 34], cycle: 1.3,
      pose(ph) {
        const a = ph * D;
        return { torso: 5, hd: -5, ft: [90, 6], py: 101 + 1.5 * Math.cos(2 * a), lx: 8 + 18 * Math.cos(a), ly: 25 + 6 * Math.sin(a), rx: 8 - 18 * Math.cos(a), ry: 25 - 6 * Math.sin(a), hl: 30 - 11 * Math.cos(a), hr: 30 + 11 * Math.cos(a) };
      },
      feet: (j, num) => ({ ...footAt(num), pole: (s) => [1, 0.2, s * 0.1] }),
      hands: (j, num) => ({ L: [num('hl'), 126, 22], R: [num('hr'), 126, -22], pole: (s) => [-0.4, -1, s * 0.6] }),
      gear(G, j, num) {
        G.box(-45, 78, 0, 6, -18, 18, 0);
        G.disc([66, 30, 0], 20, [0, 0, 1], COL.gearDark, 0);
        LRX((s, X) => {
          const f = add(j['A' + X], [0, -6, 0]), lay = s > 0 ? 0 : 1;
          G.line(add(f, [-12, 0, 0]), add(f, [14, 0, 0]), 5, COL.gear, lay); G.line(add(f, [14, 0, 0]), [66, 30, s * 10], 4, COL.gearDark, lay);
          G.line(j['W' + X], [56, 56, s * 22], 4, COL.gear, lay); G.line(j['W' + X], add(j['W' + X], [-4, 22, 0]), 4, COL.gear, lay);
        });
        G.line([66, 6, 0], [62, 110, 0], 6, COL.gearDark, 0);
      },
      labels: [[0, 'Piedi ben appoggiati, busto dritto'], [180, 'Spingi e tira le maniglie a ritmo costante']],
    },
    'Vogatore': {
      yaw: 25, pitch: 14, anchor: 'P', at: (num) => [num('px'), 36, 0], floor: [-95, 90, 30],
      poses: {
        catch: { torso: 22, hd: -10, ft: [45, 8], ua: [112, 8], fa: [106, 4], px: -5 },
        drive: { torso: 18, hd: -8, ft: [45, 8], ua: [112, 8], fa: [106, 4], px: -40 },
        finish: { torso: -18, hd: 12, ft: [45, 8], ua: [205, 14], fa: [80, 8], px: -50 },
        arms: { torso: -18, hd: 12, ft: [45, 8], ua: [116, 8], fa: [110, 4], px: -50 },
        over: { torso: 20, hd: -8, ft: [45, 8], ua: [112, 8], fa: [106, 4], px: -44 },
      },
      feet: () => ({ ...LR((s) => [30, 18, s * 10]), pole: (s) => [0.3, 1, s * 0.15] }),
      barAtHands: true, bar: { half: 13, plateR: 0, grip: 11 },
      gear(G, j) {
        G.line([-95, 24, 0], [62, 24, 0], 7, COL.gearDark, 0); G.line([-90, 0, 0], [-90, 24, 0], 6, COL.gearDark, 0); G.line([55, 0, 0], [55, 24, 0], 6, COL.gearDark, 0);
        G.box(j.P[0] - 14, j.P[0] + 10, 26, 31, -12, 12, 0);
        G.slab([26, 12, 0], [42, 32, 0], 16, [1, -0.8, 0], 4, 0);
        G.disc([72, 38, 0], 20, [0, 0, 1], COL.gearDark, 0);
        G.cable([58, 42, 0], j.bar);
      },
      seq: [['catch', 0.2, 'Ginocchia piegate, braccia distese'], ['drive', 0.6, 'Spingi prima con le gambe'], ['finish', 0.5, 'Poi inclina il busto indietro e tira la maniglia verso lo sterno'], ['finish', 0.2, 'Poi inclina il busto indietro e tira la maniglia verso lo sterno'], ['arms', 0.5, 'Ritorno: prima le braccia'], ['over', 0.4, 'Poi il busto in avanti'], ['catch', 0.8, 'Infine piega le gambe']],
    },
  });
})();
