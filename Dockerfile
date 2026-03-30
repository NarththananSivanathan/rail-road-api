FROM node:20-alpine AS base
WORKDIR /usr/src/app
COPY package*.json ./

# Dépendances (prod)
FROM base AS deps-prod
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev

# Image de production
FROM node:20-alpine AS prod
WORKDIR /usr/src/app

# Sécurité : utilisateur non-root
RUN addgroup -S nodejs && adduser -S node -G nodejs
USER node

# Déps + code
COPY --from=deps-prod /usr/src/app/node_modules ./node_modules
COPY --chown=node:node . .

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

# Doit correspondre à "start": "node src/server.js"
CMD ["npm","start"]

# Image de développement (hot reload)
FROM node:20-alpine AS dev
WORKDIR /usr/src/app
ENV NODE_ENV=development

COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm npm install

EXPOSE 3000
CMD ["npm","run","dev"]
