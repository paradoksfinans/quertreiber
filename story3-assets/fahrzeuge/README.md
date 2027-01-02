# Story 3 – Fahrzeug-Asset-Depot (Türkei)

Nur Vorbereitung. Keine Registrierung in cars.js, kein Autohaus-/Garageneintrag, keine Mission, kein Loader, keine Änderung an main, Pilot oder Service Worker. Alle acht Modelle sind in manifest.json erfasst; vier vollständige Originaldateien wurden unverändert in 8-MiB-Teile archiviert, damit sie unter die Uploadgrenze des Connectors passen. Jedes Teil wurde gegen die Git-Blob-SHA des Originals abgeglichen. Die SHA-256-Prüfsumme der Gesamtdatei steht im Manifest. Die Darstellung, Rad-/Materialstruktur und Performance sind noch nicht geprüft.

## Wiederzusammenfügen (erst bei späterer Integration)

Aus diesem Ordner, beispielsweise:
```sh
cat teile/iveco_daily_van_2014.glb.part* > /tmp/iveco_daily_van_2014.glb
sha256sum /tmp/iveco_daily_van_2014.glb
```
Die SHA-256 mit manifest.json vergleichen; für alle anderen archivierten Modelle analog. Keine Verwendung der Teile direkt im Game-Loader.

## Lizenz und Dateistatus

Autor, Quelle und Lizenz kommen aus den GLB-Metadaten. CC-BY-NC-4.0-Modelle sind hier für nichtkommerzielle Entwicklung vorgesehen; eine kommerzielle Nutzung benötigt gesonderte Freigabe. Die Sketchfab-Standardmodelle werden bewusst nicht als frei herunterladbare Rohassets in dieses öffentliche Repository eingestellt, solange deren Weitergaberecht nicht geklärt ist. Drei Dateien haben einen GLB-Header, der mehr Bytes deklariert als tatsächlich vorhanden sind; sie müssen vollständig neu bereitgestellt werden. Das Manifest enthält ihren Status. Keine Datei wurde durch Auffüllen oder Änderung eines Headers als gültig ausgegeben. Die vorhandenen Originaluploads bleiben unangetastet.

- **2014 Toyota Corolla E180 EU (with interior)** — Armored Wave (https://sketchfab.com/armoredwave); CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/); https://sketchfab.com/3d-models/2014-toyota-corolla-e180-eu-with-interior-36f95efb0585464cae43a25a3b3392e8; archived_unverified_render
- **2020 Chevrolet Silverado 1500 RST** — Outlaw Games™ (https://sketchfab.com/Outlaw_Games); CC-BY-NC-4.0 (http://creativecommons.org/licenses/by-nc/4.0/); https://sketchfab.com/3d-models/2020-chevrolet-silverado-1500-rst-d4acf44cf9ea43f086038c9cd0e3bd0d; archived_unverified_render
- **Fiat Tipo / Egea** — KOElkastasbers (https://sketchfab.com/koelkastasbers); SKETCHFAB Standard (https://sketchfab.com/licenses); https://sketchfab.com/3d-models/fiat-tipo-egea-d08a2c634d814a3194265a7a733b76e7; pending_public_redistribution_permission
- **Ford F150 Raptor** — Outlaw Games™ (https://sketchfab.com/Outlaw_Games); CC-BY-NC-4.0 (http://creativecommons.org/licenses/by-nc/4.0/); https://sketchfab.com/3d-models/ford-f150-raptor-5bde9684bf6d40e0902ee8e482ad1063; pending_complete_file
- **Iveco Daily Van 2014** — Max (https://sketchfab.com/Max-5532); CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/); https://sketchfab.com/3d-models/iveco-daily-van-2014-30003fba5b074d6eb7bc74fd5e1e7d19; archived_unverified_render
- **Renault Broadway** — ARDmation (https://sketchfab.com/ardmation); CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/); https://sketchfab.com/3d-models/renault-broadway-6cb18fbc481742328e71a59ed5303e62; archived_unverified_render
- **Renault Talisman** — koelkastasbers (https://sketchfab.com/koelkastasbers); SKETCHFAB Standard (https://sketchfab.com/licenses); https://sketchfab.com/3d-models/renault-talisman-ff980ffdbad1418989748fea0ea90ec2; pending_public_redistribution_permission_and_complete_file
- **Shvan '92 - Low poly model** — Daniel Zhabotinsky (https://sketchfab.com/DanielZhabotinsky); CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/); https://sketchfab.com/3d-models/shvan-92-low-poly-model-09d718c9cf72401b8534d265a06a803f; pending_complete_file
