/**
 * Settings. Five sections, one open at a time. Every row works the same way:
 * the name on the left, the current value or a switch on the right.
 * A row with a value opens a sheet to pick another one.
 */

import { hasOwlModel } from '../core/model-link';
import { OWL_SAMPLE, OWL_VOICES, owlVoice, setOwlVoice, speakAsOwl } from '../core/owl-voice';
import { renderOwlModelRow } from './owl-model-row';
import { renderOwlPackRow } from './owl-pack-row';
import { DAILY_MINUTES, StorageManager, setPref } from '../utils/storage';
import { formatDay, formatTime } from '../utils/day-groups';
import { escapeHtml } from '../utils/html';
import { ProfileSyncEngine } from '../core/profile-sync-engine';
import { AudioSynthesizer, AccentCadenceType } from '../core/audio-synthesizer';
import { ambientMusicEngine, AmbientMusicMode } from '../core/ambient-music-engine';
import { HapticEngine } from '../core/haptic-engine';
import { ZenMode } from '../core/zen-mode';
import { SpotlightTour } from '../core/spotlight-tour';
import { PlacementQuiz } from './placement-quiz';
import { OnboardingCheckin } from './onboarding-checkin';
import { MultiSkillQuizModal } from './multi-skill-quiz-modal';
import { getDailyGoalXp } from '../core/progression-engine';
import { HeaderHUD } from './header-hud';
import { withPreservedScroll } from '../core/preserve-scroll';
import { icon } from '../utils/icons';
import { Cefr, CEFR_ORDER, CEFR_LABELS } from '../core/cefr';
import { I18n, t } from '../core/i18n';
import { APP_SKINS, AppSkin, getAppSkin, setAppSkin } from '../core/app-skin';
import { AccentThemeManager, ACCENT_THEMES, AccentThemeId } from '../core/accent-theme';
import { FontManager, FONT_PRESETS, FontPresetId } from '../core/font-preset';
import { isUnlockAllToolsEnabled, setUnlockAllTools } from '../core/progressive-guide';
import { openBottomSheet, renderAccordionSection } from '../core/mobile-ui-kit';
import { FloatingNote } from './floating-note';
import { NotificationEngine } from '../core/notification-engine';

/** A setting with a few values. The row shows the current one, a sheet shows them all. */
interface Choice {
  label: string;
  current: string;
  /** Text on the row, when the name in the sheet is too long for it. */
  value?: string;
  options: { id: string; label: string; subtitle?: string }[];
  set: (id: string) => void;
}

interface Toggle {
  label: string;
  on: () => boolean;
  set: (on: boolean) => void;
}

const MUSIC: Record<AmbientMusicMode, string> = {
  'off': 'settings.ambient_off',
  'calm-chords': 'settings.ambient_chords_label',
  'celestial-void': 'settings.ambient_void_label',
  'zen-drone': 'settings.ambient_zen_label',
  'alpha-baroque': 'settings.ambient_alpha_label',
  'lofi-study': 'settings.ambient_lofi_label',
  'gamma-focus': 'settings.ambient_gamma_label',
  'rain-piano': 'settings.ambient_rain_label',
  'binaural-theta': 'settings.ambient_theta_label',
  'synthwave-drive': 'settings.ambient_synthwave_label',
};

const REMINDERS: Record<string, string> = {
  '08:00': 'settings.remind_morning',
  '12:30': 'settings.remind_noon',
  '20:00': 'settings.remind_evening',
  '22:00': 'settings.remind_night',
};

const isDark = (): boolean => (document.documentElement.getAttribute('data-theme') || localStorage.getItem('eng_theme') || 'dark') !== 'light';

export class SettingsDossier {
  private root: HTMLElement;
  private confirmingReset: boolean = false;
  private resetTimeout: any = null;
  private diagnosticsOpen: boolean = false;
  private openAccordion: string | null = null;

  constructor() {
    this.root = document.createElement('div');
    this.root.className = 'dossier-workspace settings-dossier';
    this.root.setAttribute('role', 'region');
    this.root.setAttribute('aria-label', t('settings.aria', undefined, 'Settings'));

    this.root.addEventListener('click', (e) => this.handleClick(e));
    this.root.addEventListener('input', (e) => this.handleInput(e));
    this.root.addEventListener('change', (e) => this.handleChange(e));
    this.root.addEventListener('toggle', (e) => {
      const target = e.target as HTMLElement;
      if (target?.classList?.contains('notif-diagnostics-section')) {
        this.diagnosticsOpen = (target as HTMLDetailsElement).open;
      }
    }, true);

    I18n.onLocaleChange(() => {
      if (document.body.contains(this.root)) this.draw();
    });

    window.addEventListener('eng-floating-note-changed', () => {
      if (document.body.contains(this.root)) this.sync();
    });
  }

  public render(): HTMLElement {
    this.draw();
    return this.root;
  }

  public teardown(): void {
    if (this.resetTimeout) {
      clearTimeout(this.resetTimeout);
      this.resetTimeout = null;
    }
    this.confirmingReset = false;
  }

  private storageKb(): number {
    let chars = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i) || '';
        chars += key.length + (localStorage.getItem(key) || '').length;
      }
    } catch { /* storage blocked */ }
    return Math.round(chars * 2 / 1024); // UTF-16
  }

  private choices(): Record<string, Choice> {
    const rate = localStorage.getItem('eng_tts_rate') || '';
    const minutes = (m: number) => t('settings.min_short', { n: m }, `${m} min`);
    const goal = String(getDailyGoalXp());
    const sample = () => t('settings.tts_test_sample', undefined, "Hello! Let's practice clear, natural English together.");
    const all: Record<string, Choice> = {
      'btn-pick-cefr': {
        label: t('settings.select_cefr_label', undefined, 'Your level'),
        current: StorageManager.getLearnerLevel(),
        value: StorageManager.getLearnerLevel(),
        options: CEFR_ORDER.map(l => ({ id: l, label: `${l} — ${t('cefr.desc.' + l, undefined, CEFR_LABELS[l].split(' ').slice(1).join(' '))}` })),
        set: (id) => {
          StorageManager.setLearnerLevel(id as Cefr);
          window.dispatchEvent(new CustomEvent('learner-level-change'));
        },
      },
      'btn-pick-xp': {
        label: t('settings.daily_xp_goal_label', undefined, 'Daily XP goal'),
        current: goal,
        value: `${goal} XP`,
        options: [
          { id: '50', label: `50 XP · ${t('settings.xp_maintain_short', undefined, 'Maintain')}` },
          { id: '100', label: `100 XP · ${t('settings.xp_standard_short', undefined, 'Standard')}` },
          { id: '200', label: `200 XP · ${t('settings.xp_intensive_short', undefined, 'Intensive')}` },
        ],
        set: (id) => setPref('eng_daily_goal_xp', id),
      },
      'btn-pick-budget': {
        label: t('settings.time_budget_label', undefined, 'Study time per day'),
        current: String(StorageManager.getDailyTimeBudget()),
        options: DAILY_MINUTES.map(m => ({ id: String(m), label: minutes(m) })),
        set: (id) => StorageManager.setDailyTimeBudget(Number(id)),
      },
      'btn-pick-locale': {
        label: t('settings.language', undefined, 'Language'),
        current: I18n.getLocale(),
        options: [{ id: 'en', label: 'English' }, { id: 'vi', label: 'Tiếng Việt' }],
        set: (id) => I18n.setLocale(id as 'en' | 'vi'),
      },
      'btn-pick-skin': {
        label: t('settings.skin_label', undefined, 'Style'),
        current: getAppSkin(),
        options: APP_SKINS.map(s => ({ id: s, label: t(`settings.skin_${s}`, undefined, s) })),
        set: (id) => setAppSkin(id as AppSkin),
      },
      'btn-pick-accent': {
        label: t('settings.accent_theme_label', undefined, 'Accent color'),
        current: AccentThemeManager.getTheme(),
        options: (Object.keys(ACCENT_THEMES) as AccentThemeId[]).map(k => ({ id: k, label: t(`accent.${k}`, undefined, ACCENT_THEMES[k].label) })),
        set: (id) => AccentThemeManager.setTheme(id as AccentThemeId),
      },
      'btn-pick-font': {
        label: t('settings.font_preset_label', undefined, 'Font'),
        current: FontManager.getPreset(),
        options: FONT_PRESETS.map(p => ({ id: p.id, label: t(p.nameKey, undefined, p.defaultName), subtitle: t(p.descKey, undefined, p.defaultDesc) })),
        set: (id) => FontManager.setPreset(id as FontPresetId),
      },
      'settings-soundscape-select': {
        label: t('settings.ambient_soundscape_label', undefined, 'Background music'),
        current: StorageManager.getMusicMode(),
        options: (Object.keys(MUSIC) as AmbientMusicMode[]).map(m => ({ id: m, label: t(MUSIC[m], undefined, m) })),
        set: (id) => ambientMusicEngine.setMode(id as AmbientMusicMode),
      },
      'settings-tts-accent-select': {
        label: t('settings.tts_accent_label', undefined, 'English accent'),
        current: AudioSynthesizer.getCadence(),
        options: AudioSynthesizer.getAvailableCadences().map(m => ({ id: m.id, label: t(`settings.voice_${m.id.replace('-', '_')}`, undefined, m.label) })),
        set: (id) => {
          AudioSynthesizer.setCadence(id as AccentCadenceType);
          AudioSynthesizer.speak(sample(), { accent: id as AccentCadenceType });
        },
      },
      'btn-pick-tts-rate': {
        label: t('settings.tts_speed_label', undefined, 'Reading voice speed'),
        current: /^\d(\.\d+)?$/.test(rate) ? rate : '1.0',
        options: ['0.85', '1.0', '1.2'].map(r => ({ id: r, label: `${r}x` })),
        set: (id) => setPref('eng_tts_rate', id),
      },
      'settings-reminder-select': {
        label: t('settings.reminder_time_label', undefined, 'Remind me at'),
        current: NotificationEngine.getReminderTime(),
        value: NotificationEngine.getReminderTime(),
        options: Object.keys(REMINDERS).map(r => ({ id: r, label: t(REMINDERS[r], undefined, r) })),
        set: (id) => NotificationEngine.setReminderTime(id),
      },
    };

    const tts = AudioSynthesizer.isNativeAndroidTts() ? AudioSynthesizer.getNativeTtsInfo() : null;
    if (tts) {
      const quality = (q: number) => q >= 400 ? t('settings.tts_quality_high', undefined, 'High quality') : t('settings.tts_quality_standard', undefined, 'Standard');
      const auto = t('settings.tts_voice_auto', undefined, 'Auto (best quality)');
      const preferred = (tts.voices || []).find(v => v.name === tts.preferredVoice);
      all['settings-android-voice-select'] = {
        label: t('settings.tts_voice_label', undefined, 'Phone voice'),
        current: tts.preferredVoice || '',
        value: preferred ? `${preferred.locale} · ${quality(preferred.quality)}` : t('settings.font_auto_name', undefined, 'Auto'),
        options: [
          { id: '', label: auto, subtitle: `${tts.engine === 'com.google.android.tts' ? 'Google TTS' : (tts.engine || 'System TTS')} · ${quality(tts.activeQuality || 0)}` },
          ...(tts.voices || []).map(v => ({
            id: v.name,
            label: `${v.locale} · ${v.quality >= 500 ? 'HD+' : v.quality >= 400 ? 'HD' : 'Std'} · ${v.networkRequired ? 'Net' : 'Offline'}`,
            subtitle: v.name,
          })),
        ],
        set: (id) => {
          AudioSynthesizer.setNativePreferredVoice(id);
          AudioSynthesizer.speak(sample());
        },
      };
    }
    all['settings-owl-voice-select'] = {
      label: t('settings.owl_voice'),
      current: owlVoice(),
      options: OWL_VOICES.map(id => ({ id, label: t(`settings.owl_voice_${id}`), subtitle: t(`settings.owl_voice_${id}_note`) })),
      set: (id) => {
        setOwlVoice(id);
        const lang = I18n.getLocale() === 'vi' ? 'vi' : 'en';
        speakAsOwl(OWL_SAMPLE[lang], lang);
      },
    };
    return all;
  }

  private toggles(): Record<string, Toggle> {
    const html = document.documentElement;
    return {
      'btn-toggle-weakness-first': {
        label: t('settings.weakness_first_label', undefined, 'Mistakes first'),
        on: () => StorageManager.isWeaknessFirstEnabled(),
        set: (on) => StorageManager.setWeaknessFirstEnabled(on),
      },
      'btn-toggle-theme': {
        label: t('settings.theme_dark_mode', undefined, 'Dark mode'),
        on: isDark,
        set: (on) => {
          html.setAttribute('data-theme', on ? 'dark' : 'light');
          setPref('eng_theme', on ? 'dark' : 'light');
        },
      },
      'btn-toggle-motion': {
        label: t('settings.motion_title', undefined, 'Reduce motion'),
        on: () => html.dataset.motion === 'reduce' || localStorage.getItem('eng_motion') === 'reduce',
        set: (on) => {
          if (on) html.dataset.motion = 'reduce'; else delete html.dataset.motion;
          setPref('eng_motion', on ? 'reduce' : 'full');
        },
      },
      'btn-toggle-contrast': {
        label: t('settings.contrast_high', undefined, 'High contrast'),
        on: () => localStorage.getItem('eng_high_contrast') === 'true',
        set: (on) => {
          if (on) html.dataset.contrast = 'high'; else delete html.dataset.contrast;
          setPref('eng_high_contrast', String(on));
        },
      },
      'btn-toggle-zen': {
        label: t('settings.zen_label', undefined, 'Focus mode'),
        on: () => ZenMode.isZen(),
        set: (on) => { ZenMode.setZenMode(on); },
      },
      'btn-toggle-floating-note': {
        label: t('settings.floating_note', undefined, 'Floating note button'),
        on: () => FloatingNote.isEnabled(),
        set: () => { FloatingNote.toggleEnabled(); },
      },
      'btn-toggle-full-mode': {
        label: t('hub.me_full_mode_title', undefined, 'Show everything (all tabs and tools)'),
        on: isUnlockAllToolsEnabled,
        set: setUnlockAllTools,
      },
      'btn-toggle-mute': {
        label: t('settings.sound_label', undefined, 'Sound'),
        on: () => !AudioSynthesizer.isMute(),
        set: () => { AudioSynthesizer.toggleMute(); },
      },
      'btn-toggle-haptics': {
        label: t('settings.haptics_label', undefined, 'Vibrate on tap'),
        on: () => localStorage.getItem('eng_haptics_enabled') !== 'false',
        set: (on) => {
          setPref('eng_haptics_enabled', String(on));
          HapticEngine.setEnabled(on);
        },
      },
    };
  }

  private summaries(): Record<string, string> {
    const sound = AudioSynthesizer.isMute() ? t('settings.sound_status_muted', undefined, 'Muted') : t('settings.sound_status_on', undefined, 'Sound on');
    const cards = Object.keys(StorageManager.loadState().cardStates || {}).length;
    return {
      learning: `${StorageManager.getLearnerLevel()} · ${getDailyGoalXp()} XP · ${t('settings.min_short', { n: StorageManager.getDailyTimeBudget() }, `${StorageManager.getDailyTimeBudget()} min`)}`,
      appearance: `${I18n.getLocale() === 'vi' ? 'Tiếng Việt' : 'English'} · ${isDark() ? t('settings.theme_dark_short', undefined, 'Dark') : t('settings.theme_light_short', undefined, 'Light')}`,
      audio: sound,
      reminders: NotificationEngine.isActive() ? NotificationEngine.getReminderTime() : t('settings.notif_debug_inactive', undefined, 'Off'),
      data: `${this.storageKb()} KB${cards ? ` · ${t('settings.stat_srs_unit', { count: cards }, `${cards} cards`)}` : ''}`,
      owl: t(hasOwlModel() ? 'settings.owl_on' : 'settings.owl_off'),
    };
  }

  private draw(): void {
    // Drawing replaces every row, so put the focus back on the one that was used
    const key = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>('.set-row')?.dataset.key;
    withPreservedScroll(this.root, () => this.drawInner());
    if (key) this.root.querySelector<HTMLElement>(`[data-key="${key}"]`)?.focus({ preventScroll: true });
  }

  private drawInner(): void {
    const choices = this.choices();
    const toggles = this.toggles();

    const chev = `<span class="set-row-chev" aria-hidden="true">${icon('chevronRight', 16)}</span>`;
    const choice = (key: string): string => {
      const c = choices[key];
      if (!c) return '';
      const value = c.value ?? c.options.find(o => o.id === c.current)?.label ?? c.current;
      return `<button type="button" class="set-row ${key}" data-key="${key}" data-choice="${key}" aria-haspopup="dialog"><span class="set-row-label">${c.label}</span><span class="set-row-value">${escapeHtml(value)}${chev}</span></button>`;
    };
    const switchRow = (key: string, label: string, on: boolean, attrs = ''): string =>
      `<button type="button" role="switch" aria-checked="${on}" class="set-row ${key}" data-key="${key}" ${attrs}><span class="set-row-label">${label}</span><span class="set-switch" aria-hidden="true"></span></button>`;
    const toggle = (key: string): string => switchRow(key, toggles[key].label, toggles[key].on(), `data-toggle="${key}"`);
    // Opens another screen
    const link = (key: string, label: string): string =>
      `<button type="button" class="set-row ${key}" data-key="${key}"><span class="set-row-label">${label}</span>${chev}</button>`;
    // Does its job right here
    const action = (key: string, label: string, note = ''): string =>
      `<button type="button" class="set-row is-action ${key}" data-key="${key}"><span class="set-row-label">${label}${note ? `<small>${note}</small>` : ''}</span></button>`;
    const slider = (id: string, label: string, volume: number): string =>
      `<div class="set-row"><label class="set-row-label" for="${id}">${label}</label><input type="range" id="${id}" min="0" max="100" value="${Math.round(volume * 100)}" /></div>`;

    const isAndroidTts = AudioSynthesizer.isNativeAndroidTts();
    const notifOn = NotificationEngine.isActive();

    const sections: { id: string; title: string; rows: string }[] = [
      {
        id: 'learning',
        title: t('settings.card1_title', undefined, 'Level & daily goals'),
        rows: `
          <label class="set-row"><span class="set-row-label">${t('settings.user_name_label', undefined, 'Your name')}</span><input type="text" id="settings-user-name" maxlength="30" autocomplete="given-name" value="${escapeHtml(StorageManager.getUserName())}" placeholder="${t('settings.name_placeholder', undefined, 'Add your name')}" /></label>
          ${choice('btn-pick-cefr')}
          ${choice('btn-pick-xp')}
          ${choice('btn-pick-budget')}
          ${toggle('btn-toggle-weakness-first')}
          ${link('btn-action-onboarding', t('settings.btn_edit_onboarding', undefined, 'Choose what to practise first'))}
          ${link('btn-action-placement', t('settings.btn_retake_placement', undefined, 'Retake the 2-minute level test'))}
          ${link('btn-action-radar', t('settings.celestial_radar_diagnostic', undefined, 'Skill check'))}`,
      },
      {
        id: 'appearance',
        title: t('settings.card2_title', undefined, 'Appearance'),
        rows: [
          choice('btn-pick-locale'),
          toggle('btn-toggle-theme'),
          choice('btn-pick-skin'),
          choice('btn-pick-accent'),
          choice('btn-pick-font'),
          toggle('btn-toggle-contrast'),
          toggle('btn-toggle-motion'),
          toggle('btn-toggle-zen'),
          toggle('btn-toggle-floating-note'),
          toggle('btn-toggle-full-mode'),
        ].join(''),
      },
      {
        id: 'audio',
        title: t('settings.card3_title', undefined, 'Sound & haptics'),
        rows: [
          toggle('btn-toggle-mute'),
          slider('settings-sfx-slider', t('settings.sfx_volume_label', undefined, 'Sound effects'), AudioSynthesizer.getVolume()),
          choice('settings-soundscape-select'),
          // Nothing to turn up while the music is off
          StorageManager.getMusicMode() === 'off' ? '' : slider('settings-music-slider', t('settings.music_volume_label', undefined, 'Music volume'), ambientMusicEngine.getMusicVolume()),
          choice('settings-tts-accent-select'),
          choice('settings-android-voice-select'),
          choice('btn-pick-tts-rate'),
          action('btn-tts-test-voice', t('settings.tts_test_btn', undefined, 'Try the voice')),
          isAndroidTts ? link('btn-tts-open-android-settings', t('settings.tts_open_android_settings', undefined, 'Phone voice settings')) : '',
          toggle('btn-toggle-haptics'),
        ].join(''),
      },
      {
        id: 'reminders',
        title: t('settings.card4_title', undefined, 'Reminders'),
        rows: `
          ${switchRow('btn-toggle-notifications', t('settings.notif_toggle_label', undefined, 'Daily reminder'), notifOn)}
          ${notifOn ? choice('settings-reminder-select') : ''}
          ${this.diagnosticsHtml(action)}`,
      },
      {
        id: 'data',
        title: t('settings.card5_title', undefined, 'Data & backup'),
        rows: `
          ${action('btn-export-profile', t('settings.btn_export_profile_json', undefined, 'Save a backup'))}
          ${action('btn-import-profile', t('settings.btn_import_profile_json', undefined, 'Restore from a backup'))}
          ${ProfileSyncEngine.canUndoImport() ? action('btn-undo-import', t('settings.btn_undo_import', undefined, 'Undo the last import')) : ''}
          <input type="file" class="settings-file-input" accept=".json,application/json" hidden />
          ${action(`btn-reset-data${this.confirmingReset ? ' active' : ''}`, this.confirmingReset ? t('settings.btn_confirm_erase', undefined, 'TAP AGAIN TO ERASE') : t('settings.btn_erase_data', undefined, 'Erase all data'), t('settings.danger_zone_desc', undefined, 'This deletes your words, review schedule, streak, test history and settings from this phone. You cannot undo it.'))}`,
      },
    ];

    const container = document.createElement('div');
    container.className = 'settings-container';
    const summaries = this.summaries();
    const add = (id: string, title: string, content: HTMLElement): void => {
      container.appendChild(renderAccordionSection({
        id,
        title,
        summary: summaries[id],
        expanded: this.openAccordion === id,
        onToggle: (open) => this.onSectionToggle(id, open),
        content,
      }));
    };
    for (const s of sections) {
      const rows = document.createElement('div');
      rows.className = 'set-rows';
      rows.innerHTML = s.rows;
      add(s.id, s.title, rows);
    }
    // Where a model is added, changed or removed; her tab offers it only to learners who know her
    const owlModel = renderOwlModelRow(() => this.draw());
    const owlVoiceRow = choice('settings-owl-voice-select');
    if (owlModel || owlVoiceRow) {
      const rows = document.createElement('div');
      rows.className = 'set-rows';
      rows.innerHTML = owlVoiceRow;
      const owlPack = renderOwlPackRow(() => this.draw());
      if (owlPack) rows.appendChild(owlPack);
      if (owlModel) rows.appendChild(owlModel);
      add('owl', t('settings.owl_title', undefined, 'Miss Owl (AI)'), rows);
    }

    const foot = document.createElement('div');
    foot.className = 'set-foot';
    foot.innerHTML = `
      <button type="button" class="btn-rerun-tour">${t('settings.btn_rerun_tour', undefined, 'Replay the app tour')}</button>
      <p>${t('settings.info_version', { version: ProfileSyncEngine.APP_VERSION }, `Version ${ProfileSyncEngine.APP_VERSION}`)} · ${t('settings.info_offline', undefined, 'Lessons work offline')}</p>`;
    container.appendChild(foot);
    this.root.replaceChildren(container);
  }

  private onSectionToggle(id: string, open: boolean): void {
    this.openAccordion = open ? id : null;
    if (!open) return;
    this.root.querySelectorAll<HTMLElement>('.ui-accordion.is-open').forEach(el => {
      if (el.dataset.accordionId === id) return;
      el.classList.remove('is-open');
      el.querySelector('.ui-accordion-trigger')?.setAttribute('aria-expanded', 'false');
      const body = el.querySelector<HTMLElement>('.ui-accordion-body');
      if (body) body.hidden = true;
    });
    // Closing a longer section above can push the one just opened off the screen
    this.root.querySelector(`[data-accordion-id="${id}"]`)?.scrollIntoView({ block: 'nearest' });
  }

  /** For when a reminder does not arrive: permission, quiet hours, a test, and what was sent. */
  private diagnosticsHtml(action: (key: string, label: string) => string): string {
    const status = (on: boolean) => on ? t('settings.notif_debug_active', undefined, 'On') : t('settings.notif_debug_inactive', undefined, 'Off');
    const logs = NotificationEngine.getNotificationLogs();
    return `
      <details class="notif-diagnostics-section" ${this.diagnosticsOpen ? 'open' : ''}>
        <summary class="set-row"><span class="set-row-label">${t('settings.notif_debug_title', undefined, 'Check reminders')}</span><span class="set-row-chev" aria-hidden="true">${icon('chevronRight', 16)}</span></summary>
        <p class="set-note">${t('settings.notif_debug_permission', undefined, 'Permission:')} ${status(NotificationEngine.getPermission() === 'granted')}<br>${t('settings.notif_debug_quiet_hours', undefined, 'Quiet hours (22:00-08:00):')} ${status(NotificationEngine.isQuietHoursActive())}</p>
        ${action('btn-test-notif-now', t('settings.notif_btn_test_now', undefined, 'Send a test now'))}
        ${action('btn-test-notif-schedule', t('settings.notif_btn_test_schedule', undefined, 'Send a test in 5 seconds'))}
        ${logs.length === 0 ? '' : `
          <ul class="set-log">${logs.map(log => `
            <li>${escapeHtml(log.title)}<small>${escapeHtml(log.body || '')}</small><small>${escapeHtml(`${formatDay(log.timestamp)} · ${formatTime(log.timestamp)}`)}</small></li>`).join('')}
          </ul>
          ${action('btn-clear-notif-logs', t('settings.notif_btn_clear_logs', undefined, 'Clear log'))}`}
      </details>`;
  }

  /** Shows the new state without drawing the rows again, so switches can animate. */
  private sync(): void {
    const toggles = this.toggles();
    this.root.querySelectorAll<HTMLElement>('[data-toggle]').forEach(row => {
      row.setAttribute('aria-checked', String(toggles[row.dataset.toggle!].on()));
    });
    const summaries = this.summaries();
    this.root.querySelectorAll<HTMLElement>('.ui-accordion').forEach(el => {
      const line = el.querySelector('.ui-accordion-summary');
      if (line) line.textContent = summaries[el.dataset.accordionId!];
    });
  }

  private handleClick(e: MouseEvent): void {
    const target = e.target as HTMLElement;

    const choiceKey = target.closest<HTMLElement>('[data-choice]')?.dataset.choice;
    if (choiceKey) {
      const { label, options, current, set } = this.choices()[choiceKey];
      openBottomSheet({
        title: label,
        items: options.map(o => ({
          ...o,
          active: o.id === current,
          onSelect: () => {
            HapticEngine.trigger('selection');
            set(o.id);
            this.draw();
          },
        })),
      });
      return;
    }

    const toggleKey = target.closest<HTMLElement>('[data-toggle]')?.dataset.toggle;
    if (toggleKey) {
      const { on, set } = this.toggles()[toggleKey];
      set(!on());
      AudioSynthesizer.play('click');
      HapticEngine.trigger('selection');
      this.sync();
      return;
    }

    // Edit Onboarding Goals & Pace
    if (target.closest('.btn-action-onboarding')) {
      AudioSynthesizer.play('click');
      OnboardingCheckin.open(() => this.draw());
      return;
    }

    // Retake Placement
    if (target.closest('.btn-action-placement')) {
      AudioSynthesizer.play('click');
      PlacementQuiz.open(() => this.draw());
      return;
    }

    // Open Skill Radar
    if (target.closest('.btn-action-radar')) {
      AudioSynthesizer.play('click');
      MultiSkillQuizModal.open('radar', () => this.draw());
      return;
    }

    // Test Voice Button
    if (target.closest('.btn-tts-test-voice')) {
      HapticEngine.trigger('selection');
      AudioSynthesizer.speak(t('settings.tts_test_sample', undefined, "Hello! Let's practice clear, natural English together."));
      return;
    }

    // Open Android System TTS Settings
    if (target.closest('.btn-tts-open-android-settings')) {
      AudioSynthesizer.play('click');
      HapticEngine.trigger('selection');
      AudioSynthesizer.openNativeTtsSettings();
      return;
    }

    // Notifications Toggle
    if (target.closest('.btn-toggle-notifications')) {
      AudioSynthesizer.play('click');
      this.toggleNotifications();
      return;
    }

    // Test Immediate Notification
    if (target.closest('.btn-test-notif-now')) {
      AudioSynthesizer.play('click');
      NotificationEngine.dispatch(
        t('settings.notif_test_title', undefined, 'Vocabulary Review Reminder'),
        {
          body: t('settings.notif_test_body', undefined, 'This is a test. Your study reminders will look like this.'),
          data: { route: '#collocations' }
        }
      ).then(() => {
        if (document.body.contains(this.root)) {
          this.draw();
        }
      });
      return;
    }

    // Test 5s Scheduled Notification
    if (target.closest('.btn-test-notif-schedule')) {
      AudioSynthesizer.play('click');
      setTimeout(() => {
        NotificationEngine.dispatch(
          t('settings.notif_test_title', undefined, 'Vocabulary Review Reminder'),
          {
            body: t('settings.notif_test_body', undefined, 'This is a test. Your study reminders will look like this.'),
            data: { route: '#collocations' }
          }
        ).then(() => {
          if (document.body.contains(this.root)) {
            this.draw();
          }
        });
      }, 5000);
      return;
    }

    // Clear Notification Logs
    if (target.closest('.btn-clear-notif-logs')) {
      AudioSynthesizer.play('click');
      NotificationEngine.clearNotificationLogs();
      this.draw();
      return;
    }

    // Export Profile
    if (target.closest('.btn-export-profile')) {
      AudioSynthesizer.play('click');
      HeaderHUD.exportUnifiedProfile();
      return;
    }

    // Bring back the progress an import replaced
    if (target.closest('.btn-undo-import')) {
      AudioSynthesizer.play('click');
      void HeaderHUD.showConfirmDialog({
        title: t('settings.undo_import_title', undefined, 'Undo the last import?'),
        message: t('settings.undo_import_msg', undefined, 'Your progress from before the import comes back. Anything studied since then is replaced.'),
        type: 'warning'
      }).then((ok) => {
        if (!ok) return;
        if (ProfileSyncEngine.undoImport()) window.location.reload();
        else HeaderHUD.showStatusDialog({
          title: t('hud.profile_import_failed_title', undefined, 'IMPORT FAILED'),
          message: t('settings.undo_import_failed', undefined, 'The earlier progress could not be restored.'),
          type: 'error'
        });
      });
      return;
    }

    // Import Profile Trigger
    if (target.closest('.btn-import-profile')) {
      AudioSynthesizer.play('click');
      const fileInput = this.root.querySelector('.settings-file-input') as HTMLInputElement | null;
      fileInput?.click();
      return;
    }

    // Reset Data (Danger Zone)
    if (target.closest('.btn-reset-data')) {
      if (!this.confirmingReset) {
        AudioSynthesizer.play('alarm');
        this.confirmingReset = true;
        this.draw();
        this.resetTimeout = setTimeout(() => {
          this.confirmingReset = false;
          this.draw();
        }, 5000);
      } else {
        if (this.resetTimeout) clearTimeout(this.resetTimeout);
        this.confirmingReset = false;
        AudioSynthesizer.play('alarm');
        localStorage.clear();
        HeaderHUD.showStatusDialog({
          title: t('settings.reset_complete_title', undefined, 'DATA RESET COMPLETE'),
          message: t('settings.reset_complete_msg', undefined, 'All study progress and cached data have been cleared. The app will now reload.'),
          type: 'info',
          onConfirm: () => {
            // Anything saved from memory while this message was open would bring old progress back
            localStorage.clear();
            StorageManager.clearCache();
            window.location.hash = '#tree';
            window.location.reload();
          }
        });
      }
      return;
    }

    // Rerun Tour
    if (target.closest('.btn-rerun-tour')) {
      AudioSynthesizer.play('click');
      SpotlightTour.start(true);
      return;
    }
  }

  private handleInput(e: Event): void {
    const target = e.target as HTMLInputElement;
    if (target.id === 'settings-user-name') StorageManager.setUserName(target.value);
    else if (target.id === 'settings-sfx-slider') AudioSynthesizer.setMasterVolume(Number(target.value) / 100);
    else if (target.id === 'settings-music-slider') ambientMusicEngine.setMusicVolume(Number(target.value) / 100);
  }

  private handleChange(e: Event): void {
    const target = e.target as HTMLElement;

    // Profile File Import Input
    if (target.classList.contains('settings-file-input')) {
      const fileInput = target as HTMLInputElement;
      const file = fileInput.files?.[0];
      if (file) {
        HeaderHUD.importUnifiedProfile(file).then((success) => {
          if (success) {
            this.draw();
          }
        });
        fileInput.value = '';
      }
      return;
    }
  }

  private showNotificationsBlocked(): void {
    HeaderHUD.showStatusDialog({
      title: t('settings.notif_blocked_title', undefined, 'Notifications are off'),
      message: t('settings.notif_blocked_msg', undefined, "Your phone is blocking reminders from this app.\nOpen your phone's Settings, find this app and allow notifications."),
      type: 'error'
    });
  }

  private async toggleNotifications(): Promise<void> {
    const currentlyEnabled = NotificationEngine.isActive();

    if (!currentlyEnabled) {
      if (NotificationEngine.isSupported()) {
        const perm = NotificationEngine.getPermission();
        if (perm === 'granted') {
          NotificationEngine.setEnabled(true);
          AudioSynthesizer.play('absorb');
        } else if (perm === 'denied') {
          this.showNotificationsBlocked();
          NotificationEngine.setEnabled(false);
        } else {
          try {
            const res = await NotificationEngine.requestPermission();
            if (res === 'granted') {
              NotificationEngine.setEnabled(true);
              AudioSynthesizer.play('absorb');
            } else {
              NotificationEngine.setEnabled(false);
              this.showNotificationsBlocked();
            }
          } catch {
            NotificationEngine.setEnabled(false);
          }
        }
      } else {
        NotificationEngine.setEnabled(true);
        AudioSynthesizer.play('absorb');
      }
    } else {
      NotificationEngine.setEnabled(false);
    }

    this.draw();
  }
}
