# Verskarten

Eine kostenlose Lern-App im Browser, um den Quran Vers für Vers auswendig zu lernen: mit acht Lernmethoden, geplanten Wiederholungen, Statistik, Notizen und Rezitationen.

**Seite öffnen:** https://memo44z.github.io/verskarten/

## So funktioniert es

- **Lernen:** Methode wählen, dann Sure oder Juz, dann einen Abschnitt von bis zu fünf Versen. Die Suche geht auch ohne Sonderzeichen, zum Beispiel „nas“.
- **Aktueller Stand:** was heute wiederholt werden soll, was als Nächstes kommt und wie fest es sitzt.
- **Statistik:** Tage in Folge, Trefferquote, die letzten 14 Tage, Etappenziele und schwierige Verse.
- **Notizen:** eigene Merkhilfen, auf Wunsch zu einer Sure und einem Vers.
- **Anhören:** Rezitationen mit frei wählbarem Versbereich.

Lernstand und Notizen liegen nur auf deinem Gerät. Unter „Einstellungen“ (oben rechts auf der Startseite) kannst du sie als Datei sichern. Nach dem ersten Öffnen läuft die Seite auch offline, nur der Ton braucht Internet.

## Lernmethoden

| Bereich | Methode | Was du tust |
|---|---|---|
| Erkennen | Reihenfolge | gemischte Karten der Reihe nach antippen |
| | Paare | Versanfang und Versende verbinden |
| | Hören | einen vorgetragenen Vers erkennen |
| Erinnern | Nächster Vers | wissen, wie es weitergeht |
| | Lücken | das fehlende Wort finden |
| | Vers bauen | Wörter in die richtige Reihenfolge bringen |
| Können | Aufsagen | Vers für Vers frei aufsagen, bei Bedarf mit Tipps |
| | Ganze Sure | alles am Stück aufsagen und Stocker markieren |

## Wiederholungen

Jeder Abschnitt hat eine Stufe von 0 bis 6. Je höher die Stufe, desto länger die Pause: 1, 3, 7, 14, 30, 60 Tage.

- Geschafft ist eine Runde mit höchstens einem Patzer, bei weniger als vier Versen ohne Patzer.
- Die Stufe steigt nur am Wiederholungstag. Früher üben hilft, zählt aber nicht doppelt.
- Bis Stufe 3 reicht jede Methode, darüber zählt nur „Aufsagen“ oder „Ganze Sure“.
- Klappt eine fällige Wiederholung nicht, geht es zwei Stufen zurück (nicht unter Stufe 1) und morgen weiter.

Die Pausen sind ein einfacher Plan zum Behalten. Sie ersetzen keine Wiederholung (Murādschaʿa) mit einer Lehrkraft.

## Anhören

Es gibt 14 Aufnahmen von zehn Rezitatoren, zum Beispiel Yasser ad-Dossari oder Maher al-Muaiqly: zehn in Murattal, drei in Mudschawwad und eine in Muʿallim. Alle folgen der Lesart Ḥafṣ. Zum Auswendiglernen gibt es Wiederholungen pro Vers und pro Bereich, eine Pause zum Nachsprechen und das Tempo.

**Rechte an den Aufnahmen:** Die Aufnahmen gehören nicht zu diesem Projekt und liegen nicht in diesem Repository. Die Seite spielt sie direkt von [mp3quran.net](https://www.mp3quran.net/) ab. Dort steht (abgerufen am 26.12.2026):

> All rights are available to everyone, and we allow any visitor or developer to copy any material or use any link on the websites

Quelle: [Privacy Policy](https://www.mp3quran.net/eng/privacy), Abschnitt „Copyrights“, ähnlich auf der [Kontaktseite](https://www.mp3quran.net/eng/contact-us). Das ist die Erlaubnis der Plattform, keine Bestätigung jedes einzelnen Rezitators. Du hast Rechte an einer Aufnahme und möchtest sie hier nicht hören? Schreib ein [Issue](https://github.com/Memo44z/verskarten/issues), dann wird sie entfernt.

## Zur Umschrift

Die lateinische Umschrift wurde mit festen Regeln aus dem vokalisierten arabischen Text (Lesart Ḥafṣ) abgeleitet und per Skript mit den Umschriften von Quran.com, DieGebetszeiten.de und Tanzil verglichen. Abweichungen wurden einzeln oder nach Gruppen durchgesehen. Sie wurde noch nicht von einer Lehrkraft geprüft.

- Das Versende steht mit Lesepause, innerhalb des Verses wird durchgelesen.
- Angleichungen (Tajwīd) sind so geschrieben, wie sie klingen: „mir rabbihim“ für „min rabbihim“.
- Ein Punkt trennt Buchstaben, die sonst wie ein Laut aussehen: „jāʾat·hum“.

Die Umschrift ist eine Lernhilfe und ersetzt weder den arabischen Text noch das Lernen mit einer Lehrkraft. Fehler gefunden? In `suren.js` steht jeder Vers in einer eigenen Zeile.

## Dateien

- `index.html`: Aufbau der Seite
- `style.css`: Aussehen und Farbwelten
- `app.js`: Wegweiser, zeigt zur Adresse die passende Seite
- `seiten.js`: Start, Lernen, Listen, Aktueller Stand, Ergebnis, Einstellungen
- `methoden.js`: die acht Lernmethoden
- `lernen.js`: Lernlogik mit Stufen, Wiederholungen und Speicher
- `statistik.js` und `notizen.js`: die gleichnamigen Seiten
- `anhoeren.js`: Rezitatoren und Player
- `werkzeug.js`: kleine Helfer und Symbole für alle Dateien
- `suren.js`: alle Verse und die Anfänge der Juz
- `sw.js`: hält die Seite aktuell und offline verfügbar
- `manifest.webmanifest` und `icon-*.png`: Name und Symbol für den Home-Bildschirm

## Quellen

- Arabischer Text: [The Noble Qur'an Encyclopedia](https://quranenc.com/), Vergleichsumschrift: [Tanzil](https://tanzil.net/trans/), beide über das Paket [quran-json](https://github.com/risan/quran-json) (CC BY-SA 4.0)
- Zum Vergleich: [Quran.com](https://quran.com/) (jedes Wort, auch lange und kurze Vokale) und [DieGebetszeiten.de](https://diegebetszeiten.de/der-heilige-koran/) (Konsonanten). Von dort wurde kein Text übernommen.
- Rezitationen und Zeitmarken der Verse: [mp3quran.net](https://www.mp3quran.net/eng/api), Schnittstelle v4
