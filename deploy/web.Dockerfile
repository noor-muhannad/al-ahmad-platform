FROM node:22-slim AS build
WORKDIR /app
COPY app/ .
ENV API_BASE_URL=/api
RUN bash scripts/prepare-web.sh

FROM nginx:1.28-alpine
COPY deploy/nginx-main.conf /etc/nginx/nginx.conf
COPY deploy/app.inc /etc/nginx/app.inc
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/www /usr/share/nginx/html
