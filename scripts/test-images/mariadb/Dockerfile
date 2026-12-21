FROM mariadb:11.8.10@sha256:2b25eed044d8a905fc485627cd479a424b44561ae5f5a39b63cc3e89edbb20d8

RUN --mount=type=tmpfs,target=/tmp --mount=type=tmpfs,target=/var/lib/apt/lists \
    --mount=type=tmpfs,target=/var/cache/apt/archives \
    shadow_version=1:4.13+dfsg1-4ubuntu3.4 \
    && apt-get update \
    && DEBIAN_FRONTEND=noninteractive apt-get install -y --only-upgrade --no-install-recommends \
        login="$shadow_version" \
        passwd="$shadow_version"

# Disposable volumes belong to the database user, so the entrypoint never switches users.
RUN rm /usr/local/bin/gosu
USER mysql
