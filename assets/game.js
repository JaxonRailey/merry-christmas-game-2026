/* ==========================================================
   Merry Christmas Game
   - Generatore procedurale di livelli
   - Solver brute-force (unicità della soluzione garantita)
   - Interfaccia a 3 schermate: presentazione → gioco → auguri
   ========================================================== */
'use strict';

/* ---------- Configurazione difficoltà ---------- */
const DIFFS = {
  easy: {
    key: 'easy', label: 'Facile', rows: 3, cols: 3,
    types: ['accuse', 'rel'],               // niente posizioni: ognuno parla di sé o di un altro (vedi easyClues)
  },
  medium: {
    key: 'medium', label: 'Medio', rows: 3, cols: 3,
    types: ['neighbors', 'accuse', 'rowCount', 'colCount', 'rel', 'duo', 'cmp', 'otherNb', 'zone'],
    special: ['duo', 'cmp', 'otherNb', 'zone'], minSpecial: 5,
    grade: 1                              // serve almeno un «supponiamo che», mai uno dentro l'altro
  },
  hard: {
    key: 'hard', label: 'Difficile', rows: 3, cols: 3,
    types: ['neighbors', 'accuse', 'rel', 'duo', 'otherNb', 'nbPar', 'rowPar', 'colPar', 'cmp', 'zone'],
    special: ['nbPar'], minSpecial: 2,
    grade: 2                              // servono supposizioni una dentro l'altra
  }
};

/* [emoji, nome da mostrare, "riferimento" nelle frasi, genere] */
const CHARACTERS = [
  ['elf', 'Elfo', 'l’elfo', 'm'], ['reindeer', 'Renna', 'la renna', 'f'],
  ['snowman', 'Pupazzo di neve', 'il pupazzo', 'm'], ['ginger', 'Pan di zenzero', 'l’omino di zenzero', 'm'],
  ['tree', 'Albero', 'l’albero', 'm'], ['polar', 'Orso polare', 'l’orso polare', 'm'],
  ['owl', 'Gufo', 'il gufo', 'm'], ['teddy', 'Orsacchiotto', 'l’orsacchiotto', 'm'], ['fox', 'Volpe artica', 'la volpe', 'f']
];

/* ---------- Utilità ---------- */
const rnd = n => Math.floor(Math.random() * n);
const pick = arr => arr[rnd(arr.length)];
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const rowLetter = r => String.fromCharCode(65 + r);
const coord = (i, g) => rowLetter(Math.floor(i / g.cols)) + (i % g.cols + 1);
const rowCells = (r, g) => Array.from({ length: g.cols }, (_, c) => r * g.cols + c);
const colCells = (c, g) => Array.from({ length: g.rows }, (_, r) => r * g.cols + c);
function neighborsOf(i, g) {
  const r = Math.floor(i / g.cols), c = i % g.cols, out = [];
  if (r > 0) out.push(i - g.cols);
  if (r < g.rows - 1) out.push(i + g.cols);
  if (c > 0) out.push(i - 1);
  if (c < g.cols - 1) out.push(i + 1);
  return out;
}
const countBad = (cfg, cells) => cells.reduce((s, k) => s + (cfg[k] ? 1 : 0), 0);
function otherValue(max, actual) {            // numero casuale in 0..max diverso da actual
  let v;
  do { v = rnd(max + 1); } while (v === actual);
  return v;
}

/* indizi che indicano una posizione: al massimo MAX_PLACES per griglia, il resto parla di persone */
const PLACES = ['rowCount', 'colCount', 'rowPar', 'colPar', 'cmp', 'zone'], MAX_PLACES = 2, MAX_SAME = 2;
/* sceglie il tipo per la casella i: niente più di MAX_SAME frasi dello stesso tipo, né troppe posizioni */
function pickType(pool, clues, i) {
  const used = clues.filter((c, k) => k !== i && c).map(c => c.type);
  const full = used.filter(t => PLACES.includes(t)).length >= MAX_PLACES;
  const free = pool.filter(t => !(full && PLACES.includes(t)) && used.filter(u => u === t).length < MAX_SAME);
  return free.length ? pick(free) : 'accuse';
}
/* zone della griglia 3×3 */
const ZONES = { corners: [0, 2, 6, 8], cross: [1, 3, 4, 5, 7] };
const lineCells = (axis, l, g) => axis === 'row' ? rowCells(l, g) : colCells(l, g);
/* le caselle di cui un indizio conta gli infiltrati (null se non è un conteggio) */
function counted(cl, g) {
  switch (cl.type) {
    case 'rowCount': return rowCells(cl.line, g);
    case 'colCount': return colCells(cl.line, g);
    case 'otherNb':  return neighborsOf(cl.target, g);
    case 'zone':     return ZONES[cl.zone];
  }
  return null;
}
/* «siamo infiltrati tutti, me compreso»: è accusarsi da sé, anche se detto da chi mente */
function confesses(cl, g) {
  const set = counted(cl, g);
  return !!set && set.includes(cl.self) && cl.n === set.length;
}

/* ---------- Indizi ----------
   Ogni indizio: { type, self, ...parametri }.
   evalClue(clue, cfg, g) → true/false: verità dell'affermazione
   quando cfg[k] === true significa "casella k è un infiltrato".       */
function evalClue(cl, cfg, g) {
  switch (cl.type) {
    case 'neighbors': return countBad(cfg, neighborsOf(cl.self, g)) === cl.n;
    case 'accuse':    return cfg[cl.target] === cl.bad;
    case 'rowCount':  return countBad(cfg, rowCells(cl.line, g)) === cl.n;
    case 'colCount':  return countBad(cfg, colCells(cl.line, g)) === cl.n;
    case 'rel':       return (cfg[cl.self] === cfg[cl.target]) === cl.same;
    case 'duo':       return cl.mode === 'same' ? cfg[cl.a] === cfg[cl.b] : cl.mode === 'one' ? cfg[cl.a] !== cfg[cl.b] : cfg[cl.a] || cfg[cl.b];
    case 'cmp': {
      const x = countBad(cfg, lineCells(cl.axis, cl.l1, g)), y = countBad(cfg, lineCells(cl.axis, cl.l2, g));
      return cl.mode === 'more' ? x > y : x === y;
    }
    case 'nbPar':     return (countBad(cfg, neighborsOf(cl.target, g)) % 2 === 1) === cl.odd;
    case 'otherNb':
    case 'zone':      return countBad(cfg, counted(cl, g)) === cl.n;
    case 'rowPar':    return (countBad(cfg, rowCells(cl.line, g)) % 2 === 1) === cl.odd;
    case 'colPar':    return (countBad(cfg, colCells(cl.line, g)) % 2 === 1) === cl.odd;
  }
  return false;
}

const CLUE_LEN = 44;   // lunghezza obiettivo: così tutte le deposizioni occupano due righe simili
const CLUE_TOL = 7;    // scarto ammesso, per variare le frasi
const CLUE_MAX = 60;   // lunghezza massima di una deposizione
const GENERIC_FRAMES = ['Ve lo giuro: {c}!', 'Parola mia: {c}.', 'Fidatevi: {c}.'];   // solo per i test in Node, dove phrases.js non c'è
const upFirst = t => t.charAt(0).toUpperCase() + t.slice(1);
const lowFirst = t => t.charAt(0).toLowerCase() + t.slice(1);

/* Sceglie a caso tra le frasi vicine alla lunghezza obiettivo (entro tol); se nessuna lo è, prende la più vicina. */
function bestClue(cands, tol = CLUE_TOL) {
  const d = t => Math.abs(t.length - CLUE_LEN), best = Math.min(...cands.map(d));
  return pick(cands.filter(t => d(t) <= Math.max(best, tol)));
}
function dress(claims) {
  const out = [];
  GENERIC_FRAMES.forEach(f => claims.forEach(c => out.push(f.replace('{c}', lowFirst(c)).replace('{C}', upFirst(c)))));
  return bestClue(out);
}

/* L'indizio, detto in prima persona dal personaggio cl.self (frase senza maiuscola né punto) */
function clueClaims(cl, g, ch) {
  const ref = i => ch[i][2];
  const good = i => ch[i][3] === 'f' ? 'onesta' : 'onesto';
  const bad = i => ch[i][3] === 'f' ? 'un’infiltrata' : 'un infiltrato';
  const there = n => n === 0 ? 'non c’è nessun infiltrato' : n === 1 ? 'c’è un solo infiltrato' : 'ci sono ' + n + ' infiltrati';
  const area = cl.type === 'rowCount' || cl.type === 'rowPar' ? 'riga ' + rowLetter(cl.line) : 'colonna ' + (cl.line + 1);
  switch (cl.type) {
    case 'duo': return [ref(cl.a) + (cl.mode === 'same' ? ' e ' + ref(cl.b) + ' sono alleati' : cl.mode === 'one' ? ' e ' + ref(cl.b) + ' sono rivali' : ' o ' + ref(cl.b) + ' è infiltrato')];
    case 'cmp': return ['la ' + (cl.axis === 'row' ? 'riga ' + rowLetter(cl.l1) : 'colonna ' + (cl.l1 + 1)) + (cl.mode === 'more' ? ' ne ha più della ' : ' ne ha quanti la ') + (cl.axis === 'row' ? rowLetter(cl.l2) : cl.l2 + 1)];
    case 'nbPar': return [ref(cl.target) + ' ha vicini infiltrati in numero ' + (cl.odd ? 'dispari' : 'pari')];
    case 'otherNb': return [ref(cl.target) + ' ha ' + cl.n + ' vicini infiltrati'];
    case 'zone': return [(cl.zone === 'corners' ? 'agli angoli' : 'nella croce') + ' ci sono ' + cl.n + ' infiltrati'];
    case 'neighbors':
      return cl.n === 0 ? ['nessun vicino è un infiltrato', 'nessuno dei miei vicini è infiltrato']
           : cl.n === 1 ? ['ho un solo vicino infiltrato', 'un solo mio vicino è infiltrato']
           : ['ho ' + cl.n + ' vicini infiltrati', cl.n + ' dei miei vicini sono infiltrati'];
    case 'accuse': {
      const t = cl.target, r = ref(t);
      return cl.bad
        ? [r + ' è ' + bad(t), 'attenti, ' + r + ' è ' + bad(t)]
        : [r + ' è ' + good(t), 'vi assicuro che ' + r + ' è ' + good(t)];
    }
    case 'rowCount': case 'colCount': {
      const has = cl.n === 0 ? 'non ha infiltrati' : cl.n === 1 ? 'ha un solo infiltrato' : 'ha ' + cl.n + ' infiltrati';
      return ['nella ' + area + ' ' + there(cl.n), there(cl.n) + ' nella ' + area, 'la ' + area + ' ' + has];
    }
    case 'rel': {
      const r = ref(cl.target);
      return cl.same
        ? ['io e ' + r + ' siamo della stessa squadra', 'io e ' + r + ' siamo alleati']
        : ['io e ' + r + ' siamo di squadre opposte', 'io e ' + r + ' siamo rivali'];
    }
    case 'rowPar': case 'colPar': {
      const w = 'sono ' + (cl.odd ? 'dispari' : 'pari');
      return ['nella ' + area + ' gli infiltrati ' + w, 'gli infiltrati della ' + area + ' ' + w, 'in ' + area + ' gli infiltrati ' + w];
    }
  }
  return [];
}
/* Chiave del modello nella voce del personaggio (vedi VOICES in phrases.js) */
function clueKey(cl) {
  switch (cl.type) {
    case 'neighbors': return cl.n === 0 ? 'nb0' : cl.n === 1 ? 'nb1' : 'nbN';
    case 'accuse':    return cl.bad ? 'acBad' : 'acGood';
    case 'rowCount': case 'colCount': return cl.n === 0 ? 'c0' : cl.n === 1 ? 'c1' : 'cN';
    case 'rel':       return cl.same ? 'rs' : 'rd';
    case 'duo':       return cl.mode === 'same' ? 'duoSame' : cl.mode === 'one' ? 'duoOne' : 'duoAny';
    case 'cmp':       return cl.mode === 'more' ? 'cmpMore' : 'cmpEq';
    case 'nbPar':     return cl.odd ? 'nbOdd' : 'nbEven';
    case 'otherNb':   return cl.n === 0 ? 'on0' : cl.n === 1 ? 'on1' : 'onN';
    case 'zone':      return (cl.zone === 'corners' ? 'ang' : 'cro') + (cl.n === 0 ? '0' : cl.n === 1 ? '1' : 'N');
    default:          return cl.odd ? 'po' : 'pe';
  }
}
/* Deposizione scritta nella voce del personaggio (null solo se manca phrases.js) */
function voiceClue(cl, g, ch) {
  const v = typeof VOICES !== 'undefined' && VOICES[ch[cl.self][0]];
  const models = v && (cl.easy ? v.easy : v.says)[clueKey(cl)];
  if (!models) return null;
  const f = cl.target === undefined ? 0 : ch[cl.target][3] === 'f' ? 1 : 0;
  const r = cl.target === undefined ? '' : ch[cl.target][2];
  const area = cl.type === 'rowCount' || cl.type === 'rowPar' ? 'riga ' + rowLetter(cl.line) : 'colonna ' + (cl.line + 1);
  const map = { r: r, R: upFirst(r), bad: v.bad[f], good: v.good[f], sg: v.sg, pl: v.pl, apl: v.apl, n: cl.n, area: area };
  const out = models.map(m => m.replace(/\{(\w+)\}/g, (_, k) => map[k]).replace(/^./, c => c.toUpperCase()));
  return bestClue(out);
}
/* Indizi complessi: frase comune (EXTRA) con il lessico e l'intercalare del personaggio.
   L'intercalare fa riconoscere chi parla: manca solo se con ogni intercalare la frase supera CLUE_MAX. */
function extraClue(cl, g, ch) {
  if (typeof EXTRA === 'undefined' || !EXTRA[clueKey(cl)]) return null;
  const id = ch[cl.self][0], v = VOICES[id], name = i => i === undefined ? '' : ch[i][2];
  const line = l => cl.axis === 'row' ? 'riga ' + rowLetter(l) : 'colonna ' + (l + 1);
  const map = { x: name(cl.a !== undefined ? cl.a : cl.target), y: name(cl.b), sg: v.sg, pl: v.pl, n: cl.n,
    a: cl.axis ? line(cl.l1) : '', b: cl.axis ? line(cl.l2) : '' };
  const bodies = EXTRA[clueKey(cl)].map(m => m.replace(/\{(\w+)\}/g, (_, k) => map[k]));
  const voiced = PREFIX[id].flatMap(p => bodies.map(b => p + b)).filter(t => t.length <= CLUE_MAX);
  const tol = cl.type === 'nbPar' ? CLUE_MAX - CLUE_LEN : CLUE_TOL;      // vicini pari o dispari: frasi lunghe, valgono tutte quelle entro CLUE_MAX
  return bestClue((voiced.length ? voiced : bodies)
    .map(t => upFirst(t).replace(/([!?] )(.)/g, (_, p, c) => p + c.toUpperCase())), tol);
}
function clueText(cl, g, ch) {
  const extra = extraClue(cl, g, ch);
  if (extra) return extra;
  return voiceClue(cl, g, ch) || dress(clueClaims(cl, g, ch));
}

/* Crea un indizio per la casella i, vero (wantTrue) o falso rispetto alla soluzione sol */
function makeClue(type, i, wantTrue, sol, g) {
  const n = g.rows * g.cols;
  const otherCell = () => { let t; do { t = rnd(n); } while (t === i); return t; };
  switch (type) {
    case 'duo': case 'cmp': case 'otherNb': case 'nbPar': case 'zone': {
      const others = [...Array(n).keys()].filter(k => k !== i);
      for (let t = 0; t < 60; t++) {                    // parametri a caso finché la frase è vera (o falsa) come serve
        const cl = { type, self: i };
        if (type === 'duo') { const [a, b] = shuffle(others); Object.assign(cl, { a, b, mode: pick(['same', 'one', 'any']) }); }
        if (type === 'cmp') { const [l1, l2] = shuffle([0, 1, 2]); Object.assign(cl, { axis: pick(['row', 'col']), l1, l2, mode: pick(['more', 'eq']) }); }
        if (type === 'otherNb') { cl.target = pick(others); cl.n = rnd(neighborsOf(cl.target, g).length + 1); }
        if (type === 'nbPar') { cl.target = pick(others); cl.odd = Math.random() < .5; }
        if (type === 'zone') { cl.zone = pick(['corners', 'cross']); cl.n = rnd(ZONES[cl.zone].length + 1); }
        if (evalClue(cl, sol, g) === wantTrue && !confesses(cl, g)) return cl;
      }
      return makeClue('accuse', i, wantTrue, sol, g);
    }
    case 'neighbors': {
      const nb = neighborsOf(i, g), actual = countBad(sol, nb);
      return { type, self: i, n: wantTrue ? actual : otherValue(nb.length, actual) };
    }
    case 'accuse': {
      const target = otherCell();
      return { type, self: i, target, bad: wantTrue ? sol[target] : !sol[target] };
    }
    case 'rowCount': {
      const line = rnd(g.rows), actual = countBad(sol, rowCells(line, g));
      const cl = { type, self: i, line, n: wantTrue ? actual : otherValue(g.cols, actual) };
      return confesses(cl, g) ? makeClue('accuse', i, wantTrue, sol, g) : cl;
    }
    case 'colCount': {
      const line = rnd(g.cols), actual = countBad(sol, colCells(line, g));
      const cl = { type, self: i, line, n: wantTrue ? actual : otherValue(g.rows, actual) };
      return confesses(cl, g) ? makeClue('accuse', i, wantTrue, sol, g) : cl;
    }
    case 'rel': {
      const target = otherCell(), actual = sol[i] === sol[target];
      return { type, self: i, target, same: wantTrue ? actual : !actual };
    }
    case 'rowPar': {
      const line = rnd(g.rows), odd = countBad(sol, rowCells(line, g)) % 2 === 1;
      return { type, self: i, line, odd: wantTrue ? odd : !odd };
    }
    case 'colPar': {
      const line = rnd(g.cols), odd = countBad(sol, colCells(line, g)) % 2 === 1;
      return { type, self: i, line, odd: wantTrue ? odd : !odd };
    }
  }
  return null;
}

/* ---------- SOLVER brute-force ----------
   Prova tutte le 2^n combinazioni Onesto/Infiltrato. Una combinazione è valida
   se ogni personaggio onesto dice il vero e ogni infiltrato mente.
   Restituisce al massimo `limit` soluzioni.                                */
function solve(clues, g, limit) {
  const n = g.rows * g.cols, total = 1 << n, found = [], cfg = new Array(n);
  for (let mask = 0; mask < total; mask++) {
    for (let k = 0; k < n; k++) cfg[k] = ((mask >> k) & 1) === 1;
    let ok = true;
    for (let k = 0; k < n; k++) {
      if (evalClue(clues[k], cfg, g) === cfg[k]) { ok = false; break; }   // Onesto ⇒ vero, Infiltrato ⇒ falso
    }
    if (ok) {
      found.push(cfg.slice());
      if (found.length >= limit) break;
    }
  }
  return found;
}
const countSolutions = (clues, g, limit = 2) => solve(clues, g, limit).length;

/* ---------- Facile: ognuno parla di sé o di un altro ----------
   Solo accuse, difese e «io e un altro, stessa squadra o no». Nessuno si accusa da sé.
   Il generatore ritenta finché la soluzione è unica. */
const easyClues = (sol, cfg) => sol.map((bad, i) =>
  Object.assign(makeClue(pick(cfg.types), i, !bad, sol, cfg), { easy: true }));

/* ---------- Quanto è difficile ----------
   Ragiona come un giocatore: un indizio alla volta, poi «supponiamo che…».
   0 = basta leggere, 1 = servono supposizioni, 2 = non bastano nemmeno quelle (una dentro l'altra). */
function grade(clues, g) {
  const n = g.rows * g.cols, all = [...Array(1 << n).keys()];
  const fits = clues.map((cl, i) => all.filter(m => {
    const cfg = Array.from({ length: n }, (_, k) => (m >> k & 1) === 1);
    return evalClue(cl, cfg, g) !== cfg[i];
  }));
  const propagate = k => {                              // k = { mask: caselle note, val: chi è infiltrato }
    for (let changed = true; changed;) {
      changed = false;
      for (const list of fits) {
        let and = -1, or = 0;
        for (const m of list) if ((m & k.mask) === k.val) { and &= m; or |= m; }
        if (and === -1 && !or) return false;            // contraddizione
        const sure = ((and | ~or) & ((1 << n) - 1)) & ~k.mask;
        if (sure) { k.mask |= sure; k.val |= and & sure; changed = true; }
      }
    }
    return true;
  };
  const k = { mask: 0, val: 0 }, full = (1 << n) - 1;
  propagate(k);
  let level = 0;
  for (let stuck = false; k.mask !== full && !stuck;) {
    stuck = true;
    for (let j = 0; j < n && stuck; j++) {
      const bit = 1 << j;
      if (k.mask & bit) continue;
      for (const v of [bit, 0]) {
        if (propagate({ mask: k.mask | bit, val: k.val | v })) continue;
        k.mask |= bit; k.val |= bit ^ v; propagate(k);  // l'ipotesi cade: è vero il contrario
        level = 1; stuck = false;
        break;
      }
    }
  }
  return k.mask === full ? level : 2;
}

/* ---------- Generatore ---------- */
function generateLevel(diffKey) {
  const g = DIFFS[diffKey], n = g.rows * g.cols;

  for (let attempt = 0; attempt < 5000; attempt++) {
    // 1. soluzione casuale (né troppo pochi né troppi infiltrati)
    const nBad = Math.max(2, Math.floor(n * 0.3)) + rnd(Math.ceil(n * 0.25));
    const sol = shuffle(Array.from({ length: n }, (_, k) => k < nBad));

    if (diffKey === 'easy') {
      const clues = easyClues(sol, g);
      if (countSolutions(clues, g) === 1) return buildLevel(diffKey, g, sol, clues);
      continue;
    }

    // 2. un indizio per casella: vero se onesta, falso se infiltrata
    const special = new Set(shuffle([...Array(n).keys()]).slice(0, g.minSpecial));
    const clues = [];
    for (let i = 0; i < n; i++) {
      const pool = special.has(i) ? g.special : g.types;
      clues.push(makeClue(pickType(pool, clues, i), i, !sol[i], sol, g));
    }

    // 3. riparazione: finché esiste un'altra soluzione, cambia un indizio che non la elimina
    for (let iter = 0; iter < 250; iter++) {
      const sols = solve(clues, g, 2);
      if (sols.length === 1) {
        const usedSpecial = clues.filter(c => g.special.includes(c.type)).length;
        if (usedSpecial >= g.minSpecial && (g.grade === undefined || grade(clues, g) === g.grade)) return buildLevel(diffKey, g, sol, clues);
        break;
      }
      const alt = sols.find(s => s.some((v, k) => v !== sol[k]));
      if (!alt) break;
      const survivors = [];
      for (let i = 0; i < n; i++) if (evalClue(clues[i], alt, g) !== alt[i]) survivors.push(i);
      const i = pick(survivors);
      for (let t = 0; t < 40; t++) {
        const cand = makeClue(pickType(g.types, clues, i), i, !sol[i], sol, g);
        if (evalClue(cand, alt, g) === alt[i]) { clues[i] = cand; break; }   // ora l'altra soluzione cade
      }
    }
  }
  throw new Error('Impossibile generare un livello valido');
}

function buildLevel(diffKey, g, sol, clues) {
  const chars = shuffle(CHARACTERS);
  return {
    diff: diffKey, g, sol, clues,
    cells: clues.map((cl, i) => ({
      coord: coord(i, g), id: chars[i % chars.length][0], name: chars[i % chars.length][1], ref: chars[i % chars.length][2], gender: chars[i % chars.length][3],
      text: clueText(cl, g, chars)
    }))
  };
}

/* Esporta per i test in Node */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { DIFFS, generateLevel, solve, countSolutions, evalClue, makeClue, grade, confesses };
}

/* ==========================================================
   INTERFACCIA (solo nel browser)
   ========================================================== */
if (typeof document !== 'undefined') {
  const $ = id => document.getElementById(id);
  const sv = (id, cls) => '<svg class="' + (cls || 'ico') + '" aria-hidden="true"><use href="#' + id + '"/></svg>';
  const screens = { intro: $('screen-intro'), game: $('screen-game'), scene: $('screen-scene'), end: $('screen-end') };

  // modalità debug: ?debug nell'URL mostra su ogni casella se il personaggio è sincero (S) o bugiardo (B)
  const DEBUG = new URLSearchParams(window.location.search).has('debug');

  const S = {
    diff: 'easy', level: null, marks: [], locked: [],
    hints: 0, checks: 0, start: 0, timer: null, over: false,
    run: 0                                      // cambia a ogni partita o ritorno al menu: annulla gli effetti rimasti in coda
  };

  /* --- neve (CSS animata, fiocchi generati una volta) --- */
  function makeSnow(count) {
    const box = $('snow');
    for (let i = 0; i < count; i++) {
      const f = document.createElement('i');
      f.className = 'flake';
      f.style.setProperty('--x', (Math.random() * 100).toFixed(1) + 'vw');
      f.style.setProperty('--s', (3 + Math.random() * 7).toFixed(1) + 'px');
      f.style.setProperty('--d', (8 + Math.random() * 12).toFixed(1) + 's');
      f.style.setProperty('--w', (Math.random() * 12 - 6).toFixed(1) + 'vw');
      f.style.setProperty('--o', (0.35 + Math.random() * 0.55).toFixed(2));
      f.style.animationDelay = (-Math.random() * 20).toFixed(1) + 's';
      box.appendChild(f);
    }
  }

  /* nome giocatore da URL: ?user=<base64> oppure ?u=<base64> (solo nella home) */
  (function () {
    const p = new URLSearchParams(window.location.search);
    const raw = p.get('user') || p.get('u');
    if (!raw) return;
    let name = '';
    try {
      const bin = atob(raw.replace(/ /g, '+'));
      name = new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
    } catch (e) { return; }
    name = name.trim().slice(0, 40);
    if (!name) return;
    const title = document.querySelector('.wordmark');   // il saluto prende il posto di "Merry Christmas"
    title.querySelector('.w1').textContent = 'Ciao';
    title.querySelector('.w2').textContent = name;
    title.classList.add('named');
    title.classList.toggle('long', name.length > 12);
  })();

  function show(name) {
    Object.keys(screens).forEach(k => screens[k].classList.toggle('active', k === name));
    document.body.dataset.screen = name;
    document.body.classList.toggle('night', name === 'end');   // gli auguri restano nella notte della scena
    document.querySelector('meta[name="theme-color"]').content = name === 'end' ? '#0e1742' : '#a9d3f0';
    window.scrollTo(0, 0);
  }

  /* trova il font più grande (fino a `max`, se dato; altrimenti parte dalla misura del CSS)
     per cui il testo sta in al massimo N righe e non viene tagliato dalla card */
  function fitText(el, lines, max, min) {
    if (!el || !el.offsetParent) return;
    el.style.fontSize = '';
    const cs = getComputedStyle(el), lh = parseFloat(cs.lineHeight) / parseFloat(cs.fontSize) || 1.2;
    let size = max || parseFloat(cs.fontSize);
    min = min || 7;
    const inner = el.firstElementChild;                     // offsetHeight non risente delle animazioni in corso
    const tall = () => inner.offsetHeight > size * lh * (lines + .4);
    const clipped = () => max && el.scrollHeight > el.clientHeight + 1;
    el.style.fontSize = size + 'px';
    while (size > min && (tall() || clipped())) { size -= .5; el.style.fontSize = size + 'px'; }
    return size;
  }
  const CLUE_MIN_PX = 12;   // le deposizioni non scendono mai sotto questa dimensione (oltre le righe previste, il testo va a capo di più)
  function fitAll() {
    // stessa dimensione per tutte le card: vale la più piccola necessaria
    // mobile (< 700px): testo fino a 5 righe, conta lo spazio nella card · desktop: testo su 2 righe
    // sotto CLUE_MIN_PX non si scende: se il testo non ci sta, si rimpicciolisce l'avatar (data-tight da 1 a 3); se non basta la griglia scorre (4)
    const grid = $('grid');
    const clues = [...document.querySelectorAll('#grid .clue')];
    const mobile = window.matchMedia('(max-width: 699px)').matches;
    for (let tight = 0; tight <= 4; tight++) {
      grid.dataset.tight = tight;
      grid.parentElement.classList.toggle('scroll', tight === 4);   // 4: la griglia scorre
      const sizes = clues.map(e => fitText(e, mobile ? 5 : 3, mobile ? 16 : 19, CLUE_MIN_PX)).filter(Boolean);
      if (sizes.length) { const m = Math.min(...sizes); clues.forEach(e => { e.style.fontSize = m + 'px'; }); }
      if (!clues.some(e => e.scrollHeight > e.clientHeight + 1)) break;
    }
    fitText(document.querySelector('#message .msg-txt'), 2);
  }
  let fitRaf = 0;
  const fitSoon = () => { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(fitAll); };
  window.addEventListener('resize', fitSoon);

  function setMessage(text, kind, who) {
    const m = $('message');
    const av = m.querySelector('.msg-av');
    av.innerHTML = Cast.figure(who || 'santa');       // disegno nuovo: spariscono anche mossa ed effetti di chi parlava prima
    if (!who) av.classList.remove('m0', 'm1', 'm2');
    // le parole entrano una dopo l'altra
    const line = document.createElement('span');
    text.split(' ').forEach((w, i) => {
      if (i) line.append(' ');
      const s = document.createElement('span');
      s.className = 'w'; s.style.setProperty('--i', i); s.textContent = w;
      line.append(s);
    });
    m.querySelector('.msg-txt').replaceChildren(line);
    m.className = 'message ' + (kind || 'info');
    av.classList.remove('talk'); void av.getBoundingClientRect(); av.classList.add('talk');
    fitSoon();
    if (kind === 'err') { m.classList.remove('shake'); void m.offsetWidth; m.classList.add('shake'); }
  }


  /* --- avvio livello --- */
  function startLevel(diffKey) {
    if (FX.busy || dealing) return;
    S.diff = diffKey;
    S.run++;
    SFX.stop();
    SFX.play('ui');
    if (screens.game.classList.contains('active')) {       // nuova partita: le carte tornano a Babbo e si ridistribuiscono
      S.over = true;
      dealing = true;
      gather().then(() => { dealing = false; buildLevelUI(diffKey, 0); });
    } else {
      SFX.play('swish');
      FX.curtain(() => { show('game'); buildLevelUI(diffKey); }, 1.5);   // ingresso calmo, carte già al posto
    }
  }

  /* le carte scivolano da Babbo al loro posto e si posano senza rimbalzi */
  let dealing = false;
  const santaAt = () => FX.center($('message').querySelector('.msg-av'));
  function deal(wait) {
    const [sx, sy] = santaAt();
    [...$('grid').children].forEach((b, i) => {
      const [x, y] = FX.center(b);
      FX.play(b, [
        { transform: 'translate(' + (sx - x) * .45 + 'px,' + (sy - y) * .45 + 'px) scale(.7)', opacity: 0 },
        { opacity: 1, offset: .45 },
        { transform: 'none', opacity: 1 }
      ], { duration: 900, delay: wait * 1000 + i * 90, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'backwards' });
    });
  }
  /* il contrario: tornano a Babbo, le ultime per prime */
  function gather() {
    const [sx, sy] = santaAt(), cells = [...$('grid').children].reverse();
    return Promise.all(cells.map((b, i) => {
      const [x, y] = FX.center(b);
      return FX.over(FX.play(b, [
        { transform: 'none', easing: 'ease-out' },
        { transform: 'translate(0,-8px) scale(1.04)', offset: .25, easing: 'cubic-bezier(.6,0,.9,.5)' },
        { transform: 'translate(' + (sx - x) + 'px,' + (sy - y) + 'px) rotate(' + (i % 2 ? 25 : -25) + 'deg) scale(.15)', opacity: 0 }
      ], { duration: 480, delay: i * 40, fill: 'both' }));
    }));
  }

  function buildLevelUI(diffKey, wait) {
    {
      S.level = generateLevel(diffKey);
      const n = S.level.sol.length;
      S.marks = new Array(n).fill(0);
      S.locked = new Array(n).fill(false);
      S.checks = 0; S.over = false;
      renderGrid();
      const dealt = wait !== undefined;          // si distribuisce solo per una nuova partita
      if (dealt) SFX.play('deal');
      setMessage('Segna tutte le caselle con attenzione: quando sono giuste, si prosegue subito!', 'info');
      fitAll();
      if (dealt) deal(wait);
    }
  }

  const LABELS = ['Dubbio', 'Onesto', 'Infiltrato'];
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  const CLASSES = ['neutral', 'good', 'bad'];

  function renderGrid() {
    const { g, cells } = S.level, grid = $('grid');
    grid.style.setProperty('--cols', g.cols);
    grid.style.setProperty('--rows', g.rows);
    grid.dataset.cols = g.cols;
    grid.innerHTML = '';
    cells.forEach((c, i) => {
      const b = document.createElement('button');
      b.className = 'cell neutral';
      b.type = 'button';
      b.dataset.i = i;
      b.innerHTML =
        '<span class="coord">' + c.coord + '</span>' +
        '<span class="avatar">' + Cast.figure(c.id) + '</span>' +
        '<span class="who">' + c.name + '</span>' +
        '<span class="clue"><span>' + c.text + '</span></span>';
      if (DEBUG) {
        const d = document.createElement('span');
        d.className = 'dbg ' + (S.level.sol[i] ? 'dbg-liar' : 'dbg-honest');
        d.textContent = S.level.sol[i] ? 'B' : 'S';
        d.title = S.level.sol[i] ? 'Bugiardo' : 'Sincero';
        b.appendChild(d);
      }
      b.style.setProperty('--k', Math.floor(i / g.cols) + i % g.cols);      // diagonale: ritmo dell'onda finale
      b.querySelector('.avatar').style.setProperty('--d', '-' + (Math.random() * 5).toFixed(2) + 's');
      b.addEventListener('click', e => onCell(i, e));
      grid.appendChild(b);
      paintCell(i);
    });
  }

  function paintCell(i) {
    const b = $('grid').children[i], m = S.marks[i];
    b.classList.remove('neutral', 'good', 'bad');
    b.classList.add(CLASSES[m]);
    b.classList.toggle('locked', S.locked[i]);
    b.setAttribute('aria-label', S.level.cells[i].coord + ': ' + S.level.cells[i].name + ' dice ' +
      S.level.cells[i].text + ' Stato: ' + LABELS[m]);
  }

  /* il personaggio reagisce alla scelta con la sua mossa (cast.js), nella bottom bar e sulla carta;
     nella barra anche un segno: onesto = stelline (cuori per l'orsacchiotto), infiltrato = sudore, dubbio = '?' o un suo verso */
  const DOUBT = { reindeer: 'zzz', polar: 'zzz', tree: '…' };
  function actAvatar(m, id) {
    const av = $('message').querySelector('.msg-av');
    av.classList.remove('m0', 'm1', 'm2');
    av.classList.add('m' + m);
    Cast.act(av.querySelector('svg'), id, m, 120);
    const fx = document.createElement('i');
    fx.className = 'fx fx-' + m + (m === 1 && id === 'teddy' ? ' fx-love' : '');
    fx.innerHTML = m === 1 ? '<u></u><u></u><u></u>' : m === 2 ? '<u></u><u></u>' : '<u>' + (DOUBT[id] || '?') + '</u>';
    av.appendChild(fx);
    setTimeout(() => fx.remove(), 1300);
  }
  const cardAct = (i, move, delay) => Cast.act($('grid').children[i].querySelector('.avatar svg'), S.level.cells[i].id, move, delay);

  /* a riposo si muove un personaggio alla volta, a caso: non dice nulla sulla soluzione */
  let lastIdle = -1;
  setInterval(() => {
    if (document.hidden || FX.still || FX.busy || dealing || S.over || !S.level || !screens.game.classList.contains('active') || !$('sheet').hidden) return;
    const cards = $('grid').children;
    let n; do n = rnd(cards.length); while (n === lastIdle);
    if (Cast.acting(cards[n].querySelector('.avatar svg'))) return;
    lastIdle = n;
    cardAct(n, 'idle');
  }, 2300);

  /* la carta risponde al tocco restando ferma: si muove solo il personaggio, con le particelle dal dito */
  function juice(i, m, e) {
    const b = $('grid').children[i], [cx, cy, r] = FX.center(b);
    const x = e && e.clientX ? e.clientX : cx, y = e && e.clientX ? e.clientY : cy;
    cardAct(i, m);
    if (m === 1) { FX.burst(x, y, 11, 230); FX.ring(x, y, r.width * .55, '#8cc152'); }
    if (m === 2) { FX.puff(x, y, 12, 16, '#5b6684', 110); FX.ring(x, y, r.width * .5, '#ef6a6f'); }
    if (m === 0) FX.puff(x, y, 8, 14, '#cfe5f7', 90);
  }

  /* il personaggio (non la carta) fa "no" */
  const shakeWho = (b, delay) => FX.play(b.querySelector('.avatar svg'), [0, -9, 9, -6, 4, 0].map(v => ({ transform: 'translateX(' + v + '%) rotate(' + v + 'deg)' })), { duration: 480, delay: delay });

  const allDecided = () => S.marks.every(m => m !== 0);
  /* un suono per lo stato della casella (onesto, infiltrato, dubbio), uguale per tutti i personaggi */
  const cardSound = i => SFX.play(CLASSES[S.marks[i]], S.marks.filter(m => m !== 0).length - 1);

  function onCell(i, e) {
    toggleSheet(false);
    if (S.over) return;
    if (S.locked[i]) {
      shakeWho($('grid').children[i], 0);
      cardSound(i); setMessage('Questa casella è stata svelata dall’aiuto, quindi purtroppo non si può più cambiare', 'info'); return; }
    S.marks[i] = (S.marks[i] + 1) % 3;          // neutro → onesto → infiltrato → neutro
    buzz(12);
    if (!allDecided()) cardSound(i);             // se la griglia è completa si sente solo l'esito
    paintCell(i);
    juice(i, S.marks[i], e);
    react(i);
    autoCheck();
  }

  /* una frase a caso tra quelle del personaggio, mai la stessa due volte di fila */
  const lastPhrase = {};
  function phraseOf(id, mood) {
    const all = PHRASES[id][mood], k = id + mood;
    return lastPhrase[k] = pick(all.filter(t => t !== lastPhrase[k]));
  }

  /* quando tocchi un personaggio, è lui a parlare nella bottom bar (frasi in phrases.js):
     infiltrato → si scagiona, onesto → benevolenza, dubbio → in sospeso */
  function react(i) {
    const cc = S.level.cells[i], st = S.marks[i];
    setMessage(phraseOf(cc.id, st === 0 ? 'neutral' : st === 1 ? 'good' : 'bad'), 'info', cc.id);
    actAvatar(st, cc.id);
  }

  /* appena tutte le caselle sono decise: se è giusto si prosegue, altrimenti si dice quante sono sbagliate */
  function autoCheck() { if (!S.over && allDecided()) check(); }

  const correctMark = i => S.level.sol[i] ? 2 : 1;

  /* svela un infiltrato non ancora segnato; uno alla volta: finché la cometa è in volo si ignorano altre richieste */
  let flying = -1;                              // partita (S.run) con la cometa in volo
  function hint() {
    if (S.over || dealing || FX.busy || flying === S.run) return;
    const hidden = [];
    S.level.sol.forEach((bad, i) => { if (bad && !S.locked[i] && S.marks[i] !== correctMark(i)) hidden.push(i); });
    if (!hidden.length) { setMessage('Gli infiltrati sono già tutti segnati, ora controlla gli altri!', 'ok'); return; }
    const i = pick(hidden);
    flying = S.run;
    S.marks[i] = correctMark(i);
    S.locked[i] = true;
    if (!allDecided()) SFX.play('hint');         // se l'aiuto completa la griglia si sente solo l'esito
    // la stella cometa vola dal titolo alla casella e la svela
    const run = S.run, [tx, ty] = FX.center(document.querySelector('.nav-title')), [bx, by] = FX.center($('grid').children[i]);
    FX.comet([tx, ty], [bx, by], .75, () => { if (S.run === run) { flying = -1; reveal(i); } });
  }
  function reveal(i) {
    if (S.over) return;                         // la griglia è già risolta: non coprire il messaggio di vittoria
    const [x, y, r] = FX.center($('grid').children[i]);
    paintCell(i);
    juice(i, S.marks[i]);
    FX.burst(x, y, 24, 380); FX.ring(x, y, r.width);
    buzz(25);
    const cc = S.level.cells[i], f = cc.gender === 'f', nm = cc.ref.charAt(0).toUpperCase() + cc.ref.slice(1);
    setMessage(nm + ' è ' + (S.level.sol[i] ? (f ? 'un’infiltrata' : 'un infiltrato') : (f ? 'onesta' : 'onesto')) + ': ti ho dato una mano, ma la casella ora resta bloccata', 'info');
    autoCheck();
  }

  /* segna tutte le caselle nel modo giusto e chiude la partita come una vittoria normale */
  function solveAll() {
    if (S.over || !S.level || dealing || FX.busy) return;
    toggleSheet(false);
    S.marks.forEach((_, i) => { S.marks[i] = correctMark(i); paintCell(i); });
    check();
  }

  function check() {
    if (S.over) return;
    const empty = S.marks.filter(m => m === 0).length;
    if (empty) {
      setMessage('Hai ancora ' + empty + (empty === 1 ? ' casella' : ' caselle') + ' da decidere: completa la griglia per vedere se è tutto giusto!', 'info');
      return;
    }
    S.checks++;
    const wrong = S.marks.filter((m, i) => m !== correctMark(i)).length;
    if (wrong === 0) { win(); return; }
    let txt;
    if (S.diff === 'easy') txt = wrong === 1 ? ERRORS.easy.one : ERRORS.easy.many.replace('{n}', wrong);
    else if (S.diff === 'medium') txt = wrong <= 2 ? ERRORS.medium.few : wrong <= 5 ? ERRORS.medium.some : ERRORS.medium.many;
    else txt = ERRORS.hard;
    SFX.play('error');
    // un brivido uguale per tutti i personaggi: non svela quali sono sbagliati
    [...$('grid').children].forEach(b => shakeWho(b, 180 + 45 * b.style.getPropertyValue('--k')));
    const edge = document.querySelector('.navbar').getBoundingClientRect().bottom;
    for (let n = 0; n < 6; n++) setTimeout(() => FX.puff(window.innerWidth * (n + .5) / 6, edge, 6, window.innerWidth / 12, '#fff', -40), 200 + n * 40);
    setMessage(txt, 'err');
  }

  function newLevel() { startLevel(S.diff); }

  /* --- schermata finale --- */
  function win() {
    S.over = true;
    SFX.play('win');
    setMessage('Tutto corretto! Hai smascherato tutti gli infiltrati, sei un vero investigatore!', 'ok');
    $('grid').classList.add('won');
    [...$('grid').children].forEach(b => { b.disabled = true; });   // caselle bloccate
    S.level.sol.forEach((bad, i) => cardAct(i, bad ? 2 : 1, 350 + i * 110));     // gli onesti festeggiano, gli infiltrati sono scoperti
    // dopo 3 secondi la griglia sfuma via e parte la scena di Babbo Natale;
    // la scena si calcola subito, durante la pausa, così quando parte non c'è nessun intoppo
    const run = S.run, w = window.innerWidth, h = window.innerHeight;
    const later = (ms, fn) => setTimeout(() => { if (S.run === run) fn(); }, ms);   // non se nel frattempo si è tornati al menu o ripartiti
    later(500, () => { if (!FX.still) startScene(); });
    later(3100, () => {                                      // il gioco sfuma, poi sfuma dentro la scena
      FX.over(FX.play(screens.game, [{ opacity: 1 }, { opacity: 0 }], { duration: 1100, easing: 'ease-in-out', fill: 'forwards' }))
        .then(() => { if (S.run === run) playScene(); else FX.irisOff(screens.game); });
    });
  }

  /* --- scena finale: il motore è in scene.js; qui si avvia, si collega ai suoni e si passa agli auguri --- */
  let sceneReady = null;
  function startScene() { sceneReady = SantaScene.prepare($('scene')); }

  function playScene() {
    if (FX.still) { showEnd(); return; }
    if (!sceneReady) startScene();
    sceneReady.then(() => {
      sceneReady = null;
      screens.scene.classList.remove('scene-out');
      show('scene');
      FX.play(screens.scene, [{ opacity: 0 }, { opacity: 1 }], { duration: 1400, easing: 'ease-in-out' });
      setTimeout(() => FX.irisOff(screens.game), 200);      // toglie la dissolvenza dal gioco, ormai nascosto
      const { cues, end } = SantaScene.info;
      SFX.scene(cues, end);
      SantaScene.play(() => { screens.scene.classList.add('scene-out'); document.body.classList.add('night'); }, showEnd);
    });
  }

  function showEnd() {
    FX.irisOff(screens.game);
    SantaScene.stop();
    screens.scene.classList.remove('scene-out');
    buildGreeting();
    $('end-text').innerHTML = END_MESSAGE.map(t => '<p>' + t + '</p>').join('');
    show('end');
    document.body.classList.add('festive');
    SFX.play('greet');
  }

  function buildGreeting() {
    const h = $('greeting');
    h.innerHTML = '';
    const words = ['Buon', 'Natale!'];
    let k = 0;
    words.forEach((w, wi) => {
      const word = document.createElement('span');
      word.className = 'word';
      [...w].forEach(ch => {
        const s = document.createElement('span');
        s.className = 'ltr';
        s.textContent = ch;
        s.style.animationDelay = (k++ * 90) + 'ms';
        word.appendChild(s);
      });
      h.appendChild(word);
      if (wi < words.length - 1) h.appendChild(document.createTextNode(' '));
    });
  }

  function goHome() {
    if (FX.busy) return;
    S.run++;
    SFX.stop();
    SFX.play('ui');
    SFX.play('swish');
    FX.curtain(() => {
      document.body.classList.remove('festive');
      $('grid').classList.remove('won');
      FX.irisOff(screens.game);
      show('intro');
      welcome(.3);
    });
  }

  /* home: una scintilla scrive il titolo; gli abitanti si muovono da soli e rispondono al tocco */
  function welcome(wait) {
    FX.pen(document.querySelector('.wordmark .w1'), wait, .5);
    FX.pen(document.querySelector('.wordmark .w2'), wait + .5, .75);
  }
  const cast = [...document.querySelectorAll('.cast-row svg')];
  const buried = el => el.getAnimations().some(a => a.animationName === 'popup');   // ancora sotto la neve, o appena spuntato
  cast.forEach(el => {                                       // il disegno va copiato qui: dentro <use> le parti non si muovono
    const id = el.dataset.id = el.querySelector('use').getAttribute('href').slice(4), s = $('ch-' + id);
    el.setAttribute('viewBox', s.getAttribute('viewBox'));
    el.innerHTML = s.innerHTML;
    el.addEventListener('click', () => {
      if (buried(el)) return;
      Cast.act(el, id, 'idle', 0, true);
      SFX.play('v_' + id);
    });
  });
  /* una volta spuntati restano al loro posto: solo le mosse a riposo delle carte, uno alla volta */
  let lastCast = -1;
  setInterval(() => {
    if (document.hidden || FX.still || FX.busy || !screens.intro.classList.contains('active') || !$('sheet').hidden) return;
    let n; do n = rnd(cast.length); while (n === lastCast);
    if (buried(cast[n]) || Cast.acting(cast[n])) return;
    lastCast = n;
    Cast.act(cast[n], cast[n].dataset.id, 'idle', 0, true);
  }, 1600);

  /* --- eventi --- */
  document.querySelectorAll('#diff-buttons .diff-btn').forEach(b =>
    b.addEventListener('click', () => { document.body.classList.remove('festive'); $('grid').classList.remove('won'); startLevel(b.dataset.diff); }));
  $('btn-new').addEventListener('click', () => {
    FX.play($('btn-new').querySelector('.ico'), [{ transform: 'rotate(0)' }, { transform: 'rotate(400deg)', offset: .75 }, { transform: 'rotate(360deg)' }], { duration: 650 });
    $('grid').classList.remove('won'); newLevel(); });
  /* easter egg sul titolo della barra: due tocchi rapidi svelano un infiltrato, 3 secondi di pressione risolvono tutto */
  (function () {
    const title = document.querySelector('.nav-title');
    let timer = 0, lastTap = 0;
    const stop = () => { clearTimeout(timer); timer = 0; };
    title.addEventListener('pointerdown', e => {
      stop();
      if (e.button) return;                     // solo tasto principale o dito
      timer = setTimeout(() => { timer = 0; lastTap = 0; solveAll(); }, 3000);
    });
    title.addEventListener('pointerup', () => {
      if (!timer) return;                       // pressione lunga già scattata: non è un tocco
      stop();
      const now = performance.now();
      if (now - lastTap < 400) { lastTap = 0; hint(); } else lastTap = now;
    });
    ['pointerleave', 'pointercancel'].forEach(ev => title.addEventListener(ev, stop));
    title.addEventListener('contextmenu', e => e.preventDefault());
  })();
  const sheet = $('sheet');
  const toggleSheet = open => {
    if (open) { sheet.classList.remove('closing'); sheet.hidden = false; return; }
    if (sheet.hidden || sheet.classList.contains('closing')) return;
    sheet.classList.add('closing');
    setTimeout(() => { if (sheet.classList.contains('closing')) { sheet.hidden = true; sheet.classList.remove('closing'); } }, FX.still ? 0 : 250);
  };
  $('btn-howto').addEventListener('click', () => { SFX.play('ui'); toggleSheet(true); });
  sheet.addEventListener('click', () => toggleSheet(false));
  /* avviso animazioni ridotte: si apre da solo la prima volta, poi resta il tasto in home */
  const note = $('motion-note');
  const showMotion = still => {
    $('btn-motion').hidden = !still;
    if (!still) { note.hidden = true; return; }
    try {
      if (localStorage.getItem('liar-motion-seen')) return;
      localStorage.setItem('liar-motion-seen', '1');
    } catch (e) {}
    note.hidden = false;
  };
  $('btn-motion').addEventListener('click', () => { SFX.play('ui'); note.hidden = false; });
  note.addEventListener('click', () => { note.hidden = true; });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', e => showMotion(e.matches));
  showMotion(FX.still);
  $('btn-menu').addEventListener('click', () => { toggleSheet(false); goHome(); });
  $('btn-home').addEventListener('click', goHome);

  document.querySelectorAll('.mute-btn').forEach(b => b.addEventListener('click', () => b.querySelectorAll('.ico').forEach(ic => FX.play(ic, [0, -16, 13, -8, 4, 0].map(a => ({ transform: 'rotate(' + a + 'deg)' })), { duration: 420 }))));
  if (!DEBUG || !new URLSearchParams(window.location.search).has('scene')) document.fonts.ready.then(() => welcome(.2));

  makeSnow(matchMedia('(max-width: 600px)').matches ? 38 : 70);

  // ?debug&scene: salta direttamente alla scena finale (per provarla senza vincere una partita)
  if (DEBUG && new URLSearchParams(window.location.search).has('scene')) { S.over = true; show('game'); playScene(); }
}
