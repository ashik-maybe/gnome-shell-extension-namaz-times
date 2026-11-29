# Build stage only supplies the canonical gnome-extensions pack binary.
FROM debian:bookworm-slim AS pack-tool

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update \
    && apt-get install -y --no-install-recommends gnome-shell \
    && rm -rf /var/lib/apt/lists/*

# Runtime stage: only test/pack tooling, no desktop session or build toolchain.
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
        libgnome-autoar-0-0 \
        libjson-glib-1.0-0 \
        libarchive13 \
        nodejs \
    && rm -rf /var/lib/apt/lists/*

COPY --from=pack-tool /usr/bin/gnome-extensions /usr/bin/gnome-extensions

WORKDIR /workspace

CMD ["bash"]
