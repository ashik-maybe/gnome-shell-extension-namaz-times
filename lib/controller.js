import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import St from 'gi://St';
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

import { AlAdhanAPI }                                        from '../logic/api.js';
import { applyOffsets, findNextPrayer, clearNightTimeCache } from '../logic/prayerCompute.js';
import { initTranslations } from '../logic/i18n.js';
import { SalatState } from './state.js';
import { LocationService } from '../logic/location.js';
import { AudioPlayer }     from '../logic/audio.js';
import * as prayerTimes from '../lib/prayerTimes.js';
import * as adhan from '../lib/adhan.js';
import * as ui from '../lib/ui.js';

export class SalatController {
    constructor(ext) {
        this._ext      = ext;
        this._settings = ext.getSettings();
        initTranslations(ext.path);
        this._api      = new AlAdhanAPI();
        this.state     = new SalatState();

        // Helper modules receive `ctrl`, not `this`. The proxy lets them read and
        // write SalatState fields as if those fields were controller properties.
        const ctrl = new Proxy(this, {
            get(target, prop) {
                if (typeof prop === 'symbol') return target[prop];
                if (Object.prototype.hasOwnProperty.call(target.state, prop))
                    return target.state[prop];
                return target[prop];
            },
            set(target, prop, value) {
                if (typeof prop === 'symbol') { target[prop] = value; return true; }
                if (Object.prototype.hasOwnProperty.call(target.state, prop)) {
                    target.state[prop] = value;
                    return true;
                }
                target[prop] = value;
                return true;
            }
        });

        this._locationService = new LocationService(this._settings, () => {
            if (ctrl._locationState === 'unset' && ctrl._showNoCoordinatesPrompt)
                ctrl._showNoCoordinatesPrompt();
        });

        this._adhanPlayer  = null;
        this._notifPlayer  = null;

        this._clearNightTimeCache    = clearNightTimeCache.bind(ctrl);
        this._resolveCoordinates     = prayerTimes.resolveCoordinates.bind(ctrl);
        this._refetchAndUpdate       = prayerTimes.refetchAndUpdate.bind(ctrl);
        this._fetchTodayTimes        = prayerTimes.fetchTodayTimes.bind(ctrl);
        this._calcOfflineTimes      = prayerTimes.calcOfflineTimes.bind(ctrl);
        this._calcJafariNightTimes  = prayerTimes.calcJafariNightTimes.bind(ctrl);

        this._scheduleAtPrayerAlarm = adhan.scheduleAtPrayerAlarm.bind(ctrl);
        this._triggerAdhan         = adhan.triggerAdhan.bind(ctrl);
        this._onAdhanEnded         = adhan.onAdhanEnded.bind(ctrl);

        this._buildIndicator               = ui.buildIndicator.bind(ctrl);
        this._buildMenu                   = ui.buildMenu.bind(ctrl);
        this._updatePrayerIconsVisibility = ui.updatePrayerIconsVisibility.bind(ctrl);
        this._updateNightTimesVisibility  = ui.updateNightTimesVisibility.bind(ctrl);
        this._t                           = ui.t.bind(ctrl);
        this._prayerName                  = ui.prayerName.bind(ctrl);
        this._toDisplayNum                = ui.toDisplayNum.bind(ctrl);
        this._refreshLanguage             = ui.refreshLanguage.bind(ctrl);
        this._updateHijriDisplay          = ui.updateHijriDisplay.bind(ctrl);
        this._getSpecialIslamicMessage    = ui.getSpecialIslamicMessage.bind(ctrl);
        this._formatTimeDisplay           = ui.formatTimeDisplay.bind(ctrl);
        this._updateOfflineBadge          = ui.updateOfflineBadge.bind(ctrl);
        this._refreshTopbar               = ui.refreshTopbar.bind(ctrl);
        this._showNoCoordinatesPrompt     = ui.showNoCoordinatesPrompt.bind(ctrl);
        this._updateSummary               = ui.updateSummary.bind(ctrl);
        this._updatePrayerRows            = ui.updatePrayerRows.bind(ctrl);
        this._checkPreNotifications       = ui.checkPreNotifications.bind(ctrl);
        this._updateNightLabels           = ui.updateNightLabels.bind(ctrl);

        return ctrl;
    }

    // GStreamer objects are created only when audio is actually needed. Extension
    // enable() stays cheap and idle memory stays low.
    _ensureAdhanPlayer() {
        if (!this._adhanPlayer) {
            this._adhanPlayer = new AudioPlayer();
            this._adhanPlayer.connectObject('eos', () => this._onAdhanEnded(), this);
        }
        return this._adhanPlayer;
    }

    _ensureNotifPlayer() {
        if (!this._notifPlayer)
            this._notifPlayer = new AudioPlayer();
        return this._notifPlayer;
    }

    // Avoid an IP geolocation request when the user already supplied coordinates.
    _hasCoordinates() {
        const lat = parseFloat(this._settings.get_string('latitude'));
        const lng = parseFloat(this._settings.get_string('longitude'));
        return !isNaN(lat) && !isNaN(lng);
    }

    enable() {
        if (this._settings.get_boolean('auto-location') && !this._hasCoordinates())
            this._locationService.start();
        else
            this._resolveCoordinates();

        this._settings.connectObject(
            'changed::auto-location', () => {
                if (this._settings.get_boolean('auto-location')) {
                    if (!this._hasCoordinates())
                        this._locationService.start();
                } else {
                    this._locationService.stop();
                    this._resolveCoordinates();
                }
            },
            'changed::city',    this._resolveCoordinates.bind(this),
            'changed::country', this._resolveCoordinates.bind(this),
            'changed::use-coordinates', () => {
                if (!this._settings.get_boolean('use-coordinates'))
                    this._resolveCoordinates();
                else
                    this._updateUI();
            },
            'changed::latitude',              this._refetchAndUpdate.bind(this),
            'changed::longitude',             this._refetchAndUpdate.bind(this),
            'changed::timezone',              this._refetchAndUpdate.bind(this),
            'changed::method',                this._refetchAndUpdate.bind(this),
            'changed::school',                this._refetchAndUpdate.bind(this),
            'changed::topbar-display-format', this._refreshTopbar.bind(this),
            'changed::hour-format',           this._updateUI.bind(this),
            'changed::offset-fajr',           this._updateUI.bind(this),
            'changed::offset-dhuhr',          this._updateUI.bind(this),
            'changed::offset-asr',            this._updateUI.bind(this),
            'changed::offset-maghrib',        this._updateUI.bind(this),
            'changed::offset-isha',           this._updateUI.bind(this),
            'changed::hijri-offset',          this._updateHijriDisplay.bind(this),
            'changed::show-hijri-date',       this._updateHijriDisplay.bind(this),
            'changed::language-index',        this._refreshLanguage.bind(this),
            'changed::use-arabic-numbers',    this._updateUI.bind(this),
            'changed::show-settings-button', () => {
                if (this.state._settingsItem)
                    this.state._settingsItem.visible = this._settings.get_boolean('show-settings-button');
            },
            'changed::show-prayer-icons', () => this._updatePrayerIconsVisibility(),
            'changed::show-midnight',     () => this._updateNightTimesVisibility(),
            'changed::show-last-third',   () => this._updateNightTimesVisibility(),
            'changed::topbar-placement', () => {
                if (!this.state._indicator) return;
                this.state._indicator.destroy();
                this.state._indicator = null;
                this._buildIndicator();
                this._updatePrayerIconsVisibility();
                this._updateNightTimesVisibility();
                if (this.state._locationState === 'unset')
                    this._showNoCoordinatesPrompt();
                else
                    this._updateUI();
            },
            this
        );

        this._buildIndicator();

        // Heartbeat: only countdown and pre-notifications run each minute.
        // Date rollover still triggers a full fetch.
        this.state._updateTimer = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 60, () => {
            const now = GLib.DateTime.new_now_local();
            const ds  = `${now.get_day_of_month()}-${now.get_month()}-${now.get_year()}`;
            if (ds !== this.state._todayDateStr) {
                this.state._preNotifiedSet.clear();
                this._clearNightTimeCache();
                this._fetchTodayTimes();
            } else
                this._tickCountdown();
            return GLib.SOURCE_CONTINUE;
        });
        this._fetchTodayTimes();
    }


    // menu





    // i18n helpers





    // hijri



    // ui update

    // Full refresh. Recomputes times and state, but only rewrites UI when the
    // fingerprint changes. Called on data, settings, and date changes.
    _updateUI() {
        const rawTimes = this.state._cachedTimes;
        if (!rawTimes || Object.keys(rawTimes).length === 0) return;

        const offsets = {
            Fajr:    this._settings.get_int('offset-fajr'),
            Dhuhr:   this._settings.get_int('offset-dhuhr'),
            Asr:     this._settings.get_int('offset-asr'),
            Maghrib: this._settings.get_int('offset-maghrib'),
            Isha:    this._settings.get_int('offset-isha'),
        };
        const offsetKey = JSON.stringify([rawTimes, offsets]);
        if (this.state._lastOffsetKey !== offsetKey) {
            this.state._adjustedTimes = applyOffsets(rawTimes, offsets);
            this.state._lastOffsetKey = offsetKey;
        }
        const times = this.state._adjustedTimes;

        const now = GLib.DateTime.new_now_local();
        this.state._todayDateStr = `${now.get_day_of_month()}-${now.get_month()}-${now.get_year()}`;
        const todayKey = `${now.get_year()}-${String(now.get_month()).padStart(2, '0')}-${String(now.get_day_of_month()).padStart(2, '0')}`;
        const use12h = this._settings.get_boolean('hour-format');
        const jsNow  = new Date();

        const { name, at, ms } = findNextPrayer(times, jsNow);
        this.state._nextPrayerName = name;
        this.state._nextPrayerAt   = at;
        this.state._nextPrayerMs   = ms;

        const fingerprint = JSON.stringify({
            times, use12h, todayKey,
            language: this._settings.get_int('language-index'),
            numerals: this._settings.get_boolean('use-arabic-numbers'),
            hijri: this._settings.get_boolean('show-hijri-date'),
            hijriOffset: this._settings.get_int('hijri-offset'),
            apiHijri: this.state._apiHijri,
            connection: this.state._connectionState,
            location: this.state._locationState,
            showMidnight: this._settings.get_boolean('show-midnight'),
            showLastThird: this._settings.get_boolean('show-last-third'),
        });
        if (this.state._lastUIFingerprint !== fingerprint) {
            this.state._lastUIFingerprint = fingerprint;
            this._updatePrayerRows(times, use12h, name);
            this._updateNightLabels(times, use12h);
            this._updateHijriDisplay();
            this._updateOfflineBadge();
        }

        this._checkPreNotifications(times, todayKey, jsNow);
        this._refreshTopbar();
        this._updateSummary();
        this._scheduleAtPrayerAlarm(name, at);
    }

    // Light per-minute path. Never rewrites prayer rows, Hijri, or night times.
    _tickCountdown() {
        const times = this.state._adjustedTimes;
        if (!times || Object.keys(times).length === 0 || !this.state._nextPrayerAt) {
            this._updateUI();
            return;
        }

        const jsNow = new Date();
        if (jsNow.getTime() >= this.state._nextPrayerAt) {
            this._updateUI();
            return;
        }

        this.state._nextPrayerMs = this.state._nextPrayerAt - jsNow.getTime();
        const now = GLib.DateTime.new_now_local();
        const todayKey = `${now.get_year()}-${String(now.get_month()).padStart(2, '0')}-${String(now.get_day_of_month()).padStart(2, '0')}`;
        this._checkPreNotifications(times, todayKey, jsNow);
        this._refreshTopbar();
        this._updateSummary();
    }

    // topbar + offline badge



    // no-coords fallback


    disable() {
        this._settings.disconnectObject(this);

        if (this.state._updateTimer) {
            GLib.Source.remove(this.state._updateTimer);
            this.state._updateTimer = null;
        }
        if (this.state._resolveTimeout) {
            GLib.Source.remove(this.state._resolveTimeout);
            this.state._resolveTimeout = null;
        }
        if (this.state._refetchTimeout) {
            GLib.Source.remove(this.state._refetchTimeout);
            this.state._refetchTimeout = null;
        }
        if (this.state._alarmTimerAtPrayer) {
            GLib.Source.remove(this.state._alarmTimerAtPrayer);
            this.state._alarmTimerAtPrayer = null;
        }
        if (this.state._adhanStopTimer) {
            GLib.Source.remove(this.state._adhanStopTimer);
            this.state._adhanStopTimer = null;
        }
        this._locationService.stop();
        this._locationService = null;

        if (this._adhanPlayer) {
            this._adhanPlayer.disconnectObject(this);
            this._adhanPlayer.destroy();
            this._adhanPlayer = null;
        }

        if (this._notifPlayer) {
            this._notifPlayer.destroy();
            this._notifPlayer = null;
        }

        this._api.destroy();
        this._api = null;

        this.state._nextPrayerLabel.destroy(); this.state._nextPrayerLabel = null;
        this.state._hijriLabel.destroy();      this.state._hijriLabel = null;
        this.state._hijriItem.destroy();       this.state._hijriItem = null;
        this.state._specialLabel.destroy();    this.state._specialLabel = null;
        this.state._specialItem.destroy();     this.state._specialItem = null;
        this.state._offlineLabel.destroy();    this.state._offlineLabel = null;
        this.state._offlineItem.destroy();     this.state._offlineItem = null;
        this.state._settingsLabel.destroy();   this.state._settingsLabel = null;
        this.state._settingsItem.destroy();    this.state._settingsItem = null;
        if (this.state._summaryItem) {
            this.state._summaryItem.destroy();
            this.state._summaryItem = null;
        }
        this.state._summaryNameLabel.destroy(); this.state._summaryNameLabel = null;
        this.state._summaryCountLabel.destroy(); this.state._summaryCountLabel = null;
        if (this.state._nightSubMenu) {
            this.state._nightSubMenu.destroy();
            this.state._nightSubMenu = null;
        }
        this.state._prayerItems = {};
        this.state._nightItems = {};

        this.state._indicator.destroy();
        this.state._indicator = null;

        this._settings = null;
    }
}
