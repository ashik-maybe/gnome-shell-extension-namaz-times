# Testing

## Runner

Tests are plain GJS modules run with:

```bash
gjs -m tests/offlineCalc.test.js
gjs -m tests/prayerCompute.test.js
```

No test framework is installed. Each test file prints `PASS: <name>` lines, counts
failures, and exits non-zero when any check fails.

## Rules

- Keep tested modules pure: no `gi://` imports and no `resource:///org/gnome/...`
  imports. Put GNOME-dependent code in `lib/*` or `logic/api.js`,
  `logic/location.js`, `logic/audio.js`.
- Use relative ESM imports from the test file, for example
  `../logic/prayerCompute.js`. Never commit an absolute `file:///home/...` path.
- Add one `check(name, condition)` per behavior. Names must state the expectation.
- Use fixed inputs for date and time logic. Do not depend on the wall clock unless
  the test is specifically about "now".
- Do not weaken or delete an existing check to make a suite pass.

## Current coverage

- `tests/offlineCalc.test.js` — minute offsets, country-to-method mapping, and
  offline Fajr/Dhuhr/Maghrib/Isha ordering, Hijri conversion.
- `tests/prayerCompute.test.js` — `applyOffsets`, `findNextPrayer` (including
  absolute target time and matching `ms`), and `calcJafariNightTimes`.

UI, preferences, alarms, and audio have no automated tests. Use the manual smoke
matrix in `docs/VERIFICATION.md` after changes in those areas.

## Coverage targets

Add tests when touching these areas:

1. Hijri offset crossing a 29-day month boundary and a year boundary.
2. Offset that moves a prayer across midnight; next-prayer selection must keep the
   correct calendar day.
3. Timezone handling: valid IANA zone, invalid zone fallback, and DST transition day.
4. Method angles and method 6 "Custom" behavior.
5. `findNextPrayer` at exact prayer time, after Isha, and with `--:--` entries.

Each bug fix should add a regression test that fails on the old code.

## CI

`.github/workflows/ci.yml` installs `gjs`, `libglib2.0-dev-bin`, and `nodejs`, then
recompiles the schema, checks syntax, runs both test files, and attempts packaging.
The syntax glob is incomplete; see `docs/KNOWN_ISSUES.md`. Keep local verification
authoritative until CI is corrected.
