# ---- Backend container (Node.js REST API + image studio) ----
FROM node:20-alpine

# fonts for deterministic Persian spec-poster rendering (librsvg/pango)
RUN apk add --no-cache fontconfig font-noto

WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY server.js ./
COPY mediastudio.js ./

EXPOSE 3000
CMD ["node", "server.js"]
