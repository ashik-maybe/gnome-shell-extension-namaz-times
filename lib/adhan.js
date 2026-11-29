import GLib from 'gi://GLib';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

    // alarm

// Key by absolute target, not remaining minutes. The minute heartbeat must not
// remove and re-add the GLib alarm source every tick.
export function scheduleAtPrayerAlarm(prayerName, atMs) {
        if (!prayerName || !atMs || atMs === Infinity) {
            this.state._lastAlarmKey = null;
            return;
        }

        const key = `${prayerName}-${atMs}`;
        if (this.state._lastAlarmKey === key && this.state._alarmTimerAtPrayer) return;
        this.state._lastAlarmKey = key;

        const diffMs = atMs - Date.now();
        if (diffMs <= 0) return;

        if (this.state._alarmTimerAtPrayer) {
            GLib.Source.remove(this.state._alarmTimerAtPrayer);
            this.state._alarmTimerAtPrayer = null;
        }

        const jsNow    = new Date();
        const todayTag = `${prayerName}-${jsNow.toDateString()}`;

        this.state._alarmTimerAtPrayer = GLib.timeout_add(GLib.PRIORITY_DEFAULT, diffMs, () => {
            this.state._alarmTimerAtPrayer = null;
            if (this.state._adhanTriggeredFor === todayTag) return GLib.SOURCE_REMOVE;
            this.state._adhanTriggeredFor = todayTag;

            if (this._settings.get_boolean('notifications'))
                Main.notify(
                    this._t('Prayer Time', 'নামাজের সময়'),
                    this._t(`It is time for ${prayerName}.`, `${this._prayerName(prayerName)}-এর সময় হয়েছে।`)
                );
            this._triggerAdhan(prayerName);
            this._fetchTodayTimes();
            return GLib.SOURCE_REMOVE;
        });
    }

    // adhan

export function triggerAdhan(prayerName) {
        const key = `play-adhan-for-${prayerName.toLowerCase()}`;
        if (!this._settings.get_boolean(key)) return;

        const mode = this._settings.get_int('adhan-playback-mode');
        if (mode === 0) return;

        const customPath = this._settings.get_string('adhan-audio-path');
        const audioPath  = customPath || `${this._ext.path}/assets/audio/Adhan.mp3`;

        this._ensureAdhanPlayer().setVolume(this._settings.get_double('adhan-volume') || 0.5);
        this._ensureAdhanPlayer().setSource(audioPath);
        this.state._adhanState = 'playing';
        this._ensureAdhanPlayer().play();

        if (mode === 2 || mode === 3) {
            if (this.state._adhanStopTimer) {
                GLib.Source.remove(this.state._adhanStopTimer);
                this.state._adhanStopTimer = null;
            }
            const delay = mode === 2 ? 40 : 15;
            this.state._adhanStopTimer = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, delay, () => {
                this.state._adhanStopTimer = null;
                if (this.state._adhanState === 'playing') { this._ensureAdhanPlayer().stop(); this._onAdhanEnded(); }
                return GLib.SOURCE_REMOVE;
            });
        }
    }

export function onAdhanEnded() {
        this.state._adhanState = 'idle';
    }

