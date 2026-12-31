# Querlenker

3D-Driftspiel für den Browser mit Karriere, Tuning und offener Welt. Marken- und Modellnamen sowie Logos gehören ihren jeweiligen Inhabern; das Spiel ist ein privates Projekt ohne Verbindung zu den Herstellern.

Die Seite braucht keinen Build. Lokal starten: `python3 -m http.server` und `http://localhost:8000` öffnen.

**Als App aufs iPhone:** Seite in Safari öffnen, auf Teilen tippen, dann „Zum Home-Bildschirm“.

Steuerung am PC: WASD, Leertaste Handbremse, Umschalt Lachgas, C Kamera, M Karte.

**Google-Anmeldung:** Zugangsdaten stehen in `js/config.js`, die Regeln für die Datenbank in `firestore.rules`. Ohne Zugangsdaten bleibt die Anmeldung ausgeblendet.

**Online-Rangliste:** `js/rang.js`. Öffentlich lesbar sind nur Anzeigename, Bestwert, Auto und Zeitpunkt, und nur von Spielern, die sich selbst eingetragen haben. Sichtbar wird sie im Spiel erst, wenn `firestore.rules` in der Firebase-Konsole veröffentlicht ist.

**3D-Modell des BMW M8:** „[2020 BMW M8 Coupe](https://sketchfab.com/3d-models/2020-bmw-m8-coupe-f69bc7c528804552b2ff032d7c1e9fb4)“ von [Outlaw Games™](https://sketchfab.com/WarEntertainment), Lizenz [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/), für das Spiel verändert. `own/brocken8.bin` darf deshalb nur nicht kommerziell genutzt werden.

**3D-Modell des BMW X6 M:** „[BMW X6M Competition Assetto | www.vecarz.com](https://sketchfab.com/3d-models/bmw-x6m-competition-assetto-wwwvecarzcom-3979a908081948e0971f5a5380b60a0f)“ von [vecarz](https://sketchfab.com/heynic), Lizenz [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), für das Spiel verändert.

**3D-Modell des BMW M5 F90:** „[2018 BMW M5](https://sketchfab.com/3d-models/2018-bmw-m5-30fa0c4408bc43be8c3a67c51fcc6184)“ von [Outlaw Games™](https://sketchfab.com/Outlaw_Games), Lizenz [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/), für das Spiel verändert.

**3D-Modell des Bugatti Bolide:** „[Bugatti Bolide 2024 | www.vecarz.com](https://sketchfab.com/3d-models/bugatti-bolide-2024-wwwvecarzcom-8a0b3352bacd494d82927aad5ddd05b6)“ von [vecarz](https://sketchfab.com/heynic), Lizenz [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), für das Spiel verändert.

Nutzt [three.js](https://threejs.org) 0.170 (MIT, siehe `lib/LICENSE`).

**3D-Modell des Lamborghini Aventador SVJ:** „[Lamborghini Aventador SVJ SDC ( FREE )](https://sketchfab.com/3d-models/lamborghini-aventador-svj-sdc-free-784e4656aca649cca55d6b18740a19b2)“ von [SDC PERFORMANCE™️](https://sketchfab.com/Lambo_SC04), Lizenz [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Für das Spiel verändert: zwei Detailstufen, komprimierte Carbon-Textur, getrennte Räder und Bremssättel, angepasste Materialien und Leuchten.

## Eigene 3D-Autos ändern

Die Modelle liegen in `own/*.bin`. Jedes Auto wird erst geladen, wenn es zu sehen ist, und bleibt dann auf dem Gerät gespeichert. Deshalb gilt:

- Nach jeder Änderung an einer `.bin` einmal `node werkzeug/autostand.mjs` ausführen und die neue `js/autostand.js` mit hochladen. Sonst sehen Spieler weiter das alte Modell.
- `own/*.bin` **nicht** in die Liste `FILES` in `sw.js` eintragen, sonst lädt jedes Update wieder alle Autos.
- Anbauteile (Spoiler, Stoßfänger, Hauben, Auspuff und so weiter) werden an jedem 3D-Auto an der echten Karosserie vermessen. Nach jeder neuen oder geänderten `.bin` deshalb auch `node werkzeug/passform.mjs` ausführen und die neue `js/passform.js` mit hochladen. Ohne Eintrag dort bekommt ein Auto keine Anbauteile.
- Ein neues Auto braucht in `js/teilhand.js` die Lage der Serien-Endrohre (`aus`). Dort stehen auch Handkorrekturen und Teile, die an einem Auto nicht passen (`nicht`).
