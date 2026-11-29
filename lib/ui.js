import St from 'gi://St';
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Pango from 'gi://Pango';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import { HIJRI_MONTHS_EN, HIJRI_MONTHS_AR } from '../logic/offlineCalc.js';
import { _ } from '../logic/i18n.js';

// St.Label.set_text invalidates layout even for the same string. Guard it.
function setText(label, text) {
    if (label && label.get_text() !== text)
        label.set_text(text);
}

// Keep numeric time tokens together inside Arabic text.
function isolateTime(ctrl, text) {
    return ctrl._settings.get_int('language-index') === 1
        ? `\u2068${text}\u2069`
        : text;
}

function hideFromA11y(actor) {
    try { actor.accessible = null; } catch (e) { }
}

function setAccessibleName(actor, name) {
    try { actor.accessible_name = name; } catch (e) { }
}

export function buildIndicator() {
        this.state._indicator = new PanelMenu.Button(0.5, this._ext.metadata.name, false);
        this.state._nextPrayerLabel = new St.Label({
            text: '...',
            y_expand: true,
            y_align: Clutter.ActorAlign.CENTER,
            line_wrap: false,
            style: 'max-width: 320px; padding: 0px 8px;'
        });
        this.state._nextPrayerLabel.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        this.state._indicator.add_child(this.state._nextPrayerLabel);
        this._buildMenu();

        const placementInt = this._settings.get_int('topbar-placement') || 0;
        const box = placementInt === 1 ? 'center' : placementInt === 2 ? 'left' : 'right';
        const position = box === 'left' ? 1 : 0;
        Main.panel.addToStatusArea(this._ext.uuid, this.state._indicator, position, box);
    }

export function buildMenu() {
        this.state._prayerItems = {};
        this.state._nightItems = {};

        const hijriItem = new PopupMenu.PopupBaseMenuItem({ reactive: false, hover: false });
        this.state._hijriLabel = new St.Label({
            text: '...',
            x_expand: true,
            style_class: 'namaz-hijri-label',
            style: 'text-align: center; padding: 4px 8px;'
        });
        hijriItem.add_child(this.state._hijriLabel);
        this.state._hijriItem = hijriItem;
        this.state._indicator.menu.addMenuItem(hijriItem);

        const specialItem = new PopupMenu.PopupBaseMenuItem({ reactive: false, hover: false });
        this.state._specialLabel = new St.Label({
            text: '',
            x_expand: true,
            style: 'text-align: center; font-weight: bold; padding: 0 8px 4px;'
        });
        specialItem.add_child(this.state._specialLabel);
        this.state._specialItem = specialItem;
        this.state._indicator.menu.addMenuItem(specialItem);

        this.state._indicator.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());

        const summaryItem = new PopupMenu.PopupBaseMenuItem({ reactive: false, hover: false });
        const summaryBox = new St.BoxLayout({
            vertical: true,
            x_expand: true,
            style: 'spacing: 2px; padding: 4px 8px;'
        });
        this.state._summaryNameLabel = new St.Label({
            text: '...',
            x_expand: true,
            style_class: 'namaz-summary-name'
        });
        this.state._summaryCountLabel = new St.Label({
            text: '',
            x_expand: true,
            style_class: 'namaz-summary-countdown'
        });
        summaryBox.add_child(this.state._summaryNameLabel);
        summaryBox.add_child(this.state._summaryCountLabel);
        summaryItem.add_child(summaryBox);
        setAccessibleName(summaryItem, _('Next prayer'));
        this.state._summaryItem = summaryItem;
        this.state._indicator.menu.addMenuItem(summaryItem);

        this.state._indicator.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());

        const prayers = [
            { id: 'fajr',    name: 'Fajr'    },
            { id: 'thuhr',   name: 'Dhuhr'   },
            { id: 'asr',     name: 'Asr'     },
            { id: 'maghrib', name: 'Maghrib' },
            { id: 'isha',    name: 'Isha'    }
        ];

        const showIcons = this._settings.get_boolean('show-prayer-icons');

        prayers.forEach(prayer => {
            const item = new PopupMenu.PopupBaseMenuItem({ reactive: false, hover: false });
            const iconPath = `${this._ext.path}/assets/icons/${prayer.id}.svg`;
            const icon = new St.Icon({
                gicon: Gio.icon_new_for_string(iconPath),
                icon_size: 16,
                style_class: 'system-status-icon',
                visible: showIcons,
            });
            hideFromA11y(icon);
            const nameLabel = new St.Label({ text: this._prayerName(prayer.name), x_expand: true, style: showIcons ? 'padding-left: 10px;' : '' });
            const timeLabel = new St.Label({ text: '--:--' });

            item.add_child(icon);
            item.add_child(nameLabel);
            item.add_child(timeLabel);

            this.state._prayerItems[prayer.name] = { item, icon, nameLabel, timeLabel };
            this.state._indicator.menu.addMenuItem(item);
        });

        const nightTimes = [
            { id: 'midnight',  name: 'Midnight',  setting: 'show-midnight' },
            { id: 'lastthird', name: 'LastThird', setting: 'show-last-third' },
        ];

        this.state._nightSubMenu = new PopupMenu.PopupSubMenuMenuItem(_('More'));
        nightTimes.forEach(entry => {
            const item = new PopupMenu.PopupBaseMenuItem({ reactive: false, hover: false });
            const iconPath = `${this._ext.path}/assets/icons/${entry.id}.svg`;
            const icon = new St.Icon({
                gicon: Gio.icon_new_for_string(iconPath),
                icon_size: 16,
                style_class: 'system-status-icon',
                visible: showIcons,
            });
            hideFromA11y(icon);
            const nameLabel = new St.Label({ text: this._prayerName(entry.name), x_expand: true, style: showIcons ? 'padding-left: 10px;' : '' });
            const timeLabel = new St.Label({ text: '--:--' });

            item.add_child(icon);
            item.add_child(nameLabel);
            item.add_child(timeLabel);
            setAccessibleName(item, this._prayerName(entry.name));

            item.visible = this._settings.get_boolean(entry.setting);

            this.state._nightItems[entry.name] = { item, icon, nameLabel, timeLabel, setting: entry.setting };
            this.state._nightSubMenu.menu.addMenuItem(item);
        });
        this.state._indicator.menu.addMenuItem(this.state._nightSubMenu);

        this.state._indicator.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());

        const offlineItem = new PopupMenu.PopupBaseMenuItem({ reactive: false, hover: false });
        this.state._offlineLabel = new St.Label({
            text: '',
            x_expand: true,
            style_class: 'namaz-offline-label',
            style: 'text-align: center; padding: 2px 8px;'
        });
        offlineItem.add_child(this.state._offlineLabel);
        this.state._offlineItem = offlineItem;
        this.state._offlineItem.visible = false;
        this.state._indicator.menu.addMenuItem(offlineItem);

        const settingsItem = new PopupMenu.PopupBaseMenuItem();
        const settingsBox = new St.BoxLayout({ x_expand: true, x_align: Clutter.ActorAlign.CENTER, style: 'spacing: 8px;' });
        const settingsIcon = new St.Icon({ icon_name: 'preferences-system-symbolic', icon_size: 16 });
        hideFromA11y(settingsIcon);
        this.state._settingsLabel = new St.Label({
            text: this._t('Settings', 'الإعدادات'),
            y_expand: true,
            y_align: Clutter.ActorAlign.CENTER
        });
        settingsBox.add_child(settingsIcon);
        settingsBox.add_child(this.state._settingsLabel);
        settingsItem.add_child(settingsBox);
        setAccessibleName(settingsItem, _('Settings'));
        settingsItem.connect('activate', () => {
            this.state._indicator.menu.close();
            this._ext.openPreferences();
        });
        this.state._indicator.menu.addMenuItem(settingsItem);
        this.state._settingsItem = settingsItem;
        this.state._settingsItem.visible = this._settings.get_boolean('show-settings-button');
    }

export function updatePrayerIconsVisibility() {
        const show = this._settings.get_boolean('show-prayer-icons');
        for (const key in this.state._prayerItems) {
            const row = this.state._prayerItems[key];
            row.icon.visible = show;
            row.nameLabel.style = show ? 'padding-left: 10px;' : '';
        }
        for (const key in this.state._nightItems) {
            const row = this.state._nightItems[key];
            row.icon.visible = show;
            row.nameLabel.style = show ? 'padding-left: 10px;' : '';
        }
    }

export function updateNightTimesVisibility() {
        if (!this.state._nightItems) return;
        let any = false;
        for (const key in this.state._nightItems) {
            const row = this.state._nightItems[key];
            row.item.visible = this._settings.get_boolean(row.setting);
            any = any || row.item.visible;
        }
        if (this.state._nightSubMenu)
            this.state._nightSubMenu.visible = any;
    }

export function t(en, ar) {
        const e = _(en);
        const a = _(ar);
        return this._settings.get_int('language-index') === 1 ? a : e;
    }

export function prayerName(name) {
        const AR = {
            Fajr: 'الفجر',
            Dhuhr: 'الظهر',
            Asr: 'العصر',
            Maghrib: 'المغرب',
            Isha: 'العشاء',
            Sunrise: 'الشروق',
            Midnight: 'منتصف الليل',
            LastThird: 'ثلث الليل الأخير'
        };
        const enName = name === 'LastThird' ? 'Last Third' : name;
        return this._t(enName, AR[name] || name);
    }

export function toDisplayNum(str) {
        if (!this._settings.get_boolean('use-arabic-numbers')) return str;
        return String(str).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
    }

export function refreshLanguage() {
        for (const [name, item] of Object.entries(this.state._prayerItems))
            item.nameLabel.set_text(this._prayerName(name));
        if (this.state._nightItems) {
            for (const [name, item] of Object.entries(this.state._nightItems))
                item.nameLabel.set_text(this._prayerName(name));
        }
        if (this.state._settingsLabel)
            this.state._settingsLabel.set_text(this._t('Settings', 'الإعدادات'));
        this._updateHijriDisplay();
        this._refreshTopbar();
        this._updateSummary();
    }

export function updateHijriDisplay() {
        const show = this._settings.get_boolean('show-hijri-date');
        if (this.state._hijriItem)   this.state._hijriItem.visible  = show;
        if (this.state._specialItem) this.state._specialItem.visible = show;
        if (!show) return;

        const offset = this._settings.get_int('hijri-offset') || 0;
        const isAr   = this._settings.get_int('language-index') === 1;
        let hDay, hMonth, hYear, mName;

        if (this.state._apiHijri) {
            hDay   = parseInt(this.state._apiHijri.day, 10) + offset;
            hMonth = parseInt(this.state._apiHijri.month.number, 10);
            hYear  = parseInt(this.state._apiHijri.year, 10);
            if (hDay > 30) { hDay -= 30; hMonth++; if (hMonth > 12) { hMonth = 1; hYear++; } }
            if (hDay < 1)  { hDay += 30; hMonth--; if (hMonth < 1)  { hMonth = 12; hYear--; } }
            mName = isAr
                ? (this.state._apiHijri.month.ar || HIJRI_MONTHS_AR[hMonth - 1])
                : (this.state._apiHijri.month.en || HIJRI_MONTHS_EN[hMonth - 1]);
        } else {
            const h = getHijriDate(new Date(), offset);
            hDay = h.day; hMonth = h.month; hYear = h.year;
            mName = isAr ? HIJRI_MONTHS_AR[hMonth - 1] : HIJRI_MONTHS_EN[hMonth - 1];
        }

        const suffix = isAr ? 'هـ' : 'AH';
        const displayDay  = this._toDisplayNum(String(hDay));
        const displayYear = this._toDisplayNum(String(hYear));
        setText(this.state._hijriLabel, `${displayDay} ${mName} ${displayYear} ${suffix}`);

        const msg = this._getSpecialIslamicMessage(hDay, hMonth);
        setText(this.state._specialLabel, msg);
        if (this.state._specialItem) this.state._specialItem.visible = show && msg !== '';
    }

export function getSpecialIslamicMessage(day, month) {
        const ar = this._settings.get_int('language-index') === 1;
        if (month === 9)  return ar ? 'شهر رمضان المبارك' : 'Month of Ramadan';
        if (month === 10 && day === 1)  return ar ? 'عيد الفطر المبارك' : 'Eid Al-Fitr';
        if (month === 12) {
            if (day === 9)  return ar ? 'يوم عرفة'          : 'Day of Arafah';
            if (day === 10) return ar ? 'عيد الأضحى المبارك' : 'Eid Al-Adha';
            if (day >= 1 && day <= 10) return ar ? 'العشر الأوائل من ذي الحجة' : 'First 10 Days of Dhu Al-Hijjah';
            if (day >= 11 && day <= 13) return ar ? 'أيام التشريق' : 'Ayyam Al-Tashreeq';
        }
        if (month === 1 && day === 1)  return ar ? 'رأس السنة الهجرية' : 'Islamic New Year';
        if (month === 1 && day === 10) return ar ? 'يوم عاشوراء'       : 'Day of Ashura';
        if (month === 3 && day === 12) return ar ? 'المولد النبوي الشريف ﷺ' : 'Mawlid Al-Nabi';
        if (day === 13 || day === 14 || day === 15)
            return ar ? 'الأيام البيض' : 'Ayyam Al-Bid (White Days)';
        if (day === 11)
            return ar ? 'الأيام البيض بعد يومين' : 'Ayyam Al-Bid in 2 days';
        if (day === 12)
            return ar ? 'الأيام البيض غدا' : 'Ayyam Al-Bid tomorrow';
        return '';
    }

export function formatTimeDisplay(timeStr, use12h) {
        if (!timeStr || timeStr === '--:--') return '--:--';
        const [hStr, mStr] = timeStr.split(':');
        const h = parseInt(hStr, 10);
        const m = parseInt(mStr, 10);
        if (isNaN(h) || isNaN(m)) return '--:--';

        if (use12h) {
            const dh = h % 12 || 12;
            const ap = h >= 12 ? 'PM' : 'AM';
            return isolateTime(this, this._toDisplayNum(`${dh}:${m.toString().padStart(2, '0')}`)) + ` ${ap}`;
        }
        return isolateTime(this, this._toDisplayNum(timeStr));
    }

export function updateOfflineBadge() {
        if (!this.state._offlineItem) return;
        if (this.state._connectionState === 'offline' && this.state._locationState === 'unset') {
            setText(this.state._offlineLabel, this._t(
                'No location set — open Settings and enter your coordinates.',
                'لا يوجد موقع — افتح الإعدادات وأدخل الإحداثيات.'
            ));
            this.state._offlineItem.visible = true;
        } else {
            this.state._offlineItem.visible = false;
        }
    }

export function refreshTopbar() {
        const name   = this.state._nextPrayerName;
        const diffMs = this.state._nextPrayerMs;

        if (!name) {
            const t = this.state._connectionState === 'offline' ? this._t('Offline', 'غير متصل') : '...';
            if (this.state._lastTopbarText !== t) {
                this.state._lastTopbarText = t;
                this.state._nextPrayerLabel.set_text(t);
            }
            return;
        }

        const fmt          = this._settings.get_int('topbar-display-format') || 0;
        const totalMinutes = Math.floor(diffMs / 60000);
        const rh           = Math.floor(totalMinutes / 60);
        const rm           = totalMinutes % 60;
        const countdown    = isolateTime(this, this._toDisplayNum(`${rh.toString().padStart(2, '0')}:${rm.toString().padStart(2, '0')}`));
        const pName        = this._prayerName(name);

        const _formatAbsTime = (timeStr) => {
            const [hStr, mStr] = timeStr.split(':');
            const h = parseInt(hStr, 10);
            const m = parseInt(mStr, 10);
            if (this._settings.get_boolean('hour-format')) {
                const dh = h % 12 || 12;
                const ap = h >= 12 ? this._t('PM', 'م') : this._t('AM', 'ص');
                return isolateTime(this, this._toDisplayNum(`${dh}:${m.toString().padStart(2, '0')}`)) + ` ${ap}`;
            }
            return isolateTime(this, this._toDisplayNum(timeStr));
        };

        let text;
        const timeStr = (this.state._adjustedTimes && this.state._adjustedTimes[name]) || this.state._cachedTimes[name] || '';
        if (fmt === 0) {
            text = `${pName}  ${_formatAbsTime(timeStr)}`;
        } else if (fmt === 1) {
            text = `${pName}  ${countdown}`;
        } else if (fmt === 2) {
            text = countdown;
        } else {
            const inWord = this._t('In', 'بعد');
            text = `${pName}: ${_formatAbsTime(timeStr)} / ${inWord}: ${countdown}`;
        }
        // Long Arabic strings plus both time forms can crowd the panel. Countdown
        // keeps the format meaningful; the full row stays in the menu.
        if (fmt === 3 && text.length > 42)
            text = `${pName}  ${countdown}`;

        if (this.state._lastTopbarText !== text) {
            this.state._lastTopbarText = text;
            this.state._nextPrayerLabel.set_text(text);
        }
    }

export function updateSummary() {
        const name = this.state._nextPrayerName;
        if (!name) {
            setText(this.state._summaryNameLabel, this._t('No prayer scheduled', 'لا توجد صلاة'));
            setText(this.state._summaryCountLabel, '');
            return;
        }

        const totalMinutes = Math.max(0, Math.floor((this.state._nextPrayerMs || 0) / 60000));
        const rh = Math.floor(totalMinutes / 60);
        const rm = totalMinutes % 60;
        const countdown = isolateTime(this, this._toDisplayNum(
            `${rh.toString().padStart(2, '0')}:${rm.toString().padStart(2, '0')}`
        ));
        const summary = `${this._prayerName(name)} ${countdown}`;
        setText(this.state._summaryNameLabel, `${this._t('Next', 'التالي')}: ${this._prayerName(name)}`);
        setText(this.state._summaryCountLabel, countdown);
        setAccessibleName(this.state._summaryItem, summary);
    }

export function showNoCoordinatesPrompt() {
        this.state._nextPrayerLabel.set_text(this._t('Set location', 'حدد موقعك'));

        if (this.state._hijriLabel)
            this.state._hijriLabel.set_text(this._t(
                'No location set — open Settings to configure.',
                'لا يوجد موقع — افتح الإعدادات للضبط.'
            ));
        if (this.state._hijriItem)   this.state._hijriItem.visible   = true;
        if (this.state._specialItem) this.state._specialItem.visible = false;

        for (const item of Object.values(this.state._prayerItems))
            item.timeLabel.set_text('--:--');
        if (this.state._nightItems) {
            for (const item of Object.values(this.state._nightItems))
                item.timeLabel.set_text('--:--');
        }
    }


export function updatePrayerRows(times, use12h, nextName) {
    for (const [prayer, timeStr] of Object.entries(times)) {
        if (!this.state._prayerItems[prayer]) continue;
        const row = this.state._prayerItems[prayer];
        row.item.style_class = prayer === nextName ? 'namaz-prayer-next' : '';
        const [hStr, mStr] = timeStr.split(':');
        const h = parseInt(hStr, 10);
        const m = parseInt(mStr, 10);
        let displayStr;
        if (use12h) {
            const dh = h % 12 || 12;
            const ap = h >= 12 ? 'PM' : 'AM';
            displayStr = isolateTime(this, this._toDisplayNum(`${dh}:${m.toString().padStart(2, '0')}`)) + ` ${ap}`;
        } else {
            displayStr = isolateTime(this, this._toDisplayNum(timeStr));
        }
        setText(row.timeLabel, displayStr);
        setAccessibleName(row.item, `${this._prayerName(prayer)} ${displayStr}`);
    }
}

// Runs on every heartbeat. It only notifies once per prayer per day.
export function checkPreNotifications(times, todayKey, jsNow) {
    const preMin = this._settings.get_int('pre-notification-minutes');
    if (preMin <= 0) return;

    const base = jsNow.getTime();
    for (const [prayer, timeStr] of Object.entries(times)) {
        const [hStr, mStr] = (timeStr || '').split(':');
        const h = parseInt(hStr, 10);
        const m = parseInt(mStr, 10);
        if (isNaN(h) || isNaN(m)) continue;

        const pTime = new Date(base);
        pTime.setHours(h, m, 0, 0);
        if (pTime.getTime() <= base) pTime.setDate(pTime.getDate() + 1);

        const minutesUntil = Math.round((pTime.getTime() - base) / 60000);
        const preKey = `${prayer}-${todayKey}`;
        if (minutesUntil !== preMin || this.state._preNotifiedSet.has(preKey)) continue;

        this.state._preNotifiedSet.add(preKey);
        Main.notify(
            this._t('Prayer Time', 'وقت الصلاة'),
            this._t(
                `${prayer} is in ${preMin} minutes.`,
                `${this._prayerName(prayer)} بعد ${preMin} دقيقة.`
            )
        );
        if (this._settings.get_boolean('pre-notification-sound'))
            this._ensureNotifPlayer().playBeep(this._settings.get_double('adhan-volume') || 0.5);
    }
}

// Heavy refresh only. Night times are memoized in logic/prayerCompute.js.
export function updateNightLabels(times, use12h) {
    if (!this.state._nightItems || !times.Maghrib || !times.Fajr) return;
    const nightTimes = this._calcJafariNightTimes(times.Maghrib, times.Fajr);
    const midnight = nightTimes ? this._formatTimeDisplay(nightTimes.Midnight, use12h) : '--:--';
    const lastThird = nightTimes ? this._formatTimeDisplay(nightTimes.LastThird, use12h) : '--:--';
    if (this.state._nightItems.Midnight)
        setText(this.state._nightItems.Midnight.timeLabel, midnight);
    if (this.state._nightItems.LastThird)
        setText(this.state._nightItems.LastThird.timeLabel, lastThird);
}
