# Verskarten

Eine kostenlose Lernseite, um die Reihenfolge der Ayat auswendig zu lernen: Verse als Karten mischen und selbst in die richtige Reihenfolge bringen.

**Seite öffnen:** https://memo44z.github.io/verskarten/

## So funktioniert es

- Jede Sure ist in Abschnitte von bis zu fünf Versen geteilt: erst 1–5, dann 6–10 und so weiter.
- Innerhalb eines Abschnitts sind die Karten gemischt. Du tippst sie in der richtigen Reihenfolge an.
- Bleibt am Ende ein einzelner Vers übrig, verdeckst du ihn und sagst ihn auswendig auf.
- Dein Fortschritt wird für jede Sure einzeln gespeichert, nur auf deinem Gerät.
- Nach dem ersten Öffnen läuft die Seite auch offline.

## Suren

| Nr. | Sure | Ayat |
|---|---|---|
| 89 | Al-Fajr | 30 |
| 114 | An-Nās | 6 |

Ziel sind alle 37 Suren aus Juz ʿAmma.

## Zur Umschrift

Die Verse stehen in lateinischer Umschrift und geben die Versenden mit einer Lesepause wieder. Die Umschrift ist eine Lernhilfe und ersetzt weder den arabischen Text noch das Lernen mit einer Lehrkraft.

## Eine Sure ergänzen

In `index.html` steht oben im Skript die Liste `suras`. Kopiere einen Block und passe ihn an:

```js
{
  id: 'an-nas', number: 114, name: 'An-Nās',
  verses: ['Qul aʿūdhu bi-rabbin-nās', 'Malikin-nās' /* … */]
}
```

Auswahl und Abschnitte entstehen von selbst. Die `id` später nicht mehr ändern, sonst geht der gespeicherte Fortschritt verloren.

## Dateien

- `index.html`: die ganze Seite mit Aussehen, Versen und Übung
- `sw.js`: hält die Seite aktuell und offline verfügbar
- `manifest.webmanifest` und `icon-*.png`: Name und Symbol für den Home-Bildschirm
