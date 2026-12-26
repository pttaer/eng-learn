import { backStack } from './back-stack';
import { isPackUnlocked } from './progressive-guide';

export type RouteId =
  | 'tree'
  | 'skills'
  | 'words'
  | 'me'
  | 'read'
  | 'write'
  | 'listen'
  | 'speak'
  | 'vocab'
  | 'colloc'
  | 'grammar'
  | 'tenses'
  | 'habits'
  | 'singularity'
  | 'blitz'
  | 'mediate'
  | 'analytics'
  | 'drills'
  | 'escape'
  | 'sounds'
  | 'email'
  | 'tutor'
  | 'settings';

/** The bottom tabs, left to right. */
export const HUB_ORDER = ['tree', 'skills', 'tutor', 'words', 'me'] as const;
export type HubTabId = typeof HUB_ORDER[number];

export function isHub(route: RouteId | null): route is HubTabId {
  return HUB_ORDER.includes(route as HubTabId);
}

export type ParentHubId = Exclude<HubTabId, 'tree'>;

const PARENT_HUB_MAP: Record<RouteId, ParentHubId | null> = {
  tree: null,
  singularity: null,
  skills: null,
  words: null,
  me: null,
  read: 'skills',
  write: 'skills',
  listen: 'skills',
  speak: 'skills',
  mediate: 'skills',
  drills: 'skills',
  escape: 'skills',
  sounds: 'skills',
  email: 'skills',
  tutor: null,
  vocab: 'words',
  colloc: 'words',
  grammar: 'words',
  tenses: 'words',
  blitz: 'words',
  analytics: 'me',
  habits: 'me',
  settings: 'me',
};

/** Whether a primary hub tab is unlocked in the current discovery tier. */
export function isHubUnlocked(hub: HubTabId): boolean {
  // Miss Owl is there from the first launch: she teaches from prepared lessons until there is an AI model
  if (hub === 'tree' || hub === 'tutor' || hub === 'me') return true;
  if (hub === 'words') return isPackUnlocked('words');
  if (hub === 'skills') return isPackUnlocked('skills') || isPackUnlocked('labs');
  return false;
}

/** Resolve which primary iOS Hub owns a detail route (null for root tabs), falling back to Today when a hub is locked. */
export function getParentHub(route: RouteId): HubTabId | null {
  const parent = PARENT_HUB_MAP[route] ?? null;
  if (!parent) return null;
  if (!isHubUnlocked(parent)) return 'tree';
  return parent;
}

export type RouteChangeHandler = (route: RouteId) => void;
export type RouteNavigationGuard = (toRoute: RouteId, fromRoute: RouteId) => boolean | Promise<boolean>;

export class Router {
  private currentRoute: RouteId = 'tree';
  private handlers: RouteChangeHandler[] = [];
  private guard: RouteNavigationGuard | null = null;
  private isReverting: boolean = false;
  private routeStack: RouteId[] = [];
  private isNavigating: boolean = false;

  constructor() {
    this.init();
  }

  private init(): void {
    window.addEventListener('hashchange', () => {
      this.handleHashChange();
    });

    // Initial resolve
    this.resolveRoute();

    backStack.setRouteBackHandler(
      () => this.handleRouteBack(),
      () => this.routeStack.length > 1 || this.currentRoute !== 'tree'
    );
    // Cold start on a non-root route: arm now, or the first forward hash change is read as Back.
    backStack.syncSentinel();
  }

  private matchHash(raw: string): RouteId {
    const rawHash = raw.replace(/^#\/?/, '').toLowerCase();
    const validRoutes: RouteId[] = [
      'tree', 'skills', 'words', 'me',
      'read', 'write', 'listen', 'speak',
      'vocab', 'colloc', 'grammar', 'tenses',
      'habits', 'singularity', 'blitz', 'mediate',
      'analytics', 'drills', 'escape',
      'sounds', 'email', 'tutor', 'settings',
    ];

    const aliases: Record<string, RouteId> = {
      'reading': 'read',
      'writing': 'write',
      'listening': 'listen',
      'speaking': 'speak',
      'collocations': 'colloc',
      'collocation': 'colloc',
      'accents': 'sounds',
      'profile': 'me',
      'progress': 'me',
      'mistakes': 'tree'
    };
    return validRoutes.find(r => r === rawHash) || aliases[rawHash] || 'tree';
  }

  private resolveRoute(): void {
    this.currentRoute = this.matchHash(window.location.hash);
    if (this.routeStack.length === 0) {
      this.routeStack.push(this.currentRoute);
    }
    this.handlers.forEach(handler => handler(this.currentRoute));
  }

  private async handleHashChange(): Promise<void> {
    if (this.isReverting) {
      this.isReverting = false;
      return;
    }

    if (this.isNavigating) {
      this.isReverting = true;
      window.history.replaceState(null, '', `#${this.currentRoute}`);
      this.isReverting = false;
      return;
    }

    const targetRoute = this.matchHash(window.location.hash);
    if (targetRoute === this.currentRoute) return;

    if (this.guard) {
      this.isNavigating = true;
      try {
        const allowed = await this.guard(targetRoute, this.currentRoute);
        if (!allowed) {
          this.isReverting = true;
          window.history.replaceState(null, '', `#${this.currentRoute}`);
          this.isReverting = false;
          return;
        }
      } finally {
        this.isNavigating = false;
      }
    }

    this.currentRoute = targetRoute;
    if (targetRoute === 'tree') {
      this.routeStack = ['tree'];
    } else if (this.routeStack[this.routeStack.length - 1] !== targetRoute) {
      this.routeStack.push(targetRoute);
    }
    backStack.syncSentinel();
    this.handlers.forEach(handler => handler(this.currentRoute));
  }

  public async navigate(route: RouteId): Promise<boolean> {
    if (route === this.currentRoute) return true;
    if (this.isNavigating) return false;

    if (this.guard) {
      this.isNavigating = true;
      try {
        const allowed = await this.guard(route, this.currentRoute);
        if (!allowed) return false;
      } finally {
        this.isNavigating = false;
      }
    }

    this.currentRoute = route;
    if (route === 'tree') {
      this.routeStack = ['tree'];
    } else if (isHub(route)) {
      this.routeStack = ['tree', route];
    } else if (this.routeStack[this.routeStack.length - 1] !== route) {
      this.routeStack.push(route);
    }
    window.history.replaceState(null, '', `#${route}`);
    backStack.syncSentinel();
    this.handlers.forEach(handler => handler(this.currentRoute));
    return true;
  }

  private async navigateBack(target: RouteId, resetToRoot: boolean = false): Promise<boolean> {
    if (this.isNavigating) return false;

    if (this.guard && target !== this.currentRoute) {
      this.isNavigating = true;
      try {
        const allowed = await this.guard(target, this.currentRoute);
        if (!allowed) return false;
      } finally {
        this.isNavigating = false;
      }
    }

    if (resetToRoot) {
      this.routeStack = [target];
    } else if (this.routeStack.length > 1) {
      this.routeStack.pop();
    }

    this.currentRoute = target;
    window.history.replaceState(null, '', `#${target}`);
    this.handlers.forEach(handler => handler(this.currentRoute));
    return true;
  }

  /**
   * Return from a detail route to its parent hub without leaving the exited route
   * on the history stack, falling back to Today if the hub is not unlocked yet.
   */
  public async backToHub(hub: HubTabId): Promise<boolean> {
    const target: HubTabId = isHubUnlocked(hub) ? hub : 'tree';
    if (target === this.currentRoute) return true;
    if (this.isNavigating) return false;

    if (this.guard) {
      this.isNavigating = true;
      try {
        const allowed = await this.guard(target, this.currentRoute);
        if (!allowed) return false;
      } finally {
        this.isNavigating = false;
      }
    }

    const idx = this.routeStack.lastIndexOf(target);
    if (idx >= 0) {
      this.routeStack = this.routeStack.slice(0, idx + 1);
    } else if (this.routeStack.length > 1) {
      this.routeStack[this.routeStack.length - 1] = target;
    } else {
      this.routeStack = [target];
    }

    this.currentRoute = target;
    window.history.replaceState(null, '', `#${target}`);
    backStack.syncSentinel();
    this.handlers.forEach(handler => handler(this.currentRoute));
    return true;
  }

  private handleRouteBack(): boolean {
    if (this.isNavigating) return true;
    if (this.routeStack.length > 1) {
      const prev = this.routeStack[this.routeStack.length - 2] || 'tree';
      void this.navigateBack(prev);
      return true;
    }
    if (this.currentRoute !== 'tree') {
      void this.navigateBack('tree', true);
      return true;
    }
    return false;
  }

  public setBeforeNavigate(guard: RouteNavigationGuard | null): void {
    this.guard = guard;
  }

  public onRoute(handler: RouteChangeHandler): void {
    this.handlers.push(handler);
    // Invoke immediately with current route
    handler(this.currentRoute);
  }

  public getPreviousRoute(): RouteId | null {
    return this.routeStack.length > 1 ? this.routeStack[this.routeStack.length - 2] : null;
  }

  public async goBack(): Promise<boolean> {
    if (this.routeStack.length > 1) {
      const prev = this.routeStack[this.routeStack.length - 2] || 'tree';
      const ok = await this.navigateBack(prev);
      if (ok) backStack.syncSentinel();
      return ok;
    }
    const parent = getParentHub(this.currentRoute);
    return this.backToHub(parent || 'tree');
  }

  public getCurrentRoute(): RouteId {
    return this.currentRoute;
  }
}
