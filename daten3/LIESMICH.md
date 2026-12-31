# Story 3, Etappe 0 (technischer Test)

Einstieg: `story3.html`, Code in `js/s3/`. Das Hauptspiel (`index.html`, `js/*.js`) bleibt unverändert. Nichts davon ist im Offline-Vorrat von `sw.js`.

## Modelle austauschen
Nur die Pfade in `daten3/pilot.json` ändern. GLB-Dateien werden direkt mit three.js geladen, es gibt keine Umwandlung.

Alles in Metern, Y nach oben, Blick nach +Z, eingebettete Texturen, keine Draco-, Meshopt- oder KTX2-Kompression (dafür fehlen die Entpacker).

**Figur** (`figur.datei`), Ursprung zwischen den Füßen:
- Knoten `lod0`, `lod1`, `lod2` (Ziel höchstens 15.000, 5.000 und 1.500 Dreiecke), gemeinsames Skelett
- Clips an Ort und Stelle: `idle`, `walk`, `jog`, `enter`, `exit`, `interact`. `walk` und `jog` beginnen mit demselben Fuß
- `tempo`: Meter je Sekunde, für die der Clip gemacht ist. Danach richtet sich die Schrittgeschwindigkeit

**Haus** (`haus.datei`, `haus.form`), Ursprung in der Mitte der Grundfläche, Tür nach +Z:
- Knoten `basis` (immer sichtbar), `besetzt`, `frei`, `belebt` (je nach Zustand)
- Form als JSON: `kasten` = `[x, z, Breite, Tiefe, Höhe, Drehung]`, unter 35 cm Höhe begehbar; `tuer` = `[x, z]`, Standpunkt vor der Tür

Fremde Modelle brauchen einen Eintrag mit Quelle und Lizenz. Die Platzhalter sind selbst erzeugt: `node werkzeug/platzhalter3.mjs <Ordner von three 0.170>`.

## Spielstand
Eigener Schlüssel `quertreiber.s3`. `quertreiber.v1` wird nur gelesen.
