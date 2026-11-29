# Architecture

## Runtime

- GNOME Shell extension, ESM/GJS, no build or transpile step.
- `metadata.json` declares Shell 45–53.
- `extension.js` constructs `SalatController` in `enable()`, calls `enable()`, and
  tears everything down in `disable()`.

## Core pattern

`SalatController` (`lib/controller.js`) owns services, settings, timers, and signal
connections. All mutable state lives in `SalatState` (`lib/state.js`). The controller
returns a `Proxy` that forwards unknown property reads and writes to `state`, so
helper modules can be bound with `fn.bind(ctrl)` and share one state object.

Do not add new long-lived mutable fields to the controller. Put them in `SalatState`
and expose them through the proxy when a module needs them.

## Modules

| File | Responsibility |
| --- | --- |
| `extension.js` | Extension entry point and lifecycle. |
| `lib/controller.js` | Service setup, signal wiring, timers, `_updateUI()`, teardown. |
| `lib/state.js` | Single source of truth for mutable data and UI handles. |
| `lib/ui.js` | Panel indicator, popup menu, prayer rows, top bar, Hijri display, badges. |
| `lib/prayerTimes.js` | Coordinate resolution, cache invalidation, online/offline time selection. |
| `lib/adhan.js` | Prayer alarm scheduling, notification, Adhan playback, Quran resume. |
| `lib/quranPlayer.js` | Surah menu, verse streaming, dual players, Bismillah handling. |
| `logic/api.js` | AlAdhan calendar fetch, in-memory + disk cache, city geocoding. |
| `logic/offlineCalc.js` | Pure astronomical calculation, Hijri conversion, minute offsets. |
| `logic/prayerCompute.js` | Pure helpers: `applyOffsets`, `findNextPrayer`, `calcJafariNightTimes`. |
| `logic/methods.js` | Country name to AlAdhan method index. Pure; shared by shell and prefs. |
| `logic/location.js` | IP geolocation via ipwho.is with freeipapi.com fallback. |
| `logic/audio.js` | GStreamer `playbin` wrapper and notification beep. |
| `logic/i18n.js` | Gettext wrapper. Translations are optional. |
| `prefs.js` | Adw preferences UI; binds settings keys directly. |

`logic/*` modules must stay free of `gi://` imports so they can run under plain `gjs`
in tests. `lib/*` modules may use GNOME APIs and are bound to the controller proxy.

## Data flow

1. Settings or auto-location produce `latitude`, `longitude`, `timezone`, `method`,
   and `school`.
2. `lib/prayerTimes.js` asks `logic/api.js` for cached times. The cache key is
   `lat|lng|method|school|tz`; disk cache lives in
   `$XDG_CACHE_HOME/salatprayertime/monthly_cache.json` and is valid for five days.
3. On cache miss, `logic/api.js` fetches the current and next month from AlAdhan.
   On failure, `logic/offlineCalc.js` computes today's times locally; the configured
   timezone supplies the UTC offset when valid, otherwise the system offset is used.
4. `_updateUI()` applies per-prayer offsets with `applyOffsets()`, finds the next
   prayer with `findNextPrayer()`, then lets `lib/ui.js` render rows, night times,
   Hijri date, top bar, and badges.
5. `_scheduleAtPrayerAlarm()` in `lib/adhan.js` arms a GLib timer for the next
   prayer. Firing sends a notification and plays the configured Adhan.

A 60-second timer calls `_updateUI()`. On date rollover it clears
`_preNotifiedSet` and refetches today's times.

## Audio

- Two `AudioPlayer` instances (`_playerA`, `_playerB`) alternate verses so a new
  `file://` source can load while the other plays.
- `_adhanPlayer` plays Adhan; `_notifPlayer` plays the short pre-prayer beep.
- If Adhan starts while Quran is playing, playback pauses and resumes on Adhan end.

## Lifecycle and cleanup

`disable()` must remove every GLib source, disconnect settings and player signals,
abort Soup sessions, destroy the indicator and labels, and null the settings
reference. Async callbacks guard on `this._settings` before touching UI.

When adding a timer or signal connection, add the matching cleanup in `disable()`.

## Constraints

- No absolute filesystem paths in source or tests. Use relative ESM imports.
- `schemas/gschemas.compiled` is tracked; regenerate it after any schema edit.
- Preferences use `settings.bind()`; keep new keys in the GSettings XML first.
- User-visible strings should use `logic/i18n.js` `_()` where practical.
- `docs/KNOWN_ISSUES.md` records unresolved behavior. Check it before filing a
  duplicate finding.
