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

  /** Push a dismissible UI layer (modal, drawer, sheet, quiz overlay) onto the stack. */
  public push(id: string, onBack: () => boolean | void): void {
    this.remove(id);
    this.stack.push({ id, onBack });
  }

  /** Remove a layer when it is closed via UI button/backdrop instead of hardware back. */
  public remove(id: string): void {
    this.stack = this.stack.filter(entry => entry.id !== id);
  }

  /** Register the fallback route-level back handler (e.g. from Router). */
  public setRouteBackHandler(handler: () => boolean): void {
    this.routeBackHandler = handler;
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

if (typeof window !== 'undefined') {
  window.__backStack = backStack;
  window.__handleNativeBack = () => backStack.handleBack();
}
