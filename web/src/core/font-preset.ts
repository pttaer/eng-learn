/**
 * Unified Typography Preset Manager
 * - Default ('auto'): Apple platforms (iOS / iPadOS / macOS) resolve cleanly to native SF Pro / SF Mono,
 *   while Android & Windows fall back cleanly to offline-bundled Inter / JetBrains Mono.
 * - Optional presets ('inter', 'jakarta', 'vietnam') let Android/Web users customize UI typography
 *   while retaining Inter fallback coverage for complete IPA phonetics.
 */

export type FontPresetId = 'auto' | 'inter' | 'jakarta' | 'vietnam';

export interface FontPresetMeta {
  id: FontPresetId;
  nameKey: string;
  descKey: string;
  defaultName: string;
  defaultDesc: string;
  sampleFontFamily: string;
}

export const FONT_STORAGE_KEY = 'eng_font';

export const FONT_PRESETS: readonly FontPresetMeta[] = [
  {
    id: 'auto',
    nameKey: 'settings.font_auto_name',
    descKey: 'settings.font_auto_desc',
    defaultName: 'Auto (iOS SF Pro / Inter)',
    defaultDesc: 'Native SF Pro on iOS · Inter on Android',
    sampleFontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', sans-serif",
  },
  {
    id: 'inter',
    nameKey: 'settings.font_inter_name',
    descKey: 'settings.font_inter_desc',
    defaultName: 'Inter',
    defaultDesc: 'Crisp UI & full IPA coverage',
    sampleFontFamily: "'Inter', sans-serif",
  },
  {
    id: 'jakarta',
    nameKey: 'settings.font_jakarta_name',
    descKey: 'settings.font_jakarta_desc',
    defaultName: 'Plus Jakarta Sans',
    defaultDesc: 'Modern & friendly rounded feel',
    sampleFontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
  },
  {
    id: 'vietnam',
    nameKey: 'settings.font_vietnam_name',
    descKey: 'settings.font_vietnam_desc',
    defaultName: 'Be Vietnam Pro',
    defaultDesc: 'Tuned for Vietnamese tone clarity',
    sampleFontFamily: "'Be Vietnam Pro', 'Inter', sans-serif",
  },
];

const VALID_IDS = new Set<FontPresetId>(['auto', 'inter', 'jakarta', 'vietnam']);

export class FontManager {
  public static getPreset(): FontPresetId {
    if (typeof localStorage === 'undefined') return 'auto';
    const raw = localStorage.getItem(FONT_STORAGE_KEY) as FontPresetId | null;
    return raw && VALID_IDS.has(raw) ? raw : 'auto';
  }

  public static setPreset(id: FontPresetId): void {
    const safe: FontPresetId = VALID_IDS.has(id) ? id : 'auto';
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(FONT_STORAGE_KEY, safe);
      } catch {
        // Ignore restricted storage
      }
    }
    this.apply(safe);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('eng:font-changed', { detail: { preset: safe } }));
    }
  }

  public static apply(id: FontPresetId = this.getPreset()): void {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (id === 'auto') {
      delete root.dataset.font;
    } else {
      root.dataset.font = id;
    }
  }

  public static init(): void {
    this.apply();
  }
}
