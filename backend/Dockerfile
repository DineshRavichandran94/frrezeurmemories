FROM node:20-alpine AS web-build
WORKDIR /workspace
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.js tailwind.config.js postcss.config.js ./
COPY src ./src
COPY admin ./admin
COPY public ./public
RUN npm run build

FROM node:20-alpine
ENV NODE_ENV=production
ENV WEB_DIST_DIR=dist
WORKDIR /app
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY backend/migrations ./migrations
COPY backend/seeders ./seeders
COPY backend/src ./src
RUN mkdir -p /src/data
COPY src/data/site.js /src/data/site.js
COPY --from=web-build /workspace/dist ./dist
RUN mkdir -p storage/uploads && chown -R node:node /app
USER node
EXPOSE 4000
CMD ["node", "src/server.js"]
