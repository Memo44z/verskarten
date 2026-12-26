# Verskarten

Eine kostenlose Lernseite, um die Reihenfolge der Ayat auswendig zu lernen: Verse als Karten mischen und selbst in die richtige Reihenfolge bringen.

**Seite öffnen:** https://memo44z.github.io/verskarten/

## So funktioniert es

- Der Home-Screen zeigt alle 114 Suren oder die 30 Juz. Mit der Suche findest du eine Sure auch ohne Sonderzeichen, zum Beispiel „nas“.
- Jede Sure ist in Abschnitte von bis zu fünf Versen geteilt: erst 1–5, dann 6–10 und so weiter.
- Innerhalb eines Abschnitts sind die Karten gemischt. Du tippst sie in der richtigen Reihenfolge an.
- Bleibt am Ende ein einzelner Vers übrig, verdeckst du ihn und sagst ihn auswendig auf.
- Dein Fortschritt wird für jede Sure einzeln gespeichert, nur auf deinem Gerät.
- Nach dem ersten Öffnen läuft die Seite auch offline.

## Zur Umschrift

Die lateinische Umschrift wurde mit festen Regeln aus dem vokalisierten arabischen Text (Lesart Ḥafṣ) abgeleitet und per Skript mit den Umschriften von Quran.com, DieGebetszeiten.de und Tanzil verglichen. Abweichungen wurden einzeln oder nach Gruppen durchgesehen. Sie wurde noch nicht von einer Lehrkraft geprüft.

- Das Versende steht mit Lesepause, innerhalb des Verses wird durchgelesen.
- Angleichungen (Tajwīd) sind so geschrieben, wie sie klingen: „mir rabbihim“ für „min rabbihim“.
- Ein Punkt trennt Buchstaben, die sonst wie ein Laut aussehen: „jāʾat·hum“.

Die Umschrift ist eine Lernhilfe und ersetzt weder den arabischen Text noch das Lernen mit einer Lehrkraft. Fehler gefunden? In `suren.js` steht jeder Vers in einer eigenen Zeile.

## Dateien

- `index.html`: Aussehen und Übung
- `suren.js`: alle Verse und die Anfänge der Juz
- `sw.js`: hält die Seite aktuell und offline verfügbar
- `manifest.webmanifest` und `icon-*.png`: Name und Symbol für den Home-Bildschirm

## Quellen

- Arabischer Text: [The Noble Qur'an Encyclopedia](https://quranenc.com/), Vergleichsumschrift: [Tanzil](https://tanzil.net/trans/), beide über das Paket [quran-json](https://github.com/risan/quran-json) (CC BY-SA 4.0)
- Zum Vergleich: [Quran.com](https://quran.com/) (jedes Wort, auch lange und kurze Vokale) und [DieGebetszeiten.de](https://diegebetszeiten.de/der-heilige-koran/) (Konsonanten). Von dort wurde kein Text übernommen.
