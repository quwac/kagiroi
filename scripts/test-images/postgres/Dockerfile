FROM postgres:17.12-alpine@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325 AS upstream

FROM alpine:3.25.1@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e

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
