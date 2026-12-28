// DATEN: Der Kurs „Arabisch lesen“. Buchstaben, Zeichen, Lektionen und Wörter.
//
// Die Reihenfolge der Buchstaben ist die aus dem klassischen Lernheft (Alif, Bāʾ, Tāʾ …): Was gleich aussieht, steht zusammen.

// 1. BUCHSTABEN UND ZEICHEN
//    ar = so sieht es aus, name = arabischer Name, tr = türkischer Name, sign = Umschrift in dieser App
//    sound = so klingt es, look = daran erkennst du es, word = Beispiel aus der Wörterliste unten
//    show = so wird es gezeigt, Zeichen zum Beispiel auf einem Bāʾ
//    group = Verwechslungsgefahr: Diese sehen sich ähnlich. mark = ein Zeichen, kein Buchstabe
//    alone = verbindet sich nie mit dem nächsten Buchstaben
export const signs = [
  {id: 'alif', ar: 'ا', name: 'Alif', tr: 'Elif', sign: 'ā', sound: 'Allein stumm. Es macht das a davor lang.', look: 'Ein gerader Strich', word: 'قَالَ', group: 7, alone: true},
  {id: 'ba', ar: 'ب', name: 'Bāʾ', tr: 'Be', sign: 'b', sound: 'wie b in „Bett“', look: 'Eine Schale, ein Punkt darunter', word: 'بَيْنَ', group: 1},
  {id: 'ta', ar: 'ت', name: 'Tāʾ', tr: 'Te', sign: 't', sound: 'wie t in „Tee“', look: 'Eine Schale, zwei Punkte darüber', word: 'تَرَكَ', group: 1},
  {id: 'tha', ar: 'ث', name: 'Thāʾ', tr: 'Se', sign: 'th', sound: 'wie th im englischen „think“, die Zunge zwischen den Zähnen', look: 'Eine Schale, drei Punkte darüber', word: 'ثُمَّ', group: 1},
  {id: 'jim', ar: 'ج', name: 'Jīm', tr: 'Cim', sign: 'j', sound: 'wie dsch in „Dschungel“', look: 'Ein Bauch, ein Punkt darin', word: 'جَعَلَ', group: 2},
  {id: 'hha', ar: 'ح', name: 'Ḥāʾ', tr: 'Ha', sign: 'ḥ', sound: 'ein scharf gehauchtes h aus der Kehle, wie beim Anhauchen einer Brille', look: 'Ein Bauch ohne Punkt', word: 'حَقًّا', group: 2},
  {id: 'kha', ar: 'خ', name: 'Khāʾ', tr: 'Hı', sign: 'kh', sound: 'wie ch in „Bach“', look: 'Ein Bauch, ein Punkt darüber', word: 'خَلَقَ', group: 2},
  {id: 'dal', ar: 'د', name: 'Dāl', tr: 'Dal', sign: 'd', sound: 'wie d in „Dach“', look: 'Ein kleiner Winkel, steht auf der Zeile', word: 'دَخَلَ', group: 3, alone: true},
  {id: 'dhal', ar: 'ذ', name: 'Dhāl', tr: 'Zel', sign: 'dh', sound: 'wie th im englischen „this“', look: 'Wie Dāl, ein Punkt darüber', word: 'ذَٰلِكَ', group: 3, alone: true},
  {id: 'ra', ar: 'ر', name: 'Rāʾ', tr: 'Ra', sign: 'r', sound: 'ein r mit der Zungenspitze gerollt', look: 'Ein Bogen, der unter die Zeile fällt', word: 'رَبِّكَ', group: 3, alone: true},
  {id: 'zay', ar: 'ز', name: 'Zāy', tr: 'Ze', sign: 'z', sound: 'ein summendes s wie in „Sonne“', look: 'Wie Rāʾ, ein Punkt darüber', word: 'نَزَلَ', group: 3, alone: true},
  {id: 'sin', ar: 'س', name: 'Sīn', tr: 'Sin', sign: 's', sound: 'ein scharfes s wie in „Bus“', look: 'Drei Zacken ohne Punkte', word: 'سَلَٰمٌ', group: 4},
  {id: 'schin', ar: 'ش', name: 'Schīn', tr: 'Şın', sign: 'sch', sound: 'wie sch in „Schule“', look: 'Drei Zacken, drei Punkte darüber', word: 'شَهِدَ', group: 4},
  {id: 'sad', ar: 'ص', name: 'Ṣād', tr: 'Sad', sign: 'ṣ', sound: 'ein schweres, dunkles s, die Zunge hinten angehoben', look: 'Eine liegende Schlaufe ohne Punkt', word: 'صَٰلِحًا', group: 4},
  {id: 'dad', ar: 'ض', name: 'Ḍād', tr: 'Dad', sign: 'ḍ', sound: 'ein schweres, dunkles d, der Zungenrand an den oberen Backenzähnen', look: 'Wie Ṣād, ein Punkt darüber', word: 'ضَلَّ', group: 4},
  {id: 'tta', ar: 'ط', name: 'Ṭāʾ', tr: 'Tı', sign: 'ṭ', sound: 'ein schweres, dunkles t', look: 'Eine Schlaufe mit einem hohen Strich', word: 'طَعَامٌ', group: 5},
  {id: 'zza', ar: 'ظ', name: 'Ẓāʾ', tr: 'Zı', sign: 'ẓ', sound: 'ein schweres, dunkles th wie in „this“', look: 'Wie Ṭāʾ, ein Punkt darüber', word: 'ظَلَمَ', group: 5},
  {id: 'ayn', ar: 'ع', name: 'ʿAyn', tr: 'Ayın', sign: 'ʿ', sound: 'ein gepresster Laut tief aus der Kehle. Im Deutschen gibt es ihn nicht.', look: 'Ein offener Haken ohne Punkt', word: 'عَلَىٰ', group: 5},
  {id: 'ghayn', ar: 'غ', name: 'Ghayn', tr: 'Gayın', sign: 'gh', sound: 'ein weiches Gaumen-r, fast wie beim Gurgeln', look: 'Wie ʿAyn, ein Punkt darüber', word: 'غَيْرِ', group: 5},
  {id: 'fa', ar: 'ف', name: 'Fāʾ', tr: 'Fe', sign: 'f', sound: 'wie f in „Fisch“', look: 'Ein kleiner Kopf, ein Punkt darüber', word: 'فِيهَا', group: 6},
  {id: 'qaf', ar: 'ق', name: 'Qāf', tr: 'Kaf', sign: 'q', sound: 'ein k ganz hinten am Zäpfchen', look: 'Ein kleiner Kopf, zwei Punkte darüber', word: 'قُلْ', group: 6},
  {id: 'kaf', ar: 'ك', name: 'Kāf', tr: 'Kef', sign: 'k', sound: 'wie k in „Kind“', look: 'Hoher Strich mit einem kleinen Zeichen im Bauch', word: 'كُلِّ', group: 7},
  {id: 'lam', ar: 'ل', name: 'Lām', tr: 'Lam', sign: 'l', sound: 'wie l in „Licht“', look: 'Ein hoher Haken, der unter die Zeile geht', word: 'لَكُمْ', group: 7},
  {id: 'mim', ar: 'م', name: 'Mīm', tr: 'Mim', sign: 'm', sound: 'wie m in „Mond“', look: 'Ein kleiner runder Kopf', word: 'مِنْ', group: 6},
  {id: 'nun', ar: 'ن', name: 'Nūn', tr: 'Nun', sign: 'n', sound: 'wie n in „Nacht“', look: 'Eine tiefe Schale, ein Punkt darüber', word: 'نَارًا', group: 1},
  {id: 'ha', ar: 'ه', name: 'Hāʾ', tr: 'He', sign: 'h', sound: 'wie h in „Haus“, auch am Ende eines Wortes zu hören', look: 'Eine runde Schleife', word: 'هُوَ', group: 6},
  {id: 'waw', ar: 'و', name: 'Wāw', tr: 'Vav', sign: 'w', sound: 'wie w im englischen „water“', look: 'Ein kleiner Kopf mit einem Schwanz nach unten', word: 'وَجَدَ', group: 6, alone: true},
  {id: 'ya', ar: 'ي', name: 'Yāʾ', tr: 'Ye', sign: 'y', sound: 'wie j in „ja“', look: 'Zwei Punkte darunter. Am Wortende steht es im Quran ohne Punkte', word: 'يَوْمَ', group: 1},
  {id: 'hamza', ar: 'ء', name: 'Hamza', tr: 'Hemze', sign: 'ʾ', sound: 'ein kurzer Stopp, wie vor dem a in „be-achten“', look: 'Klein, steht oft auf einem Träger: أ إ ؤ ئ', word: 'أَمَرَ', group: 2, alone: true},

  {id: 'fatha', ar: 'َ', show: 'بَ', name: 'Fatḥa', tr: 'Üstün', sign: 'a', sound: 'ein kurzes a', look: 'Ein kleiner Strich über dem Buchstaben', word: 'كَتَبَ', mark: true},
  {id: 'kasra', ar: 'ِ', show: 'بِ', name: 'Kasra', tr: 'Esre', sign: 'i', sound: 'ein kurzes i', look: 'Ein kleiner Strich unter dem Buchstaben', word: 'عَمِلَ', mark: true},
  {id: 'damma', ar: 'ُ', show: 'بُ', name: 'Ḍamma', tr: 'Ötre', sign: 'u', sound: 'ein kurzes u', look: 'Ein kleines Wāw über dem Buchstaben', word: 'كُتِبَ', mark: true},
  {id: 'sukun', ar: 'ْ', show: 'بْ', name: 'Sukūn', tr: 'Cezm', sign: '–', sound: 'kein Vokal: Der Buchstabe schließt die Silbe.', look: 'Ein kleiner Kreis über dem Buchstaben', word: 'قُلْ', mark: true},
  {id: 'schadda', ar: 'ّ', show: 'بّ', name: 'Schadda', tr: 'Şedde', sign: '×2', sound: 'Der Buchstabe wird doppelt gesprochen.', look: 'Wie ein kleines w über dem Buchstaben', word: 'ثُمَّ', mark: true},
  {id: 'langa', ar: 'َا', show: 'بَا', name: 'Langes a', tr: 'Uzun a', sign: 'ā', sound: 'ein langes a, zwei Schläge', look: 'Fatḥa und danach Alif. Im Quran steht dafür oft nur ein kleines Alif darüber: ـٰ', word: 'قَالَ', mark: true},
  {id: 'langi', ar: 'ِي', show: 'بِي', name: 'Langes i', tr: 'Uzun i', sign: 'ī', sound: 'ein langes i, zwei Schläge', look: 'Kasra und danach Yāʾ ohne eigenes Zeichen', word: 'قِيلَ', mark: true},
  {id: 'langu', ar: 'ُو', show: 'بُو', name: 'Langes u', tr: 'Uzun u', sign: 'ū', sound: 'ein langes u, zwei Schläge', look: 'Ḍamma und danach Wāw ohne eigenes Zeichen', word: 'يَقُولُ', mark: true},
  {id: 'madd', ar: 'ٓ', show: 'بَآ', name: 'Madda', tr: 'Med', sign: '~', sound: 'Der lange Vokal wird noch länger gehalten.', look: 'Eine kleine Welle über dem Buchstaben', word: 'جَآءَ', mark: true},
  {id: 'tanwin', ar: 'ٌ', show: 'بٌ', name: 'Tanwīn', tr: 'Tenvin', sign: '+n', sound: 'Das Vokalzeichen steht doppelt, dahinter hörst du ein n: an, in, un.', look: 'Zwei Striche statt einem, oder ein Ḍamma mit Haken', word: 'عَلِيمٌ', mark: true},
  {id: 'marbuta', ar: 'ة', name: 'Tāʾ marbūṭa', tr: 'Yuvarlak te', sign: 't', sound: 'ein t. In der Lesepause wird daraus ein h.', look: 'Wie Hāʾ mit zwei Punkten, nur am Ende', word: 'أُمَّةٍ', mark: true},
  {id: 'maqsura', ar: 'ى', name: 'Alif maqṣūra', tr: 'Elif-i maksûre', sign: 'ā', sound: 'ein langes a am Ende', look: 'Wie Yāʾ ohne Punkte. Steht davor ein Kasra, ist es ein Yāʾ: فِى heißt fī', word: 'عَلَىٰ', mark: true},
  {id: 'wasla', ar: 'ٱ', name: 'Alif waṣla', tr: 'Vasıl elifi', sign: '(a)', sound: 'Nur am Anfang zu hören. Mitten im Satz liest du darüber hinweg.', look: 'Ein Alif mit einem kleinen Zeichen darüber', word: 'ٱلْحَمْدُ', mark: true},
  {id: 'sonne', ar: 'ٱلشَّ', name: 'Sonnen­buchstaben', tr: 'Şemsî harfler', sign: 'asch-sch', sound: 'Nach „al-“ verschwindet das l, und der nächste Buchstabe wird doppelt: asch-schamsu.', look: 'Lām ohne Zeichen, danach ein Buchstabe mit Schadda', word: 'ٱلشَّمْسُ', mark: true},
];

// 2. LEKTIONEN: signs = neue Buchstaben oder Zeichen, sura = eine kurze Sure in arabischer Schrift lesen
export const lessons = [
  {id: 'b1', name: 'Alif bis Thāʾ', signs: ['alif', 'ba', 'ta', 'tha'], intro: 'Arabisch liest du von rechts nach links. Die Buchstaben eines Wortes hängen zusammen. Darum sieht jeder Buchstabe am Anfang, in der Mitte und am Ende etwas anders aus. Achte vor allem auf die Punkte.'},
  {id: 'b2', name: 'Die kurzen Vokale', signs: ['fatha', 'kasra', 'damma'], intro: 'Die Buchstaben selbst sind nur Mitlaute. Welcher Vokal folgt, sagen kleine Zeichen darüber oder darunter. Ab hier kannst du Silben lesen.'},
  {id: 'b3', name: 'Jīm, Ḥāʾ, Khāʾ', signs: ['jim', 'hha', 'kha'], intro: 'Drei Buchstaben, eine Form. Nur der Punkt macht den Unterschied.'},
  {id: 'b4', name: 'Dāl bis Zāy', signs: ['dal', 'dhal', 'ra', 'zay'], intro: 'Diese vier verbinden sich nie mit dem nächsten Buchstaben. Danach entsteht im Wort eine kleine Lücke. Am Ende liest du deine ersten Wörter aus dem Quran.'},
  {id: 'b5', name: 'Sīn bis Ḍād', signs: ['sin', 'schin', 'sad', 'dad'], intro: 'Zwei Paare: hell mit Zacken, dunkel mit Schlaufe.'},
  {id: 'b6', name: 'Ṭāʾ bis Ghayn', signs: ['tta', 'zza', 'ayn', 'ghayn'], intro: 'Hier kommen Laute, die es im Deutschen nicht gibt. Hör genau hin und sprich nach.'},
  {id: 'b7', name: 'Fāʾ bis Lām', signs: ['fa', 'qaf', 'kaf', 'lam'], intro: 'Mit diesen vier öffnen sich viele häufige Wörter des Quran.'},
  {id: 'b8', name: 'Mīm, Nūn, Hāʾ', signs: ['mim', 'nun', 'ha'], intro: 'Hāʾ ist ein Verwandlungskünstler. Schau dir seine vier Formen gut an.'},
  {id: 'b9', name: 'Wāw, Yāʾ, Hamza', signs: ['waw', 'ya', 'hamza'], intro: 'Danach kennst du alle Buchstaben des Alphabets.'},
  {id: 'b10', name: 'Sukūn und Schadda', signs: ['sukun', 'schadda'], intro: 'Zwei Zeichen, die in fast jedem Vers stehen: kein Vokal und doppelter Buchstabe.'},
  {id: 'b11', name: 'Die langen Vokale', signs: ['langa', 'langi', 'langu', 'madd'], intro: 'Ob ein Vokal kurz oder lang ist, kann die Bedeutung ändern. Lies die langen ruhig doppelt so lang.'},
  {id: 'b12', name: 'Zeichen am Wortende', signs: ['tanwin', 'marbuta', 'maqsura'], intro: 'Diese drei findest du nur am Ende eines Wortes.'},
  {id: 'b13', name: 'Wörter mit „al-“', signs: ['wasla', 'sonne'], intro: 'Der Artikel „al-“ steht vor sehr vielen Wörtern. Hier lernst du, wann du das a und das l hörst.'},
  {id: 's112', name: 'Al-Ikhlāṣ lesen', sura: 112, intro: 'Jetzt liest du deine erste ganze Sure auf Arabisch. Am Ende eines Verses machst du eine Lesepause, und der letzte kurze Vokal fällt weg: aḥadun wird zu aḥad.'},
  {id: 's108', name: 'Al-Kauthar lesen', sura: 108, intro: 'Drei kurze Verse. Lies jeden zuerst langsam, Wort für Wort, dann am Stück.'},
  {id: 's113', name: 'Al-Falaq lesen', sura: 113, intro: 'Schau wirklich auf die Buchstaben, auch wenn du die Sure schon auswendig kannst.'},
  {id: 's114', name: 'An-Nās lesen', sura: 114, intro: 'Hier siehst du die Sonnenbuchstaben: Aus al-nās wird an-nās.'},
  {id: 's1', name: 'Al-Fātiḥa lesen', sura: 1, intro: 'Die Sure, die du in jedem Gebet liest, jetzt in ihrer eigenen Schrift.'},
  {id: 'frei', name: 'Unbekannte Wörter', free: true, intro: 'Der beste Test: zwölf zufällige Wörter aus dem Quran, jedes Mal andere. Wer sie liest, kann wirklich lesen.'},
];

// 3. WÖRTER aus dem Quran, nach Lektionen: arabisch | Umschrift | Sure:Vers:Wort (von dort kommt auch der Ton)
//    Jedes Wort liest sich genau so, wie es geschrieben ist, und braucht nur, was bis zu seiner Lektion dran war.
//    Den Text prüft ein Test gegen texte/. Den Ton haben wir am 28.12.2026 in der Lehr-Aufnahme von al-Ḥuṣarī nachgemessen.
export const words = {
  b4: [
    'تَجِدُ|tajidu|7:17:13', 'تَذَرُ|tadharu|51:42:2', 'خَبُثَ|khabutha|7:58:8',
  ],
  b5: [
    'صَبَرَ|ṣabara|46:35:3', 'حَضَرَ|ḥaḍara|2:133:5', 'ضَرَبَ|ḍaraba|43:17:5', 'خَسِرَ|khasira|4:119:19', 'ضُرِبَ|ḍuriba|22:73:3', 'شَجَرَ|schajara|4:65:8',
  ],
  b6: [
    'بَعَثَ|baʿatha|62:2:3', 'عَبَسَ|ʿabasa|80:1:1', 'تَبِعَ|tabiʿa|3:73:5', 'رَجَعَ|rajaʿa|7:150:2', 'عَرَضَ|ʿaraḍa|7:169:8', 'عَدَدَ|ʿadada|23:112:6',
    'عَشَرَ|ʿaschara|5:12:10',
  ],
  b7: [
    'جَعَلَ|jaʿala|33:4:10', 'خَلَقَ|khalaqa|87:2:2', 'كَفَرَ|kafara|31:12:14', 'كُتِبَ|kutiba|22:4:1', 'بَلَغَ|balagha|28:14:2', 'لَكَ|laka|94:1:3',
    'تَرَكَ|taraka|4:11:29', 'فَعَلَ|faʿala|105:1:4', 'قَتَلَ|qatala|4:92:10', 'كَتَبَ|kataba|6:12:9', 'دَخَلَ|dakhala|71:28:6', 'سَبَقَ|sabaqa|23:27:22',
  ],
  b8: [
    'عَمِلَ|ʿamila|45:15:2', 'عَلِمَ|ʿalima|45:9:2', 'مَعَ|maʿa|17:3:4', 'مَعَكَ|maʿaka|33:50:27', 'نَزَلَ|nazala|57:16:11', 'شَهِدَ|schahida|43:86:10',
    'ظَلَمَ|ẓalama|65:1:32', 'ذَهَبَ|dhahaba|75:33:2', 'ظَهَرَ|ẓahara|7:33:7', 'رَحِمَ|raḥima|12:53:10', 'نُفِخَ|nufikha|69:13:2', 'مَثَلُ|mathalu|24:35:5',
  ],
  b9: [
    'هُوَ|huwa|53:4:2', 'وَهُوَ|wa huwa|67:1:5', 'فَهُوَ|fa-huwa|9:3:18', 'أَمَرَ|amara|96:12:2', 'وَجَدَ|wajada|28:23:5', 'أَخَذَ|akhadha|57:8:11',
    'وَعَمِلَ|wa ʿamila|34:37:12', 'يَدَكَ|yadaka|27:12:2', 'وَسِعَ|wasiʿa|20:98:9', 'أَذِنَ|adhina|78:38:10', 'وَعَدَ|waʿada|7:44:16', 'وَخَلَقَ|wa khalaqa|25:2:15',
  ],
  b10: [
    'ثُمَّ|thumma|11:1:5', 'مِنْ|min|17:1:16', 'إِنَّ|inna|22:1:5', 'قُلْ|qul|113:1:1', 'لَهُمْ|lahum|10:2:16', 'هُمْ|hum|23:2:2', 'لَكُمْ|lakum|71:2:4',
    'عَلَيْهِمْ|ʿalaihim|62:2:9', 'قَدْ|qad|23:1:1', 'كُلِّ|kulli|35:1:22', 'رَبِّكَ|rabbika|68:2:4', 'أَلَمْ|alam|94:1:1', 'مَنْ|man|92:5:2', 'يَوْمَ|yauma|101:4:1',
    'بَعْدِ|baʿdi|30:3:6', 'كَيْفَ|kaifa|105:1:3', 'نَحْنُ|naḥnu|12:3:1', 'بَيْنَ|baina|49:1:6', 'رَبِّ|rabbi|19:4:2', 'غَيْرِ|ghairi|27:12:8',
  ],
  b11: [
    'مَا|mā|35:1:17', 'لَا|lā|49:1:4', 'قَالَ|qāla|71:2:1', 'كَانَ|kāna|33:1:11', 'ذَٰلِكَ|dhālika|65:1:40', 'فِيهَا|fīhā|84:4:3', 'إِذَا|idhā|56:1:1',
    'إِنَّا|innā|72:1:10', 'هَٰذَا|hādhā|50:2:9', 'إِلَّا|illā|5:1:10', 'يَقُولُونَ|yaqūlūna|79:10:1', 'ءَامَنَ|āmana|9:18:6', 'قِيلَ|qīla|63:5:2',
    'يَقُولُ|yaqūlu|90:6:1', 'لَنَا|lanā|92:13:2', 'رَبَّنَا|rabbanā|40:7:14', 'جَآءَ|jāʾa|71:4:13', 'شَآءَ|schāʾa|80:12:2', 'إِبْرَٰهِيمَ|ibrāhīma|12:6:20',
    'فِيهِ|fīhi|32:2:5',
  ],
  b12: [
    'عَلَىٰ|ʿalā|35:1:21', 'إِلَىٰ|ilā|71:1:4', 'حَتَّىٰ|ḥattā|98:1:10', 'عَذَابٌ|ʿadhābun|71:1:13', 'مُوسَىٰ|mūsā|28:3:5', 'صَٰلِحًا|ṣāliḥan|45:15:3',
    'عَلِيمٌ|ʿalīmun|12:6:24', 'خَيْرٌ|khairun|25:15:3', 'سَلَٰمٌ|salāmun|97:5:1', 'نَارًا|nāran|111:3:2', 'كِتَٰبٌ|kitābun|11:1:2', 'رَسُولٌ|rasūlun|44:17:7',
    'أُمَّةٍ|ummatin|15:5:4', 'قَرْيَةٍ|qaryatin|15:4:4', 'جَنَّٰتٍ|jannātin|48:5:4', 'أَجْرٌ|ajrun|95:6:7', 'يَوْمًا|yauman|76:7:4', 'نَفْسٍ|nafsin|32:13:5',
  ],
  b13: [
    'ٱلْحَمْدُ|al-ḥamdu|35:1:1', 'ٱلرَّحْمَٰنِ|ar-raḥmāni|1:3:1', 'ٱللَّهُ|allāhu|112:2:1', 'ٱلَّذِينَ|alladhīna|47:1:1', 'ٱلَّذِى|alladhī|87:2:1',
    'ٱلْحَقُّ|al-ḥaqqu|3:60:1', 'ٱلْيَوْمَ|al-yauma|5:5:1', 'ٱلشَّمْسُ|asch-schamsu|55:5:1', 'ٱلنَّجْمُ|an-najmu|86:3:1', 'ٱلرِّجَالُ|ar-rijālu|4:34:1',
    'ٱلْمَالُ|al-mālu|18:46:1', 'ٱلصَّٰبِرِينَ|aṣ-ṣābirīna|3:17:1', 'ٱقْرَأْ|iqraʾ|96:1:1', 'ٱصْبِرْ|iṣbir|38:17:1', 'ٱذْهَبْ|idhhab|79:17:1',
    'ٱلشَّيْطَٰنُ|asch-schaiṭānu|2:268:1', 'ٱلسَّمَآءُ|as-samāʾu|73:18:1', 'ٱلْمُلْكُ|al-mulku|25:26:1', 'ٱهْدِنَا|ihdinā|1:6:1', 'ٱلنَّارُ|an-nāru|40:46:1',
  ],
  s112: [
    'قُلْ|qul|112:1:1', 'لَمْ|lam|112:3:1', 'يَلِدْ|yalid|112:3:2', 'وَلَمْ|wa lam|112:3:3', 'كُفُوًا|kufuwan|112:4:4',
  ],
  s108: [
    'إِنَّ|inna|108:3:1', 'فَصَلِّ|fa-ṣalli|108:2:1', 'لِرَبِّكَ|li-rabbika|108:2:2', 'شَانِئَكَ|schāniʾaka|108:3:2',
  ],
  s113: [
    'أَعُوذُ|aʿūdhu|113:1:2', 'شَرِّ|scharri|113:2:2', 'مَا|mā|113:2:3', 'غَاسِقٍ|ghāsiqin|113:3:3', 'إِذَا|idhā|113:3:4', 'حَاسِدٍ|ḥāsidin|113:5:3',
  ],
  s114: [
    'قُلْ|qul|114:1:1', 'أَعُوذُ|aʿūdhu|114:1:2', 'يُوَسْوِسُ|yuwaswisu|114:5:2',
  ],
  s1: [
    'مَٰلِكِ|māliki|1:4:1', 'إِيَّاكَ|iyyāka|1:5:1', 'نَعْبُدُ|naʿbudu|1:5:2', 'أَنْعَمْتَ|anʿamta|1:7:3', 'عَلَيْهِمْ|ʿalaihim|1:7:4',
  ],
  frei: [
    'ثَمَنًا|thamanan|9:9:4', 'مِثْلَ|mithla|40:31:1', 'أَكْثَرَ|akthara|17:6:10', 'حَيْثُ|ḥaithu|59:2:26', 'أَخَافُ|akhāfu|11:3:21', 'خَوْفٌ|khaufun|7:35:14',
    'أَعُوذُ|aʿūdhu|113:1:2', 'إِذْ|idh|19:3:1', 'عَزِيزٌ|ʿazīzun|3:4:16', 'جَزَآءُ|jazāʾu|41:28:2', 'زُيِّنَ|zuyyina|35:8:2', 'زَوْجَهَا|zaujahā|7:189:9',
    'يَشَآءُ|yaschāʾu|16:2:8', 'أَشَدُّ|aschaddu|73:6:5', 'شَهِيدًا|schahīdan|28:75:5', 'صِدْقٍ|ṣidqin|10:2:18', 'نِصْفُ|niṣfu|4:12:2', 'أَصَابَ|aṣāba|64:11:2',
    'نَقُصُّ|naquṣṣu|12:3:2', 'ضَلَّ|ḍalla|60:1:46', 'فَضْلٍ|faḍlin|11:3:16', 'بَعْضٍ|baʿḍin|13:4:19', 'أَعْرَضَ|aʿraḍa|32:22:8', 'طَعَامٌ|ṭaʿāmun|88:6:3',
    'حَبِطَتْ|ḥabiṭat|7:147:6', 'سُلْطَٰنٍ|sulṭānin|34:21:6', 'أَحَاطَ|aḥāṭa|65:12:22', 'أَقْسَطُ|aqsaṭu|33:5:4', 'ظَنَّ|ẓanna|84:14:2', 'أَظْلَمُ|aẓlamu|61:7:2',
    'حَفِيظٌ|ḥafīẓun|12:55:7', 'غَفُورٌ|ghafūrun|42:23:28', 'أَغْنَىٰ|aghnā|111:2:2', 'يَبْلُغَ|yablugha|48:25:11', 'يَغْفِرُ|yaghfiru|48:14:5',
    'طَيِّبَةً|ṭayyibatan|14:24:8', 'تُطِعْ|tuṭiʿ|68:10:2', 'حَقًّا|ḥaqqan|30:47:15', 'وَلَا|wa lā|33:1:5', 'وَمَا|wa mā|59:1:6', 'بِمَا|bi-mā|60:1:14',
    'فَلَا|fa-lā|16:1:4', 'عَلَيْهِ|ʿalaihi|73:4:3', 'وَلَقَدْ|wa laqad|29:3:1', 'وَهُمْ|wa hum|21:1:4', 'عَلَيْكُمْ|ʿalaikum|5:1:13', 'وَلَوْ|wa lau|47:4:22',
    'كَذَٰلِكَ|kadhālika|42:3:1', 'فَلَمَّا|fa-lammā|66:3:19', 'إِلَيْهِ|ilaihi|70:4:4', 'كُنَّا|kunnā|44:3:7', 'إِنَّمَا|innamā|51:5:1', 'فَمَا|fa-mā|95:7:1',
    'مِنْهُمْ|minhum|62:3:2', 'إِنَّهُمْ|innahum|63:2:8', 'أَعْلَمُ|aʿlamu|68:7:4', 'رَبَّكَ|rabbaka|68:7:2', 'يَعْلَمُ|yaʿlamu|34:2:1', 'إِلَيْكَ|ilaika|13:1:7',
    'مِمَّا|mimmā|39:4:8', 'بَعْدَ|baʿda|65:1:39', 'لَعَلَّكُمْ|laʿallakum|21:13:9', 'فَقَدْ|fa-qad|65:1:31', 'مِنْهَا|minhā|34:2:8', 'إِنَّكَ|innaka|63:1:6',
    'رَبِّهِمْ|rabbihim|8:2:16', 'وَلَمْ|wa lam|18:1:8', 'وَمَنْ|wa man|74:11:2', 'بِهَا|bihā|76:6:3', 'جَهَنَّمَ|jahannama|52:13:5', 'أَفَلَا|afalā|32:4:23',
    'عَمَّا|ʿammā|16:1:8', 'قَبْلُ|qablu|62:2:18', 'أَلَّا|allā|26:3:4', 'عَنْهُمْ|ʿanhum|47:2:15', 'وَقَالَ|wa qāla|14:8:1', 'يُؤْمِنُونَ|yuʾminūna|2:3:2',
    'فِرْعَوْنَ|firʿauna|79:17:3', 'كَمَا|kamā|72:7:3', 'لِلَّذِينَ|lil-ladhīna|46:11:4', 'وَقَدْ|wa qad|60:1:12', 'أَرْسَلْنَا|arsalnā|71:1:2',
    'خَٰلِدِينَ|khālidīna|98:6:11', 'وَلَهُمْ|wa lahum|64:5:11', 'رَبُّكَ|rabbuka|105:1:5', 'لَيْسَ|laisa|56:2:1', 'وَكَانَ|wa kāna|48:5:14',
    'عَلَيْنَا|ʿalainā|92:12:2', 'وَكَذَٰلِكَ|wa kadhālika|40:6:1', 'إِلَٰهَ|ilāha|3:2:3', 'عَلَيْكَ|ʿalaika|48:2:12', 'وَيَوْمَ|wa yauma|30:12:1',
    'هَٰٓؤُلَآءِ|hāʾulāʾi|38:15:3', 'مِنْهُ|minhu|73:3:4', 'لَقَدْ|laqad|95:4:1', 'لَعَلَّهُمْ|laʿallahum|32:3:17', 'فَهُمْ|fa-hum|41:4:5', 'بِكُلِّ|bi-kulli|57:3:7',
    'أَنَّهُمْ|annahum|49:5:2', 'أَوَلَمْ|awalam|26:7:1', 'تَعْمَلُونَ|taʿmalūna|33:2:11', 'بِغَيْرِ|bi-ghairi|13:2:5', 'وَلَٰكِنَّ|wa lākinna|22:2:19',
    'ءَالَآءِ|ālāʾi|55:13:2', 'أَلَا|alā|39:3:1', 'رَبِّكُمَا|rabbikumā|55:13:3', 'ءَامَنَّا|āmannā|29:2:7', 'عَذَابًا|ʿadhāban|33:8:7', 'عَنْهُ|ʿanhu|111:2:3',
    'وَلَمَّا|wa lammā|28:14:1', 'لَهَا|lahā|26:4:10', 'غَيْرَ|ghaira|5:1:14', 'عَلَيْهَا|ʿalaihā|86:4:5', 'وَجَعَلْنَا|wa jaʿalnā|78:9:1', 'وَمِنْ|wa min|36:9:6',
    'وَيَقُولُونَ|wa yaqūlūna|37:36:1', 'إِلَيْهِمْ|ilaihim|9:4:15', 'فَسَوْفَ|fa-saufa|15:3:6', 'ذَٰلِكُمْ|dhālikum|33:4:20', 'بَيْنَهُمْ|bainahum|39:3:20',
    'لَمَّا|lammā|6:5:4', 'إِنَّكُمْ|innakum|51:8:1', 'إِسْرَٰٓءِيلَ|isrāʾīla|17:2:7', 'قَبْلِ|qabli|71:1:10', 'وَجَعَلَ|wa jaʿala|28:4:6', 'يَٰقَوْمِ|yā qaumi|71:2:2',
    'كَانَتْ|kānat|60:4:2', 'تِلْكَ|tilka|27:1:2', 'يَدْعُونَ|yadʿūna|16:20:2', 'قَبْلِكَ|qablika|2:4:9', 'فَقَالَ|fa-qāla|91:13:1', 'قَالَتْ|qālat|19:18:1',
    'قَوْمًا|qauman|21:11:9', 'جَعَلْنَا|jaʿalnā|36:8:2', 'فَهَلْ|fa-hal|69:8:1', 'أَيْدِيهِمْ|aidīhim|36:9:4', 'بِكُمْ|bikum|60:4:22', 'يَوْمٍ|yaumin|70:4:6',
    'بِهِمْ|bihim|100:11:3', 'مَآءً|māʾan|31:10:21', 'وَكَفَىٰ|wa kafā|33:3:4', 'قُلُوبِهِمْ|qulūbihim|63:3:8', 'بَعْضُهُمْ|baʿḍuhum|33:6:10',
    'مَرْيَمَ|maryama|61:6:5', 'يَوْمَئِذٍ|yaumaʾidhin|88:2:2', 'جَمِيعًا|jamīʿan|70:14:4', 'عَنْهَا|ʿanhā|6:4:10', 'يُؤْمِنُ|yuʾminu|65:2:21', 'قَبْلَ|qabla|51:16:7',
    'رَبُّكُمْ|rabbukum|10:3:26', 'ءَاتَيْنَا|ātainā|31:12:2', 'فِيمَا|fīmā|45:17:21', 'ءَايَٰتِنَا|āyātinā|45:9:4', 'يَكُونُ|yakūnu|19:8:4',
    'وَلَوْلَا|wa laulā|24:10:1',
  ],
};
