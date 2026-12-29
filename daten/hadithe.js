// HADITHE: 71 Hadithe nach Themen. Aufgenommen ist nur, was alle drei Prüfungen besteht:
//    1. Er steht bei al-Bukhārī oder Muslim, den beiden zuverlässigsten Sammlungen.
//    2. HadeethEnc.com stuft ihn als „ṣaḥīḥ“ (authentisch) ein.
//    3. Er findet sich mit demselben Überlieferer unter der genannten Nummer in einer zweiten, unabhängigen Ausgabe.
// Die Texte liegen unverändert in hadithe/ar.json, de.json und tr.json. id = Nummer bei HadeethEnc.
// de und tr sind nur Überschriften in eigenen Worten, damit du einen Hadith schneller findest.
// muslim: '16c' = Nummer 16, dritte Überlieferung. So zählt sunnah.com.
export const versions = {de: '1.58.0', tr: '1.71.0', ar: '1.9.0'}; // Stand der Übersetzungen bei HadeethEnc
export const topics = [
  {id: 'glaube', name: 'Glaube und Absicht', icon: 'festigen', list: [
    {id: 4560, de: 'Die Taten sind nach den Absichten', tr: 'Ameller niyetlere göredir', bukhari: 6689, muslim: '1907a'},
    {id: 65000, de: 'Die fünf Säulen des Islam', tr: 'İslam’ın beş esası', bukhari: 8, muslim: '16c'},
    {id: 4563, de: 'Der Hadith von Dschibrīl: Islam, Īmān, Iḥsān', tr: 'Cibril hadisi: İslam, iman, ihsan', muslim: '8a'},
    {id: 6468, de: 'Die Zweige des Glaubens', tr: 'İmanın şubeleri', bukhari: 9, muslim: '35b'},
    {id: 4717, de: 'Für den anderen wünschen, was man sich selbst wünscht', tr: 'Kendin için istediğini kardeşin için de istemek', bukhari: 13, muslim: '45a'},
    {id: 4555, de: 'Allah schaut auf die Herzen und Taten', tr: 'Allah kalplere ve amellere bakar', muslim: '2564c'},
    {id: 65116, de: 'Die Süße des Glaubens', tr: 'İmanın tadı', muslim: '34'},
    {id: 3418, de: 'Nichts neben Allah stellen', tr: 'Allah’a hiçbir şeyi ortak koşmamak', muslim: '93b'},
    {id: 5493, de: 'Der starke Gläubige', tr: 'Güçlü mümin', muslim: '2664'},
    {id: 3298, de: 'Dank und Geduld: Alles ist gut für den Gläubigen', tr: 'Şükür ve sabır: Müminin her işi hayırdır', muslim: '2999'},
    {id: 3406, de: 'Den Propheten nicht übertrieben verehren', tr: 'Peygamberi övmede aşırıya gitmemek', bukhari: 3445},
  ]},
  {id: 'gebet', name: 'Gebet', icon: 'uhr', list: [
    {id: 3591, de: 'Von Gebet zu Gebet, von Freitag zu Freitag', tr: 'Namazdan namaza, cumadan cumaya', muslim: '233c'},
    {id: 3313, de: 'Wie der Prophet die Gebetswaschung vornahm', tr: 'Peygamber’in abdest alışı', bukhari: 164, muslim: '226a'},
    {id: 4198, de: 'Die beiden kühlen Gebete', tr: 'İki serinlik namazı', bukhari: 574, muslim: '635a'},
    {id: 5435, de: 'Das Morgengebet', tr: 'Sabah namazı', muslim: '657b'},
    {id: 5382, de: 'Am nächsten in der Niederwerfung', tr: 'Secde hâlinde en yakın', muslim: '482'},
    {id: 3365, de: 'Welche Tat ist Allah am liebsten?', tr: 'Allah’a en sevimli amel hangisidir?', bukhari: 527, muslim: '85c'},
    {id: 5433, de: 'Das Freitagsgebet', tr: 'Cuma namazı', muslim: '857b'},
  ]},
  {id: 'dhikr', name: 'Gedenken und Bittgebete', icon: 'wiederholen', list: [
    {id: 5507, de: 'Zwei Worte, leicht auf der Zunge', tr: 'Dile hafif iki söz', bukhari: 6406, muslim: '2694'},
    {id: 5475, de: 'Die vier liebsten Worte', tr: 'En sevimli dört söz', muslim: '2137a'},
    {id: 6211, de: 'Wertvoller als alles unter der Sonne', tr: 'Güneşin doğduğu her şeyden daha sevimli', muslim: '2695'},
    {id: 10948, de: '33-mal nach jedem Gebet', tr: 'Her namazdan sonra 33 kere', muslim: '597a'},
    {id: 5932, de: 'Schutz an einem neuen Ort', tr: 'Yeni bir yerde korunma duası', muslim: '2708a'},
    {id: 6018, de: 'Bittgebet bei Schmerzen', tr: 'Ağrı için dua', muslim: '2202'},
    {id: 5502, de: 'Das häufigste Bittgebet des Propheten', tr: 'Peygamber’in en çok ettiği dua', bukhari: 4522, muslim: '2690b'},
    {id: 5141, de: 'Bittgebet in Sorge und Not', tr: 'Sıkıntı anında dua', bukhari: 6346, muslim: '2730a'},
  ]},
  {id: 'quran', name: 'Quran und Wissen', icon: 'ganze', list: [
    {id: 5913, de: 'Den Quran lernen und lehren', tr: 'Kur’an’ı öğrenmek ve öğretmek', bukhari: 5027},
    {id: 6258, de: 'Vier Gleichnisse zum Quranlesen', tr: 'Kur’an okuyanın dört misali', bukhari: 5427, muslim: '797a'},
    {id: 6208, de: 'Al-Baqara im Haus lesen', tr: 'Evde Bakara suresini okumak', muslim: '780'},
    {id: 5907, de: 'Den Quran regelmäßig wiederholen', tr: 'Kur’an’ı düzenli tekrar etmek', bukhari: 5033, muslim: '791'},
    {id: 5518, de: 'Verständnis der Religion', tr: 'Dinde anlayış', bukhari: 71, muslim: '1037b'},
    {id: 4801, de: 'Der Weg des Wissens', tr: 'İlim yolu', muslim: '2699a'},
  ]},
  {id: 'charakter', name: 'Guter Charakter', icon: 'stern', list: [
    {id: 5351, de: 'Wer wirklich stark ist', tr: 'Gerçek güçlü kimdir', bukhari: 6114, muslim: '2609a'},
    {id: 4709, de: 'Werde nicht wütend', tr: 'Öfkelenme', bukhari: 6116},
    {id: 5437, de: 'Gutes sprechen oder schweigen', tr: 'Hayır söylemek ya da susmak', bukhari: 6018, muslim: '47a'},
    {id: 4939, de: 'Sanftmut', tr: 'Yumuşak huyluluk', muslim: '2592a'},
    {id: 5348, de: 'Ein freundliches Gesicht', tr: 'Güler yüz', muslim: '2626'},
    {id: 10101, de: 'Vor Zunge und Hand sicher', tr: 'Dilinden ve elinden emin olmak', bukhari: 10, muslim: '40'},
    {id: 4308, de: 'Gutes und Sünde erkennen', tr: 'İyilik ve günah nedir', muslim: '2553a'},
    {id: 5368, de: 'Keine Verleumdung weitertragen', tr: 'Laf taşımamak', bukhari: 6056, muslim: '105b'},
    {id: 5787, de: 'Hütet euch vor Ungerechtigkeit und Geiz', tr: 'Zulümden ve cimrilikten sakının', muslim: '2578'},
    {id: 5439, de: 'Barmherzigkeit', tr: 'Merhamet', bukhari: 7376, muslim: '2319a'},
    {id: 5478, de: 'Schamhaftigkeit gehört zum Glauben', tr: 'Hayâ imandandır', bukhari: 6118, muslim: '36a'},
  ]},
  {id: 'menschen', name: 'Familie und Mitmenschen', icon: 'menschen', list: [
    {id: 5819, de: 'Jeder trägt Verantwortung', tr: 'Herkes sorumludur', bukhari: 7138, muslim: '1829a'},
    {id: 3127, de: 'Der gute und der schlechte Gefährte', tr: 'İyi ve kötü arkadaş', bukhari: 5534, muslim: '2628'},
    {id: 3267, de: 'Ausgeben für die Familie', tr: 'Aile için harcamak', muslim: '994'},
    {id: 5343, de: 'Sechs Rechte unter Muslimen', tr: 'Müslümanın altı hakkı', muslim: '2162b'},
    {id: 3360, de: 'Zwei Töchter großziehen', tr: 'İki kız çocuğu yetiştirmek', muslim: '2631'},
    {id: 3718, de: 'Die Eltern im Alter', tr: 'Yaşlılıkta anne baba', muslim: '2551a'},
    {id: 5365, de: 'Höchstens drei Tage Streit', tr: 'En fazla üç gün küslük', bukhari: 6077, muslim: '2560a'},
    {id: 5372, de: 'Verwandtschaft pflegen bringt Segen', tr: 'Akrabalık bağının bereketi', bukhari: 5986, muslim: '2557b'},
    {id: 3854, de: 'Wer die Verwandtschaft wirklich pflegt', tr: 'Gerçekten sılayı rahim yapan', bukhari: 5991},
    {id: 4969, de: 'Wie ein Körper', tr: 'Tek bir beden gibi', bukhari: 6011, muslim: '2586a'},
    {id: 3361, de: 'Verbreitet den Friedensgruß', tr: 'Selamı yayın', muslim: '54a'},
  ]},
  {id: 'spenden', name: 'Fasten und Spenden', icon: 'herz', list: [
    {id: 4196, de: 'Fasten im Ramadan', tr: 'Ramazan orucu', bukhari: 38, muslim: '760a'},
    {id: 4202, de: 'Die Nacht der Bestimmung', tr: 'Kadir gecesi', bukhari: 35, muslim: '760a'},
    {id: 65566, de: 'Drei Taten, die nach dem Tod bleiben', tr: 'Ölümden sonra süren üç amel', muslim: '1631'},
    {id: 3379, de: 'Das Bittgebet der zwei Engel', tr: 'İki meleğin duası', bukhari: 1442, muslim: '1010'},
    {id: 5512, de: 'Spenden macht nicht ärmer', tr: 'Sadaka malı eksiltmez', muslim: '2588'},
    {id: 6615, de: 'Sei es nur mit einer halben Dattel', tr: 'Yarım hurmayla bile olsa', bukhari: 7512, muslim: '1016b'},
  ]},
  {id: 'leben', name: 'Leben, Prüfung und Jenseits', icon: 'stand', list: [
    {id: 4704, de: 'Wie ein Fremder oder Durchreisender', tr: 'Bir garip veya yolcu gibi', bukhari: 6416},
    {id: 5449, de: 'Gesundheit und freie Zeit', tr: 'Sağlık ve boş vakit', bukhari: 6412},
    {id: 3581, de: 'Das Paradies ist nah', tr: 'Cennet yakındır', bukhari: 6488},
    {id: 4204, de: 'Prüfungen als Zeichen des Guten', tr: 'Hayrın işareti olarak imtihan', bukhari: 5645},
    {id: 5795, de: 'Die Religion ist leicht', tr: 'Din kolaylıktır', bukhari: 39},
    {id: 5866, de: 'Macht es leicht, nicht schwer', tr: 'Kolaylaştırın, zorlaştırmayın', bukhari: 69, muslim: '1734'},
    {id: 3553, de: 'Lohn bei Krankheit und auf Reisen', tr: 'Hastalıkta ve yolculukta sevap', bukhari: 2996},
    {id: 3779, de: 'Gut über Allah denken', tr: 'Allah hakkında güzel zan', muslim: '2877a'},
    {id: 4318, de: 'Allah nimmt die Reue an', tr: 'Allah tövbeyi kabul eder', muslim: '2759a'},
    {id: 6454, de: 'Wer wirklich bankrott ist', tr: 'Asıl müflis kimdir', muslim: '2581'},
    {id: 3702, de: 'Was Paradies und Feuer umgibt', tr: 'Cenneti ve cehennemi kuşatan şeyler', bukhari: 6487},
  ]},
];
export const hadiths = topics.flatMap(topic => topic.list.map(hadith => ({...hadith, topic})));
