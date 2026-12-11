#!/bin/sh
# Home Helfer: runs Home inside your house so it can see the devices on your Wi-Fi.
# One command (Raspberry Pi, Linux PC, NAS with Docker):
#   curl -fsSL https://home.jurma.site/install.sh | sh
# Free, no account needed for the install itself. Re-running it updates Home and keeps your data.
set -eu
BASE="${HOME_BASE:-https://home.jurma.site}"
DIR="${HOME_DIR:-$HOME/home-app}"
PORT="${HOME_PORT:-3099}"
NAME="${HOME_NAME:-home}"
HKPORT="${HOME_HK_PORT:-3098}"
SETUP=$(printf %s "${HOME_SETUP:-}" | tr -cd 'a-z,:')   # answers from the setup wizard, e.g. ro:heat,light:pi:r

say() { printf '%s\n' "$*"; }
die() { say ""; say "FEHLER / ERROR: $*"; exit 1; }

command -v docker >/dev/null 2>&1 || die "Docker fehlt. Installieren mit:  curl -fsSL https://get.docker.com | sudo sh   (danach dieses Kommando noch einmal ausfuehren)
Docker is missing. Install it with the command above, then run this command again."
D="docker"
if ! docker info >/dev/null 2>&1; then
  if command -v sudo >/dev/null 2>&1 && sudo docker info >/dev/null 2>&1; then D="sudo docker"; else die "Docker laeuft nicht oder keine Rechte (sudo). / Docker is not running or no permission."; fi
fi
case "$(uname -s)" in Linux) ;; *) say "Hinweis: Home braucht das Heimnetz direkt (host network). Am besten auf Linux, Raspberry Pi oder NAS. / Best on Linux, Raspberry Pi or NAS." ;; esac

say "1/3  Home herunterladen / downloading Home ..."
mkdir -p "$DIR/src" "$DIR/data"
TMP="$DIR/src.tar.gz"
curl -fsSL "$BASE/install/home.tar.gz" -o "$TMP" || die "Download fehlgeschlagen / download failed"
rm -rf "$DIR/src" && mkdir -p "$DIR/src" && tar -xzf "$TMP" -C "$DIR/src" && rm -f "$TMP"

say "2/3  Home bauen (einige Minuten beim ersten Mal) / building Home (a few minutes the first time) ..."
$D build -q -t home-local:latest "$DIR/src" >/dev/null || die "Bauen fehlgeschlagen / build failed"

say "3/3  Home starten / starting Home ..."
$D rm -f "$NAME" >/dev/null 2>&1 || true
$D run -d --name "$NAME" --network host --restart unless-stopped \
  -e PORT="$PORT" -e HK_PORT="$HKPORT" -e HK_URL="http://127.0.0.1:$HKPORT" -e EVENT_URL="http://127.0.0.1:$PORT/internal/hk-event" -e TZ="${TZ:-Europe/Berlin}" -e CLOUD_URL="$BASE" -e SETUP="$SETUP" \
  -v "$DIR/data:/data" home-local:latest >/dev/null || die "Start fehlgeschlagen / start failed"

IP=$(hostname -I 2>/dev/null | awk '{print $1}')
[ -n "$IP" ] || IP=$(ip route get 1.1.1.1 2>/dev/null | awk '{for(i=1;i<=NF;i++) if($i=="src") print $(i+1)}')
[ -n "$IP" ] || IP="<IP-dieses-Geraets>"
i=0; until curl -fs "http://127.0.0.1:$PORT/api/hello" >/dev/null 2>&1; do i=$((i+1)); [ $i -gt 30 ] && break; sleep 1; done

say ""
say "Fertig. Home laeuft und sieht jetzt dein WLAN. / Done. Home runs and now sees your Wi-Fi."
say ""
say "  Jetzt im Browser oeffnen / open in the browser:  http://$IP:$PORT"
say "  Dort: Einstellungen > Fernzugriff > mit deinem home.jurma.site-Konto anmelden."
say "  Then: Settings > Remote access > sign in with your home.jurma.site account."
say "  Danach steuerst du alles auch von unterwegs ueber home.jurma.site."
say ""
say "  Aktualisieren / update:  dasselbe Kommando noch einmal / run the same command again"
say "  Entfernen / remove:      docker rm -f $NAME"
