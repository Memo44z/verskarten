# Verskarten

Eine kostenlose Lern-App im Browser, um den Quran Vers für Vers auswendig zu lernen: mit Tagesplan, Lektionen, geplanten Wiederholungen und Rezitationen. Ohne Konto, ohne Werbung, für Handy und PC.

**App öffnen:** https://memo44z.github.io/verskarten/

## Das kann die App

- **Heute:** dein Tagesplan aus Wiederholen, Zuhören und einer neuen Lektion, passend zu deiner Zeit (5 bis 30 Minuten). Dazu deine Tage in Folge mit Schutztagen.
- **Vers oder Hadith am Tag:** auf der Startseite, arabisch und deutsch, mit Quelle.
- **Lektionen:** höchstens fünf Verse, vom Kennenlernen über Üben bis zum freien Aufsagen.
- **Kurse:** Kurze Suren, Juz ʿAmma, bekannte Stellen, bekannte lange Suren, der ganze Quran, frei gewählte Juz oder freies Lernen mit jeder Sure. Einen Kurs kannst du jederzeit beenden und später fortsetzen.
- **Besondere Verse:** Verse und Suren, über die authentische Hadithe berichten, mit Quelle, einzeln oder als Kurs.
- **Duas:** 57 Bittgebete in acht Themen, vom Qunūt bis zur Reise, jedes mit Beleg, Umschrift, Bedeutung und einer kleinen Übung zum Auswendiglernen.
- **Lesbare Etiketten:** Was nicht aus dem Quran oder ṣaḥīḥ ist, ist gekennzeichnet, zum Beispiel „ḥasan · gut belegt“, „Umstritten“ oder „Eigene Arbeit“. Die Regeln stehen in `js/belege.js`.
- **Allahs 99 Namen:** Bedeutung, eigener Beleg für jeden Namen, Ton aus dem Quran, 20 kurze Lektionen und Wiederholungen.
- **Hadithe:** ein eigener Bereich mit 71 authentischen Hadithen nach Themen, jeder mit Beleg, arabischem Wortlaut, Überliefererkette und Erklärung.
- **Arabisch lesen:** ein Kurs in 29 Lektionen. Teil 1 führt vom Alif bis zu fünf ganzen Suren, Teil 2 zu allen Zeichen und den wichtigsten Regeln des gedruckten Mushaf. Alle rund 420 Übungswörter stammen aus dem Quran, jedes lässt sich einzeln anhören. Fällige Buchstaben kommen von selbst wieder dran.
- **Haken, die etwas bedeuten:** Eine Sure oder besondere Stelle bekommt ihn erst, wenn du jeden Vers an zwei verschiedenen Tagen fehlerfrei frei aufgesagt hast.
- **Zwei Ziele:** auswendig lernen oder lernen und verstehen. Beim zweiten fragen die Lektionen auch die Bedeutung ab.
- **Namen der Juz:** Jeder Juz trägt den Namen nach seinen ersten Wörtern, auch den aus anderen Ausgaben, und einen Platz in der Rangliste von leicht bis schwer (`daten/juz.js`). Die Rangliste ist eine eigene Einschätzung.
- **Neun Methoden** einzeln, für jede Sure und jeden Juz, dazu eine Prüfung. Mit einem Stern stehen deine liebsten auf der Startseite.
- **Aktueller Stand, Statistik, Notizen.**
- **Anhören:** 14 Aufnahmen mit freiem Versbereich, Wiederholungen, Pause zum Nachsprechen und Tempo. Der Player steht unten und läuft weiter, wenn du die Seite wechselst.
- **Mitlesen:** Bei allen Aufnahmen ist der laufende Vers hervorgehoben und darin das gerade rezitierte Wort, arabisch und in der Umschrift. Liest der Rezitator eine Stelle noch einmal, geht die Markierung mit zurück.
- **Eigene Aufnahme:** beim Aufsagen aufnehmen und mit dem Rezitator vergleichen. Nichts davon wird gespeichert oder verschickt.
- **Umschrift, arabische Schrift und Bedeutung auf Deutsch** für alle 6236 Verse.
- **Deutsch und Türkisch:** die ganze App samt Bedeutung der Verse und Hadithen, umschaltbar unter „Einstellungen“.
- Nach dem ersten Öffnen auch **offline**. Nur der Ton braucht Internet.

## Dein Stand

Jede Antwort wird sofort auf dem Gerät gespeichert. Safari kann den Speicher einer Webseite nach sieben Tagen Safari-Nutzung ohne Besuch löschen. Leg die App auf dem iPhone deshalb auf den Home-Bildschirm. Sie hat dort einen eigenen Speicher: Nimm deinen Stand mit „Stand kopieren“ und „Stand einfügen“ mit.

Für mehrere Geräte gibt es drei Wege, alle unter „Einstellungen“:

1. kopieren und einfügen,
2. als Datei speichern und laden,
3. automatisch über einen geheimen Gist in deinem eigenen GitHub-Konto,
4. automatisch über ein Konto mit E-Mail und Passwort, sobald in `daten/konto.js` ein Firebase-Projekt eingetragen ist, siehe [Konto einrichten](#konto-einrichten). Offene Geräte sehen alle 8 Sekunden nach, ob es Neues gibt.

Zwei Stände werden immer zusammengeführt, nicht überschrieben.

## Lernmethoden

| Bereich | Methode | Was du tust |
|---|---|---|
| Erkennen | Reihenfolge | gemischte Karten der Reihe nach antippen oder gefragt werden: „Welches ist Vers 5?“ |
| | Paare | Versanfang und Versende verbinden |
| | Hören | einen vorgetragenen Vers erkennen |
| | Bedeutung | Vers und Übersetzung einander zuordnen |
| Erinnern | Nächster Vers | wissen, wie es weitergeht |
| | Lückentext | das fehlende Wort finden: einfach in einem Vers oder realistisch auf einer leeren Buchseite, die du Vers für Vers füllst |
| | Vers bauen | Wörter in die richtige Reihenfolge bringen |
| Können | Aufsagen | Vers für Vers frei aufsagen, bei Bedarf mit Tipps |
| | Ganze Sure | alles am Stück aufsagen und Stocker markieren |

## Warum so?

- Sich selbst abfragen und verteilt wiederholen sind laut einer großen [Übersichtsarbeit](https://www.psychologicalscience.org/news/releases/which-study-strategies-make-the-grade.html) die zwei nützlichsten Lernmethoden.
- [FSRS](https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-Algorithm) (Version 6, auch in Anki) schätzt für jeden Vers, wann du ihn vergisst. Kurz davor kommt er wieder dran.
- Eigene Entscheidungen, nicht aus Studien: 95 % Zielsicherheit statt der üblichen 90 %, höchstens 60 Tage Pause, höchstens sieben Tage nach bloßem Wiedererkennen.
- „Sitzt“ heißt: frei aufgesagt, und die nächste Pause ist mindestens 21 Tage lang.

Die App hört deine Aussprache nicht. Sie ersetzt keine Wiederholung (Murādschaʿa) mit einer Lehrkraft.

## Anhören

Es gibt 14 Aufnahmen von zehn Rezitatoren, zum Beispiel Yasser ad-Dossari oder Maher al-Muaiqly: zehn in Murattal, drei in Mudschawwad und eine in Muʿallim. Alle folgen der Lesart Ḥafṣ. Zum Auswendiglernen gibt es Wiederholungen pro Vers und pro Bereich, eine Pause zum Nachsprechen und das Tempo.

**Immer die richtige Stelle:** Browser schätzen beim Springen in langen MP3-Dateien und liegen manchmal weit daneben. Darum springt die Seite bei Wörtern, Versen und kürzeren Bereichen gar nicht. Sie lädt nur die Bytes, die sie braucht, schneidet sie zu und spielt das Stück von vorn bis hinten.

**Rechte an den Aufnahmen:** Die Aufnahmen gehören nicht zu diesem Projekt und liegen nicht in diesem Repository. Die Seite spielt sie direkt von [mp3quran.net](https://www.mp3quran.net/) ab. Dort steht (abgerufen am 26.12.2026):

> All rights are available to everyone, and we allow any visitor or developer to copy any material or use any link on the websites

Quelle: [Privacy Policy](https://www.mp3quran.net/eng/privacy), Abschnitt „Copyrights“, ähnlich auf der [Kontaktseite](https://www.mp3quran.net/eng/contact-us). Das ist die Erlaubnis der Plattform, keine Bestätigung jedes einzelnen Rezitators. Du hast Rechte an einer Aufnahme und möchtest sie hier nicht hören? Schreib ein [Issue](https://github.com/Memo44z/verskarten/issues), dann wird sie entfernt.

## Zur Umschrift

Die lateinische Umschrift wurde mit festen Regeln aus dem vokalisierten arabischen Text (Lesart Ḥafṣ) abgeleitet und per Skript mit den Umschriften von Quran.com, DieGebetszeiten.de und Tanzil verglichen. Abweichungen wurden einzeln oder nach Gruppen durchgesehen. Sie wurde noch nicht von einer Lehrkraft geprüft.

- Das Versende steht mit Lesepause, innerhalb des Verses wird durchgelesen.
- Angleichungen (Tajwīd) sind so geschrieben, wie sie klingen: „mir rabbihim“ für „min rabbihim“.
- Ein Punkt trennt Buchstaben, die sonst wie ein Laut aussehen: „jāʾat·hum“.

Die Umschrift ist eine Lernhilfe und ersetzt weder den arabischen Text noch das Lernen mit einer Lehrkraft. Fehler gefunden? In `daten/suren.js` steht jeder Vers in einer eigenen Zeile.

## Dateien

Reines HTML, CSS und JavaScript, ohne Framework und ohne Bauschritt.

| Datei | Aufgabe |
|---|---|
| `index.html`, `stil.css`, `thema.js` | Gerüst, Aussehen, Farbwelt vor dem ersten Bild |
| `daten/` | alle Verse in Umschrift, Anfänge der Juz und der Buchseiten, Kurse, Verse und Hadithe für die Startseite |
| `texte/` | arabischer Text und Bedeutung, siehe `texte/QUELLE.txt` |
| `sprachen/tr.js`, `js/sprache.js` | türkische Texte und der Übersetzer |
| `zeiten/` | wann welches Wort zu hören ist, siehe `zeiten/QUELLE.txt` |
| `js/app.js`, `js/wege.js` | Start und Wegweiser |
| `js/seiten/` | eine Datei pro Seite |
| `js/lernen.js`, `js/plan.js`, `js/gedaechtnis.js` | Lernlogik, Tagesplan, Gedächtnismodell |
| `js/runde.js`, `js/aufgaben.js`, `js/buch.js`, `js/buehne.js` | Ablauf und Aufgaben einer Übung, Lückentext als Buchseite |
| `js/schrift.js`, `daten/schrift.js` | der Kurs „Arabisch lesen“: Aufgaben, Buchstaben, Lektionen und Wörter |
| `js/speicher.js`, `js/abgleich.js` | speichern, zusammenführen, abgleichen |
| `js/konto.js`, `js/github.js`, `js/netz.js` | die zwei Orte für den Abgleich: Konto bei Firebase oder GitHub |
| `daten/konto.js`, `firestore.rules` | Adresse des Firebase-Projekts und die Regeln, wer was lesen darf |
| `js/laute.js`, `laute/` | die 28 Buchstaben, einzeln gesprochen, mit Quelle und Lizenz |
| `js/ton.js` | holt genau die Bytes eines Wortes oder Verses und schneidet sie zu |
| `js/anhoeren.js`, `js/leiste.js`, `js/mitlaufen.js` | Rezitationen abspielen, Player unten, Wörter markieren |
| `js/aufnahme.js` | eigene Aufnahme |
| `sw.js` | hält die App offline verfügbar und aktuell |
| `tests/` | Prüfungen der Logik und im Browser |

## Etwas ändern

1. Datei ändern und `npm test` ausführen (braucht nur Node, keine Pakete). Die Browsertests in `tests/browser.mjs` brauchen Playwright.
2. In `sw.js` die `VERSION` und in `js/seiten/mehr.js` die `version` hochzählen, beide gleich. Sonst kommt die Änderung nicht auf den Geräten an. Danach laden sich alle Geräte die neue Version von selbst.
3. Neue Dateien in `sw.js` bei `FILES` eintragen.
4. Neue Texte auf Deutsch in den Code schreiben und in `sprachen/tr.js` auf Türkisch ergänzen. Fehlt dort einer, erscheint er auf Deutsch.
5. Das Format des Lernstands in `js/speicher.js` nur erweitern, damit alte Stände lesbar bleiben.

## Konto einrichten

Die Anmeldung läuft über [Firebase](https://firebase.google.com/) im kostenlosen Spark-Tarif, ohne Bibliothek von Google in der App. Ohne diese Schritte bleibt sie ausgeblendet.

1. In der [Firebase-Konsole](https://console.firebase.google.com/) ein Projekt anlegen, ohne Google Analytics.
2. Authentication öffnen und unter „Sign-in method“ E-Mail/Passwort einschalten, ohne „E-Mail-Link“.
3. Firestore Database anlegen: Standard, Datenbank-ID `(default)`, Standort `europe-west3` (Frankfurt), Produktionsmodus. Der Standort lässt sich später nicht ändern.
4. Den Inhalt von `firestore.rules` unter „Regeln“ einfügen und veröffentlichen.
5. In der Projektübersicht eine Web-App hinzufügen und `apiKey` und `projectId` in `daten/konto.js` eintragen. Beide sind [kein Geheimnis](https://firebase.google.com/docs/projects/api-keys), der Schutz sind die Regeln aus Schritt 4.

Wer die Anmeldung für andere öffnet, ist für deren Daten verantwortlich und braucht eine Datenschutzerklärung.

Testen ohne eigenes Projekt: `npx firebase emulators:start --only auth,firestore --project demo-verskarten` mit den Ports 9099 und 8085, dann `EMULATOR=1 node tests/browser.mjs konto`.

## Quellen und Lizenzen

- **Arabischer Text:** [Tanzil Project](https://tanzil.net/), Uthmani-Text Version 1.1, unverändert, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
- **Bedeutung auf Deutsch:** Frank Bubenheim und Dr. Nadeem Elyas, Version 1.1.6 von [QuranEnc.com](https://quranenc.com/en/browse/german_bubenheim), unverändert. Dort fehlen zurzeit viele schließende Anführungszeichen, darum auch hier.
- **Bedeutung auf Türkisch:** Dr. Ali Özek und andere, Version 1.0.1 von [QuranEnc.com](https://quranenc.com/en/browse/turkish_shahin), unverändert.
- **Umschrift:** eigene Arbeit, abgeleitet aus dem Text der [Noble Qur'an Encyclopedia](https://quranenc.com/) im Paket [quran-json](https://github.com/risan/quran-json) (CC BY-SA 4.0). Verglichen mit [Tanzil](https://tanzil.net/trans/), [Quran.com](https://quran.com/) und [DieGebetszeiten.de](https://diegebetszeiten.de/der-heilige-koran/).
- **Bereich „Hadithe“:** 71 Hadithe aus al-Bukhārī und Muslim. Text, Einstufung, Erklärung und Lehren von [HadeethEnc.com](https://hadeethenc.com/de/home), unverändert (deutsch v1.58.0, türkisch v1.71.0, arabisch v1.9.0). Nummern und Überliefererketten aus der gemeinfreien Sammlung [hadith-api](https://github.com/fawazahmed0/hadith-api). Die Auswahlregeln stehen in `daten/hadithe.js`.
- **Duas:** Verse aus dem Quran sowie Hadithe und Einstufungen aus der gemeinfreien Sammlung [hadith-api](https://github.com/fawazahmed0/hadith-api), arabischer Wortlaut unverändert (bei Istikhāra ohne die zweite Fassung des Überlieferers). Der hanafitische Qunūt steht wörtlich in asch-Schurunbulālīs Nūr al-Īḍāḥ, nachgelesen in den Texten des [OpenITI](https://github.com/OpenITI), Vokalzeichen ergänzt. Gegenprüfung: Verse mit quran.com und Tanzil, Hadithe mit gedruckten Ausgaben der sechs Sammlungen (OpenITI), Vokalzeichen mit HadeethEnc.com und Ḥiṣn al-Muslim, Einstufungen mit at-Tirmidhī, al-Ḥākim, adh-Dhahabī und an-Nawawī. Die Regeln stehen in `daten/duas.js`. Bedeutungen in eigenen Worten.
- **Allahs 99 Namen:** Liste nach at-Tirmidhī 3507, Belege aus Quran und Hadith. Bedeutungen in eigenen Worten, verglichen mit sechs Quran-Übersetzungen, Ibn Kathīr, al-Muyassar und Auszügen der [TDV İslâm Ansiklopedisi](https://islamansiklopedisi.org.tr/esma-i-husna).
- **Hadithe auf der Startseite:** Wortlaut und Übersetzung von [HadeethEnc.com](https://hadeethenc.com/de/home), unverändert, teils als Auszug. Nummern und arabischer Wortlaut wurden mit einer zweiten Sammlung verglichen.
- **Hadithe bei „Besondere Verse“** (`daten/besondere.js`): nur ṣaḥīḥ und ḥasan. Zitate von HadeethEnc.com, sonst eine Zusammenfassung in eigenen Worten, die auch so gekennzeichnet ist. Der arabische Wortlaut stammt aus HadeethEnc.com und der Sammlung [hadith-api](https://github.com/fawazahmed0/hadith-api).
- **Buchseiten:** Welcher Vers auf welcher der 604 Seiten steht und die arabischen Namen der Suren kommen aus den [Tanzil Quran Metadata](https://tanzil.net/docs/quran_metadata) 1.0 (CC BY), eingeteilt wie im Medina-Mushaf. Kalligrafie, Zeilen, Rahmen und Schmuck des gedruckten Mushafs sind nicht übernommen, die Seite ist eigene Gestaltung.
- **Pausenzeichen:** Bedeutung nach [Tanzil](https://tanzil.net/docs/pause_marks), das sich auf das Glossar des King-Fahd-Komplexes in Medina stützt.
- **Arabische Schrift:** [Amiri Quran](https://github.com/aliftype/amiri) (SIL Open Font License), auf die nötigen Zeichen gekürzt. Das Sukūn (U+0652) zeigt hier die Form aus dem Medina-Mushaf, die in der Schrift unter U+06E1 liegt. Der Text selbst ist unverändert.
- **Rezitationen:** [mp3quran.net](https://www.mp3quran.net/eng/api). Die Verszeiten der Schnittstelle v4 dienten als Kontrolle für die Zeiten der Wörter.
- **Einzelne Buchstaben:** gesprochen von Ibraheem alex, von [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:%D8%AD%D8%B1%D9%88%D9%81_%D8%A7%D9%84%D8%A3%D8%A8%D8%AC%D8%AF%D9%8A%D8%A9_%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9_Arabic_alphabet.ogg), GNU-Lizenz für freie Dokumentation (GFDL), Pausen gekürzt. Einzelheiten und Lizenz in `laute/`. Die GFDL gilt nur für diese Tondatei.
- **Zeitmarken der Wörter:** [quran-word-align](https://github.com/voltarostudio/quran-word-align) von Voltaro Studio, Version 3.8, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), auf Aufnahmen von mp3quran.net, für sechs der 14 Aufnahmen gekürzt und berichtigt. Für die anderen acht wurden sie mit demselben Programm und dem Sprachmodell [quran-asr-tiny](https://huggingface.co/Abdou/quran-asr-tiny) (beide MIT) selbst berechnet, siehe `zeiten/QUELLE.txt`.
- **Schriften:** Gentium Book Plus und Amiri Quran, SIL Open Font License (Texte in `schrift/`).
