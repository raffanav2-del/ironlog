/* Database alimenti — valori per 100 g di parte edibile (crudo/secco salvo dove indicato).
   Fonti indicative: tabelle CREA / USDA. k=kcal, p=proteine, c=carboidrati, f=grassi.
   g = gruppo di equivalenza; t = tag (allergeni / tipo); m = pasti adatti (b=colazione, s=spuntino, l=pranzo, d=cena)
   u = unità comoda {n: nome, g: grammi} */
'use strict';

const Foods = (() => {
  const LIST = [
    // ---------- PROTEINE (secondi) ----------
    { id: 'pollo', n: 'Petto di pollo', g: 'protein', k: 100, p: 23.3, c: 0, f: 0.8, t: ['meat'], m: 'ld' },
    { id: 'tacchino', n: 'Fesa di tacchino', g: 'protein', k: 107, p: 24, c: 0, f: 1.2, t: ['meat'], m: 'ld' },
    { id: 'manzo', n: 'Manzo magro (fesa)', g: 'protein', k: 113, p: 21.8, c: 0, f: 2.9, t: ['meat'], m: 'ld' },
    { id: 'macinato', n: 'Macinato di manzo magro 5%', g: 'protein', k: 137, p: 20.5, c: 0, f: 6, t: ['meat'], m: 'ld' },
    { id: 'lonza', n: 'Lonza di maiale', g: 'protein', k: 146, p: 21.3, c: 0, f: 6.7, t: ['meat'], m: 'ld' },
    { id: 'tonno', n: 'Tonno al naturale (sgocciolato)', g: 'protein', k: 103, p: 23.8, c: 0, f: 0.8, t: ['fish'], m: 'ld' },
    { id: 'merluzzo', n: 'Merluzzo / nasello', g: 'protein', k: 71, p: 17, c: 0, f: 0.3, t: ['fish'], m: 'ld' },
    { id: 'salmone', n: 'Salmone', g: 'protein', k: 185, p: 18.4, c: 0, f: 12, t: ['fish'], m: 'ld' },
    { id: 'orata', n: 'Orata / branzino', g: 'protein', k: 121, p: 19.7, c: 0, f: 3.8, t: ['fish'], m: 'ld' },
    { id: 'tonnofresco', n: 'Tonno fresco', g: 'protein', k: 120, p: 24, c: 0, f: 2.5, t: ['fish'], m: 'ld' },
    { id: 'gamberi', n: 'Gamberi', g: 'protein', k: 71, p: 13.6, c: 2.9, f: 0.6, t: ['shellfish'], m: 'ld' },
    { id: 'uova', n: 'Uova intere', g: 'protein', k: 128, p: 12.4, c: 0, f: 8.7, t: ['egg', 'veg'], m: 'bld', u: { n: 'uovo', g: 55 } },
    { id: 'albumi', n: 'Albumi', g: 'protein', k: 43, p: 10.7, c: 0, f: 0.2, t: ['egg', 'veg'], m: 'bld' },
    { id: 'tofu', n: 'Tofu', g: 'protein', k: 144, p: 17, c: 3, f: 8.7, t: ['soy', 'veg', 'vegan'], m: 'ld' },
    { id: 'seitan', n: 'Seitan', g: 'protein', k: 120, p: 21, c: 4, f: 2, t: ['gluten', 'veg', 'vegan'], m: 'ld' },
    { id: 'lenticchie', n: 'Lenticchie secche', g: 'protein', k: 291, p: 22.7, c: 51.1, f: 1, t: ['veg', 'vegan', 'legume'], m: 'ld' },
    { id: 'ceci', n: 'Ceci in scatola (sgocciolati)', g: 'protein', k: 120, p: 7, c: 16.5, f: 2.4, t: ['veg', 'vegan', 'legume'], m: 'ld' },
    { id: 'fagioli', n: 'Fagioli borlotti in scatola', g: 'protein', k: 91, p: 6.7, c: 13.4, f: 0.5, t: ['veg', 'vegan', 'legume'], m: 'ld' },
    { id: 'mozzarella', n: 'Mozzarella light', g: 'protein', k: 163, p: 20, c: 1, f: 9, t: ['milk', 'veg'], m: 'ld' },

    // ---------- AFFETTATI (spuntini / secondi veloci) ----------
    { id: 'bresaola', n: 'Bresaola', g: 'cured', k: 151, p: 32, c: 0, f: 2, t: ['meat'], m: 'sld' },
    { id: 'crudo', n: 'Prosciutto crudo sgrassato', g: 'cured', k: 158, p: 27, c: 0, f: 5.5, t: ['meat'], m: 'sld' },
    { id: 'fesa', n: 'Fesa di tacchino affettata', g: 'cured', k: 100, p: 20, c: 1, f: 1.5, t: ['meat'], m: 'sld' },
    { id: 'salmoneaff', n: 'Salmone affumicato', g: 'cured', k: 147, p: 25.4, c: 0, f: 4.5, t: ['fish'], m: 'sld' },

    // ---------- LATTICINI / PROTEINE COLAZIONE ----------
    { id: 'greco', n: 'Yogurt greco 0%', g: 'dairy', k: 57, p: 10, c: 4, f: 0, t: ['milk', 'veg'], m: 'bs' },
    { id: 'skyr', n: 'Skyr', g: 'dairy', k: 63, p: 11, c: 4, f: 0.2, t: ['milk', 'veg'], m: 'bs' },
    { id: 'latte', n: 'Latte parzialmente scremato', g: 'dairy', k: 46, p: 3.5, c: 5, f: 1.6, t: ['milk', 'veg'], m: 'bs' },
    { id: 'fiocchi', n: 'Fiocchi di latte', g: 'dairy', k: 98, p: 11, c: 3.4, f: 4.3, t: ['milk', 'veg'], m: 'bsld' },
    { id: 'ricotta', n: 'Ricotta vaccina', g: 'dairy', k: 146, p: 8.8, c: 3.5, f: 10.9, t: ['milk', 'veg'], m: 'bsld' },
    { id: 'yogsoia', n: 'Yogurt di soia bianco', g: 'dairy', k: 52, p: 4, c: 2.5, f: 2.3, t: ['soy', 'veg', 'vegan'], m: 'bs' },
    { id: 'lattesoia', n: 'Bevanda di soia', g: 'dairy', k: 40, p: 3.3, c: 2.5, f: 1.8, t: ['soy', 'veg', 'vegan'], m: 'bs' },
    { id: 'whey', n: 'Proteine whey (polvere)', g: 'dairy', k: 380, p: 78, c: 7, f: 5, t: ['milk', 'veg', 'supplement'], m: 'bs', u: { n: 'scoop', g: 30 } },
    { id: 'pea', n: 'Proteine vegetali in polvere', g: 'dairy', k: 370, p: 80, c: 4, f: 6, t: ['veg', 'vegan', 'supplement'], m: 'bs', u: { n: 'scoop', g: 30 } },

    // ---------- CARBOIDRATI (primi / contorni amidacei) ----------
    { id: 'riso', n: 'Riso basmati', g: 'carb', k: 350, p: 7.5, c: 78, f: 0.6, t: ['veg', 'vegan'], m: 'ld' },
    { id: 'risoint', n: 'Riso integrale', g: 'carb', k: 350, p: 7.5, c: 72, f: 2.7, t: ['veg', 'vegan'], m: 'ld' },
    { id: 'pasta', n: 'Pasta di semola', g: 'carb', k: 353, p: 12, c: 72, f: 1.4, t: ['gluten', 'veg', 'vegan'], m: 'ld' },
    { id: 'pastaint', n: 'Pasta integrale', g: 'carb', k: 340, p: 13.4, c: 66, f: 2.5, t: ['gluten', 'veg', 'vegan'], m: 'ld' },
    { id: 'pastasg', n: 'Pasta senza glutine (mais/riso)', g: 'carb', k: 355, p: 7, c: 79, f: 1.5, t: ['veg', 'vegan'], m: 'ld' },
    { id: 'quinoa', n: 'Quinoa', g: 'carb', k: 368, p: 14.1, c: 64.2, f: 6.1, t: ['veg', 'vegan'], m: 'ld' },
    { id: 'farro', n: 'Farro', g: 'carb', k: 335, p: 15.1, c: 67.1, f: 2.5, t: ['gluten', 'veg', 'vegan'], m: 'ld' },
    { id: 'orzo', n: 'Orzo perlato', g: 'carb', k: 319, p: 10.4, c: 70.5, f: 1.4, t: ['gluten', 'veg', 'vegan'], m: 'ld' },
    { id: 'couscous', n: 'Cous cous', g: 'carb', k: 360, p: 12.8, c: 72.4, f: 0.6, t: ['gluten', 'veg', 'vegan'], m: 'ld' },
    { id: 'saraceno', n: 'Grano saraceno', g: 'carb', k: 343, p: 13.3, c: 71.5, f: 3.4, t: ['veg', 'vegan'], m: 'ld' },
    { id: 'patate', n: 'Patate', g: 'carb', k: 80, p: 2, c: 17.5, f: 0.1, t: ['veg', 'vegan'], m: 'ld' },
    { id: 'patdolci', n: 'Patate dolci', g: 'carb', k: 86, p: 1.6, c: 20.1, f: 0.1, t: ['veg', 'vegan'], m: 'ld' },
    { id: 'pane', n: 'Pane integrale', g: 'carb', k: 224, p: 7.5, c: 48.5, f: 1.3, t: ['gluten', 'veg', 'vegan'], m: 'bsld' },

    // ---------- CARBOIDRATI COLAZIONE / SPUNTINO ----------
    { id: 'avena', n: 'Fiocchi d’avena', g: 'bcarb', k: 372, p: 13, c: 60, f: 7, t: ['gluten', 'veg', 'vegan'], m: 'bs' },
    { id: 'fette', n: 'Fette biscottate integrali', g: 'bcarb', k: 390, p: 12, c: 71, f: 6, t: ['gluten', 'veg', 'vegan'], m: 'bs', u: { n: 'fetta', g: 10 } },
    { id: 'gallette', n: 'Gallette di riso', g: 'bcarb', k: 380, p: 8, c: 81, f: 3, t: ['veg', 'vegan'], m: 'bs', u: { n: 'galletta', g: 8 } },
    { id: 'cornflakes', n: 'Corn flakes', g: 'bcarb', k: 375, p: 7, c: 84, f: 0.9, t: ['veg', 'vegan'], m: 'bs' },
    { id: 'cremariso', n: 'Crema di riso', g: 'bcarb', k: 360, p: 7, c: 80, f: 1, t: ['veg', 'vegan'], m: 'bs' },
    { id: 'miele', n: 'Miele', g: 'bcarb', k: 304, p: 0.3, c: 82, f: 0, t: ['veg'], m: 'bs' },

    // ---------- GRASSI ----------
    { id: 'olio', n: 'Olio extravergine d’oliva', g: 'fat', k: 899, p: 0, c: 0, f: 99.9, t: ['veg', 'vegan'], m: 'ld', u: { n: 'cucchiaio', g: 10 } },
    { id: 'mandorle', n: 'Mandorle', g: 'fat', k: 603, p: 22, c: 4.6, f: 55.3, t: ['nuts', 'veg', 'vegan'], m: 'bs' },
    { id: 'noci', n: 'Noci', g: 'fat', k: 689, p: 14.3, c: 5.1, f: 68.1, t: ['nuts', 'veg', 'vegan'], m: 'bs' },
    { id: 'nocciole', n: 'Nocciole', g: 'fat', k: 655, p: 13.8, c: 6.1, f: 64.1, t: ['nuts', 'veg', 'vegan'], m: 'bs' },
    { id: 'burroarachidi', n: 'Burro d’arachidi 100%', g: 'fat', k: 600, p: 25, c: 12, f: 50, t: ['peanuts', 'veg', 'vegan'], m: 'bs' },
    { id: 'semi', n: 'Semi misti (zucca, girasole)', g: 'fat', k: 580, p: 25, c: 10, f: 48, t: ['veg', 'vegan'], m: 'bsld' },
    { id: 'avocado', n: 'Avocado', g: 'fat', k: 160, p: 2, c: 1.8, f: 14.7, t: ['veg', 'vegan'], m: 'bsld' },
    { id: 'cioccolato', n: 'Cioccolato fondente 85%', g: 'fat', k: 600, p: 11, c: 19, f: 51, t: ['veg', 'vegan'], m: 'bs' },
    { id: 'parmigiano', n: 'Parmigiano Reggiano', g: 'fat', k: 392, p: 33.5, c: 0, f: 28.1, t: ['milk', 'veg'], m: 'ld' },

    // ---------- FRUTTA ----------
    { id: 'mela', n: 'Mela', g: 'fruit', k: 52, p: 0.3, c: 13.8, f: 0.2, t: ['veg', 'vegan'], m: 'bs' },
    { id: 'banana', n: 'Banana', g: 'fruit', k: 89, p: 1.1, c: 22.8, f: 0.3, t: ['veg', 'vegan'], m: 'bs' },
    { id: 'arancia', n: 'Arancia', g: 'fruit', k: 47, p: 0.9, c: 11.8, f: 0.1, t: ['veg', 'vegan'], m: 'bs' },
    { id: 'kiwi', n: 'Kiwi', g: 'fruit', k: 61, p: 1.1, c: 14.7, f: 0.5, t: ['veg', 'vegan'], m: 'bs' },
    { id: 'bosco', n: 'Frutti di bosco', g: 'fruit', k: 50, p: 0.9, c: 11, f: 0.3, t: ['veg', 'vegan'], m: 'bs' },
    { id: 'pera', n: 'Pera', g: 'fruit', k: 57, p: 0.4, c: 15, f: 0.1, t: ['veg', 'vegan'], m: 'bs' },
    { id: 'fragole', n: 'Fragole', g: 'fruit', k: 32, p: 0.7, c: 7.7, f: 0.3, t: ['veg', 'vegan'], m: 'bs' },
    { id: 'ananas', n: 'Ananas', g: 'fruit', k: 50, p: 0.5, c: 13, f: 0.1, t: ['veg', 'vegan'], m: 'bs' },

    // ---------- VERDURA ----------
    { id: 'zucchine', n: 'Zucchine', g: 'veg', k: 17, p: 1.2, c: 3.1, f: 0.3, t: ['veg', 'vegan'], m: 'ld' },
    { id: 'broccoli', n: 'Broccoli', g: 'veg', k: 34, p: 2.8, c: 6.6, f: 0.4, t: ['veg', 'vegan'], m: 'ld' },
    { id: 'insalata', n: 'Insalata mista', g: 'veg', k: 15, p: 1.4, c: 2.9, f: 0.2, t: ['veg', 'vegan'], m: 'ld' },
    { id: 'spinaci', n: 'Spinaci', g: 'veg', k: 23, p: 2.9, c: 3.6, f: 0.4, t: ['veg', 'vegan'], m: 'ld' },
    { id: 'pomodori', n: 'Pomodori', g: 'veg', k: 18, p: 0.9, c: 3.9, f: 0.2, t: ['veg', 'vegan'], m: 'ld' },
    { id: 'fagiolini', n: 'Fagiolini', g: 'veg', k: 31, p: 1.8, c: 7, f: 0.2, t: ['veg', 'vegan'], m: 'ld' },
    { id: 'carote', n: 'Carote', g: 'veg', k: 41, p: 0.9, c: 9.6, f: 0.2, t: ['veg', 'vegan'], m: 'ld' },
    { id: 'peperoni', n: 'Peperoni', g: 'veg', k: 26, p: 1, c: 6, f: 0.3, t: ['veg', 'vegan'], m: 'ld' },
    { id: 'melanzane', n: 'Melanzane', g: 'veg', k: 25, p: 1, c: 5.9, f: 0.2, t: ['veg', 'vegan'], m: 'ld' },
    { id: 'cavolfiore', n: 'Cavolfiore', g: 'veg', k: 25, p: 1.9, c: 5, f: 0.3, t: ['veg', 'vegan'], m: 'ld' },
    { id: 'funghi', n: 'Funghi champignon', g: 'veg', k: 22, p: 3.1, c: 3.3, f: 0.3, t: ['veg', 'vegan'], m: 'ld' },
  ];

  const GROUPS = {
    protein: { label: 'Proteine (secondi)', primary: 'p', shop: 'Carne, pesce, uova e legumi' },
    cured: { label: 'Affettati', primary: 'p', shop: 'Salumi e affettati' },
    dairy: { label: 'Latticini e proteine colazione', primary: 'p', shop: 'Latticini' },
    carb: { label: 'Carboidrati', primary: 'c', shop: 'Cereali, pasta, pane e tuberi' },
    bcarb: { label: 'Carboidrati colazione', primary: 'c', shop: 'Colazione' },
    fat: { label: 'Grassi', primary: 'f', shop: 'Condimenti, frutta secca e semi' },
    fruit: { label: 'Frutta', primary: 'c', shop: 'Frutta' },
    veg: { label: 'Verdura', primary: 'k', shop: 'Verdura' },
  };
  /* gruppi "affini" proposti come seconda scelta nella sostituzione */
  const RELATED = { protein: ['cured', 'dairy'], cured: ['protein'], dairy: ['protein', 'cured'], carb: ['bcarb'], bcarb: ['carb', 'fruit'], fat: [], fruit: ['bcarb'], veg: [] };

  const ALLERGENS = {
    gluten: 'Glutine', milk: 'Latte e lattosio', egg: 'Uova', fish: 'Pesce', shellfish: 'Crostacei',
    nuts: 'Frutta a guscio', peanuts: 'Arachidi', soy: 'Soia',
  };
  const DIETS = {
    omnivore: { label: 'Onnivora', excl: [] },
    pescatarian: { label: 'Pescetariana', excl: ['meat'] },
    vegetarian: { label: 'Vegetariana', excl: ['meat', 'fish', 'shellfish'] },
    vegan: { label: 'Vegana', excl: ['meat', 'fish', 'shellfish', 'egg', 'milk'] },
  };

  let custom = [];
  function setCustom(list) { custom = (list || []).map((f) => ({ ...f, custom: true })); }
  function all() { return LIST.concat(custom); }
  function get(id) { return LIST.find((f) => f.id === id) || custom.find((f) => f.id === id); }

  /* Alimenti consentiti al profilo (dieta, allergie, cibi sgraditi) */
  function allowed(bio) {
    const excl = new Set([...(DIETS[bio.diet] || DIETS.omnivore).excl, ...(bio.allergens || [])]);
    const dislikes = new Set(bio.dislikes || []);
    const words = String(bio.dislikesText || '').split(/[,;\n]/).map((w) => U.normName(w)).filter((w) => w.length > 2);
    return all().filter((f) => {
      if (dislikes.has(f.id)) return false;
      if ((f.t || []).some((t) => excl.has(t))) return false;
      const nn = U.normName(f.n);
      if (words.some((w) => nn.includes(w))) return false;
      return true;
    });
  }

  function macrosFor(food, grams) {
    const r = grams / 100;
    return { k: food.k * r, p: food.p * r, c: food.c * r, f: food.f * r };
  }
  function unitText(food, grams) {
    if (!food || !food.u) return '';
    const n = grams / food.u.g;
    if (n < 0.5) return '';
    const rounded = Math.round(n * 2) / 2;
    return `≈ ${U.fmt(rounded, 1)} ${food.u.n}${rounded > 1 && !food.u.n.endsWith('o') ? '' : ''}`;
  }

  return { LIST, GROUPS, RELATED, ALLERGENS, DIETS, setCustom, all, get, allowed, macrosFor, unitText };
})();
