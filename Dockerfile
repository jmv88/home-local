# Home: one image, two processes (HomeKit side in Python/aiohomekit, web app in Node 22).
# Needs host networking for HomeKit discovery (mDNS):  docker compose up -d
FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pip tini nmap \
 && pip3 install --no-cache-dir --break-system-packages "aiohomekit>=3.2,<5" "pyatv>=0.16,<1" \
 && F=$(python3 -c "import aiohomekit,os;print(os.path.dirname(aiohomekit.__file__))")/controller/ip/connection.py \
 && sed -i 's/loop.time() + 30, self._handle_timeout/loop.time() + 120, self._handle_timeout/' "$F" \
 && apt-get purge -y python3-pip && apt-get autoremove -y && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json ./
COPY app ./app
COPY hk ./hk
COPY public ./public
COPY start.sh ./
ENV PORT=3099 HK_PORT=3098 HK_URL=http://127.0.0.1:3098 DATA=/data HK_DATA=/data/homekit EVENT_URL=http://127.0.0.1:3099/internal/hk-event NODE_NO_WARNINGS=1
VOLUME /data
EXPOSE 3099
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["sh", "/app/start.sh"]
