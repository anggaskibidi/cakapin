/* Cakapin engine — pure JS, works in browser (window.CakapinEngine) and Node (module.exports). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CakapinEngine = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const PH = ['ZXQ0QZX', 'ZXQ1QZX', 'ZXQ2QZX']; // laughter, address, exclamation
  const PH_RE = /ZXQ([0-2])QZX/gi;

  function parsePairs(str) {
    const out = {};
    str.split(/\r?\n/).forEach(function (line) {
      line.split('|').forEach(function (p) {
        const i = p.indexOf(':');
        if (i > 0) { const k = p.slice(0, i).trim().replace(/[ \t]+/g, ' ').toLowerCase(); const v = p.slice(i + 1).trim(); if (k) out[k] = v; }
      });
    });
    return out;
  }
  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function keysRe(map, flags) {
    const keys = Object.keys(map).sort(function (a, b) { return b.length - a.length; })
      .map(function (k) { return escapeRe(k).replace(/ /g, '[ \\t]+'); });
    return new RegExp('\\b(?:' + keys.join('|') + ')\\b', flags || 'gi');
  }
  function makeMapper(map, flags) {
    const re = keysRe(map, flags);
    const lower = {};
    Object.keys(map).forEach(function (k) { lower[k.toLowerCase()] = map[k]; });
    return function (text) {
      return text.replace(re, function (m) { return lower[m.toLowerCase().replace(/[ \t]+/g, ' ')] || m; });
    };
  }
  function collapseElongation(t) { return t.replace(/([A-Za-z])\1{2,}/g, '$1'); }
  function tidySpaces(t) {
    return t.replace(/[ \t]+([,.!?;:])/g, '$1').replace(/([,.!?;:])(?=[A-Za-z])/g, '$1 ')
      .replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+$/gm, '').replace(/^[ \t]+/gm, '');
  }
  function upperFirst(t) { return t.replace(/^(\s*["'(\[]*)([a-z])/, function (m, a, b) { return a + b.toUpperCase(); }); }
  function capitalizeSentences(t, fixI) {
    let out = t.replace(/(^|\n)([ \t]*)(["'(\[]*)([a-z])/g, function (m, nl, sp, q, ch) { return nl + sp + q + ch.toUpperCase(); });
    out = out.replace(/([.!?]["')\]]?\s+)(["'(\[]*)([a-z])/g, function (m, p, q, ch) { return p + q + ch.toUpperCase(); });
    if (fixI) out = out.replace(/\bi\b/g, 'I').replace(/\bi'(m|ve|ll|d)\b/g, "I'$1");
    return out;
  }

  /* ---------- Indonesian -> standard Indonesian (pre-MT) ---------- */

  const ID_EXCLAIM = /\b(?:anjir+|anjay+|anjrit+|njir+|bjir+|jir+|anjim+|anying+|anjeng+|anjrot+)\b/gi;
  const ID_LAUGH = /\b(?:w(?:kw?)+k+|wk(?:wk)+|awok(?:awok)*|(?:ha){2,}h?|hah|(?:he){2,}h?|(?:hi){2,}|xixi+)\b/gi;
  const ID_ADDRESS = /\b(?:cuy+|coy+|bro+|bruh|dude|gan)\b/gi;

  const ID_PHRASES = parsePairs(`
anjir gila:${PH[2]}
anjir gilak:${PH[2]}
gak apa-apa:tidak apa-apa|gak apa apa:tidak apa-apa|ga apa-apa:tidak apa-apa|ga apa apa:tidak apa-apa|nggak apa-apa:tidak apa-apa|nggak apa apa:tidak apa-apa|ngga apa-apa:tidak apa-apa|gak papa:tidak apa-apa|ga papa:tidak apa-apa|nggak papa:tidak apa-apa|gapapa:tidak apa-apa|gpp:tidak apa-apa
gak masalah:tidak masalah|ga masalah:tidak masalah|nggak masalah:tidak masalah|ngga masalah:tidak masalah
gak usah:tidak perlu|ga usah:tidak perlu|nggak usah:tidak perlu|ngga usah:tidak perlu|gk usah:tidak perlu
gak ada:tidak ada|ga ada:tidak ada|g ada:tidak ada|ga da:tidak ada|gada:tidak ada|gaada:tidak ada|nggak ada:tidak ada|ngga ada:tidak ada|gk ada:tidak ada
gak bisa:tidak bisa|ga bisa:tidak bisa|nggak bisa:tidak bisa|ngga bisa:tidak bisa|gk bisa:tidak bisa|gabisa:tidak bisa
gak jelas:tidak jelas|ga jelas:tidak jelas|nggak jelas:tidak jelas|gajelas:tidak jelas
gak mau:tidak mau|ga mau:tidak mau|nggak mau:tidak mau|gamau:tidak mau|gk mau:tidak mau
gak tau:tidak tahu|ga tau:tidak tahu|nggak tau:tidak tahu|ngga tau:tidak tahu|gk tau:tidak tahu|nggak tahu:tidak tahu|gatau:tidak tahu|gtau:tidak tahu|ga tw:tidak tahu|gak tw:tidak tahu
gak kebayang:tidak terbayang|ga kebayang:tidak terbayang|nggak kebayang:tidak terbayang
gak kuat:tidak kuat|ga kuat:tidak kuat|nggak kuat:tidak kuat
gak enak:tidak enak|ga enak:tidak enak|nggak enak:tidak enak
mana gue tau:saya tidak tahu|mana gua tau:saya tidak tahu|mana aku tau:saya tidak tahu|mana gw tau:saya tidak tahu|mana gue tahu:saya tidak tahu|mana aku tahu:saya tidak tahu
makasih banget:terima kasih banyak|makasi banyak:terima kasih banyak|makasih banyak:terima kasih banyak|makasih ya:terima kasih|makasi ya:terima kasih|makasih:terima kasih|makasi:terima kasih|mksh:terima kasih|tengkyu:terima kasih|thanks:terima kasih|thankyou:terima kasih
bener banget:sangat benar|beneran banget:sangat benar|benar banget:sangat benar|bener bgt:sangat benar|bener bngt:sangat benar
kok bisa:bagaimana bisa|kok gitu:kenapa begitu|kok begini:kenapa begitu|kok gitu sih:kenapa begitu
kasih tau:beri tahu|kasih tahu:beri tahu|kasi tau:beri tahu|kasi tahu:beri tahu
tahu gak:kamu tahu tidak|tau gak:kamu tahu tidak|tau ga:kamu tahu tidak|tahu ga:kamu tahu tidak|tahu nggak:kamu tahu tidak|tau nggak:kamu tahu tidak|tahu kan:kamu tahu kan|tau kan:kamu tahu kan
lagi ngapain:sedang melakukan apa|lg ngapain:sedang melakukan apa|lagi apaan:sedang melakukan apa|lg apaan:sedang melakukan apa|lagi apa:sedang melakukan apa|lg apa:sedang melakukan apa
lagi dimana:sedang di mana|lagi di mana:sedang di mana|lg dimana:sedang di mana|lg di mana:sedang di mana
gimana kalau:bagaimana kalau|gimana kalo:bagaimana kalau|gmn kalo:bagaimana kalau
kaya gini:seperti ini|kayak gini:seperti ini|kaya gitu:seperti itu|kayak gitu:seperti itu|kaya gituan:seperti itu|kaya gue:seperti saya|kayak gue:seperti saya|kaya aku:seperti saya|kayak aku:seperti saya|kaya kamu:seperti kamu|kayak kamu:seperti kamu|kaya lo:seperti kamu|kayak lo:seperti kamu
masa sih:benarkah|masa iya:benarkah|masa bodoh:benarkah
gitu aja:begitu saja|gitu aja deh:begitu saja|gitu aja sih:begitu saja
udahan dulu:selesai dulu|udahan:selesai|udahan ya:selesai
gila banget:sangat gila|gila bgt:sangat gila|gilak:gila|gilaa:gila
otw:dalam perjalanan|omw:dalam perjalanan
gimana dong:bagaimana|gimana sih:bagaimana|gimana ya:bagaimana|gimana nih:bagaimana|gimana gitu:bagaimana|gimana caranya:bagaimana caranya|gimana sih lo:apa kabar|gimana sih kamu:apa kabar|gimana kabar lo:apa kabar|gimana kabar kamu:apa kabar|gimana lo:apa kabar|gimana kamu:apa kabar|gimana kabarnya:apa kabar|lagi dimana kamu:sedang di mana|lagi di mana kamu:sedang di mana|lagi ngapain kamu:sedang melakukan apa|kamu lagi ngapain:sedang melakukan apa|kamu lagi apa:sedang melakukan apa
dimana-mana:di mana-mana|kemana-mana:ke mana-mana
gak apa-apa:tidak apa-apa
`);

  const ID_WORDS = parsePairs(`
gue:saya|gua:saya|gw:saya|gwe:saya|aku:saya|sy:saya|aq:saya|ak:saya|guee:saya
lo:kamu|lu:kamu|elo:kamu|elu:kamu|kmu:kamu|km:kamu|loose:kamu
gimana:bagaimana|gimna:bagaimana|gmn:bagaimana|knp:kenapa|knpa:kenapa|kpn:kapan|dmn:di mana|dmna:di mana|kmna:ke mana|kemana:ke mana|dimana:di mana|darimana:dari mana
nggak:tidak|gak:tidak|ga:tidak|gk:tidak|enggak:tidak|engga:tidak|kagak:tidak|kaga:tidak|ngga:tidak
udah:sudah|uda:sudah|udh:sudah|dah:sudah|sdh:sudah
aja:saja|ajah:saja|aj:saja
banget:sangat|bngt:sangat|bgt:sangat|bangetnya:sangatnya
kalo:kalau|klo:kalau|kl:kalau
kayak:seperti|kayaknya:sepertinya|keknya:sepertinya|kyknya:sepertinya
gitu:begitu|gituh:begitu|gt:begitu|gini:begini|bgtu:begitu|gni:begini|gtu:begitu
emang:memang|emng:memang|emg:memang|mang:memang
sebenernya:sebenarnya|bener:benar|bnr:benar|beneran:sungguh|bnran:sungguh|bener2:benar-benar|bgt2:sangat-sangat
cepet:cepat|cpt:cepat
dapet:dapat|dapetin:dapatkan|dpt:dapat
bikin:membuat|bikinin:buatkan|dibikin:dibuat
pake:pakai|pakek:pakai|dipake:dipakai
ngomong:berbicara|ngomongin:membicarakan|ngobrol:mengobrol
ngerti:mengerti|ngertiin:memahami|nanya:bertanya|nanyain:menanyakan
liat:lihat|liatin:lihat|liatan:terlihat|keliatan:terlihat|kelihatan:terlihat
denger:dengar|dengerin:dengarkan|nonton:menonton|nontonin:menonton|maen:bermain
bobo:tidur|laper:lapar|cape:lelah|capek:lelah|kantuk:ngantuk
baper:terharu|baperan:mudah tersentuh|mager:malas bergerak|halu:berhalusinasi|bucin:tergila-gila|jomblo:lajang
doi:orang yang saya sukai|gebetan:orang yang saya sukai|gebetannya:orang yang saya sukai
mantul:mantap|mantab:mantap|asik:asyik|cakep:tampan|ganteng:tampan|imut:lucu|kocak:lucu|gokil:gila|gilak:gila
ngakak:tertawa|ketawa:tertawa|ketawain:menertawakan|nangis:menangis|seneng:senang|kesel:kesal|bete:kesal|bt:kesal|galau:gelisah|grogi:gugup|kangen:rindu|kepo:ingin tahu
sori:maaf|sorry:maaf|sry:maaf|plis:tolong|pls:tolong|plz:tolong|pliss:tolong|plisss:tolong
yuk:ayo|yok:ayo|ayok:ayo|ayoo:ayo|gaskeun:ayo|gaskan:ayo|sante:santai|santuy:santai
temen:teman|tmn:teman|sohib:sahabat|nyokap:ibu|bokap:ayah|adek:adik|kaka:kakak|org:orang
duit:uang|duitnya:uangnya|cuan:untung|boncos:rugi|gacor:hebat|jadian:pacaran|gombal:rayuan|lebay:berlebihan|alay:berlebihan
nongkrong:berkumpul|kongkow:berkumpul|kopdar:bertemu langsung|healing:liburan|mudik:pulang kampung
rebahan:berbaring|mabar:bermain bersama|nugas:mengerjakan tugas|ngantor:bekerja di kantor|gajian:terima gaji
nyari:mencari|bantuin:bantu|tolongin:tolong|kabarin:beri kabar|kabari:beri kabar|telpon:telepon|telp:telepon|vc:panggilan video
jagain:jaga|temenein:temani|nyerah:menyerah|nyoba:mencoba|nyesel:menyesal|nyapa:menyapa|pikirin:memikirkan|dipikirin:dipikirkan|mikirin:memikirkan
pinter:pandai|bego:bodoh|goblok:bodoh|tolol:bodoh|bahlul:bodoh|dongo:bodoh
pedes:pedas|asem:asam|ribet:rumit|rempong:sibuk|gampang:mudah|tumben:jarang
pengen:ingin|pingin:ingin|pgn:ingin|beneran:sungguh
nulis:menulis|nyanyi:menyanyi|nari:menari|ngajak:mengajak|nginep:menginap|nginap:menginap|nebeng:numpang|nraktir:mentraktir|mentrakir:mentraktir|beliin:belikan|balikin:kembalikan|pinjem:pinjam|minjem:pinjam|hutang:utang|nyicil:mencicil
tau:tahu|tw:tahu|jg:juga|jga:juga|tp:tapi|tpi:tapi|cmn:cuma|cuman:cuma|dgn:dengan|dng:dengan|yg:yang|utk:untuk|dr:dari|dri:dari|karna:karena|krn:karena|trus:terus|trs:terus|dlu:dulu
skrg:sekarang|skrang:sekarang|skg:sekarang|skrng:sekarang|td:tadi|bsk:besok|bsok:besok|kmrn:kemarin|nnti:nanti|ntar:nanti|entar:nanti|bentar:sebentar|bntr:sebentar|bentaran:sebentar
sblm:sebelum|stlh:setelah|smpe:sampai|sampe:sampai|sempet:sempat|smoga:semoga|moga:semoga|dikit:sedikit|byk:banyak|bnyk:banyak|banyakan:kebanyakan
blm:belum|belom:belum|bkn:bukan|jgn:jangan|jngn:jangan|smua:semua|spt:seperti|sprti:seperti
kesini:ke sini|kesitu:ke situ|kesana:ke sana|disini:di sini|disitu:di situ|disana:di sana|dirumah:di rumah|kekantor:ke kantor|kekampus:ke kampus|kekos:ke kos
gajian:terima gaji|gabut:bosan|gabut:bosan
`);

  const ID_PARTICLES = /\b(?:sih|nih|deh|dong|kok|lho|loh|kan|tuh|mah|lah|kek)\b[ \t]*/gi;

  /* ---------- Pre-translation normalization ---------- */

  function prepId(text) {
    let t = text;
    t = makeMapper(ID_PHRASES)(t);
    t = t.replace(ID_LAUGH, ' ' + PH[0] + ' ').replace(ID_EXCLAIM, ' ' + PH[2] + ' ').replace(ID_ADDRESS, ' ' + PH[1] + ' ');
    t = makeMapper(ID_WORDS)(t);
    t = t.replace(ID_PARTICLES, ' ');
    t = collapseElongation(t);
    return t.replace(/[ \t]{2,}/g, ' ').trim();
  }

  const EN_LAUGH = /\b(?:lol+|lmao+|lmfao+|rofl+|(?:ha){2,}h?|(?:he){2,}h?|xd+|xoxo)\b/gi;
  const EN_ADDRESS = /\b(?:bro+|bruh+|dude+|man)\b/gi;
  const EN_PRE_PHRASES = parsePairs(`
no cap:seriously|no cap fr:seriously|on god:seriously|for real:really|fr fr:really|i don't know:i do not know|i dont know:i do not know|i do not know:i do not know|dunno:i do not know|to be honest:honestly|not gonna lie:honestly|not going to lie:honestly|right now:immediately|at the moment:now|oh my god:oh my goodness|oh my gosh:oh my goodness|what are you doing:what are you doing|by the way:incidentally|in my opinion:i think|as soon as possible:as soon as possible|just kidding:just kidding|never mind:never mind|what about you:and you|how about you:and you|let me know:tell me|thank you:thank you|thanks:thank you|you are welcome:you are welcome
`);
  const EN_PRE_WORDS = parsePairs(`
idk:i do not know|dunno:i do not know|tbh:honestly|ngl:honestly|rn:now|omg:oh my goodness|btw:incidentally|imo:i think|asap:as soon as possible|jk:just kidding|fyi:for your information|lmk:tell me|hbu:and you|wbu:and you|ikr:i know right|smh:i am disappointed|wyd:what are you doing
wanna:want to|gonna:going to|gotta:got to|lemme:let me|gimme:give me|cuz:because|cause:because|coz:because|bc:because|tho:though|whatcha:what are you|ya:you|u:you|ur:your|pls:please|plz:please|thx:thank you|ty:thank you|sry:sorry|np:you are welcome|gud:good|wit:with|lowkey:kind of|low-key:kind of|deadass:seriously|legit:really|sus:suspicious|bet:okay
`);

  function prepEn(text) {
    let t = text;
    t = t.replace(EN_LAUGH, ' ' + PH[0] + ' ');
    t = makeMapper(EN_PRE_PHRASES)(t);
    t = t.replace(EN_ADDRESS, ' ' + PH[1] + ' ');
    t = makeMapper(EN_PRE_WORDS)(t);
    t = collapseElongation(t);
    return t.replace(/[ \t]{2,}/g, ' ').trim();
  }

  /* ---------- Flavor (laughter / address / exclamation) ---------- */

  const FLAVOR = {
    'id-en': {
      santai: ['lol', 'bro', 'damn'],
      gaul: ['lmao', 'bro', 'damn'],
      sopan: ['haha', '', ''],
      formal: ['', '', '']
    },
    'en-id': {
      santai: ['wkwk', 'bro', ''],
      gaul: ['wkwkwk', 'cuy', ''],
      sopan: ['haha', '', ''],
      formal: ['', '', '']
    }
  };

  function applyFlavor(text, table) {
    let out = text.replace(PH_RE, function (m, d) { return table[+d] || ''; });
    out = out.replace(/[ \t]+([,.!?;:])/g, '$1').replace(/([,!?;:])(?=[A-Za-z])/g, '$1 ')
      .replace(/[ \t]{2,}/g, ' ').replace(/,\s*,+/g, ',').replace(/,\s*([.!?])/g, '$1')
      .replace(/(^|\n)[ \t]*,+[ \t]*/g, '$1').replace(/[ \t]*,(?=[ \t]*(?:\n|$))/g, '')
      .replace(/[ \t]+$/gm, '').replace(/^[ \t]+/gm, '');
    return out;
  }

  const KEEP_LOWER = new Set(['idk', 'tbh', 'ngl', 'fr', 'lol', 'lmao', 'lmfao', 'omg', 'btw', 'imo', 'rn', 'asap', 'jk', 'fyi', 'lmk', 'smh', 'ikr', 'wanna', 'gonna', 'gotta', 'kinda', 'sorta', 'tho', 'cuz', 'whatcha', 'gimme', 'lemme', 'wkwk', 'wkwkwk', 'wkwkwkwk', 'wkwkwkwkwk', 'hehe', 'haha', 'hahaha', 'gapapa', 'gak', 'nggak', 'gpp', 'btw']);

  function capWord(w) { return KEEP_LOWER.has(w.toLowerCase()) ? w : w.charAt(0).toUpperCase() + w.slice(1); }
  function capSentences(t) {
    let out = t.replace(/(^|\n)([ \t]*)(["'(\[]*)([a-z][A-Za-z']*)/g, function (m, nl, sp, q, w) { return nl + sp + q + capWord(w); });
    out = out.replace(/([.!?]["')\]]?[ \t]+)(["'(\[]*)([a-z][A-Za-z']*)/g, function (m, p, q, w) { return p + q + capWord(w); });
    return out;
  }
  function tidySpaces(t) {
    return t.replace(/[ \t]+([,.!?;:])/g, '$1')
      .replace(/([,.!?;:])(?=[A-Za-z])/g, function (m, p, off, s) {
        const prev = off > 0 ? s[off - 1] : '';
        if ((p === '.' || p === ',') && /\d/.test(prev)) return m;
        return p + ' ';
      })
      .replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+$/gm, '').replace(/^[ \t]+/gm, '');
  }
  function upperFirst(t) { return t.replace(/^(\s*["'(\[]*)([a-z])/, function (m, a, b) { return a + b.toUpperCase(); }); }
  function fixEnglishI(t) {
    return t.replace(/\bi\b/g, 'I').replace(/\bi'(m|ve|ll|d)\b/g, "I'$1");
  }

  /* ---------- English rendering ---------- */

  const EN_NEG = [
    [/\bcannot\b/gi, "can't"], [/\bcan not\b/gi, "can't"], [/\bdo not\b/gi, "don't"],
    [/\bdoes not\b/gi, "doesn't"], [/\bdid not\b/gi, "didn't"], [/\bis not\b/gi, "isn't"],
    [/\bare not\b/gi, "aren't"], [/\bwas not\b/gi, "wasn't"], [/\bwere not\b/gi, "weren't"],
    [/\bhave not\b/gi, "haven't"], [/\bhas not\b/gi, "hasn't"], [/\bhad not\b/gi, "hadn't"],
    [/\bwill not\b/gi, "won't"], [/\bwould not\b/gi, "wouldn't"], [/\bshall not\b/gi, "shan't"],
    [/\bshould not\b/gi, "shouldn't"], [/\bcould not\b/gi, "couldn't"], [/\bmust not\b/gi, "mustn't"],
    [/\bmight not\b/gi, "mightn't"], [/\bneed not\b/gi, "needn't"], [/\bought not\b/gi, "oughtn't"],
    [/\bdare not\b/gi, "daren't"]
  ];
  const EN_NEG_SOFT = [
    [/\bcannot\b/gi, "can't"], [/\bcan not\b/gi, "can't"], [/\bdo not\b/gi, "don't"],
    [/\bdoes not\b/gi, "doesn't"], [/\bdid not\b/gi, "didn't"], [/\bis not\b/gi, "isn't"],
    [/\bare not\b/gi, "aren't"], [/\bwas not\b/gi, "wasn't"], [/\bwere not\b/gi, "weren't"],
    [/\bhave not\b/gi, "haven't"], [/\bhas not\b/gi, "hasn't"], [/\bwill not\b/gi, "won't"],
    [/\bwould not\b/gi, "wouldn't"], [/\bshould not\b/gi, "shouldn't"], [/\bcould not\b/gi, "couldn't"]
  ];
  const EN_PRON_FULL = [
    [/\bI am\b/g, "I'm"], [/\bI will\b/g, "I'll"], [/\bI would\b/g, "I'd"], [/\bI have (got|been)\b/g, "I've $1"],
    [/\b(you|we|they) are\b/gi, "$1're"], [/\b(you|we|they) will\b/gi, "$1'll"], [/\b(you|we|they) would\b/gi, "$1'd"], [/\b(you|we|they) have been\b/gi, "$1've been"],
    [/\b(he|she|it) is\b/gi, "$1's"], [/\b(he|she|it) will\b/gi, "$1'll"], [/\b(he|she|it) would\b/gi, "$1'd"], [/\b(he|she|it) has been\b/gi, "$1's been"],
    [/\b(that|there|what|who|where|when|how|here) is\b/gi, "$1's"],
    [/\b(that|there|what|who|where) will\b/gi, "$1'll"], [/\b(that|there|what|who) would\b/gi, "$1'd"],
    [/\blet us\b/gi, "let's"]
  ];
  const GONNA_VERBS = 'be|get|go|do|have|take|make|say|see|eat|tell|give|come|leave|buy|try|call|text|ask|play|watch|sleep|stay|start|stop|finish|meet|hang|catch|check|find|feel|keep|let|put|run|send|show|talk|wait|wake|wear|write|need|want|miss|love|hate|help|move|turn|look|pick|drop|bring|hold|pay|win|lose|forget|remember|cry|laugh|smile|fall|die|kill|break|fix|learn|study|read|listen|sit|stand|walk|drive|fly|ride|jump|dance|sing|drink|cook|clean|wash|open|close|push|pull|throw|kick|hit|cut|build|grow|change|chill|crash|pass|fail|end|begin|admit|pretend|complain|explain|decide|agree|apologize|ask|prove|show';
  const GONNA_RE = new RegExp('\\bgoing to\\s+(?=(?:' + GONNA_VERBS + ')\\b)', 'gi');
  const GOTTA_RE = new RegExp('\\b(?:got to|have got to|has got to)\\s+(?=(?:' + GONNA_VERBS + ')\\b)', 'gi');
  const EN_PRON_SOFT = [
    [/\bI am\b/g, "I'm"], [/\bI will\b/g, "I'll"], [/\bI would\b/g, "I'd"],
    [/\b(it|that|there|what|who|where|when|how|here) is\b/gi, "$1's"],
    [/\blet us\b/gi, "let's"]
  ];

  const EN_EXPAND = parsePairs(`
i'm:i am|i've:i have|i'll:i will|i'd:i would|you're:you are|you've:you have|you'll:you will|you'd:you would|we're:we are|we've:we have|we'll:we will|we'd:we would|they're:they are|they've:they have|they'll:they will|they'd:they would|he's:he is|she's:she is|it's:it is|that's:that is|there's:there is|what's:what is|who's:who is|where's:where is|when's:when is|how's:how is|here's:here is|let's:let us
don't:do not|doesn't:does not|didn't:did not|isn't:is not|aren't:are not|wasn't:was not|weren't:were not|can't:cannot|couldn't:could not|won't:will not|wouldn't:would not|shouldn't:should not|mustn't:must not|mightn't:might not|needn't:need not|haven't:have not|hasn't:has not|hadn't:had not|shan't:shall not|ain't:is not
gonna:going to|wanna:want to|gotta:got to|cause:because|cuz:because|kinda:kind of|sorta:sort of|yeah:yes|yep:yes|yup:yes|nope:no|hey:hello|thanks:thank you|thanx:thank you|bye:goodbye|omg:oh my goodness|idk:i do not know|dunno:i do not know|tbh:to be honest|ngl:to be honest|rn:right now|fr:really|btw:by the way|imo:in my opinion|asap:as soon as possible|lemme:let me|gimme:give me|whatcha:what are you|c'mon:come on|tho:though|lol:laugh out loud|lmao:laughing|rofl:laughing|haha:ha
`);

  function casualEn(text, tone) {
    let t = text;
    const swaps = [
      [/\bhow are you doing\b/gi, "how's it going"], [/\bhow are you\b/gi, "how's it going"], [/\bhow have you been\b/gi, "how've you been"],
      [/\bwhat are you doing\b/gi, tone === 'gaul' ? 'whatcha doing' : 'what are you up to'], [/\bwhat is up\b/gi, "what's up"], [/\bwhat is going on\b/gi, "what's going on"],
      [/\bi do not know\b/gi, tone === 'gaul' ? 'idk' : 'i dunno'], [/\bi don't know\b/gi, tone === 'gaul' ? 'idk' : 'i dunno'],
      [/\bi do not understand\b/gi, "i don't get it"], [/\bi don't understand\b/gi, "i don't get it"],
      [/\bi am fine\b/gi, "i'm good"], [/\bi am good\b/gi, "i'm good"], [/\bi am sorry\b/gi, "i'm sorry"], [/\bi am not sure\b/gi, "i'm not sure"],
      [/\bi am done\b/gi, "i'm done"], [/\bi am back\b/gi, "i'm back"], [/\bi am on my way\b/gi, "i'm on my way"],
      [/\bthank you so much\b/gi, "thanks so much"], [/\bthank you very much\b/gi, "thanks so much"], [/\bthank you\b/gi, "thanks"], [/\bthanks a lot\b/gi, "thanks a lot"],
      [/\bhello\b/gi, "hey"], [/\bgoodbye\b/gi, "bye"], [/\bperhaps\b/gi, "maybe"], [/\byes\b/gi, "yeah"],
      [/\bvery\b/gi, "so"], [/\bbecause\b/gi, "cuz"], [/\bcome on\b/gi, "c'mon"],
      [/\blet me\b/gi, "lemme"], [/\bgive me\b/gi, "gimme"],
      [/\bwant to\b/gi, "wanna"],
      [/\bkind of\b/gi, "kinda"], [/\bsort of\b/gi, "sorta"], [/\bthough\b/gi, "tho"],
      [/\bto be honest\b/gi, "tbh"], [/\bright now\b/gi, "rn"], [/\bin my opinion\b/gi, "imo"],
      [/\bby the way\b/gi, "btw"], [/\bas soon as possible\b/gi, "asap"], [/\blet me know\b/gi, "lmk"], [/\bnever mind\b/gi, "nevermind"]
    ];
    swaps.forEach(function (r) { t = t.replace(r[0], r[1]); });
    t = t.replace(GONNA_RE, 'gonna ').replace(GOTTA_RE, 'gotta ');
    if (tone === 'gaul') {
      t = t.replace(/\boh my god\b/gi, 'omg').replace(/\boh my goodness\b/gi, 'omg')
        .replace(/\byou guys\b/gi, "y'all").replace(/\byou all\b/gi, "y'all")
        .replace(/\bof course\b/gi, 'for sure').replace(/\bdefinitely\b/gi, 'for sure')
        .replace(/\bnot going to lie\b/gi, 'ngl').replace(/\bi am not gonna lie\b/gi, 'ngl');
    }
    EN_NEG.forEach(function (r) { t = t.replace(r[0], r[1]); });
    EN_PRON_FULL.forEach(function (r) { t = t.replace(r[0], r[1]); });
    return t;
  }

  function politeEn(text) {
    let t = text;
    EN_NEG_SOFT.forEach(function (r) { t = t.replace(r[0], r[1]); });
    EN_PRON_SOFT.forEach(function (r) { t = t.replace(r[0], r[1]); });
    return t;
  }

  function formalEn(text) {
    let t = applyFlavor(text, FLAVOR['id-en'].formal);
    const keys = Object.keys(EN_EXPAND).filter(function (k) { return /^[a-z][a-z'-]*$/.test(k); }).sort(function (a, b) { return b.length - a.length; });
    const re = new RegExp('\\b(?:' + keys.map(escapeRe).join('|') + ')\\b', 'gi');
    t = t.replace(re, function (m) {
      const v = EN_EXPAND[m.toLowerCase()];
      if (!v) return m;
      return m.charAt(0) === m.charAt(0).toUpperCase() && m.charAt(0) !== m.charAt(0).toLowerCase() ? upperFirst(v) : v;
    });
    return t;
  }

  function finishEn(text) {
    let t = tidySpaces(text).replace(/[ \t]+\./g, '.').replace(/\.{3,}/g, '..');
    t = t.replace(/([A-Za-z])([:;]-?[()DPp])/g, '$1 $2');
    t = fixEnglishI(t);
    t = capSentences(t);
    return t.trim();
  }

  function postEn(text, tone) {
    let t;
    if (tone === 'formal') return finishEn(formalEn(text));
    if (tone === 'sopan') {
      t = politeEn(text);
      t = applyFlavor(t, FLAVOR['id-en'].sopan);
      return finishEn(t);
    }
    t = casualEn(text, tone);
    t = applyFlavor(t, FLAVOR['id-en'][tone]);
    return finishEn(t);
  }

  /* ---------- Indonesian rendering ---------- */

  const IDN_PHRASES = {
    santai: parsePairs(`
terima kasih telah:makasih udah|terima kasih sudah:makasih udah|terima kasih banyak:makasih banyak|terima kasih:makasih|terima kasih kembali:sama-sama
tidak apa-apa:gak apa-apa|tentu saja:tentu aja|apa kabar:gimana kabarnya|bagaimana kabarmu:gimana kabar lo|bagaimana kabar kamu:gimana kabar lo
selamat tinggal:dah|selamat pagi:pagi|selamat malam:malam|selamat siang:siang|selamat sore:sore
kamu sedang apa:lo lagi ngapain|sedang apa:lagi ngapain|apa yang sedang kamu lakukan:lo lagi ngapain|apa yang kamu lakukan:lo ngapain
saya tidak tahu:gue gak tau|saya tidak mengerti:gue gak ngerti|saya tidak paham:gue gak paham|saya mengerti:gue ngerti|saya paham:gue paham
tidak masalah:gak masalah|tidak perlu:gak usah|tidak ada:gak ada|tidak bisa:gak bisa|tidak mau:gak mau|tidak ingin:gak pengen|tidak pernah:gak pernah|tidak tahu:gak tau
membantu saya:bantuin gue|membantu kamu:bantuin lo|membantu anda:bantuin lo|menemukan saya:nemuin gue|melihat saya:liat gue
`),
    gaul: parsePairs(`
terima kasih telah:makasih udah|terima kasih sudah:makasih udah|terima kasih banyak:makasih banyak|terima kasih:makasih|terima kasih kembali:sama-sama
tidak apa-apa:gapapa|tentu saja:pastinya|apa kabar:gimana kabarnya|bagaimana kabarmu:gimana kabar lo|bagaimana kabar kamu:gimana kabar lo
selamat tinggal:dah|selamat pagi:pagi|selamat malam:malam|selamat siang:siang|selamat sore:sore
kamu sedang apa:lo lagi ngapain|sedang apa:lagi ngapain|apa yang sedang kamu lakukan:lo lagi ngapain|apa yang kamu lakukan:lo ngapain
saya tidak tahu:gak tau|saya tidak mengerti:gak ngerti|saya tidak paham:gak paham|saya mengerti:ngerti|saya paham:paham
tidak masalah:gak masalah|tidak perlu:gak usah|tidak ada:gak ada|tidak bisa:gak bisa|tidak mau:gak mau|tidak ingin:gak pengen|tidak pernah:gak pernah|tidak tahu:gak tau
membantu saya:bantuin gue|membantu kamu:bantuin lo|membantu anda:bantuin lo|menemukan saya:nemuin gue|melihat saya:liat gue
`),
    sopan: parsePairs(`
terima kasih banyak:terima kasih banyak|terima kasih kembali:sama-sama|terima kasih:terima kasih|tidak apa-apa:tidak apa-apa|tentu saja:tentu saja
apa kabar:apa kabar|bagaimana kabarmu:apa kabar|bagaimana kabar kamu:apa kabar|selamat tinggal:selamat tinggal|selamat pagi:selamat pagi|selamat malam:selamat malam|selamat siang:selamat siang|selamat sore:selamat sore
kamu sedang apa:sedang apa|sedang apa:sedang apa|saya tidak tahu:saya tidak tahu|saya tidak mengerti:saya tidak mengerti|saya mengerti:saya mengerti|saya paham:saya paham
`),
    formal: parsePairs(`
terima kasih banyak:terima kasih banyak|terima kasih kembali:sama-sama|terima kasih:terima kasih|tidak apa-apa:tidak apa-apa|tentu saja:tentu saja
apa kabar:apa kabar|bagaimana kabarmu:apa kabar|bagaimana kabar Anda:apa kabar|selamat tinggal:selamat tinggal|selamat pagi:selamat pagi|selamat malam:selamat malam|selamat siang:selamat siang|selamat sore:selamat sore
kamu sedang apa:sedang apa|sedang apa:sedang apa|saya tidak tahu:saya tidak tahu|saya tidak mengerti:saya tidak mengerti|saya mengerti:saya mengerti|saya paham:saya paham
`)
  };
  const IDN_WORDS = {
    santai: parsePairs(`
saya:gue|aku:gue|kamu:lo|anda:lo|milikmu:punya lo
tidak:nggak|bukan:bukan|sudah:udah|belum:belum|saja:aja|bagaimana:gimana|mengapa:kenapa|tetapi:tapi|namun:tapi|jika:kalau|apabila:kalau|agar:biar|supaya:biar|hanya:cuma|sangat:banget|telah:udah|sedang:lagi|meskipun:walau|walaupun:walau|segera:cepetan
membuat:bikin|membeli:beli|mencari:nyari|melihat:liat|mendengar:denger|menonton:nonton|berkata:bilang|mengatakan:bilang|berbicara:ngomong|menggunakan:pakai|ingin:pengen|tahu:tau|mengetahui:tau|mudah:gampang|sulit:susah|cepat:cepet
membantu:bantuin|menemukan:nemu|mendapatkan:dapetin|memberikan:kasih|berikan:kasih|mengerti:ngerti|memahami:paham|merasa:ngerasa|berpikir:pikir|memikirkan:mikirin|bertanya:nanya|menanyakan:nanyain|menjawab:jawab|kembali:balik|datang:dateng|membawa:bawa|mengambil:ambil|membuka:buka|menutup:tutup|berjalan:jalan|berlari:lari|bekerja:kerja|belajar:belajar|bermain:main|menulis:nulis|membaca:baca|bernyanyi:nyanyi|menangis:nangis|tertawa:ketawa|tersenyum:senyum
benar:benar|benar-benar:beneran|teman:temen|kawan:temen|ya:iya|baiklah:oke|oke:oke|maaf:maaf|permisi:permisi|tolong:tolong|silakan:silahkan|tentu saja:tentu aja|mungkin:mungkin|sebenarnya:sebenernya|amat:banget|banget:banget|sekali:banget|banget:banget
`),
    gaul: parsePairs(`
saya:gue|aku:gue|kamu:lo|anda:lo
tidak:gak|nggak:gak|bukan:bukan|sudah:udah|belum:belom|saja:aja|bagaimana:gimana|mengapa:kenapa|tetapi:tapi|namun:tapi|jika:kalau|apabila:kalau|agar:biar|supaya:biar|hanya:cuma|sangat:banget|telah:udah|sedang:lagi|meskipun:walau|walaupun:walau|segera:cepet
membuat:bikin|membeli:beli|mencari:nyari|melihat:liat|mendengar:denger|menonton:nonton|berkata:bilang|mengatakan:bilang|berbicara:ngomong|menggunakan:pake|ingin:pengen|tahu:tau|mengetahui:tau|mudah:gampang|sulit:susah|cepat:cepet
membantu:bantuin|menemukan:nemu|mendapatkan:dapetin|memberikan:kasih|berikan:kasih|mengerti:ngerti|memahami:paham|merasa:ngerasa|berpikir:pikir|memikirkan:mikirin|bertanya:nanya|menanyakan:nanyain|menjawab:jawab|kembali:balik|datang:dateng|membawa:bawa|mengambil:ambil|membuka:buka|menutup:tutup|berjalan:jalan|berlari:lari|bekerja:kerja|belajar:belajar|bermain:main|menulis:nulis|membaca:baca|bernyanyi:nyanyi|menangis:nangis|tertawa:ketawa|tersenyum:senyum
benar:bener|benar-benar:beneran|teman:temen|kawan:temen|ya:iya|baiklah:oke|oke:sip|maaf:sori|mungkin:kayaknya|sebenarnya:sebenernya|amat:banget|banget:banget|sekali:banget|sedikit:dikit
`),
    sopan: parsePairs(`
saya:saya|aku:saya|kamu:kamu|anda:kamu|nggak:tidak|gak:tidak|udah:sudah|banget:sangat|gimana:bagaimana|kenapa:kenapa|tapi:tapi|kalau:kalau|biar:supaya|cuma:hanya|temen:teman|bikin:membuat|pake:memakai|liat:melihat|denger:mendengar|nonton:menonton|bilang:berkata|ngomong:berbicara|tau:tahu|pengen:ingin|gampang:mudah|susah:sulit|cepet:cepat|bantuin:membantu|nemu:menemukan|dapetin:mendapatkan|ngerti:mengerti|paham:memahami|ngerasa:merasa|pikir:berpikir|mikirin:memikirkan|nanya:bertanya|nanyain:menanyakan|balik:kembali|dateng:datang|bawa:membawa|ambil:mengambil|buka:membuka|tutup:menutup|jalan:berjalan|lari:berlari|kerja:bekerja|belajar:belajar|main:bermain|nulis:menulis|baca:membaca|nyanyi:bernyanyi|nangis:menangis|ketawa:tertawa|senyum:tersenyum|bener:benar|beneran:benar-benar|iya:ya|oke:baik|sori:maaf|silahkan:silakan|sebenernya:sebenarnya|kayaknya:mungkin|dikit:sedikit|gitu:begitu|gini:begini|emang:memang|kayak:seperti|aja:saja
`),
    formal: parsePairs(`
saya:saya|aku:saya|kamu:Anda|anda:Anda|nggak:tidak|gak:tidak|udah:sudah|belum:belum|saja:saja|gimana:bagaimana|kenapa:mengapa|tapi:tetapi|kalau:jika|biar:agar|cuma:hanya|banget:sangat|sekali:sekali|temen:teman|bikin:membuat|pake:memakai|liat:melihat|denger:mendengar|nonton:menonton|bilang:berkata|ngomong:berbicara|tau:tahu|pengen:ingin|gampang:mudah|susah:sulit|cepet:cepat|bantuin:membantu|nemu:menemukan|dapetin:mendapatkan|ngerti:mengerti|paham:memahami|ngerasa:merasa|pikir:berpikir|mikirin:memikirkan|nanya:bertanya|nanyain:menanyakan|balik:kembali|dateng:datang|bawa:membawa|ambil:mengambil|buka:membuka|tutup:menutup|jalan:berjalan|lari:berlari|kerja:bekerja|belajar:belajar|main:bermain|nulis:menulis|baca:membaca|nyanyi:bernyanyi|nangis:menangis|ketawa:tertawa|senyum:tersenyum|bener:benar|beneran:benar-benar|iya:ya|oke:baik|sori:maaf|silahkan:silakan|sebenernya:sebenarnya|kayaknya:mungkin|dikit:sedikit|banget:sangat|gitu:begitu|gini:begini|emang:memang|kayak:seperti|aja:saja|dong:|deh:|sih:|nih:|kok:|kan:|tuh:
`)
  };
  const IDN_SPECIAL = {
    santai: parsePairs(`
terima kasih ya sudah membantu saya:makasih ya udah bantuin gue|terima kasih telah membantu saya:makasih udah bantuin gue|terima kasih sudah membantu saya:makasih udah bantuin gue|terima kasih telah membantu kami:makasih udah bantuin kita|terima kasih telah membantuku:makasih udah bantuin gue
saya sangat menghargainya:gue ngehargain banget itu|saya sangat menghargai itu:gue ngehargain banget itu|saya benar-benar menghargainya:gue ngehargain banget itu
`),
    gaul: parsePairs(`
terima kasih ya sudah membantu saya:makasih ya udah bantuin gue|terima kasih telah membantu saya:makasih udah bantuin gue|terima kasih sudah membantu saya:makasih udah bantuin gue|saya sangat menghargainya:gue ngehargain banget itu|saya benar-benar menghargainya:gue ngehargain banget itu|saya sangat menghargai itu:gue ngehargain banget itu
`),
    sopan: parsePairs(`saya sangat menghargainya:saya sangat menghargai itu|saya sangat menghargai itu:saya sangat menghargai itu|saya benar-benar menghargainya:saya sangat menghargai itu|terima kasih ya sudah membantu saya:terima kasih sudah membantu saya`),
    formal: parsePairs(`saya sangat menghargainya:saya sangat menghargai hal tersebut|saya sangat menghargai itu:saya sangat menghargai hal tersebut|terima kasih telah membantu saya:terima kasih atas bantuan Anda|terima kasih sudah membantu saya:terima kasih atas bantuan Anda|terima kasih telah membantu kami:terima kasih atas bantuan Anda`)
  };

  function finishId(text) {
    let t = tidySpaces(text).replace(/[ \t]+\./g, '.').replace(/\.{3,}/g, '..');
    t = t.replace(/([A-Za-z])([:;]-?[()DPp])/g, '$1 $2');
    t = capSentences(t);
    return t.trim();
  }

  function postId(text, tone) {
    // applyFlavor first so leftover placeholders from the MT pass are removed/replaced cleanly
    let t = applyFlavor(text, FLAVOR['en-id'][tone]);
    if (tone === 'santai' || tone === 'gaul') {
      t = t.replace(/\bsangat ([a-z]+)\b/gi, function (m, w) { return w + ' banget'; });
    }
    t = makeMapper(IDN_SPECIAL[tone])(t);
    t = makeMapper(IDN_PHRASES[tone])(t);
    t = makeMapper(IDN_WORDS[tone])(t);
    if (tone === 'formal') t = t.replace(/\banda\b/g, 'Anda');
    return finishId(t);
  }

  /* ---------- Machine translation providers ---------- */

  function fetchWithTimeout(url, options, ms) {
    const ctrl = new AbortController();
    const timer = setTimeout(function () { ctrl.abort(); }, ms || 20000);
    const opts = Object.assign({}, options || {}, { signal: ctrl.signal });
    return fetch(url, opts).finally(function () { clearTimeout(timer); });
  }

  function googlePick(item) {
    if (typeof item === 'string') return item;
    if (Array.isArray(item)) {
      if (Array.isArray(item[0])) return item.map(function (p) { return Array.isArray(p) ? (p[0] || '') : (p || ''); }).join('');
      if (typeof item[0] === 'string') return item[0];
    }
    return '';
  }
  function parseGoogle(data, expected) {
    if (typeof data === 'string') data = [data];
    if (!Array.isArray(data)) throw new Error('Unexpected Google response');
    if (expected === 1 && data.length === 2 && typeof data[0] === 'string' && typeof data[1] === 'string' && /^[a-z]{2,3}(-[A-Za-z]+)?$/.test(data[1])) {
      return [data[0]];
    }
    const out = data.map(googlePick);
    if (out.length < expected || out.slice(0, expected).some(function (s) { return !s; })) throw new Error('Google response count mismatch');
    return out;
  }

  async function googleTranslate(text, sl, tl) {
    const lines = text.split('\n');
    const idx = []; const payload = [];
    lines.forEach(function (line, i) { const s = line.trim(); if (s) { idx.push(i); payload.push(s); } });
    if (!payload.length) return lines.join('\n');
    const outLines = lines.slice();
    let pos = 0;
    while (pos < payload.length) {
      const batch = []; let size = 0;
      while (pos < payload.length && batch.length < 12) {
        const s = payload[pos];
        if (batch.length && size + s.length > 1200) break;
        batch.push(s); size += s.length; pos++;
      }
      const qs = 'client=dict-chrome-ex&sl=' + encodeURIComponent(sl) + '&tl=' + encodeURIComponent(tl) + batch.map(function (s) { return '&q=' + encodeURIComponent(s); }).join('');
      const res = await fetchWithTimeout('https://clients5.google.com/translate_a/t?' + qs, { method: 'GET' }, 15000);
      if (!res.ok) throw new Error('Google HTTP ' + res.status);
      const data = await res.json();
      const picked = parseGoogle(data, batch.length);
      for (let k = 0; k < picked.length; k++) outLines[idx[pos - batch.length + k]] = picked[k];
    }
    return outLines.join('\n');
  }

  function decodeEntities(s) {
    return s.replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  }
  function chunkByBytes(s, maxBytes) {
    const parts = []; let cur = '';
    s.split(/(\s+)/).forEach(function (tok) {
      if (!tok) return;
      if ((cur + tok).length > maxBytes && cur.trim()) { parts.push(cur.trim()); cur = tok.trimStart(); }
      else cur += tok;
      while (cur.length > maxBytes) { parts.push(cur.slice(0, maxBytes)); cur = cur.slice(maxBytes); }
    });
    if (cur.trim()) parts.push(cur.trim());
    return parts.length ? parts : [s];
  }
  async function myMemoryLine(line, pair) {
    const chunks = chunkByBytes(line, 450);
    const outs = [];
    for (const chunk of chunks) {
      const url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(chunk) + '&langpair=' + encodeURIComponent(pair);
      const res = await fetchWithTimeout(url, { method: 'GET' }, 20000);
      if (!res.ok) throw new Error('MyMemory HTTP ' + res.status);
      const data = await res.json();
      const t = data && data.responseData && data.responseData.translatedText;
      if (!t || /MYMEMORY WARNING|QUERY LENGTH LIMIT|PLEASE SELECT TWO DISTINCT/i.test(t)) throw new Error('MyMemory failed');
      outs.push(decodeEntities(t));
    }
    return outs.join(' ');
  }
  async function myMemoryTranslate(text, pair) {
    const lines = text.split('\n');
    const out = [];
    for (const line of lines) {
      if (!line.trim()) { out.push(''); continue; }
      out.push(await myMemoryLine(line.trim(), pair));
    }
    return out.join('\n');
  }

  /* ---------- AI providers ---------- */

  const TONE_EN = {
    santai: 'Casual, relaxed everyday US English — how a friendly native speaker texts or chats. Use contractions and light everyday phrasing (e.g. "how\'s it going", "thanks", "gonna", "wanna", "cuz", "I dunno"). No stiff textbook English.',
    gaul: 'Very casual, playful Gen Z US internet English. Use natural slang where it fits (ngl, tbh, idk, rn, lowkey, lmao, bro, for real) — but keep the meaning crystal clear and never overdo it.',
    sopan: 'Polite, friendly, neutral US English. Warm and respectful, light contractions only, no slang, no profanity, no emojis or laughter words.',
    formal: 'Formal, professional standard US English. Full forms, no contractions, no slang, no emojis, no laughter words. Clean and precise.'
  };
  const TONE_ID = {
    santai: 'Bahasa Indonesia sehari-hari yang santai dan natural (pakai "gue/lo", "nggak", "banget", "gimana", "udah", "aja" seperti orang ngobrol sama temen). Jangan kaku.',
    gaul: 'Bahasa Indonesia gaul ala Gen Z (pakai "gue/lo", "nggak", "banget", "gimana", "udah", "aja", sesekali "sih", "deh", "cuy", "wkwk" kalau pas). Tetap enak dibaca dan tidak berlebihan.',
    sopan: 'Bahasa Indonesia yang sopan dan ramah (pakai "saya/kamu", kata-kata lengkap, tanpa slang, tanpa kata kasar).',
    formal: 'Bahasa Indonesia baku dan formal (pakai "saya/Anda", ejaan lengkap, tanpa singkatan, tanpa slang, tanpa emoji atau tawa).'
  };

  function buildAiMessages(text, opts) {
    const dir = opts.dir === 'en-id' ? 'en-id' : 'id-en';
    const tone = TONES.indexOf(opts.tone) >= 0 ? opts.tone : 'santai';
    const src = dir === 'id-en' ? 'Indonesian' : 'English';
    const tgt = dir === 'id-en' ? 'English' : 'Indonesian';
    let sys = 'You are Cakapin, an expert ' + src + '-to-' + tgt + ' translator for casual chat messages.\n' +
      'Translate the user\'s message into natural, idiomatic ' + tgt + '. Translate the meaning and vibe, never word-for-word.\n' +
      'Target style: ' + (dir === 'id-en' ? TONE_EN[tone] : TONE_ID[tone]) + '\n' +
      'Rules:\n' +
      '- Output ONLY the translation. No quotes, no labels, no explanations, no notes.\n' +
      '- Preserve line breaks, emojis, @mentions, links, numbers, and formatting.\n' +
      '- Translate laughter like wkwk/lol/haha into natural online laughter in the target language ("lol"/"lmao" for English, "wkwk" for Indonesian) instead of copying it unchanged. For formal or polite styles, drop or soften laughter.\n' +
      '- Use normal capitalization and punctuation in the target language even if the source is all lowercase.\n' +
      '- Keep the energy and personality of the original. Match swearing intensity with a natural equivalent, unless the style is polite or formal.';
    if (dir === 'id-en' && (tone === 'gaul')) sys += '\n- Laughter and interjections can become slang naturally ("lmao", "bro", "damn", "omg").';
    if (dir === 'en-id') sys += '\n- Use natural everyday Indonesian for casual greetings and reactions: "how\'s it going" → "gimana kabar", "what\'s up" → "ada apa", "I\'m good" → "baik-baik aja", "thank you" → "makasih", "sorry" → "maaf". Never translate "how\'s it going" as "selamat".';
    const profile = (opts.profile || '').trim();
    if (profile) sys += '\n\nAbout the speaker (match their style when it fits the target tone): ' + profile;
    return [{ role: 'system', content: sys }, { role: 'user', content: text }];
  }

  function sanitizeAi(text) {
    let t = (text || '').trim();
    if (t.length > 1 && ((t[0] === '"' && t[t.length - 1] === '"') || (t[0] === '\u201c' && t[t.length - 1] === '\u201d'))) {
      const inner = t.slice(1, -1);
      if (inner.indexOf('"') === -1) t = inner;
    }
    return t.replace(/^\s*translation\s*:\s*/i, '').trim();
  }

  const ID_HINT = ('yang dan di ke dari ini itu gue gw gua aku saya lo lu kamu kalian nggak gak ga enggak tidak bukan belum udah sudah masih banget bgt aja saja kok sih deh dong kan yaudah gimana kenapa apaan apa apakah siapa kapan mana dimana kemana bisa boleh mau ingin pengen pingin ada adalah buat untuk sama dengan tapi kalau kalo klo karena soalnya jadi lagi pada kita kami mereka dia doi punya bikin kasih bilang ngomong makan minum tidur jalan pergi datang pulang rumah kantor sekarang nanti besok kemarin hari minggu bulan tahun waktu jam orang temen teman kawan cuy anjir anjay kocak lucu enak bagus jelek bosen gabut sibuk capek lelah seneng sedih marah takut kangen rindu sayang cinta maaf makasih terima tolong minta ngerti paham tahu tau lihat denger dengar tunggu bentar oke siap ngapain kayak kaya emang memang tuh nih yuk ayo mari coba dulu baru doang pula').split(' ');
  const EN_HINT = ("the is are am was were be been being you your you're it it's its to of in on at for with from by about and or but so this that these those there here what how why where when who which not don't dont no yes can cant can't could will wont won't would should do does did have has had just very really too also still already yet get got going gonna wanna gotta want need like love feel know think make take give come look see eat eaten said say tell thank thanks please pls great nice alright right wrong happy sad mad angry tired hungry bored busy fun funny cool crazy insane food drink time day night today tomorrow yesterday now later soon home work school money friend friends family people thing things stuff because if then than my me we us our they them their he she his her him all any some every out up down off over under again back only even much many more most less well better best pretty kinda sorta").split(' ');
  function looksUntranslated(src, out, dir) {
    const toks = function (s) { return (s || '').toLowerCase().replace(/[^a-z0-9'\s]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 1; }); };
    const a = toks(src); const b = toks(out);
    if (a.length < 3 || b.length < 2) return false;
    const markers = new Set(dir === 'en-id' ? ID_HINT : EN_HINT);
    const setA = new Set(a);
    let hits = 0; let shared = 0;
    b.forEach(function (w) { if (markers.has(w)) hits += 1; if (setA.has(w) && !markers.has(w)) shared += 1; });
    if (hits === 0 && shared / b.length >= 0.5) return true;
    if (shared / b.length >= 0.85) return true;
    return false;
  }

  function pollinationsRequest(messages) {
    return fetchWithTimeout('https://text.pollinations.ai/openai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'openai', messages: messages })
    }, 30000);
  }
  async function aiPollinations(messages) {
    const res = await pollinationsRequest(messages);
    if (!res.ok) {
      let msg = ''; let code = '';
      try { const j = await res.json(); msg = (j && j.error && j.error.message) || j.message || ''; code = (j && j.error && j.error.code) || ''; } catch (e) {}
      const err = new Error(msg || ('AI HTTP ' + res.status));
      err.status = res.status; err.code = code || (res.status === 402 || res.status === 429 ? 'FREE_LIMIT' : 'AI_ERROR');
      const ra = res.headers.get('retry-after'); err.retryAfter = ra ? Math.max(1, parseInt(ra, 10) || 45) : (err.code === 'FREE_LIMIT' ? 45 : 0);
      throw err;
    }
    const data = await res.json();
    let content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (Array.isArray(content)) content = content.map(function (p) { return typeof p === 'string' ? p : (p && p.text) || ''; }).join('');
    if (!content) throw new Error('AI tidak ngasih jawaban.');
    return sanitizeAi(content);
  }
  function customEndpoint(baseURL) {
    let base = (baseURL || 'https://api.openai.com/v1').trim().replace(/\/+$/, '');
    if (/\/chat\/completions$/.test(base)) return base;
    return base + '/chat/completions';
  }
  async function aiCustom(messages, opts) {
    if (!opts.apiKey || !opts.apiKey.trim()) { const e = new Error('API key belum diisi. Buka Setelan untuk memasang API key lo.'); e.code = 'NO_KEY'; throw e; }
    const res = await fetchWithTimeout(customEndpoint(opts.baseURL), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + opts.apiKey.trim() },
      body: JSON.stringify({ model: (opts.model || 'gpt-4o-mini').trim(), messages: messages, temperature: 0.4 })
    }, 45000);
    if (!res.ok) {
      let msg = ''; try { const j = await res.json(); msg = (j && j.error && (j.error.message || j.error)) || ''; } catch (e) {}
      if (typeof msg !== 'string') msg = '';
      const err = new Error(msg || ('AI HTTP ' + res.status));
      err.status = res.status;
      err.code = res.status === 401 || res.status === 403 ? 'BAD_KEY' : (res.status === 429 ? 'RATE_LIMIT' : 'AI_ERROR');
      const ra = res.headers.get('retry-after'); err.retryAfter = ra ? Math.max(1, parseInt(ra, 10) || 0) : 0;
      throw err;
    }
    const data = await res.json();
    let content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (Array.isArray(content)) content = content.map(function (p) { return typeof p === 'string' ? p : (p && p.text) || ''; }).join('');
    if (!content) throw new Error('AI tidak ngasih jawaban.');
    return sanitizeAi(content);
  }

  /* ---------- Public API ---------- */

  const TONES = ['santai', 'gaul', 'sopan', 'formal'];

  function cleanResult(s) {
    return (s || '').replace(PH_RE, '').replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+$/gm, '').trim();
  }

  async function translateClassic(text, opts) {
    opts = opts || {};
    const dir = opts.dir === 'en-id' ? 'en-id' : 'id-en';
    const tone = TONES.indexOf(opts.tone) >= 0 ? opts.tone : 'santai';
    const source = (text || '').replace(/\r\n?/g, '\n').trim();
    if (!source) return { text: '', engine: 'classic', provider: 'none' };
    const prepped = dir === 'id-en' ? prepId(source) : prepEn(source);
    let raw = null; let provider = 'google';
    try {
      raw = await googleTranslate(prepped, dir === 'id-en' ? 'id' : 'en', dir === 'id-en' ? 'en' : 'id');
    } catch (e1) {
      try {
        raw = await myMemoryTranslate(prepped, dir === 'id-en' ? 'id|en-US' : 'en|id-ID');
        provider = 'mymemory';
      } catch (e2) {
        const err = new Error('Gagal nyambung ke mesin terjemahan. Cek koneksi internet lo, terus coba lagi.');
        err.code = 'NETWORK'; throw err;
      }
    }
    const out = dir === 'id-en' ? postEn(raw, tone) : postId(raw, tone);
    return { text: cleanResult(out), engine: 'classic', provider: provider, prepared: prepped };
  }

  async function translateAi(text, opts) {
    opts = opts || {};
    const source = (text || '').replace(/\r\n?/g, '\n').trim();
    if (!source) return { text: '', engine: 'ai', provider: 'none' };
    const dir = opts.dir === 'en-id' ? 'en-id' : 'id-en';
    const messages = buildAiMessages(source, opts);
    const out = sanitizeAi(opts.provider === 'custom' ? await aiCustom(messages, opts) : await aiPollinations(messages));
    if (!out || looksUntranslated(source, out, dir)) {
      const err = new Error('AI-nya belum beneran nerjemahin. Coba lagi bentar, atau ganti gaya/model.');
      err.code = 'BAD_OUTPUT'; throw err;
    }
    return { text: cleanResult(out), engine: 'ai', provider: opts.provider === 'custom' ? 'custom' : 'pollinations' };
  }

  return {
    TONES: TONES,
    translateClassic: translateClassic,
    translateAi: translateAi,
    // exposed for tests
    _internal: {
      prepId: prepId, prepEn: prepEn, postEn: postEn, postId: postId,
      googleTranslate: googleTranslate, myMemoryTranslate: myMemoryTranslate,
      parseGoogle: parseGoogle, buildAiMessages: buildAiMessages, sanitizeAi: sanitizeAi, looksUntranslated: looksUntranslated,
      ID_PHRASES: ID_PHRASES, ID_WORDS: ID_WORDS, IDN_WORDS: IDN_WORDS, IDN_PHRASES: IDN_PHRASES, EN_EXPAND: EN_EXPAND
    }
  };
});
