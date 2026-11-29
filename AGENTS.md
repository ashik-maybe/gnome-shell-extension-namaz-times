# AGENTS.md

Entry point for AI coding agents. Read the linked docs before changing code. This
file is an index; keep project specifics in `docs/`.

## Identity

Standalone fork of **Namaz Times**, a GNOME Shell extension.

- `origin` (`ashik-maybe/gnome-shell-extension-namaz-times`) is our repository.
- `upstream` (`MazenMohamed203/SalaatprayertimesGnome`) is historical reference only.
- Do not merge from `upstream` automatically. Port changes only by explicit request,
  with verification. See `docs/FORK_POLICY.md`.

## Current state

- Version `3` is next; `v2.0.0` is the published release. The Quran player was
  removed in v2.
- UI languages are English and Bangla only. Latin digits are used in both.
- Releases attach a universal extension zip and a source archive. No `.deb` or
  `.rpm` packages; EGO publishing stays manual.
- The popup has a next-prayer summary, a five-row prayer grid, and a More
  submenu for night times.
- The 60-second timer is a light heartbeat: countdown and pre-notifications only.
  Full UI refresh happens on data, settings, or date changes.

## Priorities

1. Correctness of prayer times, Hijri date, alarms, and audio.
2. Maintainability and clear module boundaries.
3. Minimal diff.
4. Speed.

A higher priority wins when priorities conflict.

## Rules

- Inspect code before editing it. Search first; read the relevant range.
- State a plan before non-trivial work. Wait for approval when in plan mode.
- One concern per change. Preserve surrounding style and behavior.
- Never weaken a test. Never invent a result. Claim success only with fresh
  evidence from a command you ran.
- Report findings with `file:line` references, then the proposed fix.
- Prefer small, reversible edits. Do not refactor unrelated code.
- If a change touches shared config, schemas, or public behavior, run the full
  verify gate, not just the narrow command.

## Verification

Run the narrowest command first. Full gate:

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

See `docs/VERIFICATION.md` for manual smoke steps and the definition of done.

## Safety

- Never commit secrets.
- Do not push unless the user asks.
- Ask before destructive commands (`git reset --hard`, `git clean -f`, broad `rm -rf`).
- Keep `schemas/gschemas.compiled` tracked and in sync with the XML.

## Docs index

- `docs/ARCHITECTURE.md` — module map, data flow, lifecycle, constraints.
- `docs/VERIFICATION.md` — commands, smoke tests, definition of done.
- `docs/TESTING.md` — test conventions and coverage targets.
- `docs/FORK_POLICY.md` — remote roles, branch history, cherry-pick rules.
- `docs/KNOWN_ISSUES.md` — prioritized defect register.
- `docs/DECISIONS.md` — architecture and policy decisions.
