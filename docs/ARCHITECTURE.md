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
| `lib/ui.js` | Panel indicator, popup summary, prayer grid, More section, top bar, Hijri, badges. |
| `lib/prayerTimes.js` | Coordinate resolution, cache invalidation, online/offline time selection. |
| `lib/adhan.js` | Prayer alarm scheduling, notification, Adhan playback. |
| `logic/api.js` | AlAdhan calendar fetch, in-memory + disk cache, city geocoding. |
| `logic/offlineCalc.js` | Pure astronomical calculation, Hijri conversion, minute offsets. |
| `logic/prayerCompute.js` | Pure helpers: `applyOffsets`, `findNextPrayer` (absolute target), night-time memo. |
| `logic/methods.js` | Country name to AlAdhan method index. Pure; shared by shell and prefs. |
| `logic/location.js` | IP geolocation via ipwho.is with freeipapi.com fallback. |
| `logic/audio.js` | GStreamer `playbin` wrapper and notification beep. |
| `logic/i18n.js` | Gettext wrapper. Translations are optional. |
| `prefs.js` | Adw preferences: Prayer Times / Alerts / Appearance pages. |
| `stylesheet.css` | Theme-overridable classes for Hijri, summary, offline badge, next row. |
| `.github/workflows/release.yml` | Tag-driven universal zip + source archive release. |

`logic/*` modules must stay free of `gi://` imports so they can run under plain `gjs`
in tests. `lib/*` modules may use GNOME APIs and are bound to the controller proxy.

## Data flow

1. Settings or auto-location produce `latitude`, `longitude`, `timezone`, `method`,
   and `school`.
2. `lib/prayerTimes.js` asks `logic/api.js` for cached times. The cache key is
   `lat|lng|method|school|tz`; disk cache lives in
   `$XDG_CACHE_HOME/namaztimes/monthly_cache.json` and is valid for five days.
3. On cache miss, `logic/api.js` fetches the current and next month from AlAdhan.
   On failure, `logic/offlineCalc.js` computes today's times locally; the configured
   timezone supplies the UTC offset when valid, otherwise the system offset is used.
4. `_updateUI()` applies per-prayer offsets with `applyOffsets()`, finds the next
   prayer with `findNextPrayer()`, then rewrites UI only when the display
   fingerprint changes.
5. `_scheduleAtPrayerAlarm()` in `lib/adhan.js` arms a GLib timer keyed by the
   absolute prayer timestamp. It is not rearmed by the minute heartbeat.
6. `_tickCountdown()` runs every 60 seconds: countdown, summary, and
   pre-notifications only. On date rollover the controller clears
   `_preNotifiedSet`, clears the night-time memo, and refetches today's times.

`Soup.Session` and `AudioPlayer` instances are lazy. They are created on first
network or audio use, not at enable time.

## Popup structure

1. Hijri date and optional Islamic occasion label.
2. Next-prayer summary with countdown.
3. Five-row prayer grid; the next row gets `namaz-prayer-next`.
4. More submenu containing Midnight and Last Third when enabled.
5. Offline badge and settings footer.

Latin digits are used in both languages. Decorative icons are hidden from the
accessibility tree. Prayer rows, summary, night rows, and settings expose
accessible names.

## Audio

- `_adhanPlayer` plays Adhan; `_notifPlayer` plays the short pre-prayer beep.
- `logic/audio.js` wraps GStreamer `playbin` for both players.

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
