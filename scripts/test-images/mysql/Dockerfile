FROM mysql:8.4.13@sha256:8c233bad33d520a7aae1c1e619c3a9775f4a1ba2d463d692fada04ec7f40be00

# The server contracts do not use MySQL Shell or its bundled Python environment.
RUN rpm -e mysql-shell \
    && microdnf install -y \
        libzstd-1.5.5-1.el9_9.1 \
        openssl-3.5.10-1.0.1.el9_9 \
        openssl-libs-3.5.10-1.0.1.el9_9 \
        sqlite-libs-3.34.1-12.el9_9 \
        zstd-1.5.5-1.el9_9.1 \
    && microdnf clean all

# Disposable volumes belong to the database user, so the entrypoint never switches users.
RUN rm /usr/local/bin/gosu
USER mysql
