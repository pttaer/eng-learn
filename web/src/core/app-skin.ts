// Visual style of the app. Each skin supports the dark and the light theme.
export type AppSkin = 'halo' | 'metro' | 'slash';

export const APP_SKINS: readonly AppSkin[] = ['halo', 'metro', 'slash'];

const STORAGE_KEY = 'eng_skin';

export function getAppSkin(): AppSkin {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return APP_SKINS.find(skin => skin === stored) ?? 'slash';
  } catch {
    return 'slash';
  }
}

export function applyAppSkin(skin: AppSkin = getAppSkin()): void {
  document.documentElement.setAttribute('data-skin', skin);
}

export function setAppSkin(skin: AppSkin): void {
  try {
    localStorage.setItem(STORAGE_KEY, skin);
  } catch {
    // Storage full or blocked: the style still applies for this session
  }
  applyAppSkin(skin);
}
