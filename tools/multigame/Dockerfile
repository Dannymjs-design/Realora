# The multi-game tester as an always-on service (Railway or any Docker host). Build from the repository's root:
#   docker build -f tools/multigame/Dockerfile .
# Mount a volume at /data (the Real sign-in, the shared storage and the reports live there) and set ANTHROPIC_API_KEY and TESTER_KEY.
FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends chromium fonts-liberation fonts-noto-color-emoji ca-certificates \
  && rm -rf /var/lib/apt/lists/*
ENV PUPPETEER_SKIP_DOWNLOAD=1 PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium DATA_DIR=/data \
    SCRIPT_URL=https://raw.githubusercontent.com/Dannymjs-design/Realora/main/real-predictor.user.js
WORKDIR /app
COPY tools/multigame/package.json tools/multigame/
RUN cd tools/multigame && npm install --omit=dev
COPY real-predictor.user.js ./
COPY tools/multigame tools/multigame
CMD ["node", "tools/multigame/run.js", "serve"]
