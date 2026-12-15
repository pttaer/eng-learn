/**
 * RPG PROGRESSION MODAL
 * Glassmorphic HUD modal displaying player Level badge, XP bar to next rank,
 * streak flame counter, and 3 daily quest directives checklist.
 * Subscribes dynamically to ProgressionEngine for live reactive updates.
 */

import { icon } from '../utils/icons';
import { illustration } from '../utils/illustrations';
import { ProgressionEngine, ProgressionState, LevelInfo } from '../core/progression-engine';
import { AudioSynthesizer } from '../core/audio-synthesizer';
import { achievementsHtml } from '../core/achievements-card';
import { t } from '../core/i18n';
import { backStack } from '../core/back-stack';

// Planner quests are 'quest_goap_<actionId>_<index>': translate them by action, not by index
function questKey(id: string): string {
  const m = id.match(/^quest_goap_(act_[a-z_]+?)_\d+$/);
  return 'quest.' + (m ? m[1] : id);
}

export class ProgressionModal {
  private static activeInstance: ProgressionModal | null = null;
  private overlay: HTMLElement | null = null;
  private unsubscribe: (() => void) | null = null;
  private keydownHandler: ((e: KeyboardEvent) => void) | null = null;

  public static open(): ProgressionModal {
    if (this.activeInstance) {
      this.activeInstance.close();
    }
    const modal = new ProgressionModal();
    modal.render();
    this.activeInstance = modal;
    return modal;
  }

  public static close(): void {
    if (this.activeInstance) {
      this.activeInstance.close();
      this.activeInstance = null;
    }
  }

  public static isOpen(): boolean {
    return this.activeInstance !== null;
  }

  public render(): void {
    // Remove any existing modal element
    const existing = document.getElementById('progression-modal');
    if (existing) {
      existing.remove();
    }

    const state = ProgressionEngine.getState();
    const info = ProgressionEngine.getLevelInfo();

    this.overlay = document.createElement('div');
    this.overlay.id = 'progression-modal';
    this.overlay.className = 'progression-modal-overlay completion-modal-overlay interactive';
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-modal', 'true');
    this.overlay.setAttribute('aria-label', 'RPG Progression & Daily Quests');

    this.updateCardContent(state, info);

    document.body.appendChild(this.overlay);

    // Bind Close & Overlay Events
    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) {
        AudioSynthesizer.play('click');
        this.close();
      }
    });

    this.keydownHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault(); // claim Escape so the global handler does not also leave the route
        AudioSynthesizer.play('click');
        this.close();
      }
    };
    window.addEventListener('keydown', this.keydownHandler);
    backStack.push('progression-modal', () => {
      this.close();
      return true;
    });

    // Live reactive subscription to ProgressionEngine updates
    this.unsubscribe = ProgressionEngine.onProgressUpdate((newState) => {
      const newInfo = ProgressionEngine.getLevelInfo();
      this.updateCardContent(newState, newInfo);
    });
  }

  private updateCardContent(state: ProgressionState, info: LevelInfo): void {
    if (!this.overlay) return;

    const completedQuests = state.quests.filter(q => q.completed).length;
    const allCompleted = completedQuests === state.quests.length;

    this.overlay.innerHTML = `
      <div class="progression-modal-card" style="max-height: calc(100dvh - 32px); box-sizing: border-box;">
        <!-- Top Control Bar -->
        <div class="progression-card-header" style="display: flex; justify-content: space-between; align-items: center; width: 100%; box-sizing: border-box; flex-shrink: 0;">
          <div class="telemetry-label" style="color: var(--accent-gold); display: flex; align-items: center; gap: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; flex: 1;">
            ${t('rpg.telemetry_title', undefined, 'RPG MASTERY TELEMETRY')}
          </div>
          <button type="button" class="progression-btn-close btn-modal-close" aria-label="${t('common.close', undefined, 'Close')}">✕</button>
        </div>

        <div class="modal-scroll-body progression-modal-body">

        <!-- Level & Rank Badge Hero -->
        <div class="progression-hero">
          <div class="progression-badge-container">
            <div class="progression-level-badge">
              <span class="progression-level-prefix">LVL</span>
              <span class="progression-level-num">${info.level}</span>
            </div>
          </div>
          <div class="progression-hero-details">
            <div class="progression-rank-title">${t('rank.' + info.rankTitle.toLowerCase().replace(/\s+/g, '_'), undefined, info.rankTitle)}</div>
            <div class="progression-hero-sub">
              <span class="progression-streak-pill">
                ${icon('flame', 12)} ${t('rpg.day_streak', { count: state.streak }, `${state.streak} DAY STREAK`)}
              </span>
              <span class="progression-total-xp">
                ${icon('zap', 12)} ${t('rpg.total_xp', { count: state.xp.toLocaleString() }, `${state.xp.toLocaleString()} TOTAL XP`)}
              </span>
            </div>
          </div>
        </div>

        <!-- XP Progress Bar to Next Level -->
        <div class="progression-xp-section">
          <div class="progression-xp-meta">
            <span class="telemetry-label">${t('rpg.next_rank', undefined, 'NEXT RANK PROGRESS')}</span>
            <span class="progression-xp-numbers font-mono">
              <strong>${info.progressInLevel}</strong> / ${info.spanInLevel} XP
              <span class="progression-xp-pct">(${info.percentage}%)</span>
            </span>
          </div>
          <div class="progression-xp-track" role="progressbar" aria-valuenow="${info.percentage}" aria-valuemin="0" aria-valuemax="100">
            <div class="progression-xp-fill" style="width: ${info.percentage}%;"></div>
          </div>
        </div>

        <div class="telemetry-label" style="margin-top: 14px; margin-bottom: 8px;">
          ${t('rpg.achievements_header', undefined, 'ACHIEVEMENTS & BADGES')}
        </div>
        ${achievementsHtml(false)}

        <!-- Daily Quests Checklist -->
        <div class="progression-quests-section">
          <div class="progression-quests-header">
            <div class="telemetry-label">
              ${t('rpg.daily_quests', undefined, 'DAILY QUEST DIRECTIVES')}
            </div>
            <div class="progression-quests-status-badge ${allCompleted ? 'all-done' : ''}">
              ${t('rpg.completed_status', { completed: completedQuests, total: state.quests.length }, `${completedQuests} / ${state.quests.length} COMPLETED`)}
            </div>
          </div>

          ${allCompleted ? `
            <div class="app-illustration-wrap" style="margin: var(--space-8, 8px) 0;">
              ${illustration('special-occasion', { size: 'compact', ariaLabel: t('rpg.all_quests_completed', undefined, 'All daily quests completed!') })}
            </div>
          ` : ''}

          <div class="progression-quest-list">
            ${state.quests.map((quest) => {
              const target = Number.isFinite(quest.target) && quest.target > 0 ? quest.target : 1;
              const current = Number.isFinite(quest.current) ? quest.current : 0;
              const pct = Math.min(100, Math.max(0, Math.round((current / target) * 100)));
              return `
                <div class="progression-quest-card ${quest.completed ? 'quest-completed' : ''}" data-quest-id="${quest.id}">
                  <div class="quest-status-icon" aria-hidden="true">
                    ${quest.completed ? '✓' : '○'}
                  </div>
                  <div class="quest-info">
                    <div class="quest-title-row">
                      <span class="quest-title">${t(questKey(quest.id) + '_title', undefined, quest.title)}</span>
                      <span class="quest-reward-pill">+${quest.xpReward} XP</span>
                    </div>
                    <div class="quest-desc">${t(questKey(quest.id) + '_desc', undefined, quest.description)}</div>
                    <div class="quest-progress-bar-row">
                      <div class="quest-progress-track">
                        <div class="quest-progress-fill" style="width: ${pct}%;"></div>
                      </div>
                      <span class="quest-progress-text font-mono">${quest.current}/${quest.target}</span>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
        </div>

        <!-- Action Footer -->
        <div class="apple-modal-footer progression-footer">
          <button type="button" class="apple-bottom-close-btn btn-modal-done">
            ${t('common.close', undefined, 'Close')}
          </button>
        </div>
      </div>
    `;

    // Re-bind click event to close buttons
    this.overlay.querySelectorAll('.btn-modal-done, .progression-btn-close').forEach(btn => {
      btn.addEventListener('click', () => {
        AudioSynthesizer.play('click');
        this.close();
      });
    });
  }

  public close(): void {
    backStack.remove('progression-modal');
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
    if (this.keydownHandler) {
      window.removeEventListener('keydown', this.keydownHandler);
      this.keydownHandler = null;
    }
    if (this.overlay) {
      this.overlay.remove();
      this.overlay = null;
    }
    ProgressionModal.activeInstance = null;
  }
}

(window as any).ProgressionModal = ProgressionModal;

