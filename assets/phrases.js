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
      'Dlin dlin! Ti metto in cima alla lista dei regali!',
      'Controllo superato! Ti faccio il pacco più bello.',
      'Ben fatto, collega! Ti assumo nel reparto pacchi.'
    ],
    bad: [
      'Io?! Ho 312 pacchi da infiocchettare, altro che rubare!',
      'Etichetta sbagliata! Rimandala al mittente!',
      'Protesto! Scrivo un reclamo in tre copie!'
    ],
    neutral: [
      'Pratica in sospeso? Intanto finisco un fiocco.',
      'Mi lasci sullo scaffale? Uff, che disordine!',
      'Senza timbro non mi muovo. Però sbrigati!'
    ]
  },
  reindeer: {
    good: [
      'Oh, grazie… quasi mi passa la stanchezza, uff.',
      'Che gentile! Al prossimo volo ti tengo il posto.',
      'Uff, una buona notizia! Mi si illumina il naso.'
    ],
    bad: [
      'Io, rubare? Uff… non alzo nemmeno uno zoccolo.',
      'Con questo naso acceso? Mi vedrebbero subito, uff.',
      'Ho volato tutta la notte e mi accusi pure? Uff!'
    ],
    neutral: [
      'Ci pensi ancora? Bene… aaah… svegliami tu.',
      'Fai con calma, gli zoccoli ringraziano.',
      'Nel dubbio mi sdraio. Uff, che neve morbida.'
    ]
  },
  snowman: {
    good: [
      'Oh no, che calore al cuore! Presto, o mi sciolgo!',
      'Giù il cilindro! Che persona fresca sei.',
      'Brrr… di gioia! Ti regalerei la mia carota.'
    ],
    bad: [
      'Io?! Se sudo freddo mi sciolgo!',
      'E con quali gambe? Sono due palle di neve!',
      'Brrr, che accusa gelida! Brividi fino alla carota.'
    ],
    neutral: [
      'Resto qui impalato. Basta che non esca il sole.',
      'Fai pure, ma a marzo mi sciolgo.',
      'Mi lasci al fresco? Perfetto. Brrr!'
    ]
  },
  ginger: {
    good: [
      'Evviva! Ti offrirei un biscotto… meglio di no!',
      'Che dolce che sei! Mi si squaglia la glassa.',
      'Grazie di non mangiarmi, cuore di zucchero.'
    ],
    bad: [
      'Io?! Mi sfornano, mi glassano e ora mi accusano!',
      'Avrei lasciato una scia di briciole!',
      'Calma! E allontana quel latte!'
    ],
    neutral: [
      'Devo ancora essere infornato? Lontano dal tè!',
      'Pensaci pure, ma che nessuno abbia fame!',
      'Perdo briciole! Decidi prima che finisca in polvere!'
    ]
  },
  tree: {
    good: [
      'Mmm… grazie, germoglio. Mi accendo… per te.',
      'Che bella linfa… Vieni, riposa sotto i miei rami.',
      'In cento inverni… mai visto un occhio così saggio.'
    ],
    bad: [
      'Io… scappare? Germoglio… ho le radici.',
      'Mmm… l’ultima volta che mi mossi… era vento.',
      'Mi cascano gli aghi… Un abete non ruba.'
    ],
    neutral: [
      'Non c’è fretta… Io ci metto due primavere.',
      'Mmm… pensa, germoglio… Io intanto cresco.',
      'Il dubbio è come neve… Prima o poi scivola via.'
    ]
  },
  polar: {
    good: [
      'Grande, amico! Abbraccio! Piano, eh.',
      'Con te si va d’accordo! Stasera pesce per tutti.',
      'Ahah, che notizia! Mi balla la pancia.'
    ],
    bad: [
      'Io, di nascosto? Quando cammino trema tutto.',
      'Ehi, piano! Ho fatto sparire solo del merluzzo.',
      'Rubare stanca, amico. E io dormo.'
    ],
    neutral: [
      'Fai, fai, amico. Io chiudo un occhio… Ronf…',
      'Non hai deciso? A pancia vuota si ragiona male.',
      'Svegliami quando è pronto il pesce, amico.'
    ]
  },
  owl: {
    good: [
      'Uh-uh! Deduzione impeccabile. Dieci e lode.',
      'Ottimo metodo! La citerò nel mio trattato.',
      'Esatto, uh-uh! Rara una mente così lucida.'
    ],
    bad: [
      'Uh?! Obiezione! La Sua tesi è priva di prove.',
      'Accusare chi prende appunti! Rilegga il manuale.',
      'Uh-uh, errore! Quella notte correggevo compiti.'
    ],
    neutral: [
      'Il dubbio è l’inizio della sapienza, uh-uh.',
      'Sospende il giudizio? Corretto. Ruoto la testa.',
      'Rifletta pure. Io la notte sono sveglissimo.'
    ]
  },
  teddy: {
    good: [
      'Evviva evviva! Abbraccio fortissimo! Più forte!',
      'Che cuore buono! Stanotte dormi con me.',
      'Ti voglio bene fino alla luna e poi indietro!'
    ],
    bad: [
      'Cattivone io? Mi viene il magone… ora piango!',
      'Non è vero, non è vero! Ero sotto le coperte!',
      'Con queste zampotte? Non apro neanche il miele!'
    ],
    neutral: [
      'Non lo sai? Ti tengo la manina mentre pensi.',
      'Aspetto buono… Però non spegnere la luce!',
      'Mi racconti una favola? Una senza lupi.'
    ]
  },
  fox: {
    good: [
      'Ottima scelta, tesoro. Ti devo un favore.',
      'Psst… hai più astuzia di me. Non dirlo in giro.',
      'Ti fidi di una volpe? Hai visto giusto.'
    ],
    bad: [
      'Moi? Se avessi rubato io, non te ne accorgevi.',
      'Sparisce qualcosa e zac, è stata la volpe!',
      'Quelle impronte? Un caso. Il sacco? Mai visto.'
    ],
    neutral: [
      'Mmh, tentenni… Uno sconto sulla verità?',
      'Fai bene, mai fidarsi. Così ho salvato la coda.',
      'Prenditi tempo, tesoro. Io intanto ti guardo…'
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
    says: {
      nb0: ['Inventario fatto! Nessun {sg} qui vicino.', 'Timbro verde! Nessun {sg} tra i miei vicini.'],
      nb1: ['Inventario fatto! Un solo vicino è un {sg}.', 'Dlin dlin! Un solo {sg} tra i miei vicini!'],
      nbN: ['Inventario fatto! {n} vicini sono {pl}.', 'Controllo vicini… {n} {pl}, che scarti!'],
      acBad: ['Etichetta rossa! {R} è {bad}.', 'Pacco difettoso! {R} è {bad}.', 'Dlin dlin! {R} è {bad}!'],
      acGood: ['Timbro verde! {R} è {good}.', 'Collaudo superato… {r} è {good}!', 'Doppio fiocco! {R} è {good}.'],
      c0: ['Scaffale a posto! Nella {area} nessun {sg}.', 'Dlin dlin! Nella {area} nessun {sg}!'],
      c1: ['Scaffale pronto! Nella {area} un solo {sg}.', 'A verbale! Nella {area} un solo {sg}.'],
      cN: ['Che disordine! Nella {area} {n} {pl}.', 'A verbale! {n} {pl} nella {area}.'],
      rs: ['Io e {r} siamo alleati, stesso reparto!', 'Stesso turno! Io e {r} siamo alleati.'],
      rd: ['Io e {r} siamo rivali, altro nastro!', 'Turni separati! Io e {r} siamo rivali.'],
      po: ['Conteggio! In {area} {apl} sono dispari.', 'Uno avanza! In {area} {apl} sono dispari.'],
      pe: ['Bolla pronta! Nella {area} {apl} sono pari.', 'A coppie! Nella {area} {apl} sono pari.']
    }
  },
  reindeer: {
    sg: 'infiltrato', pl: 'infiltrati', apl: 'gli infiltrati', bad: ['un infiltrato', 'un’infiltrata'], good: ['onesto', 'onesta'],
    says: {
      nb0: ['Uff, nessun vicino è un {sg}. Meno male.', 'Nessun {sg} tra i vicini, ora dormo… aaah.'],
      nb1: ['Uff, un solo vicino è un {sg}. Che sonno!', 'Aaah… un solo vicino è un {sg}, scusa.'],
      nbN: ['Uff, {n} vicini sono {pl}. E chi riposa?', 'Zoccoli a pezzi! {n} vicini sono {pl}.'],
      acBad: ['Uff, faccio la spia… {r} è {bad}.', 'Col naso vedo bene! {R} è {bad}.', 'Aaah… {r} è {bad}. Buonanotte.'],
      acGood: ['Uff, lasciate stare! {R} è {good}.', 'Zoccolo sul fuoco! {R} è {good}.', '{R} è {good}. Ora posso sedermi?'],
      c0: ['Volo sulla {area}… nessun {sg}, uff.', 'Nella {area} nessun {sg}, giro finito!'],
      c1: ['Volo sulla {area}… un solo {sg}, uff.', 'Uff, tre giri! Nella {area} un solo {sg}.'],
      cN: ['Volo sulla {area}… {n} {pl}, uff.', 'Dal cielo vedo {n} {pl} nella {area}, uff!'],
      rs: ['Io e {r} siamo alleati, stesse redini.', 'Si tira insieme! Io e {r} siamo alleati, uff.'],
      rd: ['Io e {r} siamo rivali, che strattoni!', 'Uff, che calci! Io e {r} siamo rivali.'],
      po: ['Conto… {apl} in {area} sono dispari.', 'Nella {area} {apl} sono dispari. Zzz…'],
      pe: ['Conto… {apl} in {area} sono pari.', 'Nella {area} {apl} sono pari. Zzz…']
    }
  },
  snowman: {
    sg: 'ladro', pl: 'ladri', apl: 'i ladri', bad: ['un ladro', 'una ladra'], good: ['onesto', 'onesta'],
    says: {
      nb0: ['Che fresco! Nessun vicino è un {sg}, brrr.', 'Brrr! Nessun {sg} tra i miei vicini.'],
      nb1: ['Che brivido! Un solo vicino è un {sg}.', 'Brrr! Un solo vicino è un {sg}, gelo!'],
      nbN: ['Sudo freddo, brrr! {n} vicini sono {pl}.', 'Brrr! {n} vicini sono {pl}, mi sciolgo!'],
      acBad: ['Gelo alla carota! {R} è {bad}.', 'Sotto zero, brrr… {r} è {bad}!', 'Mi sciolga il sole! {R} è {bad}.'],
      acGood: ['Giù il cilindro! {R} è {good}.', 'Parola di neve! {R} è {good}.', '{R} è {good} come neve fresca!'],
      c0: ['Neve intatta! Nella {area} nessun {sg}.', 'Brrr! Nella {area} nessun {sg}, che pace.'],
      c1: ['Vedo impronte! Nella {area} un solo {sg}.', 'Brrr! Nella {area} c’è un solo {sg}.'],
      cN: ['Che valanga! Nella {area} {n} {pl}.', 'Brrr! Impronte di {n} {pl} nella {area}.'],
      rs: ['Io e {r} siamo alleati, stessa neve!', 'Brrr! Io e {r} siamo alleati.'],
      rd: ['Io e {r} siamo rivali, brrr che gelo!', 'Che gelo tra noi! Io e {r} siamo rivali.'],
      po: ['Palla di neve! Nella {area} {apl} sono dispari.', 'Brrr! Nella {area} {apl} sono dispari.'],
      pe: ['Tremo e conto… {apl} in {area} sono pari.', 'Brrr! Nella {area} {apl} sono pari.']
    }
  },
  ginger: {
    sg: 'birbone', pl: 'birboni', apl: 'i birboni', bad: ['un birbone', 'una birbona'], good: ['onesto', 'onesta'],
    says: {
      nb0: ['Teglia sicura! Nessun vicino è un {sg}.', 'Glassa salva! Nessun {sg} tra i vicini.'],
      nb1: ['Che acquolina! Un solo vicino è un {sg}.', 'Briciole! Un solo vicino è un {sg}!'],
      nbN: ['Tremo alla glassa! {n} vicini sono {pl}.', 'Aiuto, finisco nel latte! {n} {pl} vicini!'],
      acBad: ['Ha le mie briciole! {R} è {bad}.', 'Giuro sulla glassa! {R} è {bad}.', 'Ricetta bruciata! {R} è {bad}.'],
      acGood: ['Tutto burro! {R} è {good}.', 'Impasto genuino… {r} è {good}!', 'Sui miei bottoni! {R} è {good}.'],
      c0: ['Ben cotta! Nella {area} nessun {sg}.', 'Pasta frolla! Nella {area} nessun {sg}.'],
      c1: ['Sfornato male! Nella {area} un solo {sg}.', 'Seguo le briciole… un solo {sg} in {area}!'],
      cN: ['Teglia bruciata! Nella {area} {n} {pl}.', 'Che indigestione! {n} {pl} nella {area}.'],
      rs: ['Io e {r} siamo alleati, stesso forno!', 'Pane e burro! Io e {r} siamo alleati.'],
      rd: ['Io e {r} siamo rivali, biscotto e latte!', 'Sale e zucchero! Io e {r} siamo rivali.'],
      po: ['Conto briciole… {apl} in {area} sono dispari.', 'Avanza un morso… {apl} in {area} sono dispari.'],
      pe: ['Conto bottoni… {apl} in {area} sono pari.', 'A metà, crac! Nella {area} {apl} sono pari.']
    }
  },
  tree: {
    sg: 'infiltrato', pl: 'infiltrati', apl: 'gli infiltrati', bad: ['un infiltrato', 'un’infiltrata'], good: ['onesto', 'onesta'],
    says: {
      nb0: ['Mmm… bosco quieto… nessun vicino è un {sg}.', 'Le radici tacciono… nessun {sg} vicino.'],
      nb1: ['Mmm… un ramo secco… un solo {sg} vicino.', 'Radici in allarme… un solo {sg} vicino.'],
      nbN: ['Mmm… gli aghi… {n} vicini sono {pl}.', 'Le radici fremono… {n} vicini sono {pl}.'],
      acBad: ['Mmm… {r}… dammi un inverno… è {bad}.', 'Sussurrano le radici… {r} è {bad}.', 'La corteccia sa… {r} è {bad}.'],
      acGood: ['Mmm… legno buono… {r} è {good}.', 'Cento inverni… {r} è {good}.', 'Dice il vento… {r} è {good}.'],
      c0: ['Mmm… vento nella {area}… nessun {sg}.', 'La {area}… terra sana… nessun {sg}.'],
      c1: ['Mmm… nella {area}… un solo {sg}.', 'Voci nel vento… un solo {sg} in {area}.'],
      cN: ['Mmm… nella {area}… uno… due… {n} {pl}.', 'Che ombra nella {area}… {n} {pl}.'],
      rs: ['Io e {r}… alleati… radici intrecciate.', 'Mmm… stessa linfa… io e {r} alleati.'],
      rd: ['Io e {r}… rivali… tronco e accetta.', 'Mmm… venti contrari… io e {r} rivali.'],
      po: ['Mmm… nella {area} {apl} sono dispari…', 'Conto piano… {apl} in {area}… dispari.'],
      pe: ['Mmm… nella {area} {apl} sono pari…', 'Conto piano… {apl} in {area}… pari.']
    }
  },
  polar: {
    sg: 'furfante', pl: 'furfanti', apl: 'i furfanti', bad: ['un furfante', 'una furfante'], good: ['onesto', 'onesta'],
    says: {
      nb0: ['Tranquillo, amico! Nessun vicino è un {sg}.', 'Nessun {sg} vicino, amico. Si mangia?'],
      nb1: ['Puzza di pesce! Un solo vicino è un {sg}.', 'Amico, un solo vicino è un {sg}. Occhio!'],
      nbN: ['Nascondi il salmone! {n} vicini sono {pl}.', 'Ehi, {n} vicini sono {pl}. Addio fame!'],
      acBad: ['Te la faccio breve… {r} è {bad}.', '{R} è {bad}, amico. Ora dormo?', 'Giù le zampe dal pesce! {R} è {bad}.'],
      acGood: ['{R} è {good}. Dividiamo il salmone!', 'Parola di pancia! {R} è {good}.', 'Niente storie! {R} è {good}, amico.'],
      c0: ['Aria buona! Nella {area} nessun {sg}.', 'Giretto fatto! Nella {area} nessun {sg}.'],
      c1: ['Nella {area} un solo {sg}. Mi ci siedo?', 'Ehi, un solo {sg} nella {area}. Lo stringo?'],
      cN: ['Addio pesce! Nella {area} {n} {pl}.', 'Ehi amico! {n} {pl} nella {area}.'],
      rs: ['Stesso ghiaccio! Io e {r} siamo alleati.', 'Si pesca insieme! Io e {r} siamo alleati.'],
      rd: ['Io e {r} siamo rivali, amico. Brutta storia.', 'Addio tonno! Io e {r} siamo rivali.'],
      po: ['Che fame! Nella {area} {apl} sono dispari.', 'Sulle zampe… {apl} in {area} sono dispari.'],
      pe: ['Come le zampe! Nella {area} {apl} sono pari.', 'Conto merluzzi… {apl} in {area} sono pari.']
    }
  },
  owl: {
    sg: 'malfattore', pl: 'malfattori', apl: 'i malfattori', bad: ['un malfattore', 'una malfattrice'], good: ['onesto', 'onesta'],
    says: {
      nb0: ['Uh-uh! Deduco che nessun vicino è un {sg}.', 'Dai miei appunti, nessun {sg} vicino.'],
      nb1: ['Uh-uh! Risulta un solo {sg} tra i vicini.', 'Elementare! Un solo vicino è un {sg}.'],
      nbN: ['Uh-uh! La mia tesi? {n} vicini sono {pl}.', 'Appunti notturni! {n} vicini sono {pl}.'],
      acBad: ['Rigore logico, uh-uh! {R} è {bad}.', 'Teorema del ramo! {R} è {bad}.', 'Elementare! {R} è {bad}.', 'Ne consegue che {r} è {bad}.'],
      acGood: ['Dimostrato, uh-uh! {R} è {good}.', 'Tesi verificata! {R} è {good}.', 'Promozione! {R} è {good}, uh-uh.'],
      c0: ['Uh-uh! Nella {area} non rilevo {pl}.', 'Nota a margine! Nessun {sg} in {area}.'],
      c1: ['Uh-uh! Nella {area} rilevo un solo {sg}.', 'Pagina dodici! Un solo {sg} in {area}.'],
      cN: ['Uh-uh! Nella {area} rilevo {n} {pl}.', 'Dai miei appunti, {n} {pl} in {area}.'],
      rs: ['Tesi provata! Io e {r} siamo alleati.', 'Per logica, io e {r} siamo alleati.'],
      rd: ['A rigor di logica, io e {r} siamo rivali.', 'Scuole diverse! Io e {r} siamo rivali.'],
      po: ['Aritmetica! Nella {area} {apl} sono dispari.', 'Lezione uno… {apl} in {area} sono dispari.'],
      pe: ['Aritmetica! Nella {area} {apl} sono pari.', 'Lezione due… {apl} in {area} sono pari.']
    }
  },
  teddy: {
    sg: 'cattivone', pl: 'cattivoni', apl: 'i cattivoni', bad: ['un cattivone', 'una cattivona'], good: ['onesto', 'onesta'],
    says: {
      nb0: ['Giuro giurino! Nessun {sg} vicino a me.', 'Che bello! Nessun vicino è un {sg}!'],
      nb1: ['Copertina in testa! Un solo {sg} vicino!', 'Un solo vicino è un {sg}… la zampina?'],
      nbN: ['Accendi il lucino! {n} vicini sono {pl}!', 'Voglio la mamma! {n} vicini sono {pl}!'],
      acBad: ['Pianino pianino… {r} è {bad}.', 'Giuro giurino! {R} è {bad}.', 'Non mi piace! {R} è {bad}.'],
      acGood: ['{R} è {good} e fa begli abbracci!', 'Giuro giurino! {R} è {good}.', 'Lo sente il cuoricino! {R} è {good}.'],
      c0: ['Sotto il letto! Nella {area} nessun {sg}.', 'Nanna serena! Nessun {sg} in {area}.'],
      c1: ['Un solo {sg} nella {area}… la manina?', 'Giuro giurino! Un solo {sg} in {area}.'],
      cN: ['In braccio! Nella {area} {n} {pl}!', 'Ho paurina! {n} {pl} nella {area}!'],
      rs: ['Io e {r} siamo alleati, stessa merenda!', 'Amicissimi! Io e {r} siamo alleati.'],
      rd: ['Io e {r} siamo rivali, niente giochi!', 'Uffa uffina! Io e {r} siamo rivali.'],
      po: ['Uno, due… {apl} in {area} sono dispari!', 'Giuro giurino… {apl} in {area} sono dispari.'],
      pe: ['Uno, due… {apl} in {area} sono pari!', 'Bravo me! Nella {area} {apl} sono pari.']
    }
  },
  fox: {
    sg: 'imbroglione', pl: 'imbroglioni', apl: 'gli imbroglioni', bad: ['un imbroglione', 'un’imbrogliona'], good: ['onesto', 'onesta'],
    says: {
      nb0: ['Psst… nessun vicino è un {sg}. Che noia!', 'Nessun {sg} vicino, tesoro. Mi offendo.'],
      nb1: ['Psst… un solo vicino è un {sg}. Zitti!', 'Un solo vicino è un {sg}. Indovina…'],
      nbN: ['Psst… {n} vicini sono {pl}. Dilettanti!', 'Tesoro, {n} vicini sono {pl}. Acqua in bocca!'],
      acBad: ['Psst… {r} è {bad}. Mi devi un favore.', 'Tra me e te… {r} è {bad}.', 'Io non ho detto niente… {r} è {bad}.'],
      acGood: ['Psst… {r} è {good}. Che spreco!', 'Niente trucchi! {R} è {good}, tesoro.', 'Fiuto infallibile! {R} è {good}.'],
      c0: ['Psst… nella {area} nessun {sg}. Noia!', 'Ho origliato! Nessun {sg} in {area}.'],
      c1: ['Psst… nella {area} un solo {sg}.', 'Affare fatto! Un solo {sg} in {area}.'],
      cN: ['Psst… nella {area} {n} {pl}. Sleali!', 'Soffiata gratis! {n} {pl} nella {area}.'],
      rs: ['Io e {r} siamo alleati. Solo affari.', 'Psst… io e {r} siamo alleati.'],
      rd: ['Io e {r} siamo rivali. Vecchie storie…', 'Psst… io e {r} siamo rivali.'],
      po: ['Psst… {apl} in {area} sono dispari.', 'Un segreto… {apl} in {area} sono dispari.'],
      pe: ['Psst… {apl} in {area} sono pari.', 'Un segreto… {apl} in {area} sono pari.']
    }
  }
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
  'Hai ascoltato ogni testimone, smascherato ogni bugia e rimesso ogni cosa al suo posto. Le soluzioni arrivano a chi non si arrende.',
  'Ricordalo quando le cose si complicano... sei capace di molto più di quanto pensi, e ogni passo, anche piccolo, ti porta lontano.',
  'Abbi la forza di credere sempre in te e nei tuoi sogni!'
];
