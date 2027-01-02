// NAMEN DER JUZ: Ein Juz heißt nach seinen ersten Wörtern. Der erste Eintrag gehört zu Juz 1.
// ar = genau diese Wörter aus dem Quran, place = Sure und Vers. Ein Test vergleicht beides mit dem Text.
// known = diesen Namen benutzt fast jeder. Die übrigen Juz nennt man meistens nach ihrer Nummer.
// also = In manchen Druckausgaben beginnt der Juz ein paar Verse früher oder später und heißt dann so.
// Juz 1 heißt nach dem Anfang von Al-Baqara, weil Al-Fātiḥa als Eröffnung davorsteht.
export const juzNames = [
  {name: 'Alif Lām Mīm', ar: 'الٓمٓ', place: [2, 1]},
  {name: 'Sa-yaqūlu', ar: 'سَيَقُولُ', place: [2, 142]},
  {name: 'Tilkar-rusul', ar: 'تِلْكَ ٱلرُّسُلُ', place: [2, 253]},
  {name: 'Kulluṭ-ṭaʿām', ar: 'كُلُّ ٱلطَّعَامِ', place: [3, 93], also: {name: 'Lan tanālū', ar: 'لَن تَنَالُوا۟', place: [3, 92]}},
  {name: 'Wal-muḥṣanāt', ar: 'وَٱلْمُحْصَنَٰتُ', place: [4, 24]},
  {name: 'Lā yuḥibbullāh', ar: 'لَّا يُحِبُّ ٱللَّهُ', place: [4, 148]},
  {name: 'La-tajidanna', ar: 'لَتَجِدَنَّ', place: [5, 82], also: {name: 'Wa idhā samiʿū', ar: 'وَإِذَا سَمِعُوا۟', place: [5, 83]}},
  {name: 'Wa lau annanā', ar: 'وَلَوْ أَنَّنَا', place: [6, 111]},
  {name: 'Qālal-malaʾ', ar: 'قَالَ ٱلْمَلَأُ', place: [7, 88]},
  {name: 'Waʿlamū', ar: 'وَٱعْلَمُوٓا۟', place: [8, 41]},
  {name: 'Innamas-sabīl', ar: 'إِنَّمَا ٱلسَّبِيلُ', place: [9, 93], also: {name: 'Yaʿtadhirūn', ar: 'يَعْتَذِرُونَ', place: [9, 94]}},
  {name: 'Wa mā min dābbah', ar: 'وَمَا مِن دَآبَّةٍ', place: [11, 6]},
  {name: 'Wa mā ubarriʾu', ar: 'وَمَآ أُبَرِّئُ', place: [12, 53]},
  {name: 'Alif Lām Rā', ar: 'الٓر', place: [15, 1], also: {name: 'Rubamā', ar: 'رُّبَمَا', place: [15, 2]}},
  {name: 'Subḥānal-ladhī', ar: 'سُبْحَٰنَ ٱلَّذِىٓ', place: [17, 1]},
  {name: 'Qāla alam', ar: 'قَالَ أَلَمْ', place: [18, 75]},
  {name: 'Iqtaraba', ar: 'ٱقْتَرَبَ', place: [21, 1]},
  {name: 'Qad aflaḥa', ar: 'قَدْ أَفْلَحَ', place: [23, 1]},
  {name: 'Wa qālal-ladhīna', ar: 'وَقَالَ ٱلَّذِينَ', place: [25, 21]},
  {name: 'Fa-mā kāna jawāb', ar: 'فَمَا كَانَ جَوَابَ', place: [27, 56], also: {name: 'Amman khalaqa', ar: 'أَمَّنْ خَلَقَ', place: [27, 60]}},
  {name: 'Wa lā tujādilū', ar: 'وَلَا تُجَٰدِلُوٓا۟', place: [29, 46], also: {name: 'Utlu mā ūḥiya', ar: 'ٱتْلُ مَآ أُوحِىَ', place: [29, 45]}},
  {name: 'Wa may yaqnut', ar: 'وَمَن يَقْنُتْ', place: [33, 31]},
  {name: 'Wa mā anzalnā', ar: 'وَمَآ أَنزَلْنَا', place: [36, 28], also: {name: 'Wa mā liya', ar: 'وَمَا لِىَ', place: [36, 22]}},
  {name: 'Fa-man aẓlamu', ar: 'فَمَنْ أَظْلَمُ', place: [39, 32]},
  {name: 'Ilaihi yuraddu', ar: 'إِلَيْهِ يُرَدُّ', place: [41, 47]},
  {name: 'Ḥā Mīm', ar: 'حمٓ', place: [46, 1]},
  {name: 'Qāla fa-mā khaṭbukum', ar: 'قَالَ فَمَا خَطْبُكُمْ', place: [51, 31]},
  {name: 'Qad samiʿa', ar: 'قَدْ سَمِعَ', place: [58, 1], known: true, tr: 'Kad semi’a'},
  {name: 'Tabāraka', ar: 'تَبَٰرَكَ', place: [67, 1], known: true, tr: 'Tebâreke'},
  {name: 'ʿAmma', ar: 'عَمَّ', place: [78, 1], known: true, tr: 'Amme'},
];

// RANGLISTE: von leicht bis schwer auswendig zu lernen. Eigene Einschätzung, keine Regel aus einer islamischen Quelle.
// Gezählt am Qurantext: Wörter, Wörter pro Vers und wie viele Verse vier Wörter in Folge mit einem anderen Vers teilen.
// Juz 30 hat 4 Wörter pro Vers und 7 % solche Verse, Juz 2 hat 23 und 80 %. Abgewogen wurde auch, ob eine Geschichte oder der Reim hilft.
export const juzLevels = [
  {name: 'Sehr leicht', why: 'Sehr kurze Verse mit starkem Reim.', list: [30, 29, 27]},
  {name: 'Leicht', why: 'Eher kurze Verse und viele Geschichten.', list: [23, 19, 16, 17, 14, 15]},
  {name: 'Mittel', why: 'Mittlere Verslänge. Bei 12 und 13 hilft die Geschichte von Yūsuf.', list: [26, 18, 25, 20, 12, 13, 24, 21, 22]},
  {name: 'Schwer', why: 'Lange Verse und viele ähnliche Stellen.', list: [28, 1, 9, 10, 4, 8, 11]},
  {name: 'Sehr schwer', why: 'Sehr lange Verse, viele Regeln und fast gleiche Formulierungen.', list: [5, 7, 6, 3, 2]},
];
export const juzRanking = juzLevels.flatMap(level => level.list);
export const levelOfJuz = juz => juzLevels.findIndex(level => level.list.includes(juz));
