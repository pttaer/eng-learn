// Visual style of the app. Each skin supports the dark and the light theme.
export type AppSkin = 'halo' | 'metro' | 'slash';

const SKINS: readonly AppSkin[] = ['halo', 'metro', 'slash'];

const STORAGE_KEY = 'eng_skin';

export function getAppSkin(): AppSkin {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return SKINS.find(skin => skin === stored) ?? 'halo';
  } catch {
    return 'halo';
  }
}

/** The style the Settings button switches to next. */
export function nextAppSkin(skin: AppSkin = getAppSkin()): AppSkin {
  return SKINS[(SKINS.indexOf(skin) + 1) % SKINS.length];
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
