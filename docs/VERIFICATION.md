# Verification

## Commands

Run from the repository root.

### Narrow checks

Use these while iterating on a single pure module or test.

```bash
node --input-type=module --check < logic/prayerCompute.js
gjs -m tests/prayerCompute.test.js
```

### Full gate

Run before merging, on shared config or schema changes, and before claiming done.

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

`glib-compile-schemas` must leave no diff in `schemas/gschemas.compiled`. The
compiled schema is tracked and must be committed with any XML change.

`gnome-extensions pack` writes `/tmp/opencode/namaz-times@ashik-maybe.shell-extension.zip`.
The output directory is outside the repo so the working tree stays clean.

Plain `gnome-extensions pack .` omits subdirectories on this toolchain. Keep the
`--extra-source` flags. Confirm the zip contains `lib/controller.js`, `logic/api.js`,
`assets/audio/Adhan.mp3`, `icon.svg`, `icon.png`, and `stylesheet.css`.

## Manual smoke test

Automated checks do not exercise GNOME Shell. Before release, or after UI, alarm,
audio, or settings changes:

1. Install the packed extension and enable it in GNOME Extensions.
2. Confirm the top bar shows the next prayer and a countdown or absolute time.
3. Open the menu; confirm five prayer rows, Hijri date, and optional night times.
4. Open Preferences; change location mode, calculation method, offsets, language,
   and top bar placement. Confirm the widget updates and survives a Shell restart.
5. Set a prayer time one minute out with notifications and Adhan enabled. Confirm
   the notification and audio.
6. Confirm the menu has no Quran section and Preferences has no Quran page.
7. Disable the extension. Confirm no errors in `journalctl -f` and no stray timer
   or audio playback.

## Definition of done

A change is done when all of the following hold:

- The narrow check passed first, then the full gate passed with fresh output.
- Manual smoke test passed for any Shell-visible behavior.
- `git status` contains only intended files.
- `schemas/gschemas.compiled` matches the XML when the schema changed.
- Findings are reported with exact commands and outcomes.

Do not report success from an old run or from a command you did not execute.

## Known CI gap

`.github/workflows/ci.yml` currently checks syntax only for `lib/controller.js`,
not all `lib/*.js` files. Until fixed, run the full gate locally. See
`docs/KNOWN_ISSUES.md`.
