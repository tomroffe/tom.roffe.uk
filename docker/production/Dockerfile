# The app is plain JavaScript, so it is built once on the machine's own
# platform and copied into each image. Nothing runs in the final stage, so
# building for another platform needs no emulation.
FROM --platform=$BUILDPLATFORM node:24-alpine3.25 AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build
# Native code for the build machine only, and unused with the optimiser off.
RUN rm -rf .next/standalone/node_modules/sharp .next/standalone/node_modules/@img

FROM node:24-alpine3.25 AS runner
LABEL org.opencontainers.image.source=https://github.com/tomroffe/tom.roffe.uk
LABEL org.opencontainers.image.description="Tom Roffe's Personal Web Page"
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# https://nextjs.org/docs/app/api-reference/config/next-config-js/output
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

USER node
EXPOSE 3000
CMD ["node", "server.js"]
