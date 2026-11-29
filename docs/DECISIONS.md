# Decisions

Short architecture decision records. Add a new entry when a choice affects module
boundaries, persisted settings, supported platforms, or fork policy.

Format: context, decision, consequences, status.

## AD-01 Standalone fork

- Context: Our fork diverged too far from the original project to track it.
- Decision: Treat `origin` as the source of truth. Keep `upstream` as read-only
  history. No automatic upstream merge.
- Consequences: Ports must be explicit and verified. See `docs/FORK_POLICY.md`.
- Status: accepted, 2026-11-29.

## AD-02 Branch integration base

- Context: Six unmerged branches contained tests, modules, i18n, performance work,
  and the issue-5 calculation fix. Several branches were ancestors of one another.
- Decision: Merge `fix/issue-5-adhan-angles`, then `feat/ego-compliance` (which
  already contains `fix/surgical`, `refactor/modules`, and `perf/faster`), then
  `refactor/modernize-extension`. Keep issue-5 correctness over branch age.
- Consequences: All branch tips are ancestors of `main`. Conflict resolutions
  preserved the corrected method angles and Tunisia method 15.
- Status: accepted, 2026-11-29.

## AD-03 Shared method mapping

- Context: Country-to-method logic was duplicated in `prefs.js` and
  `logic/location.js`, and drifted during merges.
- Decision: Keep a single pure module `logic/methods.js`, imported by both shell and
  preferences code.
- Consequences: New method mappings have one edit point and can be unit tested
  under plain `gjs`.
- Status: accepted, 2026-11-29.

## AD-04 Timezone is effective

- Context: The `timezone` setting was stored and displayed but ignored by both the
  API cache and the offline calculator.
- Decision: Include timezone in the API cache key and request; use its IANA offset
  for offline calculation, falling back to the system offset when invalid.
- Consequences: Users traveling or using a non-system timezone get correct times.
  DST transition days remain a known limitation (KI-04).
- Status: accepted, 2026-11-29.

## AD-05 Tracked compiled schema

- Context: `schemas/gschemas.compiled` was ignored by git while CI tried to diff it
  after regeneration.
- Decision: Track the compiled schema and keep it in sync with the XML.
- Consequences: Schema changes require committing both files. The check in
  `docs/VERIFICATION.md` is authoritative.
- Status: accepted, 2026-11-29.

## AD-06 Method angle baseline

- Context: The advanced branches used older Fajr/Isha angles and lacked method 15.
- Decision: Use the issue-5 angle table as the baseline during all conflict
  resolutions.
- Consequences: Any future merge must preserve those values; verify
  `logic/offlineCalc.js:15-31` after conflicts.
- Status: accepted, 2026-11-29.

## AD-07 Documentation layout

- Context: Agents need project rules without a single growing file.
- Decision: Keep `AGENTS.md` as a short index; put specifics in six focused files
  under `docs/`.
- Consequences: Update the owning doc, not the index, unless the workflow or safety
  rules change. Check `docs/KNOWN_ISSUES.md` before reporting a known bug.
- Status: accepted, 2026-11-29.

## AD-08 Rebrand to Namaz Times

- Context: The fork diverged too far from the original project to keep its name,
  UUID, schema, or cache identity.
- Decision: Clean break to `namaz-times@ashik-maybe`, schema
  `org.gnome.shell.extensions.namaztimes`, cache dir `namaztimes`, gettext domain
  `namaz-times@ashik-maybe`, and repo `ashik-maybe/gnome-shell-extension-namaz-times`.
  No settings migration. Users reinstall and reconfigure.
- Consequences: Old settings and cached times are abandoned. Existing extensions
  must be uninstalled. Documentation and zip names use the new identity.
- Status: accepted, 2026-11-29.

## AD-09 Remove Quran player

- Context: The extension is named Namaz Times. Its goal is showing prayer times.
  Quran streaming adds a large feature surface and two external services.
- Decision: Remove the Quran menu section, playback engine, reciter/translation
  settings, and the four related GSettings keys in version 2. Keep all prayer-time
  calculation, display, Hijri, notification, and Adhan features.
- Consequences: No calls to `api.alquran.cloud` or `everyayah.com`. Adhan and
  notification audio remain. Users lose the Quran player.
- Status: accepted, 2026-11-29.

## AD-10 Lean runtime pass

- Context: Idle CPU and memory matter on low-end desktops.
- Decision: Split the 60-second refresh into a light countdown tick and a full
  refresh; key alarms by absolute timestamp; create Soup and audio services lazily;
  guard unchanged label writes; reuse the beep pipeline; clear night-time memo on
  rollover; skip IP geolocation when coordinates exist.
- Consequences: Countdown stays live with minimal work. No features removed.
- Status: accepted, 2026-11-29.

## AD-11 Popup and preferences redesign

- Context: The flat menu did not make the next prayer prominent, and preferences
  mixed calculation with appearance.
- Decision: Add a summary block and five-row prayer grid, move night times into a
  More submenu, accent the next row, and regroup preferences into Prayer Times,
  Alerts, and Appearance. Move typography into `stylesheet.css`.
- Consequences: Clearer hierarchy, theme-overridable styling, and a smaller first
  view. Manual UI smoke matrix is required before release.
- Status: accepted, 2026-11-29.

## AD-12 Universal release artifacts

- Context: Distro packages add version baselines, dependency matrices, and signing
  obligations that a small extension does not need.
- Decision: Tag-driven releases attach the universal GNOME Shell zip and a source
  archive only. No `.deb` or `.rpm`. EGO submission stays manual.
- Consequences: One artifact works across supported GNOME Shell versions. Users
  install with `gnome-extensions install`.
- Status: accepted, 2026-11-29.

## AD-13 v2.0.0 release

- Context: Rebrand, Quran removal, performance work, UI redesign, and packaging fix
  are complete.
- Decision: Tag `v2.0.0`; workflow publishes `Namaz Times v2.0.0` with zip and source
  archive; historical `v1.*` tags pushed for continuity.
- Consequences: GitHub Releases is the primary distribution channel.
- Status: accepted, 2026-11-29.

## AD-14 English and Bangla only

- Context: The extension is named Namaz Times and targets Bengali-speaking users.
  Arabic UI strings, RTL/bidi code, and Arabic-Indic numerals add surface without
  serving the primary audience.
- Decision: Remove Arabic UI entirely. Use English and Bangla only, with Bengali
  script prayer names, Hijri months, and messages. Use Latin digits in both
  languages and store translations as manual `_t(en, bn)` pairs.
- Consequences: `use-arabic-numbers` and `isolateTime()` are gone. No gettext
  `.po`/`.mo` build step. `language-index` is now `0=English, 1=Bangla`.
- Status: accepted, 2026-11-29.
