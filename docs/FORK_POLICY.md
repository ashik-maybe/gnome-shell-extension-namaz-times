# Fork Policy

## Status

This repository is the standalone fork. It is no longer maintained as a tracking
fork of the original project.

## Remotes

| Remote | Repository | Role |
| --- | --- | --- |
| `origin` | `ashik-maybe/gnome-shell-extension-namaz-times` | Our source of truth. Push only here when asked. |
| `upstream` | `MazenMohamed203/SalaatprayertimesGnome` | Historical reference. Read-only. |

Do not merge from `upstream` automatically. If a user wants a fix from upstream,
port it as a cherry-pick or a fresh implementation, then run the full verify gate.

## Branch integration

All fork branches were merged into `main` on 2026-11-29. Every branch tip is an
ancestor of `main`:

| Branch | Integration commit |
| --- | --- |
| `fix/issue-5-adhan-angles` | `f656af6` |
| `feat/ego-compliance` (includes `fix/surgical`, `refactor/modules`, `perf/faster`) | `d237721` |
| `refactor/modernize-extension` | `8c9d030` |

A follow-up fix corrected the offline wrapper calling itself (`d180813`).

Conflict rules used during integration:

- Keep the issue-5 method angles and Tunisia method 15.
- Keep the shared `logic/methods.js` instead of duplicated country mappings.
- Keep relative test imports and tracked compiled schema.

## Cherry-pick rules

Before porting a commit from any other line of development:

1. Record the source commit and what behavior it changes.
2. Check `docs/KNOWN_ISSUES.md` for conflicts with current decisions.
3. Apply the smallest change that preserves current behavior.
4. Run the narrow check, then the full gate from `docs/VERIFICATION.md`.
5. Commit with a message that names the behavior, not the source branch alone.

If a port would reintroduce a fixed regression, stop and report the conflict.

## Branching

- Work from `main` unless the user names another base.
- Use short descriptive branch names, for example `fix/hijri-month-rollover`.
- One concern per branch. Do not mix feature work with mechanical refactors.
- Open a pull request only when asked. Never push without explicit approval.

## Branch pruning

All feature branches were merged into `main` and then deleted locally and on
`origin` on 2026-11-29. Their commits remain reachable from `main`. Only `main`
and the read-only `upstream/main` remain.

## Release tags

- A `v*` tag triggers `.github/workflows/release.yml`.
- Releases attach the universal extension zip and a source archive.
- Do not add distro packages without a new decision record.
- Historical tags `v1.0.0`, `v1.1.0`, and `v1.2.0` are kept for continuity.
- `v2.0.0` is the published release; version `3` is pending. Bump `metadata.json`
  `version` on each release.
