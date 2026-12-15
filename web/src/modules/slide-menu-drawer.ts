import { AudioSynthesizer } from '../core/audio-synthesizer';
import { backStack } from '../core/back-stack';
import { CommuteAudioPlayer } from '../core/commute-audio-player';
import { HapticEngine } from '../core/haptic-engine';
import { I18n, t } from '../core/i18n';
import { ProgressionEngine } from '../core/progression-engine';
import { GuideFeatureId, isFeatureHighlighted, isPackUnlocked } from '../core/progressive-guide';
import { RouteId } from '../core/router';
import { ScrollAffordance } from '../core/scroll-affordance';
import { icon, IconName } from '../utils/icons';
import { StorageManager } from '../utils/storage';
import { FloatingNote } from './floating-note';
import { MultiSkillQuizModal } from './multi-skill-quiz-modal';
import { ProgressionModal } from './progression-modal';

interface ShortcutTileSpec {
  id: string;
  label: string;
  iconName: IconName;
  featureId?: GuideFeatureId;
  pack?: 'labs' | 'words';
  route?: RouteId;
  action?: () => void;
}

export class SlideMenuDrawer {
  private static activeOverlay: HTMLElement | null = null;
  private static activeCloseFn: (() => void) | null = null;

  public static close(): void {
    if (this.activeCloseFn) {
      this.activeCloseFn();
    } else if (this.activeOverlay) {
      backStack.remove('fb-slide-menu');
      this.activeOverlay.remove();
      this.activeOverlay = null;
    }
  }

  public static open(onNavigate?: (route: RouteId) => void): void {
    if (this.activeOverlay) {
      this.close();
      return;
    }

    const levelInfo = ProgressionEngine.getLevelInfo();
    const progState = ProgressionEngine.getState();
    const cefr = StorageManager.getLearnerLevel() || 'B2';
    const isDark = (document.documentElement.getAttribute('data-theme') || 'dark') === 'dark';
    const isEn = I18n.getLocale() === 'en';
    const isMuted = AudioSynthesizer.isMute();

    const rawTiles: ShortcutTileSpec[] = [
      {
        id: 'analytics',
        featureId: 'analytics',
        iconName: 'chart',
        route: 'analytics',
        label: t('hub.me_analytics_title', undefined, 'Analytics'),
      },
      {
        id: 'habits',
        featureId: 'habits',
        iconName: 'calendar',
        route: 'habits',
        label: t('hub.me_habits_title', undefined, '30-Day Log'),
      },
      {
        id: 'cockpit',
        featureId: 'cockpit',
        pack: 'labs',
        iconName: 'graduationCap',
        route: 'cockpit',
        label: t('hub.me_cockpit_title', undefined, 'Exam'),
      },
      {
        id: 'commute-audio',
        pack: 'labs',
        iconName: 'headphones',
        label: t('hub.me_commute_title', undefined, 'Commute Audio'),
        action: () => CommuteAudioPlayer.open(),
      },
      {
        id: 'quick-notes',
        pack: 'labs',
        iconName: 'note',
        label: t('hub.me_notes_title', undefined, 'Notes'),
        action: () => FloatingNote.open(),
      },
    ];

    const unlockedTiles = rawTiles.filter((tile) => {
      if (tile.pack && !isPackUnlocked(tile.pack)) return false;
      if (tile.featureId && !isFeatureHighlighted(tile.featureId)) return false;
      return true;
    });

    const overlay = document.createElement('div');
    overlay.className = 'fb-menu-drawer-overlay interactive';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', t('nav.open_menu', undefined, 'Open menu'));

    overlay.innerHTML = `
      <aside class="fb-menu-drawer">
        <button type="button" class="fb-menu-profile-card" aria-label="${t('nav.rpg_progression', undefined, 'Level & Quests')}">
          <span class="ios-profile-badge">${cefr}</span>
          <span class="ios-profile-meta">
            <span class="ios-profile-rank">${t('nav.level', undefined, 'Level')} ${levelInfo.level} · ${levelInfo.xp} XP</span>
            <span class="ios-profile-sub">${t('hub.streak_summary', { days: progState.streak }, `${progState.streak}-day streak`)}</span>
          </span>
          <span class="ios-row-chev" aria-hidden="true">${icon('chevronRight', 15)}</span>
        </button>

        ${unlockedTiles.length > 0 ? `
          <div class="fb-menu-section-kicker">${t('menu.quick_tools', undefined, 'Shortcuts')}</div>
          <div class="fb-menu-tiles-rail" role="region" aria-label="${t('menu.quick_tools', undefined, 'Shortcuts')}">
            ${unlockedTiles.map(tile => `
              <button type="button" class="fb-menu-tile" data-tile-id="${tile.id}">
                <span class="ios-row-icon is-tone-indigo" aria-hidden="true">${icon(tile.iconName, 17, { variant: 'duotone', strokeWidth: 1.85 })}</span>
                <span class="fb-menu-tile-label">${tile.label}</span>
              </button>
            `).join('')}
          </div>
        ` : ''}

        <div class="fb-menu-section-kicker">${t('menu.preferences', undefined, 'Preferences')}</div>
        <div class="fb-menu-rows">
          <button type="button" class="fb-menu-row" data-act="radar">
            <span class="ios-row-icon is-tone-indigo" aria-hidden="true">${icon('compass', 17)}</span>
            <span class="fb-menu-row-label">${t('hub.me_radar_title', undefined, 'Quick Skill Check')}</span>
            <span class="ios-row-chev" aria-hidden="true">${icon('chevronRight', 15)}</span>
          </button>
          <button type="button" class="fb-menu-row" data-act="theme">
            <span class="ios-row-icon is-tone-neutral" aria-hidden="true">${icon(isDark ? 'moon' : 'sun', 17)}</span>
            <span class="fb-menu-row-label">${t('settings.theme', undefined, 'Theme')}</span>
            <span class="ios-row-value fb-menu-theme-val">${isDark ? t('settings.theme_dark', undefined, 'Dark') : t('settings.theme_light', undefined, 'Light')}</span>
          </button>
          <button type="button" class="fb-menu-row" data-act="locale">
            <span class="ios-row-icon is-tone-neutral" aria-hidden="true">${icon('globe', 17)}</span>
            <span class="fb-menu-row-label">${t('settings.language', undefined, 'Language')}</span>
            <span class="ios-row-value">${isEn ? 'EN' : 'VI'}</span>
          </button>
          <button type="button" class="fb-menu-row" data-act="sound">
            <span class="ios-row-icon is-tone-neutral" aria-hidden="true">${icon(isMuted ? 'mute' : 'volume', 17)}</span>
            <span class="fb-menu-row-label">${t('nav.audio_mute', undefined, 'Sound')}</span>
            <span class="ios-row-value fb-menu-sound-val">${isMuted ? 'OFF' : 'ON'}</span>
          </button>
          <button type="button" class="fb-menu-row" data-act="settings">
            <span class="ios-row-icon is-tone-neutral" aria-hidden="true">${icon('sliders', 17)}</span>
            <span class="fb-menu-row-label">${t('settings.title', undefined, 'Settings & Backup')}</span>
            <span class="ios-row-chev" aria-hidden="true">${icon('chevronRight', 15)}</span>
          </button>
        </div>
      </aside>
    `;

    document.body.appendChild(overlay);
    this.activeOverlay = overlay;

    const drawer = overlay.querySelector('.fb-menu-drawer') as HTMLElement;
    const rail = overlay.querySelector('.fb-menu-tiles-rail') as HTMLElement | null;
    if (rail) ScrollAffordance.attach(rail);

    const reduceMotion = document.documentElement.dataset.motion === 'reduce' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion) {
      drawer.classList.add('is-open');
    } else {
      requestAnimationFrame(() => drawer.classList.add('is-open'));
    }

    let closed = false;
    const closeAnimated = () => {
      if (closed) return;
      closed = true;
      backStack.remove('fb-slide-menu');
      this.activeCloseFn = null;
      this.activeOverlay = null;
      if (reduceMotion) {
        overlay.remove();
        return;
      }
      drawer.classList.remove('is-open');
      drawer.style.transform = '';
      overlay.classList.add('is-closing');
      window.setTimeout(() => overlay.remove(), 220);
    };
    this.activeCloseFn = closeAnimated;

    backStack.push('fb-slide-menu', () => {
      closeAnimated();
      return true;
    });

    // Tap exposed 44px right peek strip to dismiss
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        AudioSynthesizer.play('click');
        closeAnimated();
      }
    });

    // Swipe-left inside drawer to dismiss
    let dragStartX = 0;
    let dragStartY = 0;
    let dragging = false;
    let dragDx = 0;

    drawer.addEventListener('touchstart', (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      if (rail && rail.contains(e.target as Node)) return;
      dragStartX = e.touches[0].clientX;
      dragStartY = e.touches[0].clientY;
      dragDx = 0;
      dragging = true;
      drawer.style.transition = 'none';
    }, { passive: true });

    drawer.addEventListener('touchmove', (e: TouchEvent) => {
      if (!dragging || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - dragStartX;
      const dy = e.touches[0].clientY - dragStartY;
      if (Math.abs(dy) > Math.abs(dx) + 12 && dragDx === 0) {
        dragging = false;
        drawer.style.transition = '';
        return;
      }
      if (dx < 0) {
        dragDx = dx;
        drawer.style.transform = `translate3d(${dx}px, 0, 0)`;
      }
    }, { passive: true });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      drawer.style.transition = '';
      if (dragDx <= -64) {
        HapticEngine.trigger('selection');
        closeAnimated();
      } else {
        drawer.style.transform = '';
      }
      dragDx = 0;
    };
    drawer.addEventListener('touchend', endDrag, { passive: true });
    drawer.addEventListener('touchcancel', endDrag, { passive: true });

    // Bind profile card
    drawer.querySelector('.fb-menu-profile-card')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      closeAnimated();
      ProgressionModal.open();
    });

    // Bind shortcut tiles
    const tileMap = new Map(unlockedTiles.map(item => [item.id, item]));
    drawer.querySelectorAll<HTMLElement>('.fb-menu-tile').forEach((btn) => {
      btn.addEventListener('click', () => {
        const spec = tileMap.get(btn.dataset.tileId || '');
        if (!spec) return;
        AudioSynthesizer.play('click');
        closeAnimated();
        if (spec.action) spec.action();
        else if (spec.route && onNavigate) onNavigate(spec.route);
        else if (spec.route) window.location.hash = `#${spec.route}`;
      });
    });

    // Bind preference rows
    drawer.querySelector('[data-act="radar"]')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      closeAnimated();
      MultiSkillQuizModal.open('quiz');
    });

    drawer.querySelector('[data-act="theme"]')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      HapticEngine.trigger('selection');
      const cur = document.documentElement.getAttribute('data-theme') || 'dark';
      const next = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('eng_theme', next);
      const val = drawer.querySelector('.fb-menu-theme-val');
      if (val) val.textContent = next === 'dark' ? t('settings.theme_dark', undefined, 'Dark') : t('settings.theme_light', undefined, 'Light');
    });

    drawer.querySelector('[data-act="locale"]')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      HapticEngine.trigger('selection');
      closeAnimated();
      I18n.toggleLocale();
    });

    drawer.querySelector('[data-act="sound"]')?.addEventListener('click', () => {
      const muted = AudioSynthesizer.toggleMute();
      AudioSynthesizer.play('click');
      HapticEngine.trigger('selection');
      const val = drawer.querySelector('.fb-menu-sound-val');
      if (val) val.textContent = muted ? 'OFF' : 'ON';
    });

    drawer.querySelector('[data-act="settings"]')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      closeAnimated();
      if (onNavigate) onNavigate('settings');
      else window.location.hash = '#settings';
    });
  }
}
