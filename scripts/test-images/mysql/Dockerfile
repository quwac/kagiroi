FROM mysql:8.4.13.1@sha256:40cbe63f35f4ebcf8261d4bf3eceabce8a7d0043fef38b36315206a0c91a60ea

# The server contracts do not use MySQL Shell or its bundled Python environment.
RUN rpm -e mysql-shell \
    && microdnf install -y --disablerepo='*' --enablerepo=ol9_baseos_latest \
        glibc-2.34-290.0.1.el9_9.3 \
        glibc-common-2.34-290.0.1.el9_9.3 \
        glibc-minimal-langpack-2.34-290.0.1.el9_9.3 \
        libxml2-2.9.13-18.el9_9.2 \
        shadow-utils-4.9-17.el9_9.1 \
        sqlite-libs-3.34.1-13.el9_9 \
    && microdnf clean all

# Disposable volumes belong to the database user, so the entrypoint never switches users.
RUN rm /usr/local/bin/gosu
USER mysql
