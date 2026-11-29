# Namaz Times

GNOME Shell extension for Islamic prayer times and Adhan notifications.
Supports GNOME Shell 45–53.

This is a standalone fork. It is **not published** on extensions.gnome.org.
The rename is a clean break: uninstall the old extension and set it up again.
Settings do not migrate.

## Install

1. Build or obtain the extension zip:
   ```bash
   git clone https://github.com/ashik-maybe/gnome-shell-extension-namaz-times.git
   cd gnome-shell-extension-namaz-times
   gnome-extensions pack --force \
     --extra-source=lib --extra-source=logic --extra-source=assets \
     --extra-source=icon.svg --extra-source=icon.png --extra-source=LICENSE .
   ```
2. Install the zip:
   ```bash
   gnome-extensions install namaz-times@ashik-maybe.shell-extension.zip
   ```
3. Log out and back in, then enable **Namaz Times** in GNOME Extensions.

## Features

- Next prayer and countdown in the top bar, with a summary block at the top of
  the menu and a five-row prayer grid.
- Optional Midnight and Last Third times in a collapsible More section.
- Adhan at prayer time, with full, 40-second, or 15-second playback, volume
  control, and per-prayer toggles.
- Pre-prayer notifications with an optional sound.
- Hijri date and Islamic occasion labels.
- English and Arabic UI, plus Arabic-Indic numerals.
- Prayer times can be calculated locally once coordinates are set. City lookup
  and IP location need a network connection.

## Configure

Open GNOME Extensions, click the gear for **Namaz Times**, and set:

- location: auto IP, city/country, or exact coordinates and timezone;
- calculation method, juristic school, and per-prayer offsets;
- notifications and Adhan playback under **Alerts**;
- language, numerals, top bar placement, and display format under **Appearance**.

## Releases

Pushing a `v*` tag builds a GitHub Release with two distro-independent assets:

- `namaz-times@ashik-maybe.shell-extension.zip` — install with
  `gnome-extensions install`.
- `namaz-times-v*.tar.gz` — full source archive.

No `.deb` or `.rpm` packages are published. extensions.gnome.org submission stays
manual and separate.

## Development

Agent rules live in `AGENTS.md`. Module boundaries and data flow are in
`docs/ARCHITECTURE.md`. Known defects are tracked in `docs/KNOWN_ISSUES.md`.

Verify a change:

```bash
for f in extension.js prefs.js lib/*.js logic/*.js tests/*.js; do
  node --input-type=module --check < "$f" || exit 1
done
gjs -m tests/offlineCalc.test.js
gjs -m tests/prayerCompute.test.js
glib-compile-schemas schemas
git diff --exit-code schemas/gschemas.compiled
gnome-extensions pack --force --out-dir=/tmp/opencode \
  --extra-source=lib --extra-source=logic --extra-source=assets \
  --extra-source=icon.svg --extra-source=icon.png --extra-source=LICENSE .
```

A lean development container is provided. It includes `gjs`, `glib-compile-schemas`,
`nodejs`, `git`, and `gnome-extensions`:

```bash
podman build -t salat-dev -f Containerfile .
podman run --rm -it --userns=keep-id -v "$PWD:/workspace:Z" -w /workspace salat-dev
```

`--userns=keep-id` maps your host UID into the container. `:Z` relabels the bind
mount for SELinux. With Docker on a non-SELinux system, drop `:Z`:

```bash
docker run --rm -it -v "$PWD:/workspace" -w /workspace salat-dev
```

See `docs/VERIFICATION.md` for the manual smoke test and definition of done.

## License

GPL-2.0. See `LICENSE`.
