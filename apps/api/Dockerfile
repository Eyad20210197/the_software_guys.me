FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
COPY apps/web/package.json apps/web/package.json
COPY apps/api/package.json apps/api/package.json
RUN npm ci --omit=dev --workspace @softwareguys/api
COPY --chown=node:node apps/api apps/api
RUN mkdir -p apps/api/uploads/projects && chown -R node:node apps/api/uploads
USER node
EXPOSE 4000
CMD ["node", "apps/api/src/server.js"]
