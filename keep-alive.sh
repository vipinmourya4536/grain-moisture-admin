#!/bin/bash
cd /home/z/my-project
while true; do
  echo "[$(date)] Starting server..." >> /tmp/keepalive.log
  node --max-old-space-size=512 node_modules/.bin/next dev -p 3000 >> /tmp/next-server.log 2>&1
  EXIT_CODE=$?
  echo "[$(date)] Server exited with code $EXIT_CODE, restarting in 2s..." >> /tmp/keepalive.log
  sleep 2
done