import { animate, createTimeline, splitText, spring, stagger } from 'animejs';
import { getAppSkin } from './app-skin';
import { MotionEngine } from './motion-engine';
import { HUB_ORDER, type HubTabId, type RouteId } from './router';

/** The old picture stays on screen while the new screen mounts; this is the longest it may stay. */
const HOLD_MS = 300;

type ViewTransitionDoc = Document & {
  startViewTransition?: (update: () => Promise<void>) => { finished: Promise<void>; ready: Promise<void>; updateCallbackDone: Promise<void> };
};

/**
 * Motion for the "slash" style: a diagonal wipe between screens, titles that slam in letter by letter,
 * cards that slide into place, and a short stamp on each rating. Reading and answering text never moves on its own.
 *
 * Easy on the eyes: nothing covers the whole screen in one colour, new content is visible from its first frame
 * (no blank flash), and the bigger title entrance plays once per screen because tabs are switched all the time.
 * Every call does nothing in the other styles and when reduced motion is on.
 */
export class SlashMotion {
  private static release: (() => void) | null = null;
  private static cutId = 0;
  private static seen = new Set<string>();

  private static on(): boolean {
    return getAppSkin() === 'slash' && !MotionEngine.isReducedMotion();
  }

  private static layer(className: string, html: string, lifeMs: number): HTMLElement {
    const el = document.createElement('div');
    el.className = className;
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = html;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), lifeMs);
    return el;
  }

  private static settle(els: Iterable<HTMLElement>): void {
    for (const el of els) {
      el.style.removeProperty('transform');
      el.style.removeProperty('opacity');
    }
  }

  /**
   * Freezes the old screen, then lets the new one wipe over it along a slanted edge (styles in skin-slash.css).
   * Resolves when the caller may swap the screen; enter() then starts the wipe. Going back wipes from the left.
   */
  public static async cut(from: RouteId | null, to: RouteId): Promise<void> {
    const doc = document as ViewTransitionDoc;
    if (!from || from === to || !this.on() || !doc.startViewTransition || document.hidden) return;
    const [a, b] = [HUB_ORDER.indexOf(from as HubTabId), HUB_ORDER.indexOf(to as HubTabId)];
    const id = ++this.cutId;
    const root = document.documentElement;
    this.release?.();
    root.dataset.cut = b !== -1 && (a === -1 || b < a) ? 'back' : 'forward';
    await new Promise<void>(swap => {
      setTimeout(swap, HOLD_MS); // never hold up navigation if the browser drops the transition
      const vt = doc.startViewTransition!(() => new Promise<void>(done => {
        document.querySelector('.slash-edge')?.remove();
        this.layer('slash-edge', '<i></i>', 900);
        this.release = done;
        setTimeout(done, HOLD_MS);
        swap();
      }));
      // A quick second tap skips this wipe, which rejects `ready`
      vt.ready.catch(() => {});
      vt.updateCallbackDone.catch(() => {});
      vt.finished.catch(() => {}).then(() => {
        if (id !== this.cutId) return;
        delete root.dataset.cut;
        document.querySelector('.slash-edge')?.remove();
      });
    });
  }

  /** Entrance of a freshly mounted screen. Returns false when another style should handle it. */
  public static enter(root: HTMLElement): boolean {
    if (!this.on()) return false;
    this.release?.();
    this.release = null;

    const title = root.querySelector<HTMLElement>('.ios-hub-title, .today-slash h1');
    const firstVisit = title !== null && !this.seen.has(title.textContent ?? '');
    if (title && firstVisit) {
      this.seen.add(title.textContent ?? '');
      animate(title, {
        rotate: [-8, -3], scale: [1.18, 1], duration: 360, delay: 60, ease: 'outBack(1.8)',
        onComplete: () => this.settle([title]),
      });
      const split = splitText(title, { chars: true });
      animate(split.chars, {
        y: (_el: unknown, i?: number) => [(i ?? 0) % 2 ? '28%' : '-28%', '0%'],
        rotate: (_el: unknown, i?: number) => [(i ?? 0) % 2 ? 14 : -14, 0],
        duration: 380, delay: stagger(24, { start: 80 }), ease: 'outBack(1.8)',
        onComplete: () => split.revert(),
      });
    }

    const burst = root.querySelector<HTMLElement>('.today-burst');
    if (burst && firstVisit) {
      animate(burst, {
        scale: [0.7, 1], rotate: [-35, 0], delay: 60, ease: spring({ stiffness: 170, damping: 14 }),
        onComplete: () => this.settle([burst]),
      });
    }

    // One short slide, all from the side the new screen comes from; only what fits on the first screen
    const from = document.documentElement.dataset.cut === 'back' ? -26 : 26;
    const cards = Array.from(root.querySelectorAll<HTMLElement>('.today-cards .today-stop, .ios-grouped-row, .today-slash .btn-continue-workout, .ios-back-label'))
      .filter(el => el.getBoundingClientRect().top < innerHeight);
    if (cards.length) {
      animate(cards, {
        x: [from, 0], duration: 340, delay: stagger(22, { start: 30 }), ease: 'outQuart',
        onComplete: () => this.settle(cards),
      });
    }
    return true;
  }

  /** A new study card is thrown onto the table. */
  public static dealCard(card: HTMLElement): void {
    if (!this.on()) return;
    requestAnimationFrame(() => {
      if (!card.isConnected) return;
      animate(card, {
        x: [64, 0], rotate: [3, 0], opacity: [0.5, 1], duration: 300, ease: 'outQuart',
        onComplete: () => this.settle([card]),
      });
    });
  }

  /** A slash and a word across the screen after a rating. It never takes taps, so fast learners are not held up. */
  public static stamp(text: string, kind: 'again' | 'good'): void {
    if (!this.on()) return;
    document.querySelector('.slash-stamp')?.remove();
    const el = this.layer(`slash-stamp is-${kind}`, '<i></i><b></b>', 900);
    const [line, word] = Array.from(el.children) as HTMLElement[];
    word.textContent = text;
    const side = kind === 'good' ? 1 : -1;
    createTimeline()
      .add(line, { scaleX: [0, 1], duration: 130, ease: 'outExpo' }, 0)
      .add(word, { scale: [1.5, 1], rotate: [side * -12, -6], opacity: [0, 1], duration: 170, ease: 'outBack(1.8)' }, 40)
      .add(line, { scaleY: [1, 0], duration: 150, ease: 'inQuad' }, 360)
      .add(word, { x: side * 90, opacity: 0, duration: 150, ease: 'inQuad' }, 350)
      .then(() => el.remove());
  }

  /** Finishing a session: rays open behind the receipt without spinning, then stay still. Two close shades, so the stripes do not flicker. */
  public static finish(modal: HTMLElement): void {
    if (!this.on()) return;
    const rays = document.createElement('div');
    rays.className = 'slash-rays';
    rays.setAttribute('aria-hidden', 'true');
    modal.prepend(rays);
    animate(rays, { scale: [0.2, 1], opacity: [0, 1], duration: 520, ease: 'outQuart' });
    const heading = modal.querySelector<HTMLElement>('h2');
    if (heading) {
      animate(heading, {
        scale: [1.4, 1], rotate: [-6, 0], opacity: [0, 1], duration: 360, delay: 200, ease: 'outBack(2)',
        onComplete: () => this.settle([heading]),
      });
    }
  }
}
