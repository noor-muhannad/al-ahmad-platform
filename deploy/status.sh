#!/bin/bash
# نظرة سريعة على الخادم: bash deploy/status.sh
cd "$(dirname "$0")/.."
COMPOSE="docker compose -f docker-compose.yml -f docker-compose.prod.yml"
$COMPOSE ps --format 'table {{.Service}}\t{{.Status}}'
echo; echo "الذاكرة والمعالج:"; docker stats --no-stream --format 'table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}'
echo; echo "القرص:"; df -h / | tail -1
echo; echo "آخر النسخ الاحتياطية:"; ls -1t backups/*.dump 2>/dev/null | head -3 || echo "لا توجد"
echo; echo "أخطاء آخر 24 ساعة:"; $COMPOSE logs --since 24h --no-color 2>&1 | grep -E 'ERROR|FAILED|\[(error|crit|alert)\]' | tail -15 || true
