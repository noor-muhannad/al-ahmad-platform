#!/bin/bash
# استرجاع نسخة احتياطية:  bash deploy/restore.sh backups/alahmad-....dump
# يستبدل البيانات الحالية كلها، لذلك يطلب تأكيداً ويحفظ نسخة منها أولاً.
set -euo pipefail
FILE="${1:?اكتبي مسار النسخة}"
COMPOSE="docker compose -f docker-compose.yml -f docker-compose.prod.yml"
[ -s "$FILE" ] || { echo "الملف غير موجود: $FILE"; exit 1; }
read -r -p "سيستبدل هذا كل البيانات الحالية. اكتبي (نعم) للمتابعة: " answer
[ "$answer" = "نعم" ] || { echo "أُلغي."; exit 1; }
$COMPOSE exec -T backup sh /backup.sh once
$COMPOSE stop api
$COMPOSE exec -T db pg_restore -U alahmad -d alahmad --clean --if-exists --no-owner --single-transaction < "$FILE"
$COMPOSE start api
echo "تم الاسترجاع."
