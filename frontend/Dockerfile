# ---- Build stage ----
FROM node:22-alpine AS build
WORKDIR /app

# Install dependencies (cached layer)
COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile

# Build the static site
COPY . .
RUN yarn build

# ---- Runtime stage (nginx serves static files + proxies /api to backend) ----
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
