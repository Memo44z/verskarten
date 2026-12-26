# Verskarten

Eine kostenlose Lernseite, um den Quran Vers für Vers auswendig zu lernen: mit sechs Lernmethoden, geplanten Wiederholungen und Statistik.

**Seite öffnen:** https://memo44z.github.io/verskarten/

## So funktioniert es

- Das Hauptmenü zeigt dein Tagesziel und was heute dran ist. „Jetzt lernen“ öffnet den passenden Abschnitt mit der passenden Methode.
- Unter „Suren“ stehen alle 114 Suren und die 30 Juz. Die Suche geht auch ohne Sonderzeichen, zum Beispiel „nas“.
- Jede Sure ist in Abschnitte von bis zu fünf Versen geteilt: erst 1–5, dann 6–10 und so weiter.
- Dein Fortschritt liegt nur auf deinem Gerät. Unter „Mehr“ kannst du ihn als Datei sichern.
- Nach dem ersten Öffnen läuft die Seite auch offline, nur der Ton braucht Internet.

## Lernmethoden

| Methode | Was du tust |
|---|---|
| Reihenfolge | gemischte Karten der Reihe nach antippen |
| Nächster Vers | erkennen, wie es weitergeht |
| Lücken | das fehlende Wort finden |
| Paare | Versanfang und Versende verbinden |
| Hören | einen vorgetragenen Vers erkennen |
| Aufsagen | frei aus dem Kopf aufsagen, bei Bedarf mit Tipps |

## Wiederholungen

Jeder Abschnitt hat eine Stufe von 0 bis 6. Je höher die Stufe, desto länger die Pause: 1, 3, 7, 14, 30, 60 Tage.

- Geschafft ist eine Runde mit höchstens einem Patzer, bei weniger als vier Versen ohne Patzer.
- Die Stufe steigt nur am Wiederholungstag. Früher üben hilft, zählt aber nicht doppelt.
- Bis Stufe 3 reicht jede Methode, darüber zählt nur das Aufsagen.
- Klappt eine fällige Wiederholung nicht, geht es zwei Stufen zurück (nicht unter Stufe 1) und morgen weiter.

Die Pausen sind ein einfacher Plan zum Behalten. Sie ersetzen keine Wiederholung (Murādschaʿa) mit einer Lehrkraft.

## Anhören

Jeden Abschnitt oder einzelnen Vers kannst du dir von elf Rezitationen vortragen lassen, zum Beispiel von Yasser ad-Dossari oder Maher al-Muaiqly. Zum Auswendiglernen gibt es Wiederholungen pro Vers und pro Abschnitt, eine Pause zum Nachsprechen und das Tempo.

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
- `app.js`: verbindet alles, Wegweiser und Üben
- `lernen.js`: Lernlogik mit Stufen, Wiederholungen und Speicher
- `methoden.js`: die sechs Lernmethoden
- `seiten.js`: Hauptmenü, Listen, Statistik, Einstellungen
- `anhoeren.js`: Rezitatoren und Anhören
- `suren.js`: alle Verse und die Anfänge der Juz
- `sw.js`: hält die Seite aktuell und offline verfügbar
- `manifest.webmanifest` und `icon-*.png`: Name und Symbol für den Home-Bildschirm

## Quellen

- Arabischer Text: [The Noble Qur'an Encyclopedia](https://quranenc.com/), Vergleichsumschrift: [Tanzil](https://tanzil.net/trans/), beide über das Paket [quran-json](https://github.com/risan/quran-json) (CC BY-SA 4.0)
- Zum Vergleich: [Quran.com](https://quran.com/) (jedes Wort, auch lange und kurze Vokale) und [DieGebetszeiten.de](https://diegebetszeiten.de/der-heilige-koran/) (Konsonanten). Von dort wurde kein Text übernommen.
- Rezitationen und Zeitmarken der Verse: [mp3quran.net](https://www.mp3quran.net/eng/api), Schnittstelle v4
