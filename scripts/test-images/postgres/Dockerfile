FROM postgres:17.12-alpine@sha256:f9cf3e1f0066f0eb0c48707d864f0ac5941e9ff454a072077d97a4d278d07d73 AS upstream

FROM alpine:3.25.0@sha256:69447917796609cfd4bc55d0e4989e311549510ca3c5ee4eb768e25dce5f78bc

# Use Alpine's server packages with the official image's initialization script.
COPY --from=upstream /usr/local/bin/docker-entrypoint.sh /usr/local/bin/
ENV PGDATA=/var/lib/postgresql/data PG_MAJOR=17 LANG=en_US.utf8
RUN apk add --no-cache bash=5.3.9-r2 postgresql17=17.12-r1 postgresql17-contrib=17.12-r1 tzdata=2026f-r0 \
    && mkdir -p "$PGDATA" /run/postgresql /docker-entrypoint-initdb.d \
    && chown postgres:postgres "$PGDATA" /run/postgresql

USER postgres
EXPOSE 5432
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["postgres", "-c", "listen_addresses=*"]
