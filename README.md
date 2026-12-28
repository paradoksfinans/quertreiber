# Querlenker

3D-Driftspiel für den Browser mit Karriere, Tuning und offener Welt. Marken- und Modellnamen sowie Logos gehören ihren jeweiligen Inhabern; das Spiel ist ein privates Projekt ohne Verbindung zu den Herstellern.

Die Seite braucht keinen Build. Lokal starten: `python3 -m http.server` und `http://localhost:8000` öffnen.

**Als App aufs iPhone:** Seite in Safari öffnen, auf Teilen tippen, dann „Zum Home-Bildschirm“.

Steuerung am PC: WASD, Leertaste Handbremse, Umschalt Lachgas, C Kamera, M Karte.

**Google-Anmeldung:** Zugangsdaten stehen in `js/config.js`, die Regeln für die Datenbank in `firestore.rules`. Ohne Zugangsdaten bleibt die Anmeldung ausgeblendet.

Nutzt [three.js](https://threejs.org) 0.170 (MIT, siehe `lib/LICENSE`).
