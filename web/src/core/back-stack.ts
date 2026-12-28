/**
 * Lightweight LIFO BackStack for overlays, modals, sheets, and in-app back navigation.
 * Native Android `onBackPressed()` calls `window.__handleNativeBack()`, which pops
 * the top-most active handler before falling back to route history or app exit.
 */

export interface BackStackEntry {
  id: string;
  onBack: () => boolean | void;
}

class BackStackManager {
  private stack: BackStackEntry[] = [];
  private routeBackHandler: (() => boolean) | null = null;
  private canRouteBackCheck: (() => boolean) | null = null;
  private isHandlingPopstate = false;
  /** The screen the app is on. Set from the start, so the first move forward is not read as Back. */
  private sentinelHash: string | null = typeof window === 'undefined' ? null : window.location?.hash ?? null;

  private isAndroidNative(): boolean {
    if (typeof window === 'undefined') return false;
    return typeof (window as any).AndroidWidgetBridge !== 'undefined';
  }

  /** Arm a sentinel history entry on non-Android browsers (iOS WebView/PWA) for swipe-back. */
  public syncSentinel(): void {
    if (typeof window === 'undefined' || this.isAndroidNative() || !window.history?.pushState) return;
    const needsSentinel = this.stack.length > 0 || (this.canRouteBackCheck?.() ?? false);
    if (needsSentinel && !window.history.state?.__esBackSentinel) {
      this.sentinelHash = window.location.hash;
      window.history.pushState({ __esBackSentinel: true }, '', window.location.href);
    }
  }

  /** Push a dismissible UI layer (modal, drawer, sheet, quiz overlay) onto the stack. */
  public push(id: string, onBack: () => boolean | void): void {
    this.remove(id);
    this.stack.push({ id, onBack });
    this.syncSentinel();
  }

  /** Remove a layer when it is closed via UI button/backdrop instead of hardware back. */
  public remove(id: string): void {
    this.stack = this.stack.filter(entry => entry.id !== id);
  }

  /** Register the fallback route-level back handler (e.g. from Router). */
  public setRouteBackHandler(handler: () => boolean, canRouteBack?: () => boolean): void {
    this.routeBackHandler = handler;
    this.canRouteBackCheck = canRouteBack ?? null;
  }

  public handlePopstate(): void {
    if (this.isAndroidNative() || this.isHandlingPopstate) return;
    if (this.sentinelHash !== null && window.location.hash !== this.sentinelHash) {
      this.sentinelHash = window.location.hash;
      return;
    }
    if (this.stack.length === 0 && !(this.canRouteBackCheck?.() ?? false)) return;
    this.isHandlingPopstate = true;
    try {
      if (this.handleBack()) {
        this.syncSentinel();
      }
    } finally {
      this.isHandlingPopstate = false;
    }
  }

  /**
   * Handle a hardware/system back press.
   * Returns `true` if handled in-app, `false` if the app may exit.
   */
  public handleBack(): boolean {
    while (this.stack.length > 0) {
      const top = this.stack.pop()!;
      const result = top.onBack();
      // If onBack() didn't explicitly return false, consider it handled
      if (result !== false) {
        return true;
      }
    }

    if (this.routeBackHandler) {
      return this.routeBackHandler();
    }

    return false;
  }

  public get size(): number {
    return this.stack.length;
  }

  public clear(): void {
    this.stack = [];
  }
}

export const backStack = new BackStackManager();

declare global {
  interface Window {
    __handleNativeBack?: () => boolean;
    __backStack?: BackStackManager;
  }
}

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.__backStack = backStack;
  window.__handleNativeBack = () => backStack.handleBack();
  window.addEventListener('popstate', () => backStack.handlePopstate());
}
