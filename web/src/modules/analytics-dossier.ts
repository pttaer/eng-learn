/**
 * Native SVG Learner Mastery Analytics Dashboard & SERL 2.0 Gauntlet Workbench
 * 
 * Features:
 * 1. 6-Axis CEFR Competency Radar (Reading, Writing, Listening, Speaking, Grammar, Mediation)
 *    rendered with native pure mathematical SVG <polygon> and concentric tiers (A1-C2).
 * 2. Cards remembered per day, and where the pace of the last two weeks leads in 30 days.
 * 3. Interactive SERL 2.0 Rehabilitation Micro-Drill Launcher.
 * 4. Zero third-party runtime charting dependencies (100% native SVG and CSS).
 */

import { Cefr } from '../core/cefr';
import { SkillId, StorageManager } from '../utils/storage';
import { FORECAST_DAYS, StudyForecast, countRemembered, forecastStudy } from '../core/study-history';
import { SkillTreeEngine } from '../core/skill-tree-engine';
import { SerlGauntletEngine, SerlErrorRecord, RehabMicroDrill } from '../core/serl-gauntlet-engine';
import { icon } from '../utils/icons';
import { escapeHtml } from '../utils/html';
import { t } from '../core/i18n';

export interface AxisDefinition {
  id: string;
  label: string;
  sublabel: string;
  skillId: SkillId;
  color: string;
}

export function getRadarAxes(): AxisDefinition[] {
  return [
    { id: 'reading', label: t('analytics.axis_reading', undefined, 'READING'), sublabel: t('analytics.axis_reading_sub', undefined, 'Main Ideas & Structure'), skillId: 'reading', color: 'var(--cyan, #38bdf8)' },
    { id: 'writing', label: t('analytics.axis_writing', undefined, 'WRITING'), sublabel: t('analytics.axis_writing_sub', undefined, 'Clarity & Copywork'), skillId: 'writing', color: 'var(--accent-gold, #f59e0b)' },
    { id: 'listening', label: t('analytics.axis_listening', undefined, 'LISTENING'), sublabel: t('analytics.axis_listening_sub', undefined, 'Sounds & Comprehension'), skillId: 'listening', color: 'var(--accent-purple, #a855f7)' },
    { id: 'speaking', label: t('analytics.axis_speaking', undefined, 'SPEAKING'), sublabel: t('analytics.axis_speaking_sub', undefined, 'Rhythm & Fluency'), skillId: 'speaking', color: 'var(--good, #10b981)' },
    { id: 'grammar', label: t('analytics.axis_grammar', undefined, 'GRAMMAR'), sublabel: t('analytics.axis_grammar_sub', undefined, 'Sentence Structure'), skillId: 'grammar', color: 'var(--accent-blue, #6366f1)' },
    { id: 'mediation', label: t('analytics.axis_mediation', undefined, 'MEDIATION'), sublabel: t('analytics.axis_mediation_sub', undefined, 'Tone & Paraphrasing'), skillId: 'writing', color: 'var(--accent-teal, #14b8a6)' }
  ];
}

export const RADAR_AXES: AxisDefinition[] = [
  { id: 'reading', label: 'READING', sublabel: 'Main Ideas & Structure', skillId: 'reading', color: 'var(--cyan, #38bdf8)' },
  { id: 'writing', label: 'WRITING', sublabel: 'Clarity & Copywork', skillId: 'writing', color: 'var(--accent-gold, #f59e0b)' },
  { id: 'listening', label: 'LISTENING', sublabel: 'Sounds & Comprehension', skillId: 'listening', color: 'var(--accent-purple, #a855f7)' },
  { id: 'speaking', label: 'SPEAKING', sublabel: 'Rhythm & Fluency', skillId: 'speaking', color: 'var(--good, #10b981)' },
  { id: 'grammar', label: 'GRAMMAR', sublabel: 'Sentence Structure', skillId: 'grammar', color: 'var(--accent-blue, #6366f1)' },
  { id: 'mediation', label: 'MEDIATION', sublabel: 'Tone & Paraphrasing', skillId: 'writing', color: 'var(--accent-teal, #14b8a6)' }
];

/** Middle of the band pctToCefr() gives each level, for a skill the tree has no branch for. */
const LEVEL_PCT: Record<Cefr, number> = { A1: 15, A2: 32, B1: 47, B2: 62, C1: 77, C2: 92 };

export class AnalyticsDossier {
  private container: HTMLElement;
  private activeDrill: RehabMicroDrill | null = null;
  private activeDrillRecord: SerlErrorRecord | null = null;
  private drillScored = false;
  private drillTimer: any = null;
  private drillSecondsRemaining: number = 0;

  constructor() {
    this.container = document.createElement('div');
    this.container.className = 'analytics-dossier-shell';
    this.container.setAttribute('role', 'region');
    this.container.setAttribute('aria-label', t('analytics.aria_label', undefined, 'Learning Analytics Dashboard'));
    window.addEventListener('eng:locale-changed', () => {
      if (this.container.isConnected) this.render();
    });
  }

  public render(): HTMLElement {
    this.container.innerHTML = '';
    this.renderDashboard();
    return this.container;
  }

  public teardown(): void {
    if (this.drillTimer) {
      clearInterval(this.drillTimer);
      this.drillTimer = null;
      // The countdown stops with the screen, so the drill cannot be resumed half-way
      this.activeDrill = null;
      this.activeDrillRecord = null;
    }
  }

  private renderDashboard(): void {
    const masteries = this.calculateBranchMasteries();
    const known = Object.values(masteries);
    const missing = getRadarAxes().filter(axis => masteries[axis.id] === undefined).map(axis => axis.label);
    const radarSvg = AnalyticsDossier.generateRadarSvg(masteries, 320);
    const state = StorageManager.loadState();
    const forecast = forecastStudy(state.studyHistory, countRemembered(state.cardStates));
    const serlStats = SerlGauntletEngine.getStats();
    const dueErrors = SerlGauntletEngine.getActiveRecords();
    const hasMistakes = serlStats.totalActive + serlStats.totalLapses + serlStats.totalGraduated > 0;

    // Nothing to report yet: say so once and lead to the first lesson
    if (known.length === 0 && forecast.now === 0 && forecast.past.length < 2 && !hasMistakes) {
      this.container.innerHTML = `
        <div class="analytics-card radar-card analytics-start">
          <p>${t('analytics.no_data_yet', undefined, 'Finish a few lessons and your strengths will show here.')}</p>
          <a class="ui-primary-cta" href="#tree">${t('analytics.start_first')}</a>
        </div>
      `;
      return;
    }

    this.container.innerHTML = `
      <div class="analytics-dashboard-grid">
        
        <!-- LEFT COLUMN: CEFR RADAR & MASTERY TRAJECTORY -->
        <div class="analytics-visuals-col" style="display: flex; flex-direction: column; gap: 20px;">
          
          <!-- Radar Card -->
          <div class="analytics-card radar-card" style="background: var(--bg-surface, #0f172a); border: 1px solid var(--border-hairline); border-radius: 12px; padding: 16px;">
            <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
              <div>
                <h2 style="margin: 2px 0 0; font-size: var(--font-h3); font-weight: 700;">${t('analytics.competency_radar')}</h2>
              </div>
              ${known.length === 0 ? '' : `<div class="band-pill" style="background: var(--accent-gold-soft); border: none; padding: 4px 12px; border-radius: var(--radius-pill, 9999px); font-size: var(--font-body-compact); font-weight: 700; color: var(--accent-gold); white-space: nowrap; flex-shrink: 0;">
                ${SkillTreeEngine.hasRecordedProgress() ? t('analytics.measured_label', undefined, 'Measured') : t('analytics.estimated_label', undefined, 'Estimated')} ${this.pctToCefr(Math.round(known.reduce((a, b) => a + b, 0) / known.length))}
              </div>`}
            </div>

            ${known.length === 0 ? `<p style="margin: 0; font-size: var(--font-body); line-height: 1.5; color: var(--ink-secondary);">${t('analytics.no_data_yet', undefined, 'Finish a few lessons and your strengths will show here.')}</p>` : `${known.length < 3 ? '' : `<div class="radar-container" style="display: flex; justify-content: center; align-items: center; padding: 8px 0;">
              ${radarSvg}
            </div>`}`}

            <!-- Axis Readout Badges -->
            ${known.length === 0 ? '' : `<div class="radar-axis-readouts" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(90px, 1fr)); gap: 8px; margin-top: 14px; border-top: 1px solid var(--border-hairline, rgba(255,255,255,0.08)); padding-top: 12px;">
              ${getRadarAxes().filter(axis => masteries[axis.id] !== undefined).map(axis => {
      const val = masteries[axis.id];
      return `
                  <div class="axis-pill-item" style="display: flex; flex-direction: column; gap: 6px; background: var(--bg-surface-sunk); padding: 6px 8px; border-radius: 8px;">
                    <span style="font-size: var(--font-kicker); color: var(--ink-muted, #94a3b8); font-weight: 600; letter-spacing: 0; overflow-wrap: normal; word-break: normal;">${axis.label}</span>
                    <span style="font-size: var(--font-body-compact); font-weight: 700; color: ${axis.color};">${val === undefined ? `<span style="font-weight: 500; color: var(--ink-secondary);">${t('analytics.no_data', undefined, 'No data yet')}</span>` : `${val}% <small style="font-size: var(--font-kicker); opacity: 0.7;">(${this.pctToCefr(val)})</small>`}</span>
                  </div>
                `;
    }).join('')}
            </div>
            ${missing.length ? `<p class="analytics-missing">${t('analytics.no_data', undefined, 'No data yet')}: ${missing.join(', ')}</p>` : ''}`}
          </div>

          <div class="analytics-card trajectory-card" style="background: var(--bg-surface, #0f172a); border: 1px solid var(--border-hairline); border-radius: 12px; padding: 16px;">
            <h3 style="margin: 0 0 8px; font-size: var(--font-h4); font-weight: 700;">${t('analytics.forecast_title', undefined, 'Cards you remember')}</h3>
            <p class="forecast-summary" style="margin: 0 0 12px; font-size: var(--font-body-compact); line-height: 1.5; color: var(--ink-primary);">${this.forecastSummary(forecast)}</p>
            ${forecast.past.length > 1 ? AnalyticsDossier.generateForecastSvg(forecast) : ''}
            ${forecast.now > 0 ? `<p style="margin: 10px 0 0; font-size: var(--font-kicker); line-height: 1.5; color: var(--ink-secondary);">${t('analytics.forecast_note', undefined, 'A card counts when you got it right at your last review. Your level is measured by the skill check.')}</p>` : ''}
          </div>

        </div>

        <!-- RIGHT COLUMN: SERL 2.0 REHABILITATION GAUNTLET -->
        <div class="analytics-serl-col" style="display: flex; flex-direction: column; gap: 20px;">
          
          <div class="analytics-card serl-card" style="background: var(--bg-surface, #0f172a); border: 1px solid var(--border-hairline); border-radius: 12px; padding: 16px; flex: 1; display: flex; flex-direction: column;">
            
            <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 12px;">
              <div>
                <h2 style="margin: 2px 0 0; font-size: var(--font-h3); font-weight: 700;">${t('analytics.error_rehab_title', undefined, 'Error Rehabilitation Gauntlet')}</h2>
              </div>
            </div>

            ${hasMistakes ? `
            <p style="font-size: var(--font-body-compact); color: var(--ink-secondary, #cbd5e1); margin: 0 0 14px; line-height: 1.5;">
              ${t('analytics.serl_desc')}
            </p>

            <!-- SERL Telemetry Bar -->
            <div class="serl-telemetry-bar" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(85px, 1fr)); gap: 10px; margin-bottom: 16px;">
              <div style="background: var(--bg-surface-sunk); padding: 8px 10px; border-radius: 8px; text-align: center;">
                <div style="font-size: var(--font-kicker); color: var(--ink-muted);">${t('analytics.active_queue', undefined, 'ACTIVE QUEUE')}</div>
                <div style="font-size: var(--font-body); font-weight: 700; color: var(--accent-gold);">${serlStats.totalActive}</div>
              </div>
              <div style="background: var(--bg-surface-sunk); padding: 8px 10px; border-radius: 8px; text-align: center;">
                <div style="font-size: var(--font-kicker); color: var(--ink-muted);">${t('analytics.total_lapses', undefined, 'TOTAL LAPSES')}</div>
                <div style="font-size: var(--font-body); font-weight: 700; color: var(--ink-critical);">${serlStats.totalLapses}</div>
              </div>
              <div style="background: var(--bg-surface-sunk); padding: 8px 10px; border-radius: 8px; text-align: center;">
                <div style="font-size: var(--font-kicker); color: var(--ink-muted);">${t('analytics.sealed_engrams', undefined, 'SEALED ENGRAMS')}</div>
                <div style="font-size: var(--font-body); font-weight: 700; color: var(--ink-good);">${serlStats.totalGraduated}</div>
              </div>
            </div>
            ` : ''}

            <!-- Active Micro-Drill Container or Queue List -->
            <div id="serl-drill-mount" style="flex: 1; display: flex; flex-direction: column;">
              ${this.renderSerlQueueOrDrill(dueErrors)}
            </div>

          </div>

        </div>

      </div>
    `;

    this.bindEvents();
  }

  private forecastSummary(f: StudyForecast): string {
    if (f.now === 0 && f.past.length < 2) return t('analytics.forecast_empty', undefined, 'Review your first cards and your progress will show here.');
    const start = t('analytics.forecast_now', { count: f.now }, `Now: ${f.now}.`);
    if (!f.ahead) return `${start} ${t('analytics.forecast_wait', { days: f.daysNeeded }, `Days until your 30-day forecast: ${f.daysNeeded}.`)}`;
    const { expected, low, high } = f.ahead;
    if (expected <= f.now) return `${start} ${t('analytics.forecast_flat', { days: f.paceDays }, `This has not grown in the last ${f.paceDays} days. Review a few cards a day to move it up.`)}`;
    const reach = t('analytics.forecast_reach', { days: f.paceDays, expected }, `At your pace over the last ${f.paceDays} days, you would reach about ${expected} in 30 days.`);
    const range = low === high ? '' : ` ${t('analytics.forecast_range', { low, high }, `Slower week: ${low}. Faster week: ${high}.`)}`;
    return `${start} ${reach}${range}`;
  }

  private renderSerlQueueOrDrill(dueErrors: SerlErrorRecord[]): string {
    if (this.activeDrill && this.activeDrillRecord) {
      return this.renderActiveDrill(this.activeDrill, this.activeDrillRecord);
    }

    if (dueErrors.length === 0) {
      return `<p class="serl-empty-state">${t('analytics.queue_clear_desc', undefined, 'Nothing to review right now. Mistakes you make in practice will show up here.')}</p>`;
    }

    return `
      <div class="serl-queue-list" style="display: flex; flex-direction: column; gap: 10px;">
        <div style="font-size: var(--font-kicker); font-weight: 700; color: var(--ink-muted, #94a3b8); letter-spacing: 0.05em;">${t('analytics.items_ready', undefined, 'ITEMS READY FOR REHABILITATION:')}</div>
        ${dueErrors.slice(0, 4).map(err => `
          <div class="serl-queue-item" data-id="${err.id}" style="background: var(--bg-surface-sunk); border: 1px solid var(--border-hairline); border-radius: 8px; padding: 10px 12px; display: flex; justify-content: space-between; align-items: center; gap: 10px;">
            <div style="display: flex; flex-direction: column; gap: 6px; min-width: 0; flex: 1;">
              <span style="font-size: var(--font-kicker); font-weight: 700; color: var(--accent-gold);">${err.category} • ${err.sourceModule.toUpperCase()}</span>
              <span style="font-size: var(--font-body-compact); font-weight: 600; white-space: normal; word-break: break-word; color: var(--ink-primary);">"${err.prompt}"</span>
              <span style="font-size: var(--font-kicker); color: var(--ink-critical);">${t('analytics.flaw_label', undefined, 'Flaw:')} "${err.learnerInput}" &rarr; <span style="color: var(--ink-good);">${err.expectedOutput}</span></span>
            </div>
            <button class="btn-launch-drill" data-id="${err.id}" style="background: var(--cta-bg); border: none; color: var(--cta-fg); padding: 6px 14px; border-radius: var(--radius-btn, 10px); font-size: var(--font-kicker); font-weight: 700; cursor: pointer; min-height: var(--touch-target-min, 44px); flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; gap: 6px;">
              ${t('analytics.rehab_btn', undefined, 'REHAB &rarr;')}
            </button>
          </div>
        `).join('')}
      </div>
    `;
  }

  private renderActiveDrill(drill: RehabMicroDrill, _record: SerlErrorRecord): string {
    const stageBadge = escapeHtml(drill.instructions);

    return `
      <div class="serl-drill-arena" style="background: var(--accent-gold-soft); border: 1px solid var(--accent-gold); border-radius: 10px; padding: 16px; display: flex; flex-direction: column; gap: 12px;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: var(--font-kicker); font-weight: 700; color: var(--accent-purple, #a855f7);">${stageBadge}</span>
          <span id="drill-countdown" style="font-family: 'JetBrains Mono', monospace; font-size: var(--font-h4); font-weight: 700; color: var(--accent-gold, #f59e0b); display: inline-flex; align-items: center; gap: 4px;">
            ${icon('clock', 13)} ${this.drillSecondsRemaining}s
          </span>
        </div>

        <div style="font-size: var(--font-body-compact); font-weight: 600; color: var(--ink-primary, #fff); line-height: 1.4; white-space: pre-line;">${escapeHtml(drill.prompt)}        </div>

        ${drill.stage === 'spot' && drill.options ? `
          <div class="drill-options-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
            ${drill.options.map(opt => `
              <button class="btn-drill-option" data-opt="${escapeHtml(opt)}" style="min-height: var(--touch-target-min, 44px); background: var(--bg-card); border: 1px solid var(--border-subtle); color: var(--ink-primary); padding: 10px; border-radius: var(--radius-btn, 10px); font-size: var(--font-body-compact); font-weight: 600; cursor: pointer; text-align: left;">
                ${escapeHtml(opt)}
              </button>
            `).join('')}
          </div>
        ` : `
          <div class="drill-input-box" style="display: flex; flex-wrap: wrap; gap: 8px;">
            <input type="text" id="drill-answer-input" class="drill-input" aria-label="${t('analytics.type_canonical_aria', undefined, 'Type canonical structure')}" placeholder="${t('analytics.type_canonical', undefined, 'Type canonical structure...')}" style="flex: 1 1 180px; min-height: 44px; background: var(--bg-surface-sunk); border: 1px solid var(--border-subtle); border-radius: var(--radius-btn, 10px); padding: 8px 12px; color: var(--ink-primary); font-size: max(16px, var(--font-body-compact));" />
            <button id="btn-submit-drill-input" style="min-height: 44px; background: var(--cta-bg); border: none; color: var(--cta-fg); padding: 8px 16px; border-radius: var(--radius-btn, 10px); font-size: var(--font-body-compact); font-weight: 700; cursor: pointer;">
              ${t('analytics.submit_answer', undefined, 'Submit Answer')}
            </button>
          </div>
        `}

        <div id="drill-feedback-msg" style="display: none; font-size: var(--font-body-compact); font-weight: 600; padding: 8px 10px; border-radius: 6px;"></div>

        <button class="btn-cancel-drill" style="align-self: flex-start; min-height: var(--touch-target-min, 44px); display: inline-flex; align-items: center; background: transparent; border: none; color: var(--ink-muted); font-size: var(--font-body-compact); font-weight: 600; cursor: pointer; padding: 0 8px;">
          ${t('common.cancel', undefined, 'Cancel drill')}
        </button>
      </div>
    `;
  }

  private bindEvents(): void {
    // Launch drill buttons
    this.container.querySelectorAll('.btn-launch-drill').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = (e.currentTarget as HTMLElement).dataset.id;
        if (!id) return;
        const records = SerlGauntletEngine.getAllRecords();
        const rec = records.find(r => r.id === id);
        if (rec) {
          this.startDrill(rec);
        }
      });
    });

    // Drill Option buttons (Stage 1)
    this.container.querySelectorAll('.btn-drill-option').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const opt = (e.currentTarget as HTMLElement).dataset.opt || '';
        this.submitDrillAnswer(opt);
      });
    });

    // Drill Text Input (Stage 2 & 3)
    const submitBtn = this.container.querySelector('#btn-submit-drill-input');
    const input = this.container.querySelector('#drill-answer-input') as HTMLInputElement | null;
    submitBtn?.addEventListener('click', () => {
      if (input) this.submitDrillAnswer(input.value);
    });
    input?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        this.submitDrillAnswer(input.value);
      }
    });

    // Cancel drill
    this.container.querySelector('.btn-cancel-drill')?.addEventListener('click', () => {
      this.activeDrill = null;
      this.activeDrillRecord = null;
      if (this.drillTimer) clearInterval(this.drillTimer);
      this.render();
    });
  }

  private startDrill(record: SerlErrorRecord): void {
    this.activeDrillRecord = record;
    this.drillScored = false;
    this.activeDrill = SerlGauntletEngine.generateMicroDrill(record);
    this.drillSecondsRemaining = this.activeDrill.timeLimitSec;

    if (this.drillTimer) clearInterval(this.drillTimer);
    this.drillTimer = setInterval(() => {
      this.drillSecondsRemaining--;
      const timerEl = this.container.querySelector('#drill-countdown');
      if (timerEl) {
        timerEl.innerHTML = `${icon('clock', 13)} ${this.drillSecondsRemaining}s`;
      }
      if (this.drillSecondsRemaining <= 0) {
        clearInterval(this.drillTimer);
        this.submitDrillAnswer(''); // Timeout lapse
      }
    }, 1000);

    const mount = this.container.querySelector('#serl-drill-mount');
    if (mount) {
      mount.innerHTML = this.renderActiveDrill(this.activeDrill, record);
      this.bindEvents();
    }
  }

  private submitDrillAnswer(answer: string): void {
    // One answer per drill: a second tap while the feedback shows would be scored again
    if (!this.activeDrillRecord || this.drillScored) return;
    this.drillScored = true;
    if (this.drillTimer) clearInterval(this.drillTimer);

    const result = SerlGauntletEngine.evaluateDrillAnswer(this.activeDrillRecord.id, answer);
    const feedbackEl = this.container.querySelector('#drill-feedback-msg') as HTMLElement | null;
    if (feedbackEl) {
      feedbackEl.style.display = 'block';
      feedbackEl.style.background = result.success ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)';
      feedbackEl.style.color = result.success ? 'var(--good, #10b981)' : 'var(--critical, #f43f5e)';
      feedbackEl.textContent = result.feedback;
    }

    setTimeout(() => {
      this.activeDrill = null;
      this.activeDrillRecord = null;
      this.render();
    }, 1600);
  }

  /** Only skills with real evidence: practice in that skill, or the skill check. The rest are left out. */
  private calculateBranchMasteries(): Record<string, number> {
    const masteries: Record<string, number> = {};
    const state = StorageManager.loadState() as any;
    const practised = Object.keys(state.treeProgress || {});
    const checked = (state.skillProfileHistory || []).length > 0;
    const axes = getRadarAxes();
    for (const axis of axes) {
      const branchId = axis.id as any;
      let branchSum = 0;
      let count = 0;
      const allNodes = SkillTreeEngine.getAllNodes();
      for (const node of allNodes) {
        if (node.branchId === branchId) {
          branchSum += SkillTreeEngine.getNodeMasteryPct(node.id);
          count++;
        }
      }
      const hasEvidence = checked || allNodes.some(n => n.branchId === branchId && practised.includes(n.id));
      if (!hasEvidence) continue;
      masteries[axis.id] = count > 0 ? Math.round(branchSum / count) : LEVEL_PCT[StorageManager.getSkillLevel(axis.skillId)];
    }
    return masteries;
  }

  private pctToCefr(pct: number): Cefr {
    if (pct >= 85) return 'C2';
    if (pct >= 70) return 'C1';
    if (pct >= 55) return 'B2';
    if (pct >= 40) return 'B1';
    if (pct >= 25) return 'A2';
    return 'A1';
  }

  // =========================================================================
  // STATIC SVG GENERATORS (NATIVE MATHEMATICAL SVG, ZERO EXTERNAL LIBS)
  // =========================================================================

  /**
   * Generates a 6-Axis CEFR Hexagonal Competency Radar SVG string
   */
  public static generateRadarSvg(masteries: Record<string, number>, size = 320): string {
    const cx = size / 2;
    const cy = size / 2;
    const R = size * 0.38;
    const tiers = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
    const axes = getRadarAxes();
    const totalAxes = axes.length; // 6

    // 1. Concentric reference hexagonal rings
    let ringsHtml = '';
    tiers.forEach((tier, index) => {
      const tierFraction = (index + 1) / tiers.length;
      const r = R * tierFraction;
      const ringPoints = [];
      for (let i = 0; i < totalAxes; i++) {
        const theta = (2 * Math.PI * i) / totalAxes - Math.PI / 2;
        const x = cx + r * Math.cos(theta);
        const y = cy + r * Math.sin(theta);
        ringPoints.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      }
      ringsHtml += `
        <polygon points="${ringPoints.join(' ')}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="0.8" stroke-dasharray="2,3" />
        ${index < 2 ? '' : `<text x="${cx + 6}" y="${(cy - r + 3).toFixed(1)}" font-size="10" font-weight="600" fill="var(--ink-muted, #94a3b8)" stroke="var(--surface-card)" stroke-width="3" paint-order="stroke">${tier}</text>`}
      `;
    });

    // 2. Axis spokes & labels
    let spokesHtml = '';
    for (let i = 0; i < totalAxes; i++) {
      const theta = (2 * Math.PI * i) / totalAxes - Math.PI / 2;
      const outerX = cx + R * Math.cos(theta);
      const outerY = cy + R * Math.sin(theta);
      const labelX = cx + (R + 18) * Math.cos(theta);
      const labelY = cy + (R + 18) * Math.sin(theta);
      const axis = axes[i];

      spokesHtml += `
        <line x1="${cx}" y1="${cy}" x2="${outerX.toFixed(1)}" y2="${outerY.toFixed(1)}" stroke="rgba(255,255,255,0.12)" stroke-width="1" />
        <text x="${labelX.toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="11" font-weight="700" fill="${axis.color}">
          ${axis.label}
        </text>
      `;
    }

    // 3. Current Learner Mastery Polygon
    const masteryPoints: string[] = [];
    const dotsHtml: string[] = [];
    for (let i = 0; i < totalAxes; i++) {
      const theta = (2 * Math.PI * i) / totalAxes - Math.PI / 2;
      const axis = axes[i];
      const val = axis.id in masteries ? Math.max(10, Math.min(100, masteries[axis.id])) : 0;
      const r = R * (val / 100);
      const px = cx + r * Math.cos(theta);
      const py = cy + r * Math.sin(theta);
      masteryPoints.push(`${px.toFixed(1)},${py.toFixed(1)}`);
      dotsHtml.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="${axis.color}" stroke="var(--bg-canvas, #080a0f)" stroke-width="1.5" />`);
    }

    // 4. Target Band 7.5 Polygon (Overlay at 75% uniform)
    const targetPoints: string[] = [];
    for (let i = 0; i < totalAxes; i++) {
      const theta = (2 * Math.PI * i) / totalAxes - Math.PI / 2;
      const r = R * 0.75;
      const px = cx + r * Math.cos(theta);
      const py = cy + r * Math.sin(theta);
      targetPoints.push(`${px.toFixed(1)},${py.toFixed(1)}`);
    }

    return `
      <svg viewBox="0 0 ${size} ${size}" style="width: 100%; height: auto; max-width: 100%; max-height: ${size}px; display: block;" class="cefr-radar-svg" role="img" aria-label="${t('analytics.radar_aria', undefined, 'CEFR 6-Axis Competency Radar')}">
        <g class="radar-grid">
          ${ringsHtml}
          ${spokesHtml}
        </g>
        <!-- Target Band 7.5 Reference Polygon -->
        <polygon points="${targetPoints.join(' ')}" fill="none" stroke="rgba(245, 158, 11, 0.4)" stroke-width="1.5" stroke-dasharray="4,4" />
        <!-- Actual Mastery Polygon -->
        <polygon points="${masteryPoints.join(' ')}" fill="var(--accent-gold-soft)" stroke="var(--accent-gold)" stroke-width="2.5" />
        <g class="radar-dots">
          ${dotsHtml.join('')}
        </g>
      </svg>
    `;
  }

  /** Solid line: what the learner really remembered. Dashed line and band: the same pace continued. */
  public static generateForecastSvg(f: StudyForecast): string {
    const width = 340;
    const height = 200;
    const left = 40;
    const right = 14;
    const top = 14;
    const bottom = 30;
    const first = f.past[0].day;
    const last = f.ahead ? FORECAST_DAYS : 0;
    const most = Math.max(4, f.ahead?.high ?? 0, f.ahead?.expected ?? 0, ...f.past.map(p => p.value));
    const size = 10 ** Math.floor(Math.log10(most / 2));
    const step = [1, 1.5, 2, 3, 5, 10].map(n => n * size).find(n => Number.isInteger(n) && n * 2 >= most)!;
    const max = Math.max(2, step * 2);
    const x = (day: number) => (left + ((day - first) / (last - first)) * (width - left - right)).toFixed(1);
    const y = (value: number) => (top + (1 - value / max) * (height - top - bottom)).toFixed(1);
    const label = (px: string, anchor: string, text: string) => `<text x="${px}" y="${height - 8}" text-anchor="${anchor}" font-size="13" fill="var(--ink-secondary)">${text}</text>`;
    const today = t('analytics.forecast_today', undefined, 'Today');
    const ahead = f.ahead;
    return `
      <svg viewBox="0 0 ${width} ${height}" class="study-forecast-svg" style="width: 100%; height: auto; max-width: 100%; display: block;" role="img" aria-label="${t('analytics.forecast_aria', { count: f.now }, `Chart of cards remembered. Now: ${f.now}.`)}">
        ${[0, max / 2, max].map(v => `
          <line x1="${left}" y1="${y(v)}" x2="${width - right}" y2="${y(v)}" stroke="var(--border-subtle)" stroke-width="1" />
          <text x="${left - 6}" y="${y(v)}" text-anchor="end" dominant-baseline="central" font-size="13" fill="var(--ink-secondary)">${v}</text>`).join('')}
        ${ahead ? `
          <polygon points="${x(0)},${y(f.now)} ${x(last)},${y(ahead.high)} ${x(last)},${y(ahead.low)}" fill="var(--accent-gold-soft)" />
          <line x1="${x(0)}" y1="${y(f.now)}" x2="${x(last)}" y2="${y(ahead.expected)}" stroke="var(--accent-gold)" stroke-width="2" stroke-dasharray="5,5" />` : ''}
        <polyline points="${f.past.map(p => `${x(p.day)},${y(p.value)}`).join(' ')}" fill="none" stroke="var(--accent-gold)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
        <circle cx="${x(0)}" cy="${y(f.now)}" r="4.5" fill="var(--accent-gold)" stroke="var(--bg-surface)" stroke-width="1.5" />
        ${ahead ? label(x(0), 'middle', today) + label(String(width - right), 'end', t('analytics.forecast_plus30', undefined, 'In 30 days')) : label(String(left), 'start', t('analytics.forecast_start', undefined, 'Start')) + label(String(width - right), 'end', today)}
      </svg>
    `;
  }
}
