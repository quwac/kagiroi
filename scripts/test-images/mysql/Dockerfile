FROM mysql:8.4.13.1@sha256:2eefa37102820b382a2655dd5f0d3c237dc9e7101881cf8606f0552b134676ac

# The server contracts do not use MySQL Shell or its bundled Python environment.
RUN rpm -e mysql-shell \
    && microdnf install -y --disablerepo='*' --enablerepo=ol9_baseos_latest \
        glibc-2.34-290.0.1.el9_9.3 \
        glibc-common-2.34-290.0.1.el9_9.3 \
        glibc-minimal-langpack-2.34-290.0.1.el9_9.3 \
        libxml2-2.9.13-18.el9_9.2 \
    && microdnf clean all

# Disposable volumes belong to the database user, so the entrypoint never switches users.
RUN rm /usr/local/bin/gosu
USER mysql
