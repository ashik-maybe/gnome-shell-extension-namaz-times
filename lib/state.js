/**
 * Centralized mutable state for SalatController.
 * Data/UI handles live here so there is a single source of truth.
 * Services and methods stay on the controller instance.
 */
export class SalatState {
    constructor() {
        // audio state
        this._adhanState      = 'idle'; // 'idle' | 'playing'

        // prayer data
        this._cachedTimes    = {};
        this._adjustedTimes  = null;
        this._apiHijri       = null;
        this._connectionState = 'online'; // 'online' | 'offline'
        this._locationState   = 'unset';  // 'unset' | 'set'
        this._nextPrayerName = null;
        this._nextPrayerMs   = 0;
        this._nextPrayerAt   = 0; // Absolute ms; used as the alarm dedupe key.

        this._todayDateStr   = null;
        // Caches that prevent redundant UI writes and offset parsing.
        this._lastUIFingerprint = null;
        this._lastOffsetKey     = null;

        // collections
        this._prayerItems = {};
        this._nightItems  = {};

        // timers
        this._alarmTimerAtPrayer = null;
        this._adhanStopTimer     = null;
        this._resolveTimeout     = null;
        this._refetchTimeout     = null;
        this._updateTimer        = null;

        // adhan bookkeeping
        this._adhanTriggeredFor = null;
        this._lastAlarmKey      = null;
        this._preNotifiedSet    = new Set();

        // ui handles
        this._indicator        = null;
        this._nextPrayerLabel  = null;
        this._lastTopbarText   = null;
        this._hijriLabel       = null;
        this._hijriItem        = null;
        this._specialLabel     = null;
        this._specialItem      = null;
        this._offlineLabel     = null;
        this._offlineItem      = null;
        this._settingsLabel    = null;
        this._settingsItem     = null;
        this._summaryItem = null;
        this._summaryNameLabel = null;
        this._summaryCountLabel = null;
        this._nightSubMenu     = null;
    }
}
