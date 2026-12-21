FROM mysql:8.4.13.1@sha256:2eefa37102820b382a2655dd5f0d3c237dc9e7101881cf8606f0552b134676ac

# The server contracts do not use MySQL Shell or its bundled Python environment.
RUN rpm -e mysql-shell

# Disposable volumes belong to the database user, so the entrypoint never switches users.
RUN rm /usr/local/bin/gosu
USER mysql
