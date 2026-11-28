# Provisório: serve uma página estática e repassa /api para o backend.
# Eduarda: quando o React/Vite estiver pronto, troque por build em duas etapas:
#   FROM node:20-alpine AS build
#   WORKDIR /app
#   COPY package*.json ./
#   RUN npm install
#   COPY . .
#   RUN npm run build
#   FROM nginx:alpine
#   COPY --from=build /app/dist /usr/share/nginx/html
#   COPY nginx.conf /etc/nginx/conf.d/default.conf
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html /usr/share/nginx/html/index.html
