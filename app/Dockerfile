# App
FROM oven/bun:1.3.2 AS app-build

WORKDIR /app

COPY ./ ./frontend

WORKDIR /app/frontend

RUN bun install --frozen-lockfile

RUN bun run build

FROM nginx:stable-alpine AS app-runtime

COPY --from=app-build /app/frontend/build /usr/share/nginx/html

COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]