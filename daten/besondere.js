// DATEN: Verse und Suren, über die Hadithe etwas Besonderes berichten. In der Reihenfolge, in der du sie am besten lernst.
//
// units   = was dazugehört: eine ganze Sure (Nummer) oder [Sure, von, bis]. long = zu lang für den Kurs.
// reports = was berichtet wird. Der arabische Wortlaut und wörtliche Übersetzungen sind Wort für Wort mit genau dieser Stelle der Sammlung verglichen (29.12.2026).
//   own   = in diesen Sprachen steht der Inhalt in eigenen Worten da, nicht als Zitat. Die App schreibt das dazu.
//   link  = eine Zahl ist die Nummer bei HadeethEnc.com, sonst die Stelle bei sunnah.com.
//   grade = Stufe der Überlieferung: ṣaḥīḥ (authentisch) oder ḥasan (gut). Sind sich die Prüfer nicht einig, steht hier die niedrigere.
// related = Der Hadith passt zum Inhalt der Verse, berichtet aber keine besondere Wirkung.
// WICHTIG: Nur ṣaḥīḥ und ḥasan aufnehmen und den Wortlaut nicht verändern. Schwache Hadithe gehören nicht hierher, auch wenn sie bekannt sind.
const twoLights = {when: 'Zwei Lichter', source: 'Muslim 806', grade: 'ṣaḥīḥ', link: 'muslim:806', own: 'de',
  ar: 'أَبْشِرْ بِنُورَيْنِ أُوتِيتَهُمَا لَمْ يُؤْتَهُمَا نَبِيٌّ قَبْلَكَ: فَاتِحَةُ الْكِتَابِ، وَخَوَاتِيمُ سُورَةِ الْبَقَرَةِ، لَنْ تَقْرَأَ بِحَرْفٍ مِنْهُمَا إِلَّا أُعْطِيتَهُ',
  de: 'Ein Engel brachte dem Propheten ﷺ die gute Nachricht von zwei Lichtern, die kein Prophet vor ihm bekommen hatte: Al-Fātiḥa und die letzten Verse von Al-Baqara. Was du daraus liest, wird dir gegeben.',
  tr: 'Senden önce hiçbir peygambere verilmeyen, yalnızca sana lütfedilen şu iki nur ile seni müjdeliyorum. Bunlar; Fâtihatü\'l-Kitâb (Fâtiha Sûresi) ve Bakara Sûresi’nin son ayetleridir (Âmene’r-Rasûlü). Bunlardan okuduğun her bir harfe karşılık sana (dilediğin) mutlaka verilecektir.'};
export const treasures = [
  {id: 'fatiha', name: 'Al-Fātiḥa', effect: 'Die gewaltigste Sure, auch über Kranken gelesen', units: [1],
    note: 'Die Rezitation ersetzt keinen Arzt.',
    reports: [
      {when: 'Die gewaltigste Sure', source: 'al-Bukhārī 5006', grade: 'ṣaḥīḥ', link: 'bukhari:5006', own: 'de',
        ar: 'الحَمْدُ للهِ رَبِّ العَالَمِينَ، هِيَ السَّبْعُ المَثَانِي وَالقُرْآنُ العَظِيمُ الَّذِي أُوتِيتُهُ',
        de: 'Der Prophet ﷺ versprach einem Gefährten, ihn die gewaltigste Sure im Quran zu lehren. Es war Al-Fātiḥa.',
        tr: 'O sure Elhamdulillahi Rabbi\'l-Alemin\'dir ki, (namazlarda tekrar tekrar okunan) yedi ayet (es-Seb\'u\'l-Mesanî) ve bana verilen yüce Kur\'an\'dır.'},
      {when: 'Heilung nach einem Stich', source: 'al-Bukhārī 2276', grade: 'ṣaḥīḥ', link: 'bukhari:2276', own: 'de tr',
        ar: 'فَانْطَلَقَ يَتْفِلُ عَلَيْهِ وَيَقْرَأُ {الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ} فَكَأَنَّمَا نُشِطَ مِنْ عِقَالٍ، فَانْطَلَقَ يَمْشِي وَمَا بِهِ قَلَبَةٌ',
        de: 'Auf einer Reise der Gefährten war ein Stammesführer von einem Tier gestochen worden, und nichts half. Einer von ihnen las Al-Fātiḥa über ihm, da stand er auf, als hätte er nie Schmerzen gehabt. Der Prophet ﷺ bestätigte: Sie ist eine Ruqya, eine Heilung durch Rezitation.',
        tr: 'Sahâbîler bir yolculukta, bir hayvanın soktuğu ve hiçbir şeyin fayda etmediği bir kabile reisine rastladılar. İçlerinden biri ona Fâtiha okudu, o da hiç acı çekmemiş gibi ayağa kalktı. Peygamber ﷺ Fâtiha’nın bir rukye (okuyarak tedavi) olduğunu onayladı.'},
      twoLights,
    ]},
  {id: 'quls', name: 'Die drei Quls', effect: 'Schutz am Morgen, am Abend und vor dem Schlafen', units: [112, 113, 114],
    reports: [
      {when: 'Morgens und abends, je dreimal', source: 'at-Tirmidhī 3575', grade: 'ḥasan', link: 6082,
        ar: '{قُلْ هُوَ اللهُ أَحَدٌ} وَالْمُعَوِّذَتَيْنِ حِينَ تُمْسِي وَتُصْبِحُ ثَلَاثَ مَرَّاتٍ، تَكْفِيكَ مِنْ كُلِّ شَيْءٍ',
        de: 'Sag: "Qul Huwa Allahu Ahad" (Surah Al-Ikhlas) und die beiden Schutzsuren (Al-Falaq und An-Nas), wenn du den Abend und den Morgen erreichst dreimal, dann werden sie dich vor allem beschützen.',
        tr: 'Akşama ve sabaha eriştiğin zaman {Kul huvallahu ehad} (ihlas suresi) ile Muavvizeteyn (Felak ve Nâs surelerini) üç defa oku! Her türlü şerre karşı sana yeter'},
      {when: 'Vor dem Schlafen', source: 'al-Bukhārī 5017', grade: 'ṣaḥīḥ', link: 'bukhari:5017', own: 'de',
        ar: 'كَانَ إِذَا أَوَى إِلَى فِرَاشِهِ كُلَّ لَيْلَةٍ جَمَعَ كَفَّيْهِ، ثُمَّ نَفَثَ فِيهِمَا فَقَرَأَ فِيهِمَا: {قُلْ هُوَ اللهُ أَحَدٌ}، وَ{قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ}، وَ{قُلْ أَعُوذُ بِرَبِّ النَّاسِ}، ثُمَّ يَمْسَحُ بِهِمَا مَا اسْتَطَاعَ مِنْ جَسَدِهِ',
        de: 'Jeden Abend im Bett legte der Prophet ﷺ die Hände zusammen, blies hinein und las die drei Suren. Dann strich er damit über Kopf, Gesicht und Körper, so weit er kam. Das machte er dreimal.',
        tr: 'Rasûlullah -sallallahu aleyhi ve sellem- her gece yatağına yatacağı zaman, avuçlarını birleştirir üfler, sonra ellerine "Kul huvallâhu ahad", "Kul eûzü bi-rabbi’l-felak" ve "Kul eûzü bi-rabbi’n-nâs" surelerini okurdu sonra da ellerini vücudunda ulaşabildiği yerlere sürerdi. Başından ve yüzünden başlar, vücudunun ön kısmında ulaşabildiği yere kadar ellerini sürerdi. Bunu üç kez tekrarlardı.'},
      {when: 'Ein Drittel des Quran', source: 'al-Bukhārī 5013', grade: 'ṣaḥīḥ', link: 'bukhari:5013', own: 'de',
        ar: 'وَالَّذِي نَفْسِي بِيَدِهِ إِنَّهَا لَتَعْدِلُ ثُلُثَ القُرْآنِ',
        de: 'Der Prophet ﷺ schwor, dass Al-Ikhlāṣ einem Drittel des Quran gleichkommt.',
        tr: 'Nefsim elinde olan Allah\'a yemin ederim ki, bu sûre sevap bakımından Kur\'ân\'ın üçte birine denktir.'},
    ]},
  {id: 'kafirun', name: 'Al-Kāfirūn', effect: 'Das letzte Wort vor dem Schlafen', units: [109],
    reports: [
      {when: 'Vor dem Schlafen', source: 'Abū Dāwūd 5055', grade: 'ḥasan', link: 'abudawud:5055', own: 'de tr',
        ar: 'اقْرَأْ { قُلْ يَا أَيُّهَا الْكَافِرُونَ } ثُمَّ نَمْ عَلَى خَاتِمَتِهَا فَإِنَّهَا بَرَاءَةٌ مِنَ الشِّرْكِ',
        de: 'Der Prophet ﷺ riet einem Gefährten, diese Sure zu lesen und danach einzuschlafen. Denn sie sagt sich vom Schirk los, also davon, Allah etwas beizugesellen.',
        tr: 'Peygamber ﷺ bir sahâbîye bu sureyi okuyup ardından uyumasını tavsiye etti. Çünkü bu sure şirkten uzak olmayı ilan eder.'},
    ]},
  {id: 'kursi', name: 'Āyat al-Kursī', effect: 'Der gewaltigste Vers, Schutz in der Nacht', units: [[2, 255, 255]],
    reports: [
      {when: 'Nach jedem Pflichtgebet', source: 'an-Nasāʾī, as-Sunan al-Kubrā 9848', grade: 'ḥasan', link: 10950, // HadeethEnc: ṣaḥīḥ, Ibn Ḥajar (Natāʾij al-Afkār): ḥasan
        ar: 'مَنْ قَرَأَ آيَةَ الْكُرْسِيِّ فِي دُبُرِ كُلِّ صَلَاةٍ مَكْتُوبَةٍ لَمْ يَمْنَعْهُ مِنْ دُخُولِ الْجَنَّةِ إِلَّا أَنْ يَمُوتَ',
        de: 'Wer den Thronvers (Ayat Al-Kursi) nach jedem vorgeschriebenen Gebet liest, den wird nichts am Eintritt in das Paradies hindern, außer, dass er stirbt.',
        tr: 'Her kim farz namazların akabinde “Ayete’l-Kürsî”yi okursa cennete girmesine tek engel ölüm olur.'},
      {when: 'Vor dem Schlafen', source: 'al-Bukhārī 5010', grade: 'ṣaḥīḥ', link: 'bukhari:5010', own: 'de tr',
        ar: 'إِذَا أَوَيْتَ إِلَى فِرَاشِكَ فَاقْرَأْ آيَةَ الْكُرْسِيِّ لَنْ يَزَالَ مَعَكَ مِنَ اللَّهِ حَافِظٌ وَلاَ يَقْرَبُكَ شَيْطَانٌ حَتَّى تُصْبِحَ',
        de: 'Wer ihn vor dem Schlafen liest, über den wacht bis zum Morgen ein Beschützer von Allah, und kein Schaytan kommt ihm nahe. Das erfuhr Abū Huraira (möge Allah mit ihm zufrieden sein), und der Prophet ﷺ bestätigte es.',
        tr: 'Kim uyumadan önce onu okursa, sabaha kadar Allah’tan bir koruyucu onu korur ve ona şeytan yaklaşamaz. Bunu Ebû Hureyre (r.a.) duydu, Peygamber ﷺ de doğruladı.'},
      {when: 'Der gewaltigste Vers', source: 'Muslim 810', grade: 'ṣaḥīḥ', link: 'muslim:810', own: 'de tr',
        ar: 'وَاللهِ لِيَهْنِكَ الْعِلْمُ، أَبَا الْمُنْذِرِ',
        de: 'Der Prophet ﷺ fragte Ubayy ibn Kaʿb (möge Allah mit ihm zufrieden sein) nach dem gewaltigsten Vers im Buch Allahs. Ubayy nannte diesen, und der Prophet ﷺ beglückwünschte ihn zu seinem Wissen.',
        tr: 'Peygamber ﷺ, Übey b. Kâ‘b’a (r.a.) Allah’ın kitabındaki en büyük ayeti sordu. Übey bu ayeti söyledi, Peygamber ﷺ de onu ilminden dolayı tebrik etti.'},
    ]},
  {id: 'baqara-ende', name: 'Ende von Al-Baqara', effect: 'Zwei Verse, die für die Nacht genügen', units: [[2, 285, 286]],
    reports: [
      {when: 'In der Nacht', source: 'al-Bukhārī 5009', grade: 'ṣaḥīḥ', link: 6274,
        ar: 'مَنْ قَرَأَ بِالْآيَتَيْنِ مِنْ آخِرِ سُورَةِ الْبَقَرَةِ فِي لَيْلَةٍ كَفَتَاهُ',
        de: 'Wer in einer Nacht die beiden Verse vom Ende der Surah Al-Baqarah liest, dem sind sie genug.',
        tr: 'Her kim Bakara Suresi\'nin son iki ayetini geceleyin okursa ona yeter.'},
      twoLights,
    ]},
  {id: 'yunus', name: 'Bittgebet von Yūnus', effect: 'In der Not, im Bauch des Fisches gesprochen', units: [[21, 87, 88]],
    note: 'Das Bittgebet selbst ist der Schluss von Vers 87.',
    reports: [
      {when: 'Wenn du Allah um etwas bittest', source: 'at-Tirmidhī 3505', grade: 'ṣaḥīḥ', link: 'tirmidhi:3505', own: 'de tr',
        ar: 'دَعْوَةُ ذِي النُّونِ إِذْ دَعَا وَهُوَ فِي بَطْنِ الْحُوتِ لاَ إِلَهَ إِلاَّ أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ . فَإِنَّهُ لَمْ يَدْعُ بِهَا رَجُلٌ مُسْلِمٌ فِي شَيْءٍ قَطُّ إِلاَّ اسْتَجَابَ اللَّهُ لَهُ',
        de: 'Mit diesen Worten rief Yūnus (Friede sei auf ihm) Allah im Bauch des Fisches an. Der Prophet ﷺ sagte: Kein Muslim bittet damit um etwas, ohne dass Allah ihn erhört.',
        tr: 'Yûnus (a.s.), balığın karnında Allah’a bu sözlerle yalvardı. Peygamber ﷺ, bu sözlerle dua eden her Müslümanın duasını Allah’ın kabul edeceğini söyledi.'},
    ]},
  {id: 'hasbunallah', name: 'Ḥasbunallāh', effect: 'Ibrāhīms Worte im Feuer', units: [[3, 173, 174]],
    note: 'Die Worte stehen am Ende von Vers 173: „Unsere Genüge ist Allah, und wie trefflich ist der Sachwalter!“',
    reports: [
      {when: 'Wenn du dich bedroht fühlst', source: 'al-Bukhārī 4563', grade: 'ṣaḥīḥ', link: 'bukhari:4563', own: 'de tr',
        ar: '{حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ} قَالَهَا إِبْرَاهِيمُ عَلَيْهِ السَّلاَمُ حِينَ أُلْقِيَ فِي النَّارِ، وَقَالَهَا مُحَمَّدٌ صلى الله عليه وسلم حِينَ قَالُوا {إِنَّ النَّاسَ قَدْ جَمَعُوا لَكُمْ فَاخْشَوْهُمْ فَزَادَهُمْ إِيمَانًا وَقَالُوا حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ}',
        de: 'Ibn ʿAbbās (möge Allah mit ihm zufrieden sein) berichtet: Ibrāhīm (Friede sei auf ihm) sagte diese Worte, als er ins Feuer geworfen wurde. Muḥammad ﷺ sagte sie, als man ihn vor einem großen Heer warnte.',
        tr: 'İbn Abbas’ın (r.a.) bildirdiğine göre İbrahim (a.s.) ateşe atıldığında bu sözü söyledi. Muhammed ﷺ de büyük bir orduyla korkutulmak istendiğinde aynı sözü söyledi.'},
    ]},
  {id: 'naml', name: 'An-Naml 59–64', effect: 'Allah erhört den Menschen in Not', units: [[27, 59, 64]], related: true,
    note: 'Einen Hadith über eine besondere Wirkung genau dieser Verse haben wir in den sechs großen Sammlungen nicht gefunden. Der Hadith oben passt zum Inhalt von Vers 62. Ibn Kathīr nennt dort einen fast gleichen.',
    reports: [
      {when: 'Zum Inhalt von Vers 62', source: 'Abū Dāwūd 4084', grade: 'ṣaḥīḥ', link: 'abudawud:4084', own: 'de tr',
        ar: 'الَّذِي إِذَا أَصَابَكَ ضُرٌّ فَدَعَوْتَهُ كَشَفَهُ عَنْكَ وَإِنْ أَصَابَكَ عَامُ سَنَةٍ فَدَعَوْتَهُ أَنْبَتَهَا لَكَ وَإِذَا كُنْتَ بِأَرْضٍ قَفْرَاءَ أَوْ فَلاَةٍ فَضَلَّتْ رَاحِلَتُكَ فَدَعَوْتَهُ رَدَّهَا عَلَيْكَ',
        de: 'Der Prophet ﷺ beschrieb Allah so: Trifft dich ein Unglück und du rufst Ihn an, nimmt Er es von dir. Verlierst du in der Wüste dein Reittier und rufst Ihn an, bringt Er es dir zurück.',
        tr: 'Peygamber ﷺ Allah’ı şöyle anlattı: Başına bir sıkıntı gelir de O’na dua edersen onu senden giderir. Çölde bineğini kaybeder de O’na dua edersen onu sana geri getirir.'},
    ]},
  {id: 'kahf', name: 'Anfang von Al-Kahf', effect: 'Schutz vor dem Dajjal', units: [[18, 1, 10]],
    reports: [
      {when: 'Auswendig gelernt', source: 'Muslim 809', grade: 'ṣaḥīḥ', link: 6265,
        ar: 'مَنْ حَفِظَ عَشْرَ آيَاتٍ مِنْ أَوَّلِ سُورَةِ الكَهْفِ، عُصِمَ مِنَ الدَّجَّالِ',
        de: 'Wer zehn Verse vom Anfang der Surah Al-Kahf auswendig lernt, wird vor dem Dajjal bewahrt.',
        tr: 'Kim, Kehf Suresi\'nin başından on ayet ezberlerse, Deccal’in fitnesinden korunur.'},
    ]},
  {id: 'mulk', name: 'Al-Mulk', effect: 'Legt Fürsprache ein, bis vergeben wird', units: [67],
    reports: [
      {when: 'Fürsprache', source: 'at-Tirmidhī 2891', grade: 'ḥasan', link: 'tirmidhi:2891', own: 'de',
        ar: 'إِنَّ سُورَةً مِنَ الْقُرْآنِ ثَلاَثُونَ آيَةً شَفَعَتْ لِرَجُلٍ حَتَّى غُفِرَ لَهُ وَهِيَ سُورَةُ تَبَارَكَ الَّذِي بِيَدِهِ الْمُلْكُ',
        de: 'Eine Sure mit 30 Versen legte für einen Mann Fürsprache ein, bis ihm vergeben wurde. Es ist Al-Mulk.',
        tr: 'Kur’an’da otuz ayetten ibaret bir sûre bir adama şefaat etti; neticede o kişi bağışlandı. O sûre: Tebârekellezî biyedihi’l-mülk’dür.'},
    ]},
  {id: 'baqara', name: 'Al-Baqara', effect: 'Schutz für das ganze Haus', units: [2], long: true,
    note: 'Mit 286 Versen die längste Sure, deshalb steht sie nicht im Kurs.',
    reports: [
      {when: 'Zu Hause gelesen', source: 'Muslim 780', grade: 'ṣaḥīḥ', link: 6208,
        ar: 'لَا تَجْعَلُوا بُيُوتَكُمْ مَقَابِرَ، إِنَّ الشَّيْطَانَ يَنْفِرُ مِنَ الْبَيْتِ الَّذِي تُقْرَأُ فِيهِ سُورَةُ الْبَقَرَةِ',
        de: 'Macht eure Häuser nicht zu Friedhöfen. Wahrlich, der Schaytan (Satan) flieht aus einem Haus, in dem Surah Al-Baqarah gelesen wird.',
        tr: 'Evlerinizi mezarlığa çevirmeyin. Şüphesiz Şeytan, içinde Bakara Suresi okunan evden uzaklaşıp kaçar.'},
    ]},
];
