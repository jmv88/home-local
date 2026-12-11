# Zigbee-Heizkörperthermostate ohne Hersteller-Bridge

Statt einer Bridge pro Marke reicht ein Zigbee-USB-Stick am Raspberry Pi / Mini-PC.

## Einkauf
- USB-Stick, z. B. **Sonoff ZBDongle-E** (ca. 25 EUR) oder ZBDongle-P, SLZB-06, ConBee II/III
- Kurzes USB-Verlängerungskabel (Stick nicht direkt neben USB 3 / WLAN stecken, sonst Funkstörungen)
- Thermostate: alles, was zigbee2mqtt unterstützt, z. B. Sonoff TRVZB, Aqara E1, Bosch BTH-RA,
  Danfoss Ally, Eurotronic Spirit, Moes/Tuya TRV, Popp, Hama. Liste: zigbee2mqtt.io -> Supported devices

## Einrichten
1. Stick einstecken, Pfad prüfen: `ls -l /dev/serial/by-id/`
2. In `docker-compose.yml` bei `zigbee2mqtt` den Pfad unter `devices:` und `SERIAL_PORT` eintragen,
   den Adapter-Typ setzen (ZBDongle-E: `ember`, ZBDongle-P: `zstack`) und bei `home` die Zeile
   `MQTT_URL=mqtt://127.0.0.1:1883` aktivieren.
3. Starten: `docker compose --profile zigbee up -d`
4. In der App: Optionen > Geräte > Zigbee > **Neues Thermostat anlernen**, dann am Thermostat die
   Pairing-Taste drücken (meist 5 Sekunden halten, siehe Anleitung des Thermostats).
5. Nach etwa einer Minute erscheint das Thermostat unter Zuhause. Name ändern: Raum antippen.

## Gut zu wissen
- Thermostate ohne "Aus"-Modus werden für "Aus" auf 5° (Frostschutz) gestellt.
- Tuya/Moes-Thermostate werden auf "manual" gestellt, damit ihr eigener Zeitplan nicht dazwischenfunkt.
- HomeKit-Geräte (tado, Netatmo ...) und Zigbee-Thermostate können gemischt werden.
- Port 1883 nicht im Router freigeben.
