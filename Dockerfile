FROM node:26-alpine AS build

ENV NODE_ENV build

USER node
WORKDIR /home/node

COPY package*.json ./
RUN npm ci

COPY --chown=node:node . .
RUN npm run build && npm prune --omit=dev


FROM node:26-alpine

ENV NODE_ENV production

USER node
WORKDIR /home/node

COPY --from=build --chown=node:node /home/node/package*.json ./
COPY --from=build --chown=node:node /home/node/node_modules/ ./node_modules/
COPY --from=build --chown=node:node /home/node/dist/ ./dist/


CMD ["node", "dist/main.js"]
