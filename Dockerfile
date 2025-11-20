FROM node:18 AS build

WORKDIR /usr/src/app

COPY package*.json ./

# Install dependencies including dev dependencies to run TypeScript compiler
RUN npm ci

# Copy source and build
COPY . .
RUN npm --prefix client ci && npm --prefix client run build
RUN npm run build
RUN mkdir -p dist/public && cp -R public/* dist/public/ || true

FROM node:18-alpine AS production

WORKDIR /usr/src/app

# Install only production dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy compiled output from build stage
COPY --from=build /usr/src/app/dist ./dist

ENV NODE_ENV=production
EXPOSE 3000

CMD ["node", "dist/server.js"]