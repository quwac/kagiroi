FROM gvenzl/oracle-free:23.26.4-slim@sha256:48a3d9db7fa7c2a2fdbdf5fff7502c93e807349a2d625718fe61668cc3daa844

USER root
RUN ! grep -RE '^[[:space:]]*gpgcheck[[:space:]]*=[[:space:]]*0' /etc/yum.repos.d \
    && grep -R '^gpgcheck=1$' /etc/yum.repos.d \
    && microdnf install -y \
        krb5-libs-1.18.2-34.0.1.el8_10.1 \
        sqlite-libs-3.26.0-28.el8_10 \
    && microdnf clean all
# The disposable database uses a Docker volume and does not manage logical volumes.
RUN rpm -e lvm2 device-mapper-persistent-data expat
USER oracle
