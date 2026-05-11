FROM node:24-slim AS deps
WORKDIR /app
COPY package.json package-lock.json* /app/
COPY apps/web/package.json /app/apps/web/package.json
RUN npm install

FROM node:24-slim AS builder
WORKDIR /app
COPY --from=deps /app/node_modules /app/node_modules
COPY --from=deps /app/apps/web/node_modules /app/apps/web/node_modules
COPY package.json /app/package.json
COPY apps/web /app/apps/web
ENV NEXT_PUBLIC_API_URL=http://api:8000
RUN npm --workspace apps/web run build

FROM node:24-slim
WORKDIR /app
COPY --from=builder /app /app
EXPOSE 3000
CMD ["npm", "--workspace", "apps/web", "run", "start"]

