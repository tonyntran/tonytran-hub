FROM node:24-alpine
WORKDIR /app
# config/ is mounted at run time, never baked into the image.
COPY server.ts page.html ./
USER node
CMD ["node", "server.ts"]
