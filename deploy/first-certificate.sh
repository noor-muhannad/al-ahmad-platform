#!/bin/bash
# شهادة HTTPS الأولى من Let's Encrypt. شغّليه مرة واحدة بعد أن يشير اسم النطاق إلى الخادم.
set -euo pipefail
cd "$(dirname "$0")/.."
set -a; . ./.env; set +a
: "${DOMAIN:?اكتبي DOMAIN في ملف .env}" "${CERT_EMAIL:?اكتبي CERT_EMAIL في ملف .env}"
COMPOSE="docker compose -f docker-compose.yml -f docker-compose.prod.yml"
$COMPOSE stop web 2>/dev/null || true
$COMPOSE run --rm -p 80:80 --entrypoint certbot certbot certonly --standalone -d "$DOMAIN" --email "$CERT_EMAIL" --agree-tos --no-eff-email
# From now on the running site answers the renewal check itself.
$COMPOSE run --rm --entrypoint sed certbot -i 's/^authenticator = standalone/authenticator = webroot/' "/etc/letsencrypt/renewal/$DOMAIN.conf"
echo "الشهادة جاهزة. الآن: $COMPOSE up -d --build"
