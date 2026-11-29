FROM debian:bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive \
    HOME=/tmp \
    XDG_CACHE_HOME=/tmp/.cache \
    XDG_CONFIG_HOME=/tmp/.config \
    XDG_RUNTIME_DIR=/tmp

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates \
        git \
        gjs \
        libglib2.0-bin \
        nodejs \
        gnome-shell \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /workspace

CMD ["bash"]
