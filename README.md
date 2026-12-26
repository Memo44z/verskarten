# Verskarten

Eine kostenlose Lernseite, um die Reihenfolge der Ayat auswendig zu lernen: Verse als Karten mischen und selbst in die richtige Reihenfolge bringen.

**Seite öffnen:** https://memo44z.github.io/verskarten/

## So funktioniert es

- Der Home-Screen zeigt alle 114 Suren oder die 30 Juz. Mit der Suche findest du eine Sure auch ohne Sonderzeichen, zum Beispiel „nas“.
- Jede Sure ist in Abschnitte von bis zu fünf Versen geteilt: erst 1–5, dann 6–10 und so weiter.
- Innerhalb eines Abschnitts sind die Karten gemischt. Du tippst sie in der richtigen Reihenfolge an.
- Bleibt am Ende ein einzelner Vers übrig, verdeckst du ihn und sagst ihn auswendig auf.
- Dein Fortschritt wird für jede Sure einzeln gespeichert, nur auf deinem Gerät.
- Nach dem ersten Öffnen läuft die Seite auch offline, nur das Anhören braucht Internet.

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

- `index.html`: Aussehen und Übung
- `suren.js`: alle Verse und die Anfänge der Juz
- `player.js`: Rezitatoren und Anhören
- `sw.js`: hält die Seite aktuell und offline verfügbar
- `manifest.webmanifest` und `icon-*.png`: Name und Symbol für den Home-Bildschirm

## Quellen

- Arabischer Text: [The Noble Qur'an Encyclopedia](https://quranenc.com/), Vergleichsumschrift: [Tanzil](https://tanzil.net/trans/), beide über das Paket [quran-json](https://github.com/risan/quran-json) (CC BY-SA 4.0)
- Zum Vergleich: [Quran.com](https://quran.com/) (jedes Wort, auch lange und kurze Vokale) und [DieGebetszeiten.de](https://diegebetszeiten.de/der-heilige-koran/) (Konsonanten). Von dort wurde kein Text übernommen.
- Rezitationen und Zeitmarken der Verse: [mp3quran.net](https://www.mp3quran.net/eng/api), Schnittstelle v4
