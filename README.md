# Home

[![ci](https://github.com/jmv88/home-local/actions/workflows/ci.yml/badge.svg)](https://github.com/jmv88/home-local/actions/workflows/ci.yml)

Local heating and smart-home control that runs in your own house. Your own room schedules, open-window
detection, presence, savings plan and statistics, without a cloud account and without a subscription.

- **Heating:** radiator thermostats over HomeKit (for example tado, Netatmo, ecobee, Eve) or Zigbee
  radiator thermostats without a vendor bridge (USB stick + zigbee2mqtt), or Matter thermostats (tado X, Eve Thermo, Aqara).
- **Switching over:** take your schedule over once from the tado app (V3/V3+) or the Netatmo Energy app.
- **Devices:** Matter (any brand with the Matter logo), Shelly, Tasmota, WLED, Philips Hue, FRITZ!Box and
  FRITZ!DECT, cameras (snapshot URL or go2rtc).
- **Everything local:** the app talks to the devices on your home network. It keeps working when the
  internet is down.
- **If Home stops:** Settings > If Home stops shows what every room does when the computer running Home
  is off. You can copy Home's week plan into the tado app, so tado keeps heating by your plan, and get a mail
  from the portal when Home cannot be reached for more than an hour (both optional).
- **Languages:** German, English, Romanian.

<p>
<img src="docs/screenshots/home.png" width="190" alt="Home screen">
<img src="docs/screenshots/rooms.png" width="190" alt="Rooms">
<img src="docs/screenshots/room.png" width="190" alt="One room">
<img src="docs/screenshots/devices.png" width="190" alt="Devices">
<img src="docs/screenshots/save.png" width="190" alt="Saving plan">
</p>

**Live demo (no install, nothing to sign up for):** https://demo-heizung.jurma.site/?lang=en (German: https://demo-heizung.jurma.site)

Screenshots from the built-in demo house (`PUBLIC_DEMO=1`, simulated devices).

## Install

With Docker (Raspberry Pi, Linux PC, NAS). Home needs host networking to find HomeKit devices and phones
on the home network:

```sh
git clone https://github.com/jmv88/home-local.git && cd home-local
docker compose up -d
```

This pulls the ready-made image `ghcr.io/jmv88/home-local` (amd64 and arm64, e.g. Raspberry Pi 4/5 with a 64-bit OS;
built and tested on GitHub for every change). Update: `docker compose pull && docker compose up -d`.

Then open `http://<this-machine>:3099` on the home network and create the first account.

Raspberry Pi without a screen or keyboard: the portal's setup wizard (option Raspberry Pi) makes two first-boot files
(`user-data`, `network-config`) for a freshly written Raspberry Pi OS Lite (64-bit, Trixie or newer) card. Copy them onto
the `bootfs` drive; on the first start the Pi installs Docker and Home by itself (log: `/var/log/home-install.log`).

Optional extras in `docker-compose.yml`: Matter (`--profile matter`) and Zigbee (`--profile zigbee`, see
`docs/zigbee.md`).

Ad and tracking filter for the whole house (DNS, off until switched on in Settings): with Docker add
`DNS_LISTEN=0.0.0.0:53` to the environment and `53:53/udp` + `53:53/tcp` to the ports of the home service, then enter
this machine as DNS server in the router (FRITZ!Box: preferred this machine, alternative 9.9.9.9, so the internet keeps
working if Home is down). Without it, Home listens on `127.0.0.1:5335` for a local DNS server in front (dnsmasq,
Unbound) to forward to.

Without Docker: Node.js 22.5 or newer and Python 3 with `aiohomekit`:

```sh
pip3 install "aiohomekit>=3.2,<5"
HK_DATA=./data/homekit HK_PORT=3098 python3 hk/hk_server.py &
npm start
```

## Home Assistant

Already using Home Assistant? Two ways:

- **Home Heizung integration** (native, install via HACS): the heating brain of Home inside Home Assistant, on the
  thermostats you already have there (tado, Netatmo, Homematic IP, Bosch, Shelly TRV, Zigbee, generic_thermostat ...).
  Per room it learns the warm-up speed (slower on cold days) and how fast the room cools down (insulation), shows the
  preheat time to comfort and, only where you switch it on, preheats so the room is warm on time and lowers early at
  the end. A temperature changed by hand is left alone until the next plan change; a thermostat that is off stays off.
  Install: HACS > Integrations > three dots > Custom repositories > `https://github.com/jmv88/home-local`, category
  Integration > Download > restart > Settings > Devices & services > Add integration > Home Heizung.
  Manual: copy `custom_components/home_heizung` into `config/custom_components/`. Tests: `python -m pytest`
  (official HA test kit, same cases as Home's own tests).
  <p><img src="docs/screenshots/ha-room.png" width="560" alt="Home Heizung: a room in Home Assistant with learned warm-up speed, insulation, preheat time and setpoint">
  <img src="docs/screenshots/ha-options.png" width="260" alt="Home Heizung: room options with schedule helper, preheating, early lowering and window sensors"></p>
- **Home next to Home Assistant:** Settings > Home Assistant (MQTT) in Home shows every room in Home Assistant as a
  thermostat that can be set there too.

Everything stays local. No cloud, no account, no AI at runtime: fixed, testable rules.

## Configuration

Everything is set in the app. A few environment variables for special setups:

| Variable | Meaning |
|---|---|
| `PORT` | web port, default 3099 |
| `DATA` | data folder (database, HomeKit pairings) |
| `LAN_LISTEN` | second address on the home network, e.g. `192.168.1.20:3098` |
| `CLOUD=off` | hide the optional remote-access portal |
| `UPDATE_URL=off`, `PRICES_URL=off` | no update check, no dynamic power prices |
| `REGISTER_ANYWHERE=1` | allow creating the first account from outside the home network (default: only home network / VPN) |

## Backup

Settings > Backup downloads one file with the database (without login sessions) and the HomeKit pairing keys, and restores it.
Home also writes one every week to `data/backups` (the newest 4 are kept). Zigbee and Matter keep their own folders
(`zigbee-data`, `matter-data`): copy those too when you move to a new machine.

## Tests

```sh
npm test
```

## Remote access (optional)

Home runs fully without it. If you want to use Home on the go without opening a port in your router,
the app can link to the free portal at home.jurma.site (Settings > Remote access). You can also run
Home behind your own VPN or reverse proxy instead.

## Support the project

Home is free, with every function, no subscription and no ads. If it saves you money on heating and you
want to give something back: [donate via PayPal](https://paypal.me/jmv88). Optional, and thank you.

## Licence

GNU Affero General Public License v3.0 or later, see `LICENSE`. If you run a modified version as a
service for other people, you have to offer them its source code.

Home is an independent project. It is not affiliated with or endorsed by tado GmbH, Apple, Netatmo,
ecobee, Eve, Signify, AVM or any other maker named here; their names only say which devices work with it.
