#!/bin/sh
# HomeKit side restarts by itself if it dies; the web app is the main process.
mkdir -p "$HK_DATA"
( while true; do python3 /app/hk/hk_server.py; echo "hk_server exited, restart in 5 s"; sleep 5; done ) &
exec node /app/app/server.js
