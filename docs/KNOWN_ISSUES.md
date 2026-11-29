# Known Issues

Prioritized defect register. Check here before reporting a behavior already known.
Status reflects the merged `main` branch.

## P1

### KI-01 Hijri offset breaks at month boundaries

- Location: `lib/ui.js:267-275`.
- Symptom: With `hijri-offset != 0`, rollover assumes every Hijri month has 30
  days. A 29-day month gives the wrong day. The displayed month name stays the
  original API month after rollover.
- Pass criteria: use `hijri.month.days` from the AlAdhan entry; recompute the month
  name from the adjusted month; add tests for 29-day, 30-day, and year rollover.
- Status: open.

### KI-02 Offsets crossing midnight corrupt next-prayer selection

- Location: `logic/offlineCalc.js:208-215` and `logic/prayerCompute.js:14-30`.
- Symptom: `applyOffset` wraps a time into `00:00-23:59`. `findNextPrayer` then
  treats the wrapped time as today. For example Isha `23:50 + 60` becomes `00:50`
  and is selected as a past time for the next day. Countdown and alarm fire wrong.
- Pass criteria: carry a day delta with adjusted times, or compare absolute
  timestamps derived from the un-adjusted prayer and its offset. Add regression
  tests for positive and negative midnight crossings.
- Status: open.

## P2

### KI-03 Method 6 "Custom" is exposed but not implemented

- Location: `prefs.js:236`, `logic/offlineCalc.js:15-31`.
- Symptom: The method list offers "Custom". No Fajr/Isha angles exist for index 6,
  so `calcOfflineTimes()` silently falls back to MWL. No schema keys exist for
  custom angles.
- Pass criteria: either hide index 6 or add angle settings and a `METHODS[6]` entry.
- Status: open.

### KI-04 DST transition day uses one UTC offset

- Location: `lib/prayerTimes.js:101-118`.
- Symptom: The selected timezone offset is computed from "now" and applied to all
  prayers for the day. On a DST switch day, prayers before the switch can be an
  hour off.
- Pass criteria: compute the offset per prayer instant, or document the limitation.
- Status: open.

### KI-05 Umm Al-Qura Ramadan Isha differs from comment

- Location: `logic/offlineCalc.js:20`.
- Symptom: Comment says 120 minutes in Ramadan; code always adds 90 minutes.
- Pass criteria: implement the Ramadan rule or remove the misleading comment.
- Status: open.

### KI-06 Pre-prayer notification timing is approximate

- Location: `lib/ui.js:440`.
- Symptom: `Math.round(timeDiff / 60000)` on a 60-second tick can fire up to about
  30 seconds early or late.
- Pass criteria: schedule the pre-notification with a dedicated timer at the exact
  offset, with a dedupe key.
- Status: open.

### KI-07 Test Adhan watch is not removed

- Location: `prefs.js` test-Adhan block.
- Symptom: `bus.add_watch()` had no matching source removal in `stopTestAdhan()`.
- Resolution: `testWatchId` is stored and removed on stop, EOS, and error.
- Status: fixed in v2.0.0.

## P3

### KI-08 CI syntax glob misses most `lib/` files

- Location: `.github/workflows/ci.yml:20`.
- Symptom: The loop checks `lib/controller.js` only, so syntax errors in other
  `lib/*.js` files pass CI.
- Pass criteria: change the glob to `lib/*.js`. The packaging half is fixed: CI and
  release use explicit `--extra-source` flags and verify zip contents.
- Status: open.

### KI-09 Docs and metadata disagree about Shell versions

- Location: `README.md`, `metadata.json`.
- Symptom: README said 45–50+, metadata declares 45–53.
- Resolution: both now state 45–53.
- Status: fixed in v2.0.0.

### KI-10 README overstates offline support

- Location: `README.md`.
- Symptom: Prayer times work offline after location is set, but city lookup and IP
  detection require network.
- Resolution: README scopes offline support to prayer-time calculation.
- Status: fixed in v2.0.0.

### KI-11 Actions emit a Node 20 deprecation warning

- Location: `.github/workflows/release.yml` (and `ci.yml` checkout step).
- Symptom: `actions/checkout@v4` and `softprops/action-gh-release@v2` target Node 20;
  the runner forces Node 24 and prints an annotation. Workflows still pass.
- Pass criteria: move to Node 24 capable action versions or use `gh release create`.
- Status: open, low priority.

## Fixed during branch integration

- Offline wrapper called itself instead of the pure calculator. Now calls
  `calcRawOfflineTimes()` (`lib/prayerTimes.js:119`).
- Tunisia auto-method was reset to 5; restored to 15 (`logic/methods.js:25`).
- `timezone` setting was dead; now used in the API cache key, request, and offline
  UTC offset.
- Tests used absolute `/home/ash/...` imports; now relative.
- Compiled schema was ignored by git while CI checked it; now tracked.
- `_preNotifiedSet` was never pruned; now cleared on day rollover
  (`lib/controller.js:172`).
- Missing coordinates fell through to Makkah times; now shows the no-location
  prompt.

## Removed in version 2

- Quran player: menu section, surah list, verse streaming, translation, reciter,
  volume settings, and all related state and audio players.
- The extension no longer contacts `api.alquran.cloud` or `everyayah.com`.
- Adhan and pre-prayer notification audio remain unchanged.

## Fixed after v2.0.0

- Bundle omitted `lib/`, `logic/`, `assets/`, and icons; pack commands now pass
  explicit sources and verify zip contents.
- Alarm was rearmed every minute; it is now keyed by absolute prayer timestamp.
- Full UI refreshed every minute; only countdown and pre-notifications tick now.
- Top bar label could overflow; it is bounded and ellipsized with a compact fallback.
- Badge styling moved to `stylesheet.css`; mixed-language bidi code removed with
  the switch to English and Bangla.
- Popup rebuilt with summary, prayer grid, and More submenu; preferences regrouped.
