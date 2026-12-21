FROM mcr.microsoft.com/mssql/server:2022-CU28-GDR1-ubuntu-22.04@sha256:aa8b3d8c1fcfbc2613c30c9f47df4cdb83cca7d1af3793809be23d9268dc8aff

USER root
RUN --mount=type=tmpfs,target=/tmp --mount=type=tmpfs,target=/var/lib/apt/lists \
    --mount=type=tmpfs,target=/var/cache/apt/archives \
    apt-get update \
    && DEBIAN_FRONTEND=noninteractive apt-get install -y --only-upgrade --no-install-recommends \
        libc-bin=2.35-0ubuntu3.19 \
        libc6=2.35-0ubuntu3.19 \
        libc6-dbg=2.35-0ubuntu3.19 \
        locales=2.35-0ubuntu3.19
# The database contracts do not run external scripts through SQL Server Launchpad.
RUN rm /opt/mssql-extensibility/bin/launchpad /opt/mssql/bin/launchpadd /opt/mssql/bin/setnetbr
USER mssql
