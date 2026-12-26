/**
 * English Singularity - Core Internationalization (i18n) Engine
 * Full English/Vietnamese localization engine with reactive subscriptions,
 * DOM localization attributes, parameter interpolation, and complete dictionaries.
 */

export type Locale = 'en' | 'vi';

export const STORAGE_KEY = 'eng_locale';
export const LOCALE_EVENT = 'eng:locale-changed';

export type TranslationDictionary = Record<string, string>;

import { EN_DICTIONARY } from './i18n-en';
import { VI_DICTIONARY } from './i18n-vi';

export { EN_DICTIONARY, VI_DICTIONARY };

export const DICTIONARIES: Record<Locale, TranslationDictionary> = {
  en: EN_DICTIONARY,
  vi: VI_DICTIONARY
};

class I18nManager {
  private currentLocale: Locale = 'en';
  private listeners: Set<(locale: Locale) => void> = new Set();
  private dictionaries: Record<Locale, TranslationDictionary> = DICTIONARIES;

  constructor() {
    this.init();
  }

  private init(): void {
    let savedLocale: Locale = 'en';
    try {
      if (typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored === 'vi' || stored === 'en') {
          savedLocale = stored;
        } else if (localStorage.getItem('STARK_ENG_STATE') === null) {
          // First launch: follow the phone. Anyone who already used the app keeps English until they change it.
          savedLocale = /^vi\b/i.test(navigator.language) ? 'vi' : 'en';
          localStorage.setItem(STORAGE_KEY, savedLocale);
        }
      }
    } catch {
      // In private browsing or storage disabled scenarios
      savedLocale = 'en';
    }
    this.currentLocale = savedLocale;
    this.syncHtmlLang();
  }

  private syncHtmlLang(): void {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.lang = this.currentLocale;
    }
  }

  public getLocale(): Locale {
    return this.currentLocale;
  }

  public setLocale(locale: Locale): void {
    if (locale !== 'en' && locale !== 'vi') return;
    if (this.currentLocale === locale) return;

    this.currentLocale = locale;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, locale);
      }
    } catch {
      // Ignore storage write issues
    }

    this.syncHtmlLang();

    // Notify window event listeners
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(LOCALE_EVENT, { detail: { locale: this.currentLocale } })
      );
    }

    // Notify registered subscriber callbacks
    for (const callback of this.listeners) {
      try {
        callback(this.currentLocale);
      } catch (err) {
        console.error('Error in i18n locale change listener:', err);
      }
    }
  }

  public toggleLocale(): Locale {
    const nextLocale: Locale = this.currentLocale === 'en' ? 'vi' : 'en';
    this.setLocale(nextLocale);
    return nextLocale;
  }

  public onLocaleChange(callback: (locale: Locale) => void): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  public addTranslations(locale: Locale, translations: Record<string, string>): void {
    if (!this.dictionaries[locale]) {
      this.dictionaries[locale] = {};
    }
    Object.assign(this.dictionaries[locale], translations);
  }

  public t(key: string, params?: Record<string, string | number>, fallback?: string): string {
    const dict = this.dictionaries[this.currentLocale] || this.dictionaries.en;
    let text = dict[key];

    // If key not found in current locale, try English fallback
    if (text === undefined && this.dictionaries.en) {
      text = this.dictionaries.en[key];
    }

    // If still not found, check provided fallback or default to key
    if (text === undefined) {
      text = fallback !== undefined ? fallback : key;
    }

    // Interpolate {param} or {{param}} tokens if params supplied
    if (params) {
      for (const [pKey, pVal] of Object.entries(params)) {
        text = text.replace(new RegExp(`\\{\\{?${pKey}\\}?\\}`, 'g'), String(pVal));
      }
    }

    return text;
  }

  public localizeDom(root?: HTMLElement): void {
    const context = root || (typeof document !== 'undefined' ? document.body : undefined);
    if (!context) return;

    // Localize the root element itself if applicable
    this.localizeElement(context);

    // Localize all matching descendants
    const textEls = context.querySelectorAll<HTMLElement>('[data-i18n]');
    textEls.forEach(el => this.localizeElement(el));

    const titleEls = context.querySelectorAll<HTMLElement>('[data-i18n-title]');
    titleEls.forEach(el => this.localizeAttribute(el, 'data-i18n-title', 'title'));

    const phEls = context.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-i18n-placeholder]');
    phEls.forEach(el => this.localizeAttribute(el, 'data-i18n-placeholder', 'placeholder'));

    const ariaEls = context.querySelectorAll<HTMLElement>('[data-i18n-aria-label]');
    ariaEls.forEach(el => this.localizeAttribute(el, 'data-i18n-aria-label', 'aria-label'));
  }

  private localizeElement(el: HTMLElement): void {
    const key = el.getAttribute('data-i18n');
    if (!key) return;
    const translated = this.t(key);
    if (translated) {
      el.textContent = translated;
    }
  }

  private localizeAttribute(el: HTMLElement, sourceAttr: string, targetAttr: string): void {
    const key = el.getAttribute(sourceAttr);
    if (!key) return;
    const translated = this.t(key);
    if (translated) {
      el.setAttribute(targetAttr, translated);
    }
  }
}

export const I18n = new I18nManager();

export const t = (
  key: string,
  params?: Record<string, string | number>,
  fallback?: string
): string => I18n.t(key, params, fallback);

export const getLocale = (): Locale => I18n.getLocale();

export default I18n;
