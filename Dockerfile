# النسخة التجريبية: حاوية واحدة تقدم التطبيق والخادم معاً (Render أو أي استضافة Docker).
# للموسم الحقيقي استعملي docker-compose.prod.yml.
FROM node:22-slim AS build
WORKDIR /src
COPY app/ app/
RUN cd app && API_BASE_URL=/api TRIAL=1 bash scripts/prepare-web.sh
COPY backend/ backend/
RUN cd backend && npm ci && npm run build && npm prune --omit=dev

FROM node:22-slim
WORKDIR /srv
ENV NODE_ENV=production WEB_DIR=/srv/www
COPY --from=build /src/backend/node_modules ./node_modules
COPY --from=build /src/backend/dist ./dist
COPY --from=build /src/backend/migrations ./migrations
COPY --from=build /src/app/www ./www
USER node
EXPOSE 8080
CMD ["node", "dist/main.js"]
