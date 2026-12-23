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
      'Dlin dlin! Timbro verde per me: ti metto in cima alla lista dei regali!',
      'Controllo qualità superato! Ti incarto il pacco più bello, con doppio fiocco.',
      'Ben fatto, collega! Ti assumo subito nel reparto pacchi.'
    ],
    bad: [
      'Io?! Ho 312 pacchi da infiocchettare, quando lo trovo il tempo di rubarli?',
      'Etichetta sbagliata! Rimandala al mittente, io qui timbro il cartellino!',
      'Protesto! Scrivo subito un reclamo in tre copie, con nastro e ceralacca!'
    ],
    neutral: [
      'Pratica in sospeso? Fai pure, intanto finisco un fiocco. Anzi, due.',
      'Mi lasci sullo scaffale? Uff, che disordine nel mio inventario!',
      'Senza timbro non mi muovo. Però sbrigati, il nastro sta finendo!'
    ]
  },
  reindeer: {
    good: [
      'Oh, grazie… quasi quasi mi passa la stanchezza. Ho detto quasi, uff.',
      'Che gentile! Al prossimo volo ti tengo il posto vicino al naso.',
      'Uff, finalmente una buona notizia! Mi si illumina il naso dalla gioia.'
    ],
    bad: [
      'Io, rubare? Uff… non ho nemmeno la forza di alzare uno zoccolo, figurati.',
      'Con questo naso acceso? Mi vedrebbero da tre villaggi, uff.',
      'Ho volato tutta la notte e mi accusi pure? Uff, io torno nella stalla.'
    ],
    neutral: [
      'Ci pensi ancora? Bene… aaah… scusa lo sbadiglio, svegliami tu.',
      'Fai con calma. Prima pausa da novembre: gli zoccoli ringraziano.',
      'Nel dubbio io mi sdraio. Uff, che bella questa neve morbida.'
    ]
  },
  snowman: {
    good: [
      'Oh no, che calore al cuore! Presto, un ghiacciolo, o mi sciolgo!',
      'Giù il cilindro! Sei la persona più fresca che io abbia mai conosciuto.',
      'Brrr… di gioia, stavolta! Ti regalerei la mia carota, ma mi serve.'
    ],
    bad: [
      'Io?! Se sudo freddo mi sciolgo! Mi vuoi sulla coscienza?',
      'E con quali gambe sarei scappato? Sono due palle di neve e un cappello!',
      'Brrr, che accusa gelida! Mi è venuto un brivido fino alla carota.'
    ],
    neutral: [
      'Resto qui impalato, è la mia specialità. Basta che non esca il sole.',
      'Prenditi tempo, ma non troppo: a marzo ho un impegno. Mi sciolgo.',
      'Mi lasci al fresco? Perfetto, è proprio dove sto meglio. Brrr!'
    ]
  },
  ginger: {
    good: [
      'Evviva! Ti offrirei un biscotto per festeggiare, ma… meglio di no, vero?',
      'Che dolce che sei! Mi si è squagliata la glassa dall’emozione.',
      'Fidarsi è bene, non mangiarmi è meglio! Grazie, cuore di zucchero.'
    ],
    bad: [
      'Io?! Mi sfornano, mi glassano e ora mi accusano! Che giornata indigesta.',
      'Avrei lasciato una scia di briciole! Ehm… quelle non contano.',
      'Calma! E allontana quel bicchiere di latte, mi mette in agitazione.'
    ],
    neutral: [
      'Sono ancora da infornare? Va bene, ma non lasciarmi vicino al tè.',
      'Pensaci pure, io resto croccante. Basta che nessuno abbia fame!',
      'Tremo tutto e perdo briciole: decidi prima che finisca in polvere!'
    ]
  },
  tree: {
    good: [
      'Mmm… grazie, germoglio. Accendo tutte le mie luci… solo per te.',
      'Che bella linfa mi scorre nel tronco… Vieni, riposa sotto i miei rami.',
      'In cento inverni… mai incontrato qualcuno con un occhio così saggio.'
    ],
    bad: [
      'Io… scappare col bottino? Germoglio… ho le radici. Guarda in basso.',
      'Mmm… l’ultima volta che mi sono mosso… era vento, nel 1950.',
      'Mi cascano gli aghi… Un abete non ruba: i regali glieli mettono sotto.'
    ],
    neutral: [
      'Non c’è fretta… Io, per decidere, di solito ci metto due primavere.',
      'Mmm… pensa, germoglio, pensa… Io intanto cresco di un millimetro.',
      'Il dubbio è come la neve… Prima o poi, dai rami, scivola via.'
    ]
  },
  polar: {
    good: [
      'Grande, amico! Abbraccio! Piano, eh, sono tre quintali.',
      'Lo sapevo che con te si va d’accordo! Stasera pesce per tutti, offro io.',
      'Ahah, che bella notizia! Mi balla la pancia dalla contentezza.'
    ],
    bad: [
      'Io, di nascosto? Amico, quando cammino io trema tutta la banchisa.',
      'Ehi, piano! L’unica cosa che ho fatto sparire è una cassa di merluzzo.',
      'Rubare stanca, amico. E io dopo pranzo dormo. Anche prima.'
    ],
    neutral: [
      'Fai, fai, amico. Io chiudo un occhio. Anzi, tutti e due. Ronf…',
      'Non hai deciso? Nessun problema: con la pancia vuota si ragiona male.',
      'Svegliami quando hai finito, amico. O quando è pronto il pesce.'
    ]
  },
  owl: {
    good: [
      'Uh-uh! Deduzione impeccabile. Le assegno il massimo dei voti, con lode.',
      'Ottimo metodo, collega! La citerò nel mio prossimo trattato notturno.',
      'Esatto, uh-uh! Rara una mente che vede chiaro anche di giorno.'
    ],
    bad: [
      'Uh?! Obiezione! La Sua tesi è priva di prove: bocciata, torni a settembre.',
      'Accusare chi prende appunti! Rilegga il capitolo uno, prego.',
      'Uh-uh, errore! Quella notte correggevo compiti sul ramo.'
    ],
    neutral: [
      'Il dubbio è l’inizio della sapienza, uh-uh. Prosegua pure il ragionamento.',
      'Sospende il giudizio? Corretto. Io intanto ruoto la testa.',
      'Rifletta, rifletta. Ha tutta la notte, e io la notte sono sveglissimo.'
    ]
  },
  teddy: {
    good: [
      'Evviva evviva! Abbraccio fortissimo! Più forte! Così, di pezza e di cuore.',
      'Che cuore buono! Stanotte dormi con me, così non ho paura.',
      'Ti voglio bene fino alla luna, e poi indietro, e poi ancora fino alla luna!'
    ],
    bad: [
      'Cattivone io? Mi fai venire il magone nell’imbottitura… Guarda che piango!',
      'Non è vero, non è vero! Ero sotto le coperte, col lucino acceso!',
      'Con queste zampotte? Non apro nemmeno il barattolo del miele!'
    ],
    neutral: [
      'Non lo sai? Allora ti tengo la manina mentre ci pensi.',
      'Aspetto buono buono… Però non spegnere la luce, va bene?',
      'Se ci metti tanto mi racconti una favola? Una senza lupi, per favore.'
    ]
  },
  fox: {
    good: [
      'Ottima scelta, tesoro. Ti devo un favore… e io i favori li ricordo tutti.',
      'Psst… hai più astuzia di me. Non dirlo in giro, ho una reputazione.',
      'Ti fidi di una volpe? Che coraggio! Stavolta, però, hai visto giusto.'
    ],
    bad: [
      'Moi? Che accusa volgare. Se avessi rubato io, non te ne saresti accorto.',
      'Appena sparisce qualcosa, zac, è stata la volpe! Che poca fantasia.',
      'Quelle impronte? Un caso. Il sacco? Mai visto. Bella serata, vero?'
    ],
    neutral: [
      'Mmh, tentenni… Ti offro uno sconto sulla verità? Affare fatto?',
      'Fai bene, mai fidarsi del tutto. È così che ho tenuto la mia coda.',
      'Prenditi tempo, tesoro. Io intanto ti guardo… e tu non sai perché.'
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
      nb0: ['Inventario dei vicini: nessun {sg}, tutto in ordine!', 'Timbro verde ai miei vicini: nemmeno un {sg}!'],
      nb1: ['Inventario dei vicini: un solo {sg}, da rispedire!', 'Dlin dlin! Un solo {sg} tra i vicini: metto a verbale!'],
      nbN: ['Inventario dei vicini: {n} {pl}. Da rispedire subito!', 'Controllo qualità sui vicini: {n} {pl}, che scarti!'],
      acBad: ['Etichetta rossa: {r} è {bad}! Avanti il prossimo!', 'Pacco difettoso: {r} è {bad}!', 'Dlin dlin! {R} è {bad}: rendere al mittente!'],
      acGood: ['Timbro verde: {r} è {good}! Incartare con cura!', 'Collaudo superato: {r} è {good}, doppio fiocco!', 'Controllo qualità: {r} è {good}!'],
      c0: ['Scaffale controllato: nella {area} nessun {sg}!', 'Dlin dlin! Nella {area} nessun {sg} da segnalare!'],
      c1: ['Scaffale controllato: nella {area} un solo {sg}!', 'Metto a verbale: nella {area} c’è un solo {sg}. Timbro!'],
      cN: ['Scaffale in disordine: nella {area} ci sono {n} {pl}!', 'Metto a verbale: {n} {pl} nella {area}. Timbro!'],
      rs: ['Io e {r} siamo alleati: stesso reparto, stesso nastro!', 'Turno condiviso: io e {r} siamo alleati!'],
      rd: ['Io e {r} siamo rivali: mai lo stesso nastro!', 'Turni separati: io e {r} siamo rivali!'],
      po: ['Bolla di carico: nella {area} {apl} sono dispari!', 'Un pacco spaiato! Nella {area} {apl} sono dispari.'],
      pe: ['Bolla di carico: nella {area} {apl} sono pari!', 'Pacchi a coppie: nella {area} {apl} sono pari. Dlin!']
    }
  },
  reindeer: {
    sg: 'infiltrato', pl: 'infiltrati', apl: 'gli infiltrati', bad: ['un infiltrato', 'un’infiltrata'], good: ['onesto', 'onesta'],
    says: {
      nb0: ['Uff, almeno i vicini fanno i bravi: nessun {sg}.', 'Nessun {sg} tra i vicini: posso dormire… aaah.'],
      nb1: ['Uff, un solo vicino è un {sg} e mi toglie il sonno.', 'Aaah… scusa, sbadiglio. Un solo vicino è un {sg}.'],
      nbN: ['Uff, {n} vicini sono {pl}: e chi riposa più?', 'Zoccoli a pezzi e {n} vicini {pl}. Che nottata, uff!'],
      acBad: ['Uff, mi tocca pure fare la spia: {r} è {bad}.', 'Col naso acceso ci vedo bene: {r} è {bad}.', 'Aaah… {r} è {bad}. Buonanotte.'],
      acGood: ['Uff, lasciate in pace chi lavora: {r} è {good}.', 'Metto lo zoccolo sul fuoco: {r} è {good}. Ahi, uff.', '{R} è {good}. Ora posso sedermi?'],
      c0: ['Ho sorvolato la {area}: nessun {sg}. Atterro, uff.', 'Nella {area} nessun {sg}: un giro in meno, uff!'],
      c1: ['Ho sorvolato la {area}: un solo {sg}. Che fatica, uff!', 'Uff, tre giri sulla {area} per un solo {sg}.'],
      cN: ['Ho sorvolato la {area}: {n} {pl}. Mi gira la testa, uff.', 'Dal cielo, nella {area}, {n} {pl}. Uff, che traffico!'],
      rs: ['Io e {r} siamo alleati: stesse redini, stessi calli.', 'Uff, si tira insieme: io e {r} siamo alleati.'],
      rd: ['Io e {r} siamo rivali: chi tira di qua e chi di là, uff!', 'Uff, che strattoni: io e {r} siamo rivali.'],
      po: ['Conto {apl} per dormire: nella {area} dispari, uff.', 'Nella {area} {apl} sono dispari. Zzz… eh?'],
      pe: ['Conto {apl} per dormire: nella {area} sono pari, uff.', 'Nella {area} {apl} sono pari. Zzz… eh?']
    }
  },
  snowman: {
    sg: 'ladro', pl: 'ladri', apl: 'i ladri', bad: ['un ladro', 'una ladra'], good: ['onesto', 'onesta'],
    says: {
      nb0: ['Vicinato fresco e pulito: nessun {sg} accanto a me, brrr!', 'Brrr! Nessun vicino è un {sg}: posso stare al fresco.'],
      nb1: ['Che brivido alla carota: un solo vicino è un {sg}!', 'Brrr! Un solo vicino è un {sg}: mi si gela il cilindro.'],
      nbN: ['Sudo freddo, e per me è grave: {n} vicini sono {pl}!', 'Brrr! {n} vicini sono {pl}: qui rischio di sciogliermi!'],
      acBad: ['Mi si gela la carota a dirlo: {r} è {bad}!', 'Verità sotto zero, brrr: {r} è {bad}!', 'Che mi sciolga qui se sbaglio: {r} è {bad}!'],
      acGood: ['Giù il cilindro: {r} è {good}, neve pura!', 'Ci scommetto la carota, brrr: {r} è {good}!', '{R} è {good} come la neve appena caduta!'],
      c0: ['Nella {area} nessun {sg}: candida come me, brrr!', 'Brrr! La {area} è neve intatta: nessun {sg}.'],
      c1: ['Impronte nella neve: nella {area} c’è un solo {sg}!', 'Brrr! Nella {area} un solo {sg}: punto la carota lì.'],
      cN: ['Impronte ovunque: nella {area} ci sono {n} {pl}, brrr!', 'Brrr, che valanga! Nella {area} ci sono {n} {pl}.'],
      rs: ['Io e {r} siamo alleati: due palle dello stesso pupazzo!', 'Brrr! Io e {r} siamo alleati: freddo in due!'],
      rd: ['Io e {r} siamo rivali: come me e un termosifone!', 'Tra noi il gelo: io e {r} siamo rivali, brrr!'],
      po: ['Lancio una palla di neve: nella {area} {apl} sono dispari!', 'Brrr! Nella {area} {apl} sono dispari, come il mio naso.'],
      pe: ['Tremo e conto: nella {area} {apl} sono pari, brrr!', 'Brrr! Nella {area} {apl} sono pari, come le mie braccia.']
    }
  },
  ginger: {
    sg: 'birbone', pl: 'birboni', apl: 'i birboni', bad: ['un birbone', 'una birbona'], good: ['onesto', 'onesta'],
    says: {
      nb0: ['Vicini di teglia fidati: nessun {sg}, e nessuno mi morde!', 'Nessun vicino è un {sg}: la mia glassa è salva!'],
      nb1: ['Un solo vicino è un {sg}: e mi guarda con l’acquolina!', 'Briciole! Un solo vicino è un {sg}: non mangiatemi!'],
      nbN: ['Tremo dai bottoni alla glassa: {n} vicini sono {pl}!', 'Aiuto, {n} vicini sono {pl}: finisco nel latte!'],
      acBad: ['{R} è {bad}: ha addosso le mie briciole!', 'Lo giuro sulla glassa: {r} è {bad}!', 'Ricetta bruciata: {r} è {bad}! Non mangiatemi!'],
      acGood: ['{R} è {good}: tutto burro e niente trucchi!', 'Impasto genuino: {r} è {good}, garantisco io!', 'Lo giuro sui miei bottoni: {r} è {good}!'],
      c0: ['La {area} è uscita bene dal forno: nessun {sg}!', 'Nella {area} nessun {sg}: tutta pasta frolla fidata!'],
      c1: ['Nella {area} un solo {sg}: qualcuno l’ha sfornato male!', 'Seguo le briciole: nella {area} c’è un solo {sg}!'],
      cN: ['Teglia bruciata! Nella {area} ci sono {n} {pl}!', 'Seguo le briciole: {n} {pl} nella {area}, che indigestione!'],
      rs: ['Io e {r} siamo alleati: stesso forno, stessa teglia!', 'Pane e burro: io e {r} siamo alleati!'],
      rd: ['Io e {r} siamo rivali: come biscotto e latte caldo!', 'Sale e zucchero: io e {r} siamo rivali!'],
      po: ['Conto le briciole: nella {area} {apl} sono dispari!', 'Nella {area} {apl} sono dispari: avanza un morso!'],
      pe: ['Conto i miei bottoni: nella {area} {apl} sono pari!', 'Nella {area} {apl} sono pari: divisi a metà, crac!']
    }
  },
  tree: {
    sg: 'infiltrato', pl: 'infiltrati', apl: 'gli infiltrati', bad: ['un infiltrato', 'un’infiltrata'], good: ['onesto', 'onesta'],
    says: {
      nb0: ['Mmm… bosco tranquillo… nessun vicino è un {sg}.', 'Le radici tacciono… nessun {sg} tra i miei vicini.'],
      nb1: ['Mmm… un ramo secco c’è… un solo vicino è un {sg}.', 'Le radici fremono… un solo vicino è un {sg}.'],
      nbN: ['Mmm… mi cascano gli aghi… {n} vicini sono {pl}.', 'Le radici fremono, germoglio… {n} vicini sono {pl}.'],
      acBad: ['Mmm… {r}… dammi un inverno… sì, è {bad}.', 'Le radici sussurrano… {r} è {bad}.', 'La corteccia non mente… {r} è {bad}.'],
      acGood: ['Mmm… legno buono, germoglio mio… {r} è {good}.', 'Cento inverni e lo ripeto… {r} è {good}.', 'Ascolta il vento tra i miei rami… {r} è {good}.'],
      c0: ['Mmm… il vento passa nella {area}… nessun {sg}.', 'La {area}… terra sana, germoglio… nessun {sg}.'],
      c1: ['Mmm… nella {area}… un solo {sg}… come un tarlo.', 'Il vento porta voci… nella {area} un solo {sg}.'],
      cN: ['Mmm… nella {area}… uno… due… insomma, {n} {pl}.', 'Troppa ombra nella {area}, germoglio… {n} {pl}.'],
      rs: ['Io e {r}… alleati… radici intrecciate da sempre.', 'Mmm… stessa linfa… io e {r} siamo alleati.'],
      rd: ['Io e {r}… rivali… come il tronco e l’accetta.', 'Mmm… venti contrari… io e {r} siamo rivali.'],
      po: ['Mmm… nella {area} {apl} sono dispari… come sempre.', 'Conto piano… nella {area} {apl} sono… dispari.'],
      pe: ['Mmm… nella {area} {apl} sono pari… come sempre.', 'Conto piano piano… nella {area} {apl} sono… pari.']
    }
  },
  polar: {
    sg: 'furfante', pl: 'furfanti', apl: 'i furfanti', bad: ['un furfante', 'una furfante'], good: ['onesto', 'onesta'],
    says: {
      nb0: ['Vicini tranquilli, amico: nessun {sg}. Torno a dormire.', 'Amico, nessun vicino è un {sg}. E adesso si mangia?'],
      nb1: ['Amico, un solo vicino è un {sg}: puzza di pesce vecchio.', 'Un solo vicino è un {sg}, amico. Occhio al merluzzo!'],
      nbN: ['Amico, {n} vicini sono {pl}: nascondi il salmone!', 'Ehi, {n} vicini sono {pl}. Mi passa pure la fame!'],
      acBad: ['Te la faccio breve, amico: {r} è {bad}.', '{R} è {bad}, amico. Ora posso fare un pisolino?', 'Ehi, giù le zampe dal pesce: {r} è {bad}!'],
      acGood: ['{R} è {good}, amico. Ci divido il salmone!', 'Garantisce la mia pancia: {r} è {good}, amico.', 'Niente storie, amico: {r} è {good}. Pacca!'],
      c0: ['Nella {area} nessun {sg}, amico. Solo aria buona.', 'Giretto nella {area}, amico: nessun {sg}. Che sonno!'],
      c1: ['Nella {area} c’è un solo {sg}, amico. Mi ci siedo sopra?', 'Ehi amico, un solo {sg} nella {area}. Lo abbraccio io?'],
      cN: ['Nella {area} {n} {pl}, amico: sparisce tutto il pesce!', 'Ehi amico, {n} {pl} nella {area}. Altro che pisolino!'],
      rs: ['Stesso buco nel ghiaccio: io e {r} siamo alleati.', 'Si pesca insieme: io e {r} siamo alleati, amico.'],
      rd: ['Io e {r} siamo rivali, amico: ognuno col suo pesce.', 'Mi ha finito il tonno! Io e {r} siamo rivali.'],
      po: ['Nella {area} {apl} sono dispari, amico. Ho fame!', 'Conto sulle zampe: nella {area} {apl} sono dispari.'],
      pe: ['Nella {area} {apl} sono pari, amico. Come le mie zampe.', 'Conto i merluzzi, amico: nella {area} {apl} sono pari.']
    }
  },
  owl: {
    sg: 'malfattore', pl: 'malfattori', apl: 'i malfattori', bad: ['un malfattore', 'una malfattrice'], good: ['onesto', 'onesta'],
    says: {
      nb0: ['Uh-uh! Esaminati i vicini, deduco: nessun {sg}.', 'Dai miei appunti, nessun vicino risulta un {sg}.'],
      nb1: ['Uh-uh! Dai miei appunti, un solo vicino è un {sg}.', 'Elementare: un solo vicino è un {sg}, come previsto.'],
      nbN: ['Uh-uh! Ecco la mia tesi: {n} vicini sono {pl}.', 'Dai miei appunti notturni, {n} vicini sono {pl}.'],
      acBad: ['Deduzione rigorosa, uh-uh: {r} è {bad}.', 'Teorema del ramo, comma tre: {r} è {bad}.', 'Elementare, colleghi: {r} è {bad}.', 'Ne consegue che {r} è {bad}.'],
      acGood: ['Come volevasi dimostrare, uh-uh: {r} è {good}.', 'Tesi verificata tre volte: {r} è {good}.', 'Promozione con lode: {r} è {good}, uh-uh.'],
      c0: ['Uh-uh! Analizzata la {area}: nessun {sg} rilevato.', 'Nota a margine: nella {area} nessun {sg}, uh-uh.'],
      c1: ['Uh-uh! Nella {area} si rileva un solo {sg}.', 'Pagina dodici dei miei appunti: {area}, un solo {sg}.'],
      cN: ['Uh-uh! Nella {area} si rilevano {n} {pl}.', 'Dai miei appunti: nella {area}, {n} {pl}. Interessante.'],
      rs: ['Ipotesi confermata: io e {r} siamo alleati, uh-uh.', 'Per logica, io e {r} siamo alleati.'],
      rd: ['Per logica stringente, io e {r} siamo rivali.', 'Scuole di pensiero diverse: io e {r} siamo rivali.'],
      po: ['Aritmetica, uh-uh: nella {area} {apl} sono dispari.', 'Lezione uno: nella {area} {apl} sono dispari.'],
      pe: ['Aritmetica elementare: nella {area} {apl} sono pari.', 'Lezione due, uh-uh: nella {area} {apl} sono pari.']
    }
  },
  teddy: {
    sg: 'cattivone', pl: 'cattivoni', apl: 'i cattivoni', bad: ['un cattivone', 'una cattivona'], good: ['onesto', 'onesta'],
    says: {
      nb0: ['Giuro giurino: nessun vicino è un {sg}. Che bello!', 'I miei vicini mi rimboccano le coperte: nessun {sg}!'],
      nb1: ['Copertina in testa! Un solo vicino è un {sg}!', 'Un solo vicino è un {sg}… mi tieni la zampina?'],
      nbN: ['Accendi il lucino! {n} vicini sono {pl}, giuro giurino!', 'Voglio la mamma! {n} dei miei vicini sono {pl}!'],
      acBad: ['Lo dico pianino pianino: {r} è {bad}…', 'Giuro giurino, {r} è {bad}! Abbraccio?', 'Non mi piace per niente: {r} è {bad}!'],
      acGood: ['{R} è {good} e fa gli abbracci belli!', 'Giuro giurino, {r} è {good}! Coccole per tutti!', 'Lo sente il mio cuoricino: {r} è {good}!'],
      c0: ['Ho guardato sotto il letto: {area}, nessun {sg}!', 'Nella {area} nessun {sg}: si può fare la nanna!'],
      c1: ['Nella {area} c’è un solo {sg}… mi dai la manina?', 'Giuro giurino: un solo {sg} nella {area}! Brutto!'],
      cN: ['Nella {area} ci sono {n} {pl}… resto in braccio a te!', 'Giuro giurino: {n} {pl} nella {area}! Ho paurina!'],
      rs: ['Io e {r} siamo alleati e ci scambiamo la merenda!', 'Amici amicissimi: io e {r} siamo alleati!'],
      rd: ['Io e {r} siamo rivali e i giochi non li presto!', 'Uffa uffina: io e {r} siamo rivali!'],
      po: ['Conto con le zampotte: nella {area} {apl} sono dispari!', 'Giuro giurino: nella {area} {apl} sono dispari!'],
      pe: ['Conto con le zampotte: nella {area} {apl} sono pari!', 'Nella {area} {apl} sono pari, giuro giurino! Bravo me!']
    }
  },
  fox: {
    sg: 'imbroglione', pl: 'imbroglioni', apl: 'gli imbroglioni', bad: ['un imbroglione', 'un’imbrogliona'], good: ['onesto', 'onesta'],
    says: {
      nb0: ['Psst… nessun vicino è un {sg}. Che noia, vero?', 'Nessun {sg} tra i vicini, tesoro. Quasi mi offendo.'],
      nb1: ['Psst… un solo vicino è un {sg}. E non fare nomi.', 'Un solo vicino è un {sg}, tesoro. Indovina quale…'],
      nbN: ['Psst… {n} vicini sono {pl}. Dilettanti, tesoro.', 'Tesoro, {n} vicini sono {pl}. Io non ho detto niente.'],
      acBad: ['Psst… {r} è {bad}. Mi devi un favore.', 'Tra me e te, tesoro: {r} è {bad}.', 'Io non ho detto niente, ma {r} è {bad}.'],
      acGood: ['Psst… {r} è {good}. Che spreco di talento!', 'Ho cercato il trucco, tesoro: {r} è {good}.', 'Fiuto infallibile: {r} è {good}, purtroppo.'],
      c0: ['Psst… nella {area} nessun {sg}. Zona noiosa.', 'Ho origliato nella {area}, tesoro: nessun {sg}.'],
      c1: ['Psst… nella {area} un solo {sg}. Il resto si paga.', 'Affare fatto: nella {area} c’è un solo {sg}, tesoro.'],
      cN: ['Psst… nella {area} {n} {pl}. Concorrenza sleale!', 'Soffiata gratis, tesoro: {n} {pl} nella {area}.'],
      rs: ['Io e {r} siamo alleati. Affari, tesoro, solo affari.', 'Psst… stesso giro: io e {r} siamo alleati.'],
      rd: ['Io e {r} siamo rivali. Vecchie storie, tesoro…', 'Psst… conti in sospeso: io e {r} siamo rivali.'],
      po: ['Psst… {area}: {apl} sono dispari. Fanne buon uso.', 'Un segreto: nella {area} {apl} sono dispari.'],
      pe: ['Psst… nella {area} {apl} sono pari. Fanne buon uso.', 'Un segreto, tesoro: nella {area} {apl} sono pari.']
    }
  }
};

/* Frasi di errore quando la griglia è completa ma non giusta.
   easy: indica quante caselle sono sbagliate ({n}); medium: senza numero, in base a quante sono; hard: sempre la stessa. */
const ERRORS = {
  easy: {
    one: 'Quasi! C’è ancora 1 casella sbagliata: ricontrolla bene gli indizi e riprova!',
    many: 'Ops! Ci sono {n} caselle sbagliate: ricontrolla bene gli indizi e riprova!'
  },
  medium: {
    few: 'C’è ancora qualcosa che non torna: ricontrolla bene gli indizi e riprova!',
    some: 'Ops! Parecchie cose non tornano: rileggi con calma le deposizioni e riprova!',
    many: 'Ops! Qui c’è molto da rivedere: ricomincia dagli indizi più semplici e riprova!'
  },
  hard: 'Ops! Qualcosa non torna: ricontrolla bene gli indizi e riprova!'
};

/* auguri nella schermata finale */
const END_MESSAGE = [
  'Hai salvato il Natale: la slitta può finalmente partire, colma di regali per tutti.',
  'Hai ascoltato ogni testimone, smascherato ogni bugia e rimesso ogni cosa al suo posto. Le soluzioni arrivano a chi non si arrende.',
  'Ricordalo quando le cose si complicano: sei capace di molto più di quanto pensi, e ogni passo, anche piccolo, ti porta lontano.',
  'Che questo Natale ti riempia il cuore di calore e gioia, e ti dia la forza di credere nei tuoi sogni.'
];
