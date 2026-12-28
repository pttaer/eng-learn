/**
 * CORE NOTIFICATION ENGINE
 * Cross-platform native notification engine for Phone PWA and Desktop.
 * - Native Notification.requestPermission() lifecycle
 * - Background checkAndNotify() alerting for SRS due reviews & streak preservation
 * - Service Worker & Window Notification dispatch with tag 'srs-review-due' and icon '/icon-192.png'
 * - Graceful in-app HUD toast fallback when permission denied, default, or unsupported
 * - Zero external dependencies.
 */

import { SRSEngine, SRSCardState } from './srs-engine';
import { StorageManager } from '../utils/storage';
import { getToday } from './progress';
import { ProgressionEngine, getTodayString } from './progression-engine';
import { UsageTracker, localDayKey } from './usage-tracker';
import { wordForCard } from './saved-words';
import { I18n, t, type Locale } from './i18n';
import { NotificationCatalog, type NotificationPayload } from './notification-catalog';
import { SerlGauntletEngine } from './serl-gauntlet-engine';
import { escapeHtml } from '../utils/html';
import { setPref } from '../utils/storage';

export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export interface CheckNotifyResult {
  notified: boolean;
  reason?: 'due_cards' | 'streak_reminder' | 'daily_reminder';
  dueCount: number;
  streak: number;
  mode: 'native' | 'toast' | 'none';
}

const NOTIFICATIONS_ENABLED_KEY = 'eng_notifications_enabled';
const LAST_NOTIFIED_KEY = 'eng_last_notification_timestamp';
const DEFAULT_ICON = '/icon-192.png';
const DEFAULT_TAG = 'srs-review-due';
// Daily reminder: from the time chosen in Settings, at most once per local day, and only if the learner has not studied yet
const REMINDER_TIME_KEY = 'eng_reminder_time';
const DEFAULT_REMINDER_TIME = '20:00';
const REMINDER_DAY_KEY = 'eng_reminder_day';
const STREAK_ALERT_DAY_KEY = 'eng_streak_alert_day';

/** Up to `limit` words from the most overdue cards, the total due count, and the screen that reviews the first one. */
function dueWords(states: Record<string, SRSCardState>, limit = 3): { words: string[]; total: number; route: string } {
  const now = Date.now();
  const due = Object.entries(states)
    .filter(([id, s]) => SRSEngine.isWordCard(id) && s.dueDate <= now)
    .sort((a, b) => a[1].dueDate - b[1].dueDate);
  const words: string[] = [];
  for (const [id] of due) {
    const label = wordForCard(id);
    if (label) words.push(label);
    if (words.length === limit) break;
  }
  const route = due.length > 0 && !due[0][0].startsWith('colloc') ? '#vocab' : '#collocations';
  return { words, total: due.length, route };
}

/** Opens an in-app hash route. */
export function navigateTo(route: string): void {
  if (typeof window === 'undefined') return;
  if (route.includes('.html')) window.location.href = `/${route}`;
  else window.location.hash = route;
}

export class NotificationEngine {
  private static periodicTimerId: any = null;
  private static exitTimerId: any = null;
  private static exitListenerAttached: boolean = false;

  /**
   * Checks whether the current runtime environment supports the Web Notification API
   * or the Android Native Notification Bridge.
   */
  public static isSupported(): boolean {
    if (typeof window !== 'undefined') {
      const bridge = (window as any).AndroidWidgetBridge || (window as any).AndroidNotificationBridge;
      if (bridge && typeof bridge.postNotification === 'function') return true;
    }
    return typeof window !== 'undefined' && 'Notification' in window;
  }

  /**
   * Retrieves the current notification permission status across Web and Android bridges.
   */
  public static getPermission(): NotificationPermissionState {
    if (typeof window !== 'undefined') {
      const bridge = (window as any).AndroidWidgetBridge || (window as any).AndroidNotificationBridge;
      if (bridge && typeof bridge.hasNotificationPermission === 'function') {
        return bridge.hasNotificationPermission() ? 'granted' : 'default';
      }
    }
    if (!this.isSupported()) return 'unsupported';
    return (typeof Notification !== 'undefined') ? Notification.permission : 'unsupported';
  }

  /**
   * Requests native notification permissions from the user.
   * On Android 13+ (API 33+), delegates to the native activity runtime dialog.
   */
  public static async requestPermission(): Promise<NotificationPermissionState> {
    if (typeof window !== 'undefined') {
      const bridge = (window as any).AndroidWidgetBridge || (window as any).AndroidNotificationBridge;
      if (bridge && typeof bridge.requestNotificationPermission === 'function') {
        bridge.requestNotificationPermission();
        if (typeof bridge.hasNotificationPermission !== 'function') return 'granted';
        return this.waitForAndroidPermission(() => bridge.hasNotificationPermission());
      }
    }
    if (!this.isSupported()) return 'unsupported';
    try {
      const permission = await Notification.requestPermission();
      return permission;
    } catch (err) {
      console.warn('[NOTIFICATIONS] Permission request failed:', err);
      return 'denied';
    }
  }

  /**
   * The Android bridge does not report the learner's answer, so watch for it.
   * The system dialog takes focus from the page: focus coming back without the permission means "no",
   * and a dialog that never opens means Android has stopped asking.
   */
  private static async waitForAndroidPermission(isGranted: () => boolean): Promise<NotificationPermissionState> {
    const STEP_MS = 250;
    const OPEN_LIMIT_MS = 2000;
    const ANSWER_LIMIT_MS = 60000;
    let dialogSeen = false;
    for (let waited = 0; waited < ANSWER_LIMIT_MS; waited += STEP_MS) {
      if (isGranted()) return 'granted';
      const focused = document.hasFocus();
      if (!focused) dialogSeen = true;
      else if (dialogSeen || waited >= OPEN_LIMIT_MS) break;
      await new Promise(resolve => setTimeout(resolve, STEP_MS));
    }
    // The grant can land just after focus returns
    await new Promise(resolve => setTimeout(resolve, STEP_MS));
    return isGranted() ? 'granted' : 'denied';
  }

  /** True when reminders are switched on and the system lets them through. */
  public static isActive(): boolean {
    const permission = this.getPermission();
    return this.isEnabled() && permission !== 'default' && permission !== 'denied';
  }

  /**
   * Checks whether notifications are opted-in via settings.
   */
  public static isEnabled(): boolean {
    if (typeof localStorage === 'undefined') return true;
    const val = localStorage.getItem(NOTIFICATIONS_ENABLED_KEY);
    return val !== 'false';
  }

  /**
   * Sets user notification preference (single source of truth synced with StorageManager).
   */
  public static setEnabled(enabled: boolean): void {
    try {
      StorageManager.setNotificationsEnabled(enabled);
    } catch { }
    if (typeof localStorage === 'undefined') return;
    setPref(NOTIFICATIONS_ENABLED_KEY, enabled ? 'true' : 'false');
    this.syncNativePrefs();
  }

  /** Reminder time from Settings, as 'HH:MM'. */
  public static getReminderTime(): string {
    try {
      const v = localStorage.getItem(REMINDER_TIME_KEY) || '';
      if (/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) return v;
    } catch { /* storage blocked */ }
    return DEFAULT_REMINDER_TIME;
  }

  public static setReminderTime(time: string): void {
    setPref(REMINDER_TIME_KEY, time);
    this.syncNativePrefs();
  }

  /** Tells the Android alarms about the switch, the time and whether today's study is done. */
  public static syncNativePrefs(): void {
    if (typeof window === 'undefined') return;
    const bridge = (window as any).AndroidWidgetBridge;
    if (typeof bridge?.setReminderPrefs !== 'function') return;
    try {
      bridge.setReminderPrefs(this.isEnabled(), this.getReminderTime(), ProgressionEngine.getState().lastActiveDate || '');
    } catch (err) {
      console.warn('[NOTIFICATIONS] Could not sync reminder settings:', err);
    }
  }

  /**
   * Dispatches a notification across Android Native Bridge, Service Worker, or Window Notification,
   * falling back to in-app toast if permission is not granted or unsupported.
   */
  public static async dispatch(title: string, options?: NotificationOptions): Promise<boolean> {
    const opts: NotificationOptions = {
      icon: DEFAULT_ICON,
      badge: DEFAULT_ICON,
      tag: DEFAULT_TAG,
      ...options
    };

    const targetRoute = (opts.data && opts.data.route) ? opts.data.route : '#collocations';

    // 1. Try Native Android Bridge if running inside Android WebView
    if (typeof window !== 'undefined') {
      const bridge = (window as any).AndroidWidgetBridge || (window as any).AndroidNotificationBridge;
      if (bridge && typeof bridge.postNotification === 'function') {
        bridge.postNotification(title, opts.body || '', targetRoute);
        this.recordNotificationTimestamp(title, opts.body || '', targetRoute, 'android');
        return true;
      }
    }

    // 2. Try Native Web Notification if granted
    if (this.isSupported() && Notification.permission === 'granted') {
      try {
        // Try Service Worker registration first (standard for mobile PWA)
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg && 'showNotification' in reg) {
            await reg.showNotification(title, opts);
            this.recordNotificationTimestamp(title, opts.body || '', targetRoute, 'service_worker');
            return true;
          }
        }

        // Fallback to Window Notification instance
        const notif = new Notification(title, opts);
        notif.onclick = () => {
          if (typeof window !== 'undefined') {
            window.focus();
            navigateTo(targetRoute);
          }
          notif.close();
        };
        this.recordNotificationTimestamp(title, opts.body || '', targetRoute, 'web_notification');
        return true;
      } catch (err) {
        console.warn('[NOTIFICATIONS] Native dispatch failed, displaying toast fallback:', err);
      }
    }

    // 3. In-App HUD Toast fallback
    this.showToast(title, opts.body || '', targetRoute);
    this.recordNotificationTimestamp(title, opts.body || '', targetRoute, 'hud_toast');
    return false;
  }

  /** In the app, on anything but a tab's first screen, or with a sheet or a chat open over it. */
  private static isLearnerBusy(): boolean {
    if (typeof document === 'undefined' || document.visibilityState !== 'visible') return false;
    const route = window.location.hash.slice(1) || 'tree';
    return !['tree', 'skills', 'words', 'me', 'tutor'].includes(route)
      || [...document.querySelectorAll('[aria-modal="true"]')].some(el => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden');
  }

  /**
   * Checks SRS due counts and daily streak status, dispatching an alert if appropriate.
   */
  public static async checkAndNotify(cardStatesOverride?: Record<string, SRSCardState>): Promise<CheckNotifyResult> {
    if (!this.isEnabled()) {
      return { notified: false, dueCount: 0, streak: 0, mode: 'none' };
    }

    // Quiet hours: nothing in the background except the reminder the learner placed there
    if (this.isQuietHoursActive() && typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      const own = this.buildDailyReminder();
      if (!own) return { notified: false, dueCount: 0, streak: 0, mode: 'none' };
      setPref(REMINDER_DAY_KEY, localDayKey());
      const native = await this.dispatch(own.title, { body: own.body, data: { route: own.route, type: 'daily_reminder' } });
      return { notified: true, reason: 'daily_reminder', dueCount: 0, streak: 0, mode: native ? 'native' : 'toast' };
    }

    // The learner is in the middle of something: a review reminder would only cover it
    if (this.isLearnerBusy()) return { notified: false, dueCount: 0, streak: 0, mode: 'none' };

    // 1. Calculate due items
    let dueCount = 0;
    let dueSample = { words: [] as string[], total: 0, route: '#collocations' };
    try {
      const states = cardStatesOverride ?? StorageManager.loadState().cardStates;
      dueCount = SRSEngine.getDueCount(states);
      dueSample = dueWords(states);
    } catch {
      dueCount = 0;
    }

    // 2. Streak status from the progression engine (same counter as the achievements view)
    let streak = 0;
    let needsStreakReminder = false;
    try {
      const prog = ProgressionEngine.getState();
      streak = prog.streak || 0;
      needsStreakReminder = streak > 0 && prog.lastActiveDate !== getTodayString();
    } catch {
      streak = 0;
    }

    // 3. Evaluate notification trigger
    const currentLocale: Locale = (typeof localStorage !== 'undefined' && (localStorage.getItem('eng_locale') as Locale)) || I18n.getLocale() || 'en';

    // Check active error ledger for high-converting Personal Revenge Drills
    let activeErrors: any[] = [];
    try {
      activeErrors = SerlGauntletEngine.getDueRecords();
    } catch {
      activeErrors = [];
    }

    // 3a. Personal Revenge Drill notification (High urgency & dopamine)
    if (activeErrors.length > 0 && (dueCount === 0 || Math.random() < 0.5)) {
      const sampleError = activeErrors[0];
      const payload = NotificationCatalog.getRevengeDrillNotification(
        sampleError.learnerInput || sampleError.prompt,
        activeErrors.length,
        currentLocale
      );
      const isNative = await this.dispatch(payload.title, {
        body: payload.body,
        icon: DEFAULT_ICON,
        badge: DEFAULT_ICON,
        tag: DEFAULT_TAG,
        data: { route: payload.route, type: 'revenge_drill', mistakeCount: activeErrors.length }
      });

      return {
        notified: true,
        reason: 'due_cards',
        dueCount,
        streak,
        mode: isNative ? 'native' : 'toast'
      };
    }

    // 3b. SRS Review Due notification
    if (dueCount > 0) {
      const payload = NotificationCatalog.getDueCardsNotification(dueCount, dueSample.words, currentLocale);
      const isNative = await this.dispatch(payload.title, {
        body: payload.body,
        icon: DEFAULT_ICON,
        badge: DEFAULT_ICON,
        tag: DEFAULT_TAG,
        data: { route: dueSample.route, type: 'due_cards', dueCount }
      });

      return {
        notified: true,
        reason: 'due_cards',
        dueCount,
        streak,
        mode: isNative ? 'native' : 'toast'
      };
    }

    // Streak Protection Alert notification
    if (needsStreakReminder) {
      // Show at most once per calendar day
      try {
        if (localStorage.getItem(STREAK_ALERT_DAY_KEY) === localDayKey()) {
          // Already shown today
          return { notified: false, dueCount: 0, streak, mode: 'none' };
        }
        localStorage.setItem(STREAK_ALERT_DAY_KEY, localDayKey());
      } catch {
        // Storage blocked: proceed anyway
      }

      const left = this.questsLeft();
      const payload = NotificationCatalog.getStreakReminderNotification(streak, left, currentLocale);
      const isNative = await this.dispatch(payload.title, {
        body: payload.body,
        icon: DEFAULT_ICON,
        badge: DEFAULT_ICON,
        tag: DEFAULT_TAG,
        data: { route: '#collocations', type: 'streak_reminder', streak }
      });

      return {
        notified: true,
        reason: 'streak_reminder',
        dueCount: 0,
        streak,
        mode: isNative ? 'native' : 'toast'
      };
    }

    // "Time to study" is pointless, and covers the screen, while the learner is already in the app
    const inApp = typeof document !== 'undefined' && document.visibilityState === 'visible';
    const reminder = inApp ? null : this.buildDailyReminder();
    if (reminder) {
      try {
        localStorage.setItem(REMINDER_DAY_KEY, localDayKey());
      } catch {
        // Storage blocked: the reminder may repeat within the day
      }
      const isNative = await this.dispatch(reminder.title, {
        body: reminder.body,
        icon: DEFAULT_ICON,
        badge: DEFAULT_ICON,
        tag: DEFAULT_TAG,
        data: { route: reminder.route, type: 'daily_reminder' }
      });
      return {
        notified: true,
        reason: 'daily_reminder',
        dueCount: 0,
        streak,
        mode: isNative ? 'native' : 'toast'
      };
    }

    return { notified: false, dueCount: 0, streak, mode: 'none' };
  }

  /** Tasks not yet done in Today. */
  private static questsLeft(): number {
    try {
      return getToday().left;
    } catch {
      return 0;
    }
  }

  /**
   * Reminder built from the learner's progress. Null when not due: before the chosen time,
   * already sent today, or already studied today.
   */
  private static buildDailyReminder(): { title: string; body: string; route: string } | null {
    try {
      const [h, m] = this.getReminderTime().split(':').map(Number);
      const now = new Date();
      if (now.getHours() * 60 + now.getMinutes() < h * 60 + m) return null;
      if (localStorage.getItem(REMINDER_DAY_KEY) === localDayKey()) return null;
      if (UsageTracker.summary().todayMinutes > 0) return null;
      const currentLocale: Locale = (typeof localStorage !== 'undefined' && (localStorage.getItem('eng_locale') as Locale)) || I18n.getLocale() || 'en';
      const info = ProgressionEngine.getLevelInfo();
      const xpToNext = info.spanInLevel - info.progressInLevel;
      let mistakesCount = 0;
      try {
        mistakesCount = SerlGauntletEngine.getDueRecords().length;
      } catch {}
      const left = this.questsLeft();

      const notif = NotificationCatalog.getDailyReminderNotification({
        level: info.level,
        xpToNext,
        questsLeft: left,
        mistakesCount
      }, currentLocale);

      return {
        title: notif.title,
        body: notif.body,
        route: notif.route
      };
    } catch {
      return null;
    }
  }

  /**
   * Called when user prepares to exit or switch away from the app (e.g. visibilitychange hidden).
   * Passes upcoming notifications and state to the native Android notification system
   * matching the user's latest locale setting.
   */
  public static scheduleExitReminder(): void {
    this.syncNativePrefs();
    if (!this.isEnabled()) return;
    try {
      const currentLocale: Locale = (typeof localStorage !== 'undefined' && (localStorage.getItem('eng_locale') as Locale)) || I18n.getLocale() || 'en';
      const states = StorageManager.loadState().cardStates;
      const dueCount = SRSEngine.getDueCount(states);
      const prog = ProgressionEngine.getState();
      const streak = prog.streak || 0;
      const questsLeft = this.questsLeft();
      const info = ProgressionEngine.getLevelInfo();
      const xpToNext = info.spanInLevel - info.progressInLevel;
      let mistakesCount = 0;
      try {
        mistakesCount = SerlGauntletEngine.getDueRecords().length;
      } catch {}

      let payload: NotificationPayload;
      let activeErrors: any[] = [];
      try {
        activeErrors = SerlGauntletEngine.getDueRecords();
      } catch {
        activeErrors = [];
      }

      if (activeErrors.length > 0 && Math.random() < 0.6) {
        const sampleError = activeErrors[0];
        payload = NotificationCatalog.getRevengeDrillNotification(
          sampleError.learnerInput || sampleError.prompt,
          activeErrors.length,
          currentLocale
        );
      } else if (dueCount > 0) {
        const due = dueWords(states);
        payload = { ...NotificationCatalog.getDueCardsNotification(dueCount, due.words, currentLocale), route: due.route };
      } else if (streak > 0 && prog.lastActiveDate !== getTodayString()) {
        payload = NotificationCatalog.getStreakReminderNotification(streak, questsLeft, currentLocale);
      } else {
        // Rotate between L1 Curiosity Teasers and Daily Reminders
        if (Math.random() < 0.5) {
          payload = NotificationCatalog.getL1CuriosityNotification(currentLocale);
        } else {
          payload = NotificationCatalog.getDailyReminderNotification({
            level: prog.level || info.level,
            xpToNext,
            questsLeft,
            streak,
            mistakesCount
          }, currentLocale);
        }
      }

      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('eng_last_exit_time', String(Date.now()));
        } catch {}

        // Circadian & Lifecycle Delay Calculation
        const now = Date.now();
        const currentHour = new Date().getHours();
        let firstInstall = 0;
        try {
          firstInstall = Number(localStorage.getItem('eng_first_install_time') || 0);
          if (!firstInstall) {
            firstInstall = now;
            localStorage.setItem('eng_first_install_time', String(firstInstall));
          }
        } catch {}

        const isDayZero = (now - firstInstall) < 24 * 60 * 60 * 1000;
        let delayMs = 4 * 60 * 60 * 1000; // Default 4-hour fallback

        if (isDayZero && UsageTracker.summary().todayMinutes < 3) {
          // Day 0 Onboarding Activation Triage: +2 hours
          delayMs = 2 * 60 * 60 * 1000;
          payload = NotificationCatalog.getDayZeroOnboardingNotification('2h', currentLocale);
        } else if (currentHour >= 18 && currentHour < 21 && streak > 0 && prog.lastActiveDate !== getTodayString()) {
          // Evening streak urgency -> target 22:30 midnight emergency
          const minsTo2230 = ((22 - currentHour) * 60) + (30 - new Date().getMinutes());
          delayMs = Math.max(15 * 60 * 1000, minsTo2230 * 60 * 1000);
          payload = NotificationCatalog.getCircadianPromptNotification('midnight', streak, currentLocale);
        }

        const bridge = (window as any).AndroidWidgetBridge || (window as any).AndroidNotificationBridge;
        if (bridge && typeof bridge.scheduleNotification === 'function') {
          // Schedule native Android notification with circadian delay
          bridge.scheduleNotification(payload.title, payload.body, payload.route, delayMs);
        }

        // Web PWA / Browser background timer fallback when tab is hidden
        if (this.exitTimerId) {
          clearTimeout(this.exitTimerId);
          this.exitTimerId = null;
        }
        if (this.isSupported() && Notification.permission === 'granted') {
          this.exitTimerId = setTimeout(() => {
            if (typeof document !== 'undefined' && document.visibilityState === 'hidden'
              && this.isEnabled() && !this.isQuietHoursActive()) {
              this.dispatch(payload.title, {
                body: payload.body,
                icon: DEFAULT_ICON,
                badge: DEFAULT_ICON,
                tag: DEFAULT_TAG,
                data: { route: payload.route, type: payload.type }
              });
            }
          }, 3 * 60 * 60 * 1000);
        }
      }
    } catch (err) {
      console.warn('[NOTIFICATIONS] Failed to schedule exit reminder:', err);
    }
  }

  /**
   * Renders an accessible in-app HUD notification toast.
   */
  public static showToast(title: string, body: string, actionRoute: string | null = '#collocations'): HTMLElement | null {
    if (typeof document === 'undefined') return null;

    let container = document.getElementById('notification-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'notification-toast-container';
      const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
      const posStyles = isMobile ? [
        'position: fixed',
        'bottom: calc(var(--safe-bottom-dock, 84px) + env(safe-area-inset-bottom, 12px) + 8px)',
        'left: var(--pad-screen-left, 12px)',
        'right: var(--pad-screen-right, 12px)',
        'z-index: var(--z-toast, 1000)',
        'display: flex',
        'flex-direction: column',
        'gap: 10px',
        'pointer-events: none',
        'max-width: 480px',
        'margin: 0 auto'
      ] : [
        'position: fixed',
        'bottom: max(24px, calc(env(safe-area-inset-bottom, 0px) + 20px))',
        'right: max(var(--pad-screen-right, 12px), calc(env(safe-area-inset-right, 0px) + 20px))',
        'z-index: var(--z-toast, 1000)',
        'display: flex',
        'flex-direction: column',
        'gap: 10px',
        'pointer-events: none',
        'max-width: 380px'
      ];
      container.style.cssText = posStyles.join(';');
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = 'hud-toast notification-toast';
    toast.setAttribute('role', 'alert'); // role="alert"
    toast.setAttribute('aria-live', 'polite'); // aria-live="polite"
    toast.style.cssText = [
      'pointer-events: auto',
      'background: var(--bg-surface-elevated, #182030)',
      'backdrop-filter: blur(16px)',
      '-webkit-backdrop-filter: blur(16px)',
      'color: var(--ink-primary, #f8fafc)',
      'border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.12))',
      'border-radius: var(--radius-squircle-md, 14px)',
      'padding: 12px 16px',
      'box-shadow: 0 10px 28px -6px rgba(0, 0, 0, 0.45)',
      'cursor: pointer',
      'display: flex',
      'align-items: flex-start',
      'gap: 12px',
      'font-family: var(--font-sans)',
      'transition: opacity 0.3s ease, transform 0.3s ease'
    ].join(';');

    const actionLabel = !actionRoute
      ? ''
      : actionRoute === '#mistakes'
        ? (I18n.getLocale() === 'vi' ? 'Sửa lỗi này →' : 'REDEEM ERROR →')
        : (I18n.getLocale() === 'vi' ? 'Luyện ngay →' : 'TAP TO DRILL →');

    toast.innerHTML = `
      <img src="${DEFAULT_ICON}" alt="Notification Icon" style="width: 28px; height: 28px; border-radius: 4px; flex-shrink: 0;" />
      <div style="flex: 1; min-width: 0;">
        <div class="toast-title" style="font-weight: 700; font-size: var(--font-body-compact); line-height: 1.3; color: var(--accent-gold, #ca8a04); margin-bottom: 2px;">${escapeHtml(title)}</div>
        <div class="toast-body" style="font-size: var(--font-body-compact); line-height: 1.4; color: var(--text-secondary, #94a3b8);">${escapeHtml(body)}</div>
        ${actionLabel ? `<div style="font-size: var(--font-kicker); font-weight: 700; color: var(--accent-cyan, #38bdf8); margin-top: 6px; letter-spacing: 0.05em;">${actionLabel}</div>` : ''}
      </div>
      <button class="btn-toast-close" aria-label="${t('common.dismiss', undefined, 'Dismiss')}" style="background: none; border: none; color: var(--text-muted, #64748b); font-size: var(--font-body); cursor: pointer; min-width: var(--touch-target-min, 44px); min-height: var(--touch-target-min, 44px); display: inline-flex; align-items: center; justify-content: center; margin: -8px -8px -8px 0; touch-action: manipulation;">&times;</button>
    `;

    const dismiss = () => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(() => toast.remove(), 300);
    };

    toast.querySelector('.btn-toast-close')?.addEventListener('click', (e) => {
      e.stopPropagation();
      dismiss();
    });

    toast.addEventListener('click', () => {
      dismiss();
      if (actionRoute && typeof window !== 'undefined') {
        navigateTo(actionRoute);
      }
    });

    container.appendChild(toast);

    // Auto-dismiss after 6 seconds
    setTimeout(dismiss, 6000);

    return toast;
  }


  /**
   * Sets up periodic background checks (e.g. every hour or configurable interval).
   */
  public static schedulePeriodicCheck(intervalMs = 60 * 60 * 1000): void {
    if (this.periodicTimerId) {
      clearInterval(this.periodicTimerId);
    }
    this.syncNativePrefs();
    // Check initially on startup
    this.checkAndNotify().catch(() => {});

    // Set recurring timer
    this.periodicTimerId = setInterval(() => {
      this.checkAndNotify().catch(() => {});
    }, intervalMs);

    // Register visibilitychange listener once to handle user exit
    if (!this.exitListenerAttached && typeof document !== 'undefined') {
      this.exitListenerAttached = true;
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
          NotificationEngine.scheduleExitReminder();
        } else if (document.visibilityState === 'visible') {
          try {
            const lastExit = parseInt(localStorage.getItem('eng_last_exit_time') || '0', 10);
            if (lastExit && Date.now() - lastExit > 2 * 60 * 60 * 1000) {
              NotificationEngine.checkAndNotify().catch(() => {});
            }
          } catch {}
          if (NotificationEngine.exitTimerId) {
            clearTimeout(NotificationEngine.exitTimerId);
            NotificationEngine.exitTimerId = null;
          }
        }
      });
      if (typeof window !== 'undefined') {
        window.addEventListener('beforeunload', () => {
          NotificationEngine.scheduleExitReminder();
        });
      }
    }
  }

  public static async dispatchNative(title: string, options?: NotificationOptions): Promise<boolean> {
    return this.dispatch(title, options);
  }

  public static scheduleCheck(intervalMs = 60 * 60 * 1000): void {
    return this.schedulePeriodicCheck(intervalMs);
  }

  public static stopPeriodicCheck(): void {
    if (this.periodicTimerId) {
      clearInterval(this.periodicTimerId);
      this.periodicTimerId = null;
    }
  }

  public static stopScheduledCheck(): void {
    this.stopPeriodicCheck();
  }

  public static showToastFallback(title: string, body: string, actionRoute: string = '#collocations'): HTMLElement | null {
    return this.showToast(title, body, actionRoute);
  }

  private static recordNotificationTimestamp(title: string = '', body: string = '', route: string = '', mode: string = 'native'): void {
    if (typeof localStorage !== 'undefined') {
      const now = Date.now();
      setPref(LAST_NOTIFIED_KEY, String(now));
      try {
        const raw = localStorage.getItem('eng_notification_logs') || '[]';
        const parsed = JSON.parse(raw);
        const logs = Array.isArray(parsed) ? parsed : [];
        logs.unshift({ timestamp: now, title, body, route, mode });
        if (logs.length > 20) logs.pop();
        localStorage.setItem('eng_notification_logs', JSON.stringify(logs));
      } catch {}
    }
  }

  public static getNotificationLogs(): Array<{ timestamp: number; title: string; body: string; route: string; mode: string }> {
    if (typeof localStorage === 'undefined') return [];
    try {
      const raw = localStorage.getItem('eng_notification_logs') || '[]';
      const logs = JSON.parse(raw);
      return Array.isArray(logs) ? logs.filter((l: any) => l && typeof l === 'object') : [];
    } catch {
      return [];
    }
  }

  public static clearNotificationLogs(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('eng_notification_logs');
    }
  }

  public static isQuietHoursActive(): boolean {
    const hour = new Date().getHours();
    return hour >= 22 || hour < 8;
  }

  public static readonly DEFAULT_ICON = DEFAULT_ICON;
  public static readonly DEFAULT_TAG = DEFAULT_TAG;
  public static readonly REVIEW_TAG = DEFAULT_TAG;
}

if (typeof window !== 'undefined') {
  (window as any).NotificationEngine = NotificationEngine;
}
