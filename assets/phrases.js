/* Carattere di ogni personaggio: vale per le frasi nella barra (PHRASES) e per le deposizioni (VOICES).
   elf       capo del reparto pacchi: inventari, timbri, etichette; frasi svelte, "Dlin dlin!"
   reindeer  stanchissima dopo i turni alla slitta: "uff", sbadigli, zoccoli, volo
   snowman   infreddolito, col terrore di sciogliersi: "brrr", carota, cilindro, gradi sotto zero
   ginger    biscotto ansioso di essere mangiato: forno, glassa, briciole, latte
   tree      vecchio e lentissimo: puntini di sospensione, radici, inverni, linfa
   polar     bonaccione pigro: "ehi amico", pesce, pancia, pisolini; frasi terra terra
   owl       professore: "uh-uh", appunti, deduzioni, lessico forbito
   teddy     parla come un bimbo: "giuro giurino", coccole, buio, cuoricino
   fox       sussurra e allude: "psst", affari, segreti, "io non ho detto niente" */

/* Frasi nella barra quando vengono toccati: good = onesto (ringrazia), bad = infiltrato (si scagiona), neutral = dubbio.
   Il gioco le alterna senza ripetere l'ultima. Massimo 78 caratteri: a 320px di larghezza il testo resta sopra gli 11px. */
const PHRASES = {
  elf: {
    good: [
      'Ti fidi di me? Ti metto in cima alla lista dei regali!',
      'Grazie, collega! Per te doppio fiocco, offre il reparto',
      'Che bel gesto! Lo metto subito a inventario'
    ],
    bad: [
      'Io, un ladro? Ho 312 pacchi da infiocchettare!',
      'Qui c’è un errore di etichetta, rifai il controllo',
      'Protesto! Faccio reclamo in tre copie, timbrate'
    ],
    neutral: [
      'Pratica in sospeso? Intanto finisco questo fiocco',
      'Mi lasci sullo scaffale? Che disordine, però',
      'Fai con calma, ma i pacchi non si fanno da soli'
    ]
  },
  reindeer: {
    good: [
      'Grazie, davvero… quasi mi passa il sonno',
      'Che gentile… al prossimo volo ti tengo il posto',
      'Uff, una parola buona! Mi si accende il naso'
    ],
    bad: [
      'Io, rubare? Uff… non riesco ad alzare uno zoccolo',
      'Con questo naso acceso mi vedrebbero tutti, dai',
      'Ho tirato la slitta fino all’alba e mi ringrazi così?'
    ],
    neutral: [
      'Ci pensi ancora? Bene… aaah… svegliami tu',
      'Fai con calma, i miei zoccoli ringraziano',
      'Intanto mi sdraio un attimo, la neve è così morbida'
    ]
  },
  snowman: {
    good: [
      'Che bel calore… no, aspetta, così mi sciolgo!',
      'Ti fidi di me? Giù il cilindro, brrr!',
      'Grazie! Ti regalerei la carota, ma mi serve'
    ],
    bad: [
      'Io? Non farmi sudare, che mi sciolgo!',
      'E con quali gambe scappavo? Sotto ho solo neve!',
      'Che accusa gelida, ho i brividi fino alla carota'
    ],
    neutral: [
      'Resto qui impalato, basta che non esca il sole',
      'Pensaci pure, ma entro marzo, sai com’è',
      'Nessuna fretta, all’ombra sto benissimo. Brrr!'
    ]
  },
  ginger: {
    good: [
      'Ti fidi? Ti offrirei un biscotto… anzi, meglio di no!',
      'Che dolce che sei, mi si squaglia la glassa',
      'Grazie! E grazie anche di non mangiarmi'
    ],
    bad: [
      'Prima mi sfornano, poi mi glassano, ora mi accusano!',
      'Io? Perdo briciole ovunque, mi trovavano subito!',
      'Calma, parliamone! Ma prima metti via quel latte'
    ],
    neutral: [
      'Pensaci pure, basta che non ti venga fame',
      'Mi lasci a raffreddare? Va bene, ma lontano dal tè',
      'Decidi con calma, io intanto mi conto i bottoni'
    ]
  },
  tree: {
    good: [
      'Grazie, germoglio… per te accendo tutte le lucine',
      'Che parole buone… mi si drizzano gli aghi',
      'Vieni… riposati un po’ sotto i miei rami'
    ],
    bad: [
      'Io… scappare col sacco? Germoglio… ho le radici',
      'L’ultima volta che mi sono mosso… era il vento',
      'Mmm… così mi fai cascare gli aghi'
    ],
    neutral: [
      'Fai con calma… io per decidere ci metto due primavere',
      'Pensa, germoglio, pensa… io intanto cresco',
      'Mmm… il dubbio è come la neve… prima o poi si scioglie'
    ]
  },
  polar: {
    good: [
      'Grande, amico! Vieni qui che ti abbraccio, piano però',
      'Con te si sta bene, stasera il pesce lo offro io',
      'Grazie, amico, mi balla la pancia dalla gioia'
    ],
    bad: [
      'Io, di nascosto? Amico, quando cammino trema tutto',
      'Rubare? Troppa fatica, amico, io dormivo',
      'Ehi, piano! A me interessa solo il pesce'
    ],
    neutral: [
      'Fai, fai, amico, io intanto chiudo un occhio… ronf',
      'Non hai deciso? A pancia vuota si ragiona male',
      'Svegliami quando hai finito, o quando è pronto il pesce'
    ]
  },
  owl: {
    good: [
      'Troppo gentile! La citerò nel mio prossimo libro',
      'Si fida di me? Uh-uh, mi si arruffano le piume',
      'La ringrazio! Per Lei, dieci in buone maniere'
    ],
    bad: [
      'Io, un ladro? Uh-uh, e i compiti chi li corregge?',
      'Obiezione! Questo tema è pieno di errori',
      'Mi boccia così, senza nemmeno interrogarmi?'
    ],
    neutral: [
      'Ci pensi con calma, tanto io la notte sto sveglio',
      'Il dubbio è una bella virtù, lo insegno da anni',
      'Nessuna fretta! Intanto ripasso i miei appunti'
    ]
  },
  teddy: {
    good: [
      'Evviva! Ti do un abbraccio fortissimo, ancora più forte!',
      'Grazie! Stanotte puoi dormire con me',
      'Ti voglio bene fino alla luna, andata e ritorno!'
    ],
    bad: [
      'Io cattivone? Guarda che adesso piango, eh',
      'Non è vero, non è vero! Ero sotto le coperte!',
      'Con queste zampotte non apro neanche il miele!'
    ],
    neutral: [
      'Non lo sai? Ti tengo la manina mentre ci pensi',
      'Aspetto buono buono, però non spegnere la luce',
      'Intanto mi racconti una favola? Una senza lupi'
    ]
  },
  fox: {
    good: [
      'Ti fidi di una volpe? Tesoro, che onore',
      'Psst, ti devo un favore, e io li pago sempre',
      'Grazie, tesoro. Per te, sconto su tutto'
    ],
    bad: [
      'Sparisce qualcosa e la colpa è sempre della volpe',
      'Io faccio affari, tesoro, mica furti',
      'Psst, ti sbagli di coda, e questa è gratis'
    ],
    neutral: [
      'Tentenni? Prenditi tempo, tesoro, offre la casa',
      'Psst, fai bene, la fretta è un pessimo affare',
      'Ci pensi su? Io intanto mi liscio la coda'
    ]
  }
};

/* Deposizioni: ogni indizio è detto per intero nella voce del personaggio.
   Segnaposto: {r}/{R} = personaggio nominato (con articolo, minuscolo/maiuscolo),
   {bad} = "un ladro"/"una ladra", {good} = "onesto"/"onesta" (accordati col nominato),
   {sg}/{pl}/{apl} = infiltrato, infiltrati, gli infiltrati (nel lessico del personaggio),
   {n} = numero, {area} = "riga B" o "colonna 2".
   Chiavi: nb0/nb1/nbN = vicini infiltrati (nessuno, uno, N) · acBad/acGood = accusa o difesa
   c0/c1/cN = infiltrati in una riga o colonna · rs/rd = stessa squadra o opposta · po/pe = dispari o pari.
   Il gioco sceglie a caso tra i modelli vicini a CLUE_LEN (game.js): servono modelli corti e lunghi,
   perché i nomi vanno da "il gufo" a "l’omino di zenzero".
   Mai aggettivi o participi riferiti a {r}: il genere cambia. */
const VOICES = {
  elf: {
    sg: 'intruso', pl: 'intrusi', apl: 'gli intrusi', bad: ['un intruso', 'un’intrusa'], good: ['onesto', 'onesta'],
    easy: {
      acBad: ['Manca un pacco! {R} ha rubato i regali', 'Segna a verbale, {r} ha rubato i regali', '{R} ha rubato i regali, metto a verbale'],
      acGood: ['Ho ricontato i pacchi, {r} non ruba', '{R} non ha rubato neanche un fiocco', 'Timbro verde per {r}, non ha rubato niente'],
      rs: ['Io e {r}? Stesso reparto, stessa squadra', 'Segna pure, io e {r} siamo alleati', 'Timbrato! Io e {r} siamo in squadra insieme'],
      rd: ['Io e {r}? Due nastri diversi, siamo rivali', 'Con {r} non divido lo scotch, siamo rivali', 'Segna pure, io e {r} siamo rivali', 'Dlin! Io e {r} stiamo in squadre opposte']
    },
    says: {
      nb0: ['Ho ispezionato i miei vicini, nessun {sg}', 'I miei vicini? Tutti a norma, nessun {sg}', 'Timbro verde ai miei vicini, neanche un {sg}'],
      nb1: ['Tra i miei vicini c’è un solo {sg}, timbrato!', 'Ho inventariato i vicini, un solo {sg}', 'Quanti {pl} ho come vicini? Uno solo, segna'],
      nbN: ['Ho {n} vicini da rispedire, sono {pl}', 'Tra i miei vicini conto {n} {pl}, che scarti!', 'Ho fatto l’inventario dei vicini, {n} sono {pl}'],
      acBad: ['{R} è {bad}, da rispedire al mittente', 'Ho trovato l’errore, {r} è {bad}', 'Etichetta rossa per {r}, è {bad}', '{R} è {bad}, segna pure'],
      acGood: ['{R} è {good}, garantisce il caporeparto', 'Merce di prima scelta, {r} è {good}', 'Ho controllato l’etichetta, {r} è {good}', 'Ci metto il timbro, {r} è {good}'],
      c0: ['La {area} è in ordine, nessun {sg}', 'Ho ispezionato la {area}, neanche un {sg}', 'Nella {area} nessun {sg}, si può spedire'],
      c1: ['Nella {area} c’è un solo {sg}, lo etichetto', 'Quanti {pl} nella {area}? Uno solo, segna', 'La {area} ha un solo {sg}, messo a verbale'],
      cN: ['Nella {area} ci sono {n} {pl}, che magazzino!', 'La {area} è da rifare, ha {n} {pl}', 'Ho rifatto l’inventario, {n} {pl} nella {area}'],
      rs: ['Io e {r} siamo alleati, stesso reparto', 'Io e {r}? Stessa squadra, timbrato!', 'Un fiocco solo per due, io e {r} siamo alleati'],
      rd: ['Io e {r} siamo rivali, nastri separati', 'Pacchi divisi, io e {r} siamo rivali', 'Con {r} non condivido squadra né scotch'],
      po: ['Conta {apl} nella {area}, sono dispari', '{apl} nella {area}? Dispari, ho ricontato', 'La {area} ha un numero dispari di {pl}, dlin!'],
      pe: ['Da inventario {apl} nella {area} sono pari', 'Quanti {pl} nella {area}? Un numero pari, dlin!', 'A verbale, nella {area} {apl} sono pari']
    }
  },
  reindeer: {
    sg: 'infiltrato', pl: 'infiltrati', apl: 'gli infiltrati', bad: ['un infiltrato', 'un’infiltrata'], good: ['onesto', 'onesta'],
    easy: {
      acBad: ['Mi tocca fare la spia, {r} ha rubato', '{R} ha rubato i regali, e ora dormo', 'Che stanchezza, {r} ha rubato i regali'],
      acGood: ['Lasciate dormire {r}, non ha rubato niente', 'Uff, {r} non ha rubato proprio niente', 'Giù gli zoccoli, {r} non ha rubato niente'],
      rs: ['Che fatica, io e {r} facciamo squadra', 'Io e {r}? Stessa squadra, buonanotte', 'Uff, io e {r} siamo in squadra insieme'],
      rd: ['Con {r} non volo in coppia, siamo rivali', 'Uff, io e {r} siamo in squadre opposte', 'Io e {r}? Rivali, e ora fammi dormire', 'Che sonno, io e {r} siamo rivali']
    },
    says: {
      nb0: ['Nessun {sg} tra i vicini, posso dormire', 'Tra i miei vicini nemmeno un {sg}, che pace', 'Ho guardato i vicini, uff, nessun {sg}'],
      nb1: ['Un solo {sg} tra i miei vicini, e addio sonno', 'Uff, uno solo dei miei vicini è un {sg}', 'Ho un solo {sg} tra i vicini, aaah… che sonno'],
      nbN: ['Ho {n} vicini {pl}, e chi dorme più?', 'Uff, tra i miei vicini {n} sono {pl}', 'Ho contato i vicini sbadigliando, {n} sono {pl}'],
      acBad: ['Scusate lo sbadiglio, {r} è {bad}', '{R} è {bad}, notte a tutti', 'Col mio naso si vede, {r} è {bad}', 'Uff, {r} è {bad}, che fatica'],
      acGood: ['{R} è {good}, ora posso sdraiarmi?', 'Uff, quante storie, {r} è {good}', 'Ci scommetto gli zoccoli, {r} è {good}'],
      c0: ['Ho sorvolato la {area}, nessun {sg}', 'La {area}? Nemmeno un {sg}, torno a nanna', 'Nella {area} nessun {sg}, meno male, uff'],
      c1: ['Ho sorvolato la {area}, c’è un solo {sg}', 'Nella {area} un solo {sg}, e già mi stanca', 'Uff, la {area} ha un solo {sg}'],
      cN: ['Dall’alto vedo {n} {pl} nella {area}', 'La {area} ha {n} {pl}, che faticaccia', 'Uff, nella {area} ce ne sono {n}, di {pl}'],
      rs: ['Stesse redini, io e {r} facciamo squadra', 'Io e {r} facciamo squadra, uff, che bello', 'Uff, io e {r} stiamo dalla stessa parte'],
      rd: ['Io e {r} siamo rivali, e mi stanca pure', 'Io in volo con {r}? No, siamo rivali', 'Uff, io e {r} stiamo in squadre opposte'],
      po: ['Uff, nella {area} {apl} sono dispari', 'Quanti {pl} nella {area}? Dispari, uff', 'La {area} ha {pl} in numero dispari, uff'],
      pe: ['Uff, la {area} ha un numero pari di {pl}', '{apl} nella {area}? Pari, e ora dormo', 'Conto… {apl} nella {area} sono pari']
    }
  },
  snowman: {
    sg: 'ladro', pl: 'ladri', apl: 'i ladri', bad: ['un ladro', 'una ladra'], good: ['onesto', 'onesta'],
    easy: {
      acBad: ['Mi si gela la carota, {r} ha rubato', 'Brrr, non ci credevo, {r} ha rubato i regali', '{R} ha rubato i regali, che brividi!'],
      acGood: ['{R} non ha rubato, mi gioco la carota', 'Non fate sudare {r}, non ha rubato niente', 'Parola di neve, {r} non ruba regali'],
      rs: ['Brrr, io e {r} siamo in squadra insieme', 'Io e {r}? Stessa squadra, stesso inverno', 'Giù il cilindro, io e {r} siamo alleati', 'Brrr, che bello, io e {r} siamo alleati'],
      rd: ['Tra me e {r} c’è il gelo, siamo rivali', 'Io e {r}? Squadre opposte, che brividi', 'Neve e sole, io e {r} siamo rivali']
    },
    says: {
      nb0: ['Nessun {sg} tra i miei vicini, che bel fresco', 'Ho guardato i vicini, brrr, nemmeno un {sg}', 'I miei vicini? Neve pulita, nessun {sg}'],
      nb1: ['Ho un solo {sg} tra i vicini, ma che brividi', 'Uno solo dei miei vicini è un {sg}, brrr!', 'Quanti {pl} tra i miei vicini? Uno solo, brrr'],
      nbN: ['Ho {n} {pl} tra i vicini, mi sciolgo!', 'Tra i miei vicini {n} sono {pl}, che gelo!', 'Brrr, {n} dei miei vicini sono {pl}, aiuto!'],
      acBad: ['Sento freddo fin qui, {r} è {bad}', '{R} è {bad}, mi cade la carota', 'Meglio sciogliersi che tacere, {r} è {bad}', 'Brrr, te lo dico tremando, {r} è {bad}'],
      acGood: ['{R} è {good}, ci scommetto la carota', 'Giù il cilindro, gente, {r} è {good}', 'Cuore di neve fresca, {r} è {good}'],
      c0: ['Nella {area} nessun {sg}, solo neve fresca', 'La {area}? Neve intatta, nessun {sg}', 'Brrr, nella {area} non c’è nemmeno un {sg}'],
      c1: ['Nella {area} c’è un solo {sg}, che brivido', 'La {area} ha un solo {sg}, lo sento dal gelo', 'Quanti {pl} nella {area}? Uno solo, brrr'],
      cN: ['Nella {area} ci sono {n} {pl}, mi sciolgo!', 'Che valanga, nella {area} ci sono {n} {pl}', 'Brrr, la {area} ha {n} {pl}, copritemi!'],
      rs: ['Stessa nevicata, io e {r} siamo alleati', 'Io e {r}? Stessa squadra, stessa neve', 'Brrr, io e {r} stiamo dalla stessa parte'],
      rd: ['Tra me e {r} si gela, siamo rivali', 'Io e {r} siamo rivali, come neve e phon', 'Brrr, io e {r} stiamo in squadre opposte'],
      po: ['Nella {area} {apl} sono dispari, che freddo', 'Conto {apl} nella {area}, brrr, sono dispari', 'La {area} ha un numero dispari di {pl}, brrr'],
      pe: ['Ho contato {apl} nella {area}, sono pari, brrr', 'Quanti {pl} nella {area}? Un numero pari, brrr', 'Tremo ma conto, nella {area} {apl} sono pari']
    }
  },
  ginger: {
    sg: 'birbone', pl: 'birboni', apl: 'i birboni', bad: ['un birbone', 'una birbona'], good: ['onesto', 'onesta'],
    easy: {
      acBad: ['Per la glassa, {r} ha rubato i regali', '{R} ha rubato, e adesso chi mi protegge?', 'Mi trema la glassa, {r} ha rubato'],
      acGood: ['{R} non ha rubato, giuro sui miei bottoni', '{R} non ha rubato nemmeno una briciola', 'Per la glassa, {r} non ruba niente'],
      rs: ['Io e {r}? Stessa squadra, stessa teglia', 'Per la glassa, io e {r} siamo alleati', 'Io e {r} siamo in squadra insieme, evviva'],
      rd: ['Io e {r}? Come biscotto e latte, rivali', 'Con {r} niente merenda, siamo rivali', 'Per la glassa, io e {r} siamo rivali']
    },
    says: {
      nb0: ['Nessun {sg} tra i vicini, oggi non mi mangiano', 'Ho annusato i miei vicini, nessun {sg}', 'Vicini buoni come il pane, nessun {sg}'],
      nb1: ['Uno solo dei miei vicini è un {sg}, che ansia', 'Ho un solo {sg} tra i vicini, e se ha fame?', 'Briciole! Tra i miei vicini c’è un solo {sg}'],
      nbN: ['Ho {n} vicini {pl}, qualcuno nasconda il latte', 'Tra i miei vicini {n} sono {pl}, mi sbriciolo', 'Aiuto, {n} dei miei vicini sono {pl}!'],
      acBad: ['{R} è {bad}, nascondete i biscotti', 'Mi sbriciolo a dirlo, {r} è {bad}', 'Per la glassa, {r} è {bad}', 'Che ricetta sbagliata, {r} è {bad}'],
      acGood: ['{R} è {good}, giuro sui miei bottoni', 'Tutto burro e niente trucchi, {r} è {good}', 'Mi fido pure col latte, {r} è {good}'],
      c0: ['La {area} è ben cotta, nessun {sg}', 'Nella {area} nemmeno un {sg}, che sollievo', 'Niente briciole, nessun {sg} nella {area}'],
      c1: ['Nella {area} un solo {sg}, mi sbriciolo', 'Per la glassa, la {area} ha un solo {sg}', 'Quanti {pl} nella {area}? Uno solo, ahi'],
      cN: ['Nella {area} ci sono {n} {pl}, altro che forno', 'La {area} è bruciata, ha {n} {pl}', 'Che indigestione, {n} {pl} nella {area}'],
      rs: ['Stesso impasto, io e {r} siamo alleati', 'Io e {r} siamo alleati, come pane e burro', 'Che dolce, io e {r} stiamo in squadra insieme'],
      rd: ['Io e {r} siamo rivali, come biscotto e tè', 'Con {r} non divido la teglia, siamo rivali', 'Biscotto amaro, io e {r} siamo rivali'],
      po: ['Conto {apl} nella {area}, sono dispari, ahi', 'La {area} ha un numero dispari di {pl}, ahi', '{apl} nella {area}? Dispari, che ansia'],
      pe: ['{apl} nella {area}? Sono pari, che sollievo', 'Per la glassa, nella {area} {apl} sono pari', 'La {area}? Ha un numero pari di {pl}, giuro']
    }
  },
  tree: {
    sg: 'infiltrato', pl: 'infiltrati', apl: 'gli infiltrati', bad: ['un infiltrato', 'un’infiltrata'], good: ['onesto', 'onesta'],
    easy: {
      acBad: ['Ci ho pensato un inverno… {r} ha rubato', 'Mi duole la corteccia… {r} ha rubato', '{R} ha rubato i regali… ecco, l’ho detto'],
      acGood: ['Germoglio, calma… {r} non ha rubato', '{R}… no… non ha rubato un bel niente', 'Te lo dice un vecchio abete… {r} non ruba'],
      rs: ['Mmm… io e {r}… stessa squadra, sì', 'Vedi, germoglio… io e {r} siamo alleati', 'Io e {r} siamo in squadra insieme… mmm'],
      rd: ['Mmm… io e {r}… squadre opposte, eh sì', 'Io e {r}… è una storia lunga… siamo rivali', 'Eh, germoglio… io e {r} siamo rivali']
    },
    says: {
      nb0: ['Mmm… tra i miei vicini… nessun {sg}', 'Dormi, germoglio… nessun {sg} tra i vicini', 'Guardo i vicini, piano… nemmeno un {sg}'],
      nb1: ['Tra i miei vicini… uno… uno solo è un {sg}', 'Mmm… ho un solo {sg} tra i vicini', 'Con calma… un solo {sg} tra i miei vicini'],
      nbN: ['Conto i vicini… con calma… {n} sono {pl}', 'Mmm… ho {n} {pl} tra i miei vicini', 'Mi prude la corteccia… {n} vicini sono {pl}'],
      acBad: ['Me lo dicono le radici… {r} è {bad}', '{R}… dammi un attimo… è {bad}', 'Germoglio, siediti… {r} è {bad}', 'Mmm… sì… {r} è {bad}'],
      acGood: ['Legno buono, te lo dico io… {r} è {good}', '{R} è {good}… ci ho messo un po’ a dirlo', 'Piano con le accuse… {r} è {good}'],
      c0: ['Mmm… nella {area}… nessun {sg}', 'La {area}? Terra buona… nessun {sg}', 'Vento quieto nella {area}… nemmeno un {sg}'],
      c1: ['Nella {area}… aspetta… sì, un solo {sg}', 'Mmm… la {area} ha un solo {sg}', 'Un solo {sg} nella {area}… dice il vento'],
      cN: ['Mmm… nella {area} ci sono {n} {pl}', 'La {area}… che ombra… ha {n} {pl}', 'Siediti, germoglio… {n} {pl} nella {area}'],
      rs: ['Radici intrecciate… io e {r} siamo alleati', 'Io e {r}… stessa linfa… stessa squadra', 'Mmm… io e {r} stiamo dalla stessa parte', 'Mmm… sì… io e {r} siamo alleati'],
      rd: ['Venti contrari… io e {r} siamo rivali', 'Mmm… io e {r} stiamo in squadre opposte', 'Io e {r}… che vuoi farci… siamo rivali'],
      po: ['Mmm… nella {area} {apl} sono dispari', 'La {area}… ha un numero dispari di {pl}', '{apl} nella {area}… mmm… sono dispari'],
      pe: ['Mmm… la {area} ha un numero pari di {pl}', 'Nella {area}… {apl}… sono pari', '{apl} nella {area}? Mmm… sono pari']
    }
  },
  polar: {
    sg: 'furfante', pl: 'furfanti', apl: 'i furfanti', bad: ['un furfante', 'una furfante'], good: ['onesto', 'onesta'],
    easy: {
      acBad: ['Altro che pesce, {r} ha rubato i regali', 'Te la faccio breve, {r} ha rubato', '{R} ha rubato i regali, che faccia tosta, ehi'],
      acGood: ['Lascia stare {r}, amico, non ha rubato', '{R} non ha rubato niente, si va a pesca?', 'Ma dai, amico, {r} non ha rubato'],
      rs: ['Io e {r}? Stessa squadra, amico', 'Amico, io e {r} siamo dalla stessa parte', 'Io e {r} siamo alleati, si pesca insieme'],
      rd: ['Con {r} niente pesce, siamo rivali', 'Io e {r}? Squadre opposte, amico', 'Amico, io e {r} siamo in squadre opposte']
    },
    says: {
      nb0: ['Nessun {sg} tra i miei vicini, si può dormire', 'I miei vicini? Bella gente, nessun {sg}, amico', 'Amico, tra i vicini non ho nemmeno un {sg}'],
      nb1: ['Ho un solo {sg} tra i vicini, occhio al pesce', 'Uno solo dei miei vicini è un {sg}, amico', 'Amico, tra i miei vicini c’è un solo {sg}'],
      nbN: ['Ho {n} vicini {pl}, nascondi il salmone', 'Amico, {n} dei miei vicini sono {pl}', 'Tra i miei vicini {n} sono {pl}, addio pisolino'],
      acBad: ['{R} è {bad}, tieni d’occhio il pesce', 'Amico, te lo dico piano, {r} è {bad}', 'Senti qua, amico, {r} è {bad}'],
      acGood: ['{R} è {good}, ci dividerei il salmone', 'Parola di pancia, {r} è {good}', 'Su, amico, non farla lunga, {r} è {good}'],
      c0: ['Ho pescato nella {area}, nessun {sg}', 'La {area}? Tranquilla, nessun {sg}, amico', 'Nella {area} nessun {sg}, torno a dormire'],
      c1: ['Amico, nella {area} c’è un solo {sg}', 'La {area} ha un solo {sg}, torno a pesca', 'Quanti {pl} nella {area}? Uno solo, amico'],
      cN: ['Nella {area} ci sono {n} {pl}, addio pesce', 'Amico, la {area} ha {n} {pl}, che roba', 'Ehi, ne ho visti {n} nella {area}, di {pl}'],
      rs: ['Stesso iceberg, io e {r} siamo alleati', 'Io e {r} siamo alleati, pesce in comune', 'Amico, io e {r} stiamo dalla stessa parte'],
      rd: ['Io e {r} siamo rivali, amico, capita', 'Io a pesca con {r}? No, siamo rivali', 'Amico, io e {r} stiamo in squadre opposte'],
      po: ['Amico, nella {area} {apl} sono dispari', 'La {area} ha un numero dispari di {pl}, ronf', '{apl} nella {area}? Dispari, che fame'],
      pe: ['Amico, la {area} ha un numero pari di {pl}', '{apl} nella {area}? Sono pari, amico', 'Facile, nella {area} {apl} sono pari, ronf']
    }
  },
  owl: {
    sg: 'malfattore', pl: 'malfattori', apl: 'i malfattori', bad: ['un malfattore', 'una malfattrice'], good: ['onesto', 'onesta'],
    easy: {
      acBad: ['Ho le prove, {r} ha rubato i regali', 'Vuole un nome? {R} ha rubato i regali', '{R} ha rubato i regali, che brutto voto', '{R} ha rubato i regali, lo annoti'],
      acGood: ['Ho riletto tutto, {r} non ha rubato', 'Chi, {r}? Ma no, non ha rubato niente', 'Lasci in pace {r}, non ha rubato niente', 'Uh-uh, macché, {r} non ha rubato'],
      rs: ['Io e {r}? Stessa squadra, uh-uh', 'Vede, io e {r} siamo dalla stessa parte', 'Io e {r} siamo in squadra insieme, sa?', 'Io e {r} siamo alleati, che domande!'],
      rd: ['Io e {r}? Per carità, squadre opposte', 'Vede, io e {r} siamo in squadre opposte', 'Con {r} non faccio squadra, siamo rivali', 'Pensi un po’, io e {r} siamo rivali']
    },
    says: {
      nb0: ['Ho controllato i miei vicini, nessun {sg}', 'Dorma pure, nessun {sg} tra i miei vicini', 'Tutti promossi i miei vicini, nessun {sg}'],
      nb1: ['Prenda nota, ho un solo {sg} tra i vicini', 'Quanti {pl} tra i miei vicini? Uno solo', 'Ho fatto l’appello dei vicini, un solo {sg}'],
      nbN: ['Tra i miei vicini {n} sono {pl}, che classe!', 'Quanti {pl} tra i miei vicini? Ben {n}', 'Ho fatto l’appello dei vicini, {n} sono {pl}'],
      acBad: ['Sa che Le dico? {R} è {bad}', '{R} è {bad}, lo scriva pure', 'Mi duole dirlo, ma {r} è {bad}', 'Boccio {r} senza appello, è {bad}'],
      acGood: ['Ancora dubbi? Suvvia, {r} è {good}', '{R} è {good}, ci scommetto le piume', 'Si fidi di un professore, {r} è {good}'],
      c0: ['Ho riletto la {area}, nemmeno un {sg}', 'La {area}? Promossa, nessun {sg}', 'Nella {area} nessun {sg}, lo sottoscrivo'],
      c1: ['Nella {area} c’è un solo {sg}, prenda nota', 'Quanti {pl} nella {area}? Uno solo, uh-uh', 'Ho esaminato la {area}, c’è un solo {sg}'],
      cN: ['Nella {area} ne ho contati {n}, di {pl}', 'La {area}? Bocciata, ci sono {n} {pl}', 'Santa pazienza, {n} {pl} nella {area}'],
      rs: ['Elementare, io e {r} siamo alleati', 'Io e {r}? Stessa squadra, è agli atti', 'Io e {r} stiamo dalla stessa parte, uh-uh', 'Stesso banco, io e {r} siamo alleati'],
      rd: ['Io in squadra con {r}? Mai, siamo rivali', 'Scuole opposte, io e {r} siamo rivali', 'Io e {r} siamo in squadre opposte, sa?', 'Ahimè, uh-uh, io e {r} siamo rivali'],
      po: ['Conti {apl} nella {area}, sono dispari', '{apl} nella {area}? Numero dispari, uh-uh', 'La {area} ha un numero dispari di {pl}, uh-uh'],
      pe: ['Conti pure, nella {area} {apl} sono pari', 'Quanti {pl} nella {area}? Un numero pari', 'La {area} ha un numero pari di {pl}, uh-uh']
    }
  },
  teddy: {
    sg: 'cattivone', pl: 'cattivoni', apl: 'i cattivoni', bad: ['un cattivone', 'una cattivona'], good: ['onesto', 'onesta'],
    easy: {
      acBad: ['Lo dico alla mamma, {r} ha rubato i regali', '{R} ha rubato i regali, non si fa!', 'Uffa, {r} ha rubato, e i miei giochi?'],
      acGood: ['{R} non ha rubato, giuro giurino', 'Non sgridate {r}, non ha rubato niente', 'Ma no, {r} non ha rubato, giurin giuretta'],
      rs: ['Io e {r} siamo in squadra insieme, evviva!', 'Io e {r}? Stessa squadra, stessa merenda', 'Giuro giurino, io e {r} siamo alleati'],
      rd: ['Uffa, io e {r} siamo in squadre opposte', 'Con {r} niente nascondino, siamo rivali', 'Io e {r}? Rivali, uffa uffina']
    },
    says: {
      nb0: ['Nessun {sg} tra i miei vicini, che bello!', 'Ho guardato i vicini, neanche un {sg}, evviva!', 'I miei vicini? Neanche un {sg}, giurin!'],
      nb1: ['Ho un solo {sg} tra i vicini, mi dai la mano?', 'Uno solo dei miei vicini è un {sg}, uffa', 'Tra i miei vicini c’è un solo {sg}, paurina!'],
      nbN: ['Ho {n} vicini {pl}, mi prendi in braccio?', 'Uffa, {n} dei miei vicini sono {pl}', 'Tra i miei vicini {n} sono {pl}, voglio la mamma'],
      acBad: ['Te lo dico nell’orecchio, {r} è {bad}', '{R} è {bad}, lo dico alla mamma', 'Uffa uffina, {r} è {bad}', 'Giuro giurino, {r} è {bad}'],
      acGood: ['{R} è {good}, lo dice il mio cuoricino', 'Non fate i monelli, {r} è {good}', 'Io lo so, lo so, {r} è {good}!'],
      c0: ['Ho sbirciato nella {area}, nessun {sg}', 'Nella {area} neanche un {sg}, ora nanna', 'La {area}? È buona buona, nessun {sg}'],
      c1: ['Nella {area} c’è un solo {sg}, sgridalo', 'Nella {area}, col ditino, conto un solo {sg}', 'La {area} ha un solo {sg}, giuro giurino'],
      cN: ['Nella {area} ci sono {n} {pl}, aiutino!', 'Uffa, la {area} ha {n} {pl}, non vale!', 'Conto col ditino, {n} {pl} nella {area}'],
      rs: ['Io e {r} siamo alleati, merenda insieme!', 'Amici amicissimi, io e {r} siamo alleati', 'Io e {r}? Stessa squadra, evviva!'],
      rd: ['Io e {r} siamo rivali, niente merenda', 'Uffa, io e {r} stiamo in squadre opposte', 'Io con {r}? No no no, siamo rivali'],
      po: ['Conto {apl} nella {area}, dispari, uffa!', 'Uffa, nella {area} {apl} sono dispari', '{apl} nella {area}? Dispari, giurin!'],
      pe: ['Col ditino, nella {area} {apl} sono pari', '{apl} nella {area}? Sono pari, giurin!', 'So contare, nella {area} {apl} sono pari']
    }
  },
  fox: {
    sg: 'imbroglione', pl: 'imbroglioni', apl: 'gli imbroglioni', bad: ['un imbroglione', 'un’imbrogliona'], good: ['onesto', 'onesta'],
    easy: {
      acBad: ['Psst, te lo do gratis, {r} ha rubato', 'Io non ho detto niente, ma {r} ha rubato', '{R} ha rubato i regali, questa è gratis'],
      acGood: ['Psst, {r} non ha rubato, affare sicuro', 'Tesoro, {r} non ha rubato proprio niente', 'Inutile pagarmi, {r} non ha rubato'],
      rs: ['Psst, io e {r} siamo in squadra insieme', 'Gratis per te, io e {r} facciamo squadra', 'Io e {r}? Stessa squadra, tesoro'],
      rd: ['Io e {r} in affari? Mai, siamo rivali', 'Psst, io e {r} siamo in squadre opposte', 'Io e {r}? Squadre opposte, tesoro']
    },
    says: {
      nb0: ['Psst, nessun {sg} tra i miei vicini', 'Tesoro, ho annusato i vicini, nessun {sg}', 'I miei vicini? Nemmeno un {sg}, tesoro'],
      nb1: ['Psst, uno solo dei miei vicini è un {sg}', 'Ho un solo {sg} tra i vicini, notizia gratis', 'Quanti {pl} tra i miei vicini? Psst, uno solo'],
      nbN: ['Psst, {n} dei miei vicini sono {pl}', 'Ho {n} vicini {pl}, tengo stretta la coda', 'Tra i miei vicini {n} sono {pl}, tesoro'],
      acBad: ['Io non ho detto niente, ma {r} è {bad}', '{R} è {bad}, e mi devi un favore', 'Questa vale oro, {r} è {bad}', 'Psst, tesoro, {r} è {bad}'],
      acGood: ['{R} è {good}, garanzia di volpe', 'Ho fiutato bene, tesoro, {r} è {good}', 'Psst, notizia sicura, {r} è {good}', 'Ci scommetto la coda, {r} è {good}'],
      c0: ['Psst, nella {area} nemmeno un {sg}', 'Ho origliato nella {area}, nessun {sg}', 'La {area}? Nessun {sg}, te lo dico gratis'],
      c1: ['Psst, la {area} ha un solo {sg}', 'Nella {area} c’è un solo {sg}, tesoro', 'Soffiata gratis, un solo {sg} in {area}'],
      cN: ['Psst, nella {area} ci sono {n} {pl}', 'Soffiata gratis, {n} {pl} nella {area}', 'Tesoro, la {area} ha {n} {pl}, che mercato'],
      rs: ['Io e {r} facciamo squadra, patto di zampa', 'Psst, io e {r} stiamo dalla stessa parte', 'Tesoro, io e {r} facciamo squadra'],
      rd: ['Io e {r} siamo rivali, niente sconti', 'Affari con {r}? Mai, siamo rivali', 'Psst, io e {r} stiamo in squadre opposte'],
      po: ['Psst, nella {area} {apl} sono dispari', '{apl} nella {area}? Dispari, tesoro', 'Psst, la {area} ha {pl} in numero dispari'],
      pe: ['Psst, la {area} ha un numero pari di {pl}', '{apl} nella {area}? Pari, tesoro', 'Nella {area} {apl} sono pari, è gratis']
    }
  }
};

/* Indizi complessi del Medio. {x}/{y} = personaggi nominati, {a}/{b} = riga o colonna.
   Il gioco aggiunge l'intercalare del personaggio (PREFIX) se la frase resta di lunghezza giusta.
   Ogni frase inizia in minuscolo e ha un verbo all'indicativo, così regge anche dopo «Deduco che». */
const EXTRA = {
  duoSame: ['{x} e {y} sono in squadra insieme', '{x} fa squadra con {y}', '{x} e {y} stanno dalla stessa parte'],
  duoOne: ['{x} e {y} sono rivali', 'ruba {x} o {y}, ma non tutt’e due', '{x} e {y} stanno in squadre opposte'],
  duoAny: ['ruba {x} o {y}, o tutt’e due', '{x} e {y} in due fanno almeno un {sg}', 'a rubare è {x}, {y} o la coppia intera'],
  cmpMore: ['la {a} ha più {pl} della {b}', 'nella {a} ci sono più {pl} che nella {b}', 'la {a} batte la {b} per numero di {pl}'],
  cmpEq: ['{a} e {b} hanno lo stesso numero di {pl}', 'quanto a {pl}, la {a} vale la {b}', 'la {a} non ha né più né meno {pl} della {b}'],
  on0: ['{x} ha solo vicini per bene', '{x} non ha {pl} tra i vicini', '{x} non ha nemmeno un vicino {sg}'],
  on1: ['{x} ha un solo vicino {sg}', '{x} ha un solo {sg} tra i vicini', '{x} ha vicini per bene, tranne un {sg}'],
  onN: ['{x} ha {n} {pl} tra i vicini', '{x} si ritrova {n} vicini {pl}', '{x} deve sopportare {n} vicini {pl}'],
  nbOdd: ['{x} ha un numero dispari di vicini {pl}', '{x} ha vicini {pl} in numero dispari', '{x} conta un numero dispari di {pl} tra i vicini', 'sono dispari i vicini {pl} che ha {x}'],
  nbEven: ['{x} ha un numero pari di vicini {pl}', '{x} ha vicini {pl} in numero pari', '{x} conta un numero pari di {pl} tra i vicini', 'sono pari i vicini {pl} che ha {x}'],
  ang0: ['ai quattro angoli non c’è nessun {sg}', 'gli angoli sono puliti, nessun {sg}', 'nessun {sg} sta negli angoli'],
  ang1: ['ai quattro angoli c’è un solo {sg}', 'gli angoli nascondono un solo {sg}', 'c’è un solo {sg} negli angoli'],
  angN: ['ai quattro angoli ci sono {n} {pl}', 'gli angoli nascondono {n} {pl}', 'ci sono {n} {pl} negli angoli'],
  cro0: ['nella croce centrale non c’è nessun {sg}', 'la croce centrale è pulita, nessun {sg}', 'nessun {sg} sta nella croce centrale'],
  cro1: ['nella croce centrale c’è un solo {sg}', 'la croce centrale nasconde un solo {sg}', 'c’è un solo {sg} nella croce centrale'],
  croN: ['nella croce centrale ci sono {n} {pl}', 'la croce centrale nasconde {n} {pl}', 'ci sono {n} {pl} nella croce centrale']
};
const PREFIX = {
  elf: ['Dlin dlin! ', 'Da inventario, ', 'Timbrato! '],
  reindeer: ['Uff… ', 'Che sonno… ', 'Te lo sbadiglio, '],
  snowman: ['Brrr! ', 'Che gelo! ', 'Parola di neve, '],
  ginger: ['Ahi ahi, ', 'Briciole! ', 'Per la glassa! '],
  tree: ['Mmm… ', 'Con calma… ', 'Vedi, germoglio… '],
  polar: ['Ehi, ', 'Amico, ', 'Parola di pancia, '],
  owl: ['Uh-uh! ', 'Mi segua, ', 'Deduco che '],
  teddy: ['Uffa! ', 'Senti senti, ', 'Giuro giurino, '],
  fox: ['Psst… ', 'Zitti zitti, ', 'Acqua in bocca, ']
};

/* Frasi di errore quando la griglia è completa ma non giusta.
   easy: indica quante caselle sono sbagliate ({n}); medium: senza numero, in base a quante sono; hard: sempre la stessa. */
const ERRORS = {
  easy: {
    one: 'Quasi! C’è ancora 1 casella sbagliata... ricontrolla bene gli indizi e riprova!',
    many: 'Ops! Ci sono {n} caselle sbagliate... ricontrolla bene gli indizi e riprova!'
  },
  medium: {
    few: 'C’è ancora qualcosa che non torna... ricontrolla bene gli indizi e riprova!',
    some: 'Ops! Parecchie cose non tornano... rileggi con calma le deposizioni e riprova!',
    many: 'Ops! Qui c’è molto da rivedere... ricomincia dagli indizi più semplici e riprova!'
  },
  hard: 'Ops! Qualcosa non torna... ricontrolla bene gli indizi e riprova!'
};

/* auguri nella schermata finale */
const END_MESSAGE = [
  'Hai salvato il Natale... la slitta può finalmente partire, con i regali per tutti',
  'Hai ascoltato ogni testimone, smascherato ogni bugia e rimesso ogni cosa al suo posto. Le soluzioni arrivano a chi non si arrende',
  'Ricordalo quando le cose si complicano... sei capace di molto più di quanto pensi, e ogni passo, anche piccolo, ti porta lontano',
  'Abbi la forza di credere sempre in te e nei tuoi sogni!'
];
