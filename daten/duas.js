// DUAS: Bittgebete nach Anlass. Aufgenommen ist nur, was sich belegen lässt:
//    1. Verse aus dem Quran, oder
//    2. Hadithe bei al-Bukhārī oder Muslim, oder
//    3. Hadithe aus den vier Sunan, die al-Albānī als ṣaḥīḥ oder ḥasan einstuft. Urteilt jemand anders, steht das dabei.
//    Eine Ausnahme: Der hanafitische Qunūt geht auf Gefährten des Propheten zurück, siehe qunutProof in js/seiten/duas.js.
// Der arabische Wortlaut in duas/ar.json ist wörtlich aus der ersten Quelle übernommen: [Dua, Umschrift, ganzer Eintrag mit Überliefererkette].
// duas/de.json und duas/tr.json: [Bedeutung in eigenen Worten, wann man es sagt, Hinweis].
// grade: Urteile heutiger Prüfer. early: Urteile früherer Gelehrter, nachgelesen in at-Tirmidhīs Sunan, al-Ḥākims Mustadrak mit adh-Dhahabīs Anmerkungen und an-Nawawīs al-Adhkār.
// src: 'muslim:588a' führt zu sunnah.com/muslim:588a. quran: [Sure, erster Vers, letzter Vers, erstes Wort, Zahl der Wörter]
export const duaTopics = [
  {id: 'qunut', name: 'Qunūt und Witr', icon: 'favorit', list: [
    {id: 'nastainuka', de: 'Duʿāʾ al-Qunūt (hanafitisch)', tr: 'Kunut duası (Hanefî)'},
    {id: 'ihdini', de: 'Qunūt, den der Prophet ﷺ al-Ḥasan lehrte', tr: 'Peygamber’in ﷺ Hz. Hasan’a öğrettiği kunut', src: ['abudawud:1425', 'tirmidhi:464', 'nasai:1745'], grade: {'ṣaḥīḥ': ['al-Albānī', 'Zubair ʿAlī Zaʾī']}, early: {'ṣaḥīḥ': ['an-Nawawī'], 'ḥasan': ['at-Tirmidhī']}},
    {id: 'rida', de: 'Am Ende des Witr', tr: 'Vitrin sonunda', src: ['abudawud:1427', 'tirmidhi:3566', 'ibnmajah:1179'], grade: {'ṣaḥīḥ': ['al-Albānī', 'Zubair ʿAlī Zaʾī']}, early: {'ḥasan gharīb': ['at-Tirmidhī']}},
    {id: 'quddus', de: 'Nach dem Witr, dreimal', tr: 'Vitirden sonra, üç kere', src: ['abudawud:1430', 'nasai:1699'], grade: {'ṣaḥīḥ': ['al-Albānī', 'Zubair ʿAlī Zaʾī']}, early: {'ṣaḥīḥ': ['al-Ḥākim', 'adh-Dhahabī']}},
  ]},
  {id: 'quran', name: 'Duas aus dem Quran', icon: 'ganze', list: [
    {id: 'welten', de: 'Das Gute in beiden Welten', tr: 'İki dünyanın iyiliği', quran: [2, 201, 201, 4, 11], src: ['bukhari:6389']},
    {id: 'standhaft', de: 'Für ein festes Herz', tr: 'Kalbin sabit kalması için', quran: [3, 8, 8, 1, 15]},
    {id: 'adam', de: 'Die Reue von Ādam und seiner Frau', tr: 'Hz. Âdem ile eşinin tövbesi', quran: [7, 23, 23, 2, 11]},
    {id: 'ibrahim', de: 'Für das Gebet, für mich und meine Kinder', tr: 'Namaz için, kendim ve çocuklarım için', quran: [14, 40, 40, 1, 9]},
    {id: 'eltern', de: 'Für die Eltern und alle Gläubigen', tr: 'Anne baba ve bütün müminler için', quran: [14, 41, 41, 1, 8]},
    {id: 'erbarmen', de: 'Barmherzigkeit für die Eltern', tr: 'Anne babaya rahmet', quran: [17, 24, 24, 8, 5]},
    {id: 'musa', de: 'Vor einer Prüfung oder Rede', tr: 'Sınavdan veya konuşmadan önce', quran: [20, 25, 28]},
    {id: 'mehrwissen', de: 'Mehr Wissen', tr: 'İlmin artması', quran: [20, 114, 114, 15, 3]},
    {id: 'yunus', de: 'Das Bittgebet von Yūnus in der Not', tr: 'Hz. Yunus’un sıkıntıdaki duası', quran: [21, 87, 87, 15, 9], src: ['tirmidhi:3505'], grade: {'ṣaḥīḥ': ['al-Albānī', 'Zubair ʿAlī Zaʾī']}, early: {'ṣaḥīḥ': ['al-Ḥākim']}},
    {id: 'familie', de: 'Für Familie und Kinder', tr: 'Aile ve çocuklar için', quran: [25, 74, 74, 3, 11]},
    {id: 'bedarf', de: 'Wenn du etwas brauchst', tr: 'Bir şeye ihtiyaç duyunca', quran: [28, 24, 24, 8, 8]},
  ]},
  {id: 'gebet', name: 'Im Gebet', icon: 'uhr', list: [
    {id: 'subhanaka', de: 'Am Anfang des Gebets (Subḥānaka)', tr: 'Namazın başında (Sübhâneke)', src: ['abudawud:776', 'tirmidhi:243', 'nasai:900', 'muslim:399c'], grade: {'ṣaḥīḥ': ['al-Albānī', 'Zubair ʿAlī Zaʾī'], 'ṣaḥīḥ li-ghairihī': ['Schuʿaib al-Arnāʾūṭ']}, early: {'ṣaḥīḥ': ['al-Ḥākim'], 'ḍaʿīf': ['an-Nawawī']}},
    {id: 'sujud', de: 'Zwischen den zwei Niederwerfungen', tr: 'İki secde arasında', src: ['abudawud:874', 'ibnmajah:897', 'nasai:1145'], grade: {'ṣaḥīḥ': ['al-Albānī', 'Schuʿaib al-Arnāʾūṭ', 'Zubair ʿAlī Zaʾī']}, early: {'ṣaḥīḥ': ['al-Ḥākim', 'adh-Dhahabī']}},
    {id: 'vier', de: 'Schutz vor vier Dingen', tr: 'Dört şeyden sığınma', src: ['muslim:588a']},
    {id: 'abubakr', de: 'Das Bittgebet, das Abū Bakr lernte', tr: 'Hz. Ebû Bekir’e öğretilen dua', src: ['bukhari:6326', 'bukhari:834']},
    {id: 'salam', de: 'Direkt nach dem Gebet', tr: 'Namazdan hemen sonra', src: ['muslim:591']},
    {id: 'muadh', de: 'Hilfe beim Gedenken', tr: 'Zikir için yardım', src: ['abudawud:1522', 'nasai:1303'], grade: {'ṣaḥīḥ': ['al-Albānī', 'Schuʿaib al-Arnāʾūṭ', 'Zubair ʿAlī Zaʾī']}, early: {'ṣaḥīḥ': ['al-Ḥākim', 'adh-Dhahabī', 'an-Nawawī']}},
    {id: 'adhan', de: 'Nach dem Gebetsruf', tr: 'Ezandan sonra', src: ['bukhari:614']},
  ]},
  {id: 'tag', name: 'Morgens, abends, Schlaf', icon: 'heute', list: [
    {id: 'istighfar', de: 'Das beste Bittgebet um Vergebung', tr: 'Seyyidü’l-istiğfar', src: ['bukhari:6306']},
    {id: 'schutz', de: 'Schutz für den Tag, dreimal', tr: 'Gün için korunma, üç kere', src: ['abudawud:5088', 'tirmidhi:3388', 'ibnmajah:3869'], grade: {'ṣaḥīḥ': ['al-Albānī', 'Zubair ʿAlī Zaʾī']}, early: {'ṣaḥīḥ': ['al-Ḥākim'], 'ḥasan ṣaḥīḥ gharīb': ['at-Tirmidhī']}},
    {id: 'morgen', de: 'Am Morgen', tr: 'Sabahleyin', src: ['abudawud:5068'], grade: {'ṣaḥīḥ': ['al-Albānī', 'Schuʿaib al-Arnāʾūṭ', 'Zubair ʿAlī Zaʾī'], 'ḥasan': ['HadeethEnc.com']}, early: {'ṣaḥīḥ': ['an-Nawawī'], 'ḥasan': ['at-Tirmidhī']}},
    {id: 'abend', de: 'Schutz am Abend und an neuen Orten', tr: 'Akşam ve yeni yerlerde korunma', src: ['muslim:2709a']},
    {id: 'schlaf', de: 'Vor dem Schlafen', tr: 'Uyumadan önce', src: ['bukhari:6324']},
    {id: 'aufwachen', de: 'Beim Aufwachen', tr: 'Uyanınca', src: ['bukhari:6312', 'muslim:2711']},
  ]},
  {id: 'alltag', name: 'Im Alltag', icon: 'menschen', list: [
    {id: 'hinaus', de: 'Beim Verlassen des Hauses', tr: 'Evden çıkarken', src: ['abudawud:5095', 'tirmidhi:3426'], grade: {'ṣaḥīḥ': ['al-Albānī'], 'ḥasan': ['Zubair ʿAlī Zaʾī']}, early: {'ḥasan gharīb': ['at-Tirmidhī']}},
    {id: 'moschee', de: 'Beim Betreten der Moschee', tr: 'Camiye girerken', src: ['muslim:713a']},
    {id: 'moscheeaus', de: 'Beim Verlassen der Moschee', tr: 'Camiden çıkarken', src: ['muslim:713a']},
    {id: 'wcvor', de: 'Vor der Toilette', tr: 'Tuvalete girerken', src: ['bukhari:142', 'muslim:375a']},
    {id: 'wcnach', de: 'Nach der Toilette', tr: 'Tuvaletten çıkınca', src: ['abudawud:30', 'tirmidhi:7', 'ibnmajah:300'], grade: {'ṣaḥīḥ': ['al-Albānī', 'Zubair ʿAlī Zaʾī']}, early: {'ṣaḥīḥ': ['al-Ḥākim', 'adh-Dhahabī', 'an-Nawawī'], 'ḥasan gharīb': ['at-Tirmidhī']}},
    {id: 'essenvor', de: '„Bismillāh“ beim Essen vergessen', tr: 'Yemekte besmele unutulunca', src: ['abudawud:3767'], grade: {'ṣaḥīḥ': ['al-Albānī', 'Zubair ʿAlī Zaʾī'], 'ṣaḥīḥ li-ghairihī': ['Schuʿaib al-Arnāʾūṭ']}, early: {'ḥasan ṣaḥīḥ': ['at-Tirmidhī']}},
    {id: 'essennach', de: 'Nach dem Essen', tr: 'Yemekten sonra', src: ['tirmidhi:3458', 'ibnmajah:3285'], grade: {'ḥasan': ['al-Albānī', 'Zubair ʿAlī Zaʾī']}, early: {'ṣaḥīḥ': ['al-Ḥākim'], 'ḥasan gharīb': ['at-Tirmidhī']}},
    {id: 'reise', de: 'Auf Reisen und im Auto', tr: 'Yolculukta ve arabada', src: ['muslim:1342']},
    {id: 'regen', de: 'Wenn es regnet', tr: 'Yağmur yağınca', src: ['bukhari:1032']},
    {id: 'niesen', de: 'Antwort nach dem Niesen', tr: 'Hapşırınca verilen cevap', src: ['bukhari:6224']},
  ]},
  {id: 'sorge', name: 'Sorge und Krankheit', icon: 'herz', list: [
    {id: 'kummer', de: 'In Kummer und Not', tr: 'Sıkıntı anında', src: ['bukhari:6346', 'muslim:2730a']},
    {id: 'sorgenlast', de: 'Gegen Sorgen, Trägheit und Schulden', tr: 'Kaygı, tembellik ve borca karşı', src: ['bukhari:6369']},
    {id: 'hayy', de: 'Wenn dich etwas bedrückt', tr: 'Bir şey seni üzünce', src: ['tirmidhi:3524'], grade: {'ḥasan': ['al-Albānī', 'Zubair ʿAlī Zaʾī']}, early: {'ṣaḥīḥ': ['al-Ḥākim'], 'gharīb': ['at-Tirmidhī']}},
    {id: 'schulden', de: 'Bei Schulden', tr: 'Borç için', src: ['tirmidhi:3563'], grade: {'ḥasan': ['al-Albānī', 'Zubair ʿAlī Zaʾī']}, early: {'ṣaḥīḥ': ['al-Ḥākim'], 'ḥasan gharīb': ['at-Tirmidhī']}},
    {id: 'verlust', de: 'Bei einem Unglück oder Todesfall', tr: 'Musibet veya ölüm anında', src: ['muslim:918a']},
    {id: 'heilung', de: 'Für einen Kranken', tr: 'Hasta için', src: ['bukhari:5743', 'muslim:2191a']},
    {id: 'krankenbesuch', de: 'Beim Krankenbesuch, siebenmal', tr: 'Hasta ziyaretinde, yedi kere', src: ['abudawud:3106', 'tirmidhi:2083'], grade: {'ṣaḥīḥ': ['al-Albānī'], 'ḥasan': ['Zubair ʿAlī Zaʾī']}, early: {'ṣaḥīḥ': ['al-Ḥākim', 'an-Nawawī'], 'ḥasan gharīb': ['at-Tirmidhī']}},
    {id: 'schmerz', de: 'Bei eigenen Schmerzen', tr: 'Kendi ağrın için', src: ['muslim:2202']},
  ]},
  {id: 'leitung', name: 'Rechtleitung und Wissen', icon: 'bedeutung', list: [
    {id: 'huda', de: 'Rechtleitung und Genügsamkeit', tr: 'Hidayet ve gönül zenginliği', src: ['muslim:2721a']},
    {id: 'nutzwissen', de: 'Nützliches Wissen', tr: 'Faydalı ilim', src: ['ibnmajah:925'], grade: {'ṣaḥīḥ': ['al-Albānī'], 'ḍaʿīf': ['Zubair ʿAlī Zaʾī']}},
    {id: 'herz', de: 'Für ein treues Herz', tr: 'Kalbin itaati için', src: ['muslim:2654']},
    {id: 'dinundleben', de: 'Für Religion, Leben und Jenseits', tr: 'Din, dünya ve ahiret için', src: ['muslim:2720']},
    {id: 'islam', de: 'Kurz und umfassend', tr: 'Kısa ve kapsamlı', src: ['muslim:2697a']},
    {id: 'istikhara', de: 'Istikhāra: vor einer Entscheidung', tr: 'İstihare: karar vermeden önce', src: ['bukhari:1166']},
  ]},
  {id: 'anlass', name: 'Besondere Anlässe', icon: 'stern', list: [
    {id: 'iftar', de: 'Beim Fastenbrechen', tr: 'İftar ederken', src: ['abudawud:2357'], grade: {'ḥasan': ['al-Albānī', 'Schuʿaib al-Arnāʾūṭ', 'Zubair ʿAlī Zaʾī']}, early: {'ṣaḥīḥ': ['al-Ḥākim']}},
    {id: 'qadr', de: 'In der Nacht der Bestimmung', tr: 'Kadir gecesinde', src: ['ibnmajah:3850', 'tirmidhi:3513'], grade: {'ṣaḥīḥ': ['al-Albānī'], 'ḥasan ṣaḥīḥ': ['Schuʿaib al-Arnāʾūṭ'], 'ḍaʿīf': ['Zubair ʿAlī Zaʾī']}, early: {'ṣaḥīḥ': ['al-Ḥākim', 'an-Nawawī'], 'ḥasan ṣaḥīḥ': ['at-Tirmidhī']}},
    {id: 'janaza', de: 'Für Verstorbene im Totengebet', tr: 'Cenaze namazında', src: ['ibnmajah:1498', 'tirmidhi:1024'], grade: {'ṣaḥīḥ': ['al-Albānī'], 'ḥasan': ['Zubair ʿAlī Zaʾī']}, early: {'ṣaḥīḥ': ['al-Ḥākim']}},
    {id: 'grab', de: 'Beim Besuch der Gräber', tr: 'Kabir ziyaretinde', src: ['muslim:975']},
    {id: 'hochzeit', de: 'Glückwunsch zur Hochzeit', tr: 'Evlenene dua', src: ['abudawud:2130', 'tirmidhi:1091'], grade: {'ṣaḥīḥ': ['al-Albānī', 'Zubair ʿAlī Zaʾī'], 'ḥasan ṣaḥīḥ': ['Schuʿaib al-Arnāʾūṭ'], 'ḥasan': ['HadeethEnc.com']}, early: {'ṣaḥīḥ': ['al-Ḥākim', 'adh-Dhahabī', 'an-Nawawī'], 'ḥasan ṣaḥīḥ': ['at-Tirmidhī']}},
  ]},
];
for (const topic of duaTopics) for (const dua of topic.list) dua.topic = topic;
export const duas = duaTopics.flatMap(topic => topic.list);
