import { Cefr } from '../core/cefr';
import { defaultLevel, levelRowHtml, bindLevelChips, orderForLearner } from '../core/level-filter';
import { AtomicCard } from '../core/atomic-card';
import { icon } from '../utils/icons';
import { SRSEngine } from '../core/srs-engine';
import { StorageManager } from '../utils/storage';
import { ProgressionEngine } from '../core/progression-engine';
import {
  AudioSynthesizer,
  VOWEL_BENCHMARKS,
  MINIMAL_PAIRS_CURRICULUM,
  VowelBenchmark,
  MinimalPairItem,
  FormantResult,
} from '../core/audio-synthesizer';
import { AcousticEngine, AcousticAnalysis } from '../core/acoustic-engine';
import { CollocationSpotter } from '../core/collocation-spotter';
import { SkillTreeEngine } from '../core/skill-tree-engine';
import {
  ConversationPartnerEngine,
  BUILTIN_SCENARIOS,
  RoleplayMessage,
  RoleplayScenario
} from '../core/conversation-partner-engine';
import drillsData from '../assets/data/drills.json';
import { Formants, TakeFrame, VowelTake, measureFormants, measureTake, rmsOf } from '../core/vowel-formants';
import { ArticulatoryBiomechanics } from '../core/articulatory-biomechanics';
import { t } from '../core/i18n';
import { openBottomSheet } from '../core/mobile-ui-kit';
import { attachHoldButton } from '../core/gesture-kit';
import { illustration } from '../utils/illustrations';

export type SpeakingMode = 'nation' | 'roleplay' | 'formant';

export interface SpeakingItem {
  id: string;
  index: number;
  title: string;
  prompt: string;
  mode: string;
  anchor: string;
  collocations: string;
  phonetic: string;
  modelAnswer?: string;
}

/** One prompt is three spoken rounds, so a session stays short. */
const SESSION_SIZE = 3;

/** Three rounds, each shorter than the last. Beginners get times they can fill. */
const ROUND_SECONDS: Record<Cefr, [number, number, number]> = {
  A1: [60, 45, 30],
  A2: [90, 60, 45],
  B1: [120, 90, 60],
  B2: [180, 120, 90],
  C1: [240, 180, 120],
  C2: [240, 180, 120],
};

export interface RoundPerformance {
  roundIdx: number;            // 0, 1 or 2
  allocatedSeconds: number;    // From ROUND_SECONDS
  actualSeconds: number;       // Elapsed speaking duration
  silenceRatio: number;        // Proportion of pauses
  spottedCollocations: number; // Count of target collocations successfully voiced
  totalCollocations: number;   // Total target collocations for prompt
  analysis?: AcousticAnalysis;
}

const VOWEL_KEYS: Record<string, string> = { i_long: 'sheep', 'ɪ': 'ship', e: 'bed', 'æ': 'bad', 'ʊ': 'pull', u_long: 'pool', 'ʌ': 'cup', 'ɑ_long': 'cart' };

/** Vowel chart position: tongue forward to back, mouth closed to open. */
const svgX = (f2: number) => 60 + Math.max(0, Math.min(420, ((2600 - f2) / (2600 - 800)) * 420));
const svgY = (f1: number) => 40 + Math.max(0, Math.min(260, ((f1 - 250) / (850 - 250)) * 260));

type PairKey = 'A' | 'B';

interface PairTake {
  /** Null when the recording held no clear vowel. */
  measured?: VowelTake | null;
  url?: string;
}

export class SpeakingDossier {
  private container: HTMLElement;
  private allItems: SpeakingItem[] = [];
  private items: SpeakingItem[] = [];
  private activeLevel: Cefr;
  private currentIndex: number = 0;
  private currentCardHandle: any = null;

  // Mode state
  private mode: SpeakingMode = 'nation';
  private partnerEngine: ConversationPartnerEngine;
  private isPartnerRecording: boolean = false;
  private latestPartnerAnalysis: AcousticAnalysis | null = null;
  private partnerSpeechRecognition: any = null;
  private liveTranscriptBuffer: string = '';

  // Same talk three times, faster each time
  private get rounds(): number[] {
    return ROUND_SECONDS[this.activeLevel];
  }
  private currentRoundIdx: number = 0;
  private secondsRemaining: number = 240;
  private isTimerRunning: boolean = false;
  private timerInterval: any = null;

  // Acoustic DSP & Web Speech Subsystems
  private acousticEngine: AcousticEngine;
  private collocationSpotter: CollocationSpotter;

  // Round Performance Ledger & Take State
  private roundsPerformance: (RoundPerformance | null)[] = [null, null, null];
  private latestAnalysis: AcousticAnalysis | null = null;
  private hasCompletedTake: boolean = false;
  private waveformRaf: number | null = null;
  private motionObserver: MutationObserver | null = null;
  private activeCanvas: HTMLCanvasElement | null = null;

  // Formant Lab & Minimal Pairs State
  private activeVowel: VowelBenchmark = VOWEL_BENCHMARKS[0]; // /iː/
  private activeMinimalPair: MinimalPairItem = MINIMAL_PAIRS_CURRICULUM[0];
  private isFormantTracking: boolean = false;
  private currentFormant: FormantResult | null = null;
  private formantPollInterval: any = null;
  private pairTakes: Record<PairKey, PairTake> = { A: {}, B: {} };
  private pairRecordingKey: PairKey | null = null;
  private pairFrames: TakeFrame[] = [];
  private pairFrameTimer: ReturnType<typeof setInterval> | null = null;
  private pairAudio: HTMLAudioElement | null = null;
  private micProblem = false;
  private recentFormants: Formants[] = [];

  public onBatchComplete?: () => void;

  constructor() {
    this.container = document.createElement('div');
    this.container.className = 'dossier-workspace dossier-speaking interactive';
    this.allItems = (drillsData as any).speaking || [];
    this.activeLevel = defaultLevel(this.allItems as any[], StorageManager.getSkillLevel('speaking'));
    this.items = this.buildSession();
    this.secondsRemaining = this.rounds[0];
    window.addEventListener('learner-level-change', () => {
      this.activeLevel = defaultLevel(this.allItems as any[], StorageManager.getSkillLevel('speaking'));
      this.setLevel(this.activeLevel);
    });

    this.acousticEngine = new AcousticEngine();
    this.collocationSpotter = new CollocationSpotter();
    this.partnerEngine = new ConversationPartnerEngine(this.scenarios[0].id);
    this.setupMotionObserver();
  }

  /** Scenarios at the learner's level come first. */
  private get scenarios(): RoleplayScenario[] {
    return orderForLearner(BUILTIN_SCENARIOS, StorageManager.getSkillLevel('speaking'));
  }

  /** Prompts due again first, then new ones. */
  private buildSession(): SpeakingItem[] {
    const atLevel = this.allItems.filter((i: any) => i.cefrLevel === this.activeLevel);
    return (SRSEngine.studyOrder(atLevel as any[], StorageManager.loadState().cardStates) as SpeakingItem[]).slice(0, SESSION_SIZE);
  }

  private setLevel(level: Cefr): void {
    this.activeLevel = level;
    this.resetPromptState();
    this.items = this.buildSession();
    this.currentIndex = 0;
    if (this.container.isConnected) this.render();
  }

  public getMode(): SpeakingMode {
    return this.mode;
  }

  public setMode(mode: SpeakingMode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    this.resetPromptState();
    if (this.isPartnerRecording) {
      this.stopPartnerRecording(true);
    }
    this.stopFormantTracking();
    this.resetPairTakes();
    AudioSynthesizer.stopSpeech();
    if (this.container.isConnected) {
      this.render();
    }
  }

  public getPartnerEngine(): ConversationPartnerEngine {
    return this.partnerEngine;
  }

  public render(): HTMLElement {
    this.container.innerHTML = `
      <!-- Speaking Studio Hero Banner -->
      <div class="app-hero-banner speaking-hero-banner" style="margin-bottom: var(--space-12, 12px);">
        <div class="app-hero-banner-content">
          <span class="telemetry-label" style="color: var(--accent-gold); font-size: var(--font-kicker); font-family: var(--font-mono); font-weight: 700;">
            ${t('speaking.title', undefined, 'SPEAKING STUDIO')}
          </span>
          <h2 style="margin: 0; font-size: var(--font-h3, 16px); font-weight: 700; color: var(--ink-primary); line-height: 1.3;">
            ${this.mode === 'nation' ? t('speaking.mode_nation', undefined, '4-3-2 Fluency') :
              this.mode === 'roleplay' ? t('speaking.mode_roleplay', undefined, 'Conversation Partner') :
              t('speaking.mode_formant', undefined, 'Formant & Pairs Lab')}
          </h2>
          <div style="font-size: var(--font-kicker); color: var(--ink-secondary); display: flex; gap: 8px; flex-wrap: wrap;">
            <span>CEFR ${this.activeLevel}</span>
            <span>•</span>
            <span>${this.mode === 'nation' ? t('speaking.prompts_count', { count: this.items.length }) :
              this.mode === 'roleplay' ? t('speaking.scenarios_count', { count: BUILTIN_SCENARIOS.length }) :
              t('speaking.formant_lab_status')}</span>
          </div>
        </div>
        <div class="app-hero-banner-art">
          ${illustration('conversation', { size: 'banner', ariaLabel: t('speaking.title', undefined, 'Speaking Studio') })}
        </div>
      </div>

      <div class="dossier-control-bar">
        <div class="speaking-mode-cluster">
          <button type="button" class="ui-filter-pill btn-speak-mode-pill">
            <span>${this.mode === 'nation' ? t('speaking.mode_nation', undefined, '4-3-2 Fluency') : this.mode === 'roleplay' ? t('speaking.mode_roleplay', undefined, 'Conversation Partner') : t('speaking.mode_formant', undefined, 'Formant & Pairs Lab')} ▾</span>
          </button>
        </div>
        ${this.mode === 'nation' ? levelRowHtml(this.allItems as any[], this.activeLevel) : ''}
        <div class="dossier-status-pill">
          <span class="telemetry-value">
            ${this.mode === 'nation' ? t('speaking.prompts_count', { count: this.items.length }) :
        this.mode === 'roleplay' ? t('speaking.scenarios_count', { count: BUILTIN_SCENARIOS.length }) :
          t('speaking.formant_lab_status')}
          </span>
        </div>
      </div>
      <div class="speaking-workspace-body">
        ${this.mode === 'nation' ? `
          <div class="dossier-card-slot"></div>
        ` : this.mode === 'roleplay' ? `
          <div class="roleplay-workspace"></div>
        ` : `
          <div class="formant-workspace"></div>
        `}
      </div>
    `;

    this.bindEvents();
    if (this.mode === 'nation') {
      this.renderCurrentCard();
    } else if (this.mode === 'roleplay') {
      this.renderRoleplayView();
    } else if (this.mode === 'formant') {
      this.renderFormantView();
    }
    return this.container;
  }

  private bindEvents(): void {
    this.container.querySelector('.btn-speak-mode-pill')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      openBottomSheet({
        title: t('speaking.mode_nation', undefined, 'Speaking Mode'),
        items: [
          { id: 'nation', label: t('speaking.mode_nation', undefined, '4-3-2 Fluency'), active: this.mode === 'nation', onSelect: () => { if (this.mode !== 'nation') this.setMode('nation'); } },
          { id: 'roleplay', label: t('speaking.mode_roleplay', undefined, 'Conversation Partner'), active: this.mode === 'roleplay', onSelect: () => { if (this.mode !== 'roleplay') this.setMode('roleplay'); } },
          { id: 'formant', label: t('speaking.mode_formant', undefined, 'Formant & Pairs Lab'), active: this.mode === 'formant', onSelect: () => { if (this.mode !== 'formant') this.setMode('formant'); } },
        ],
      });
    });

    if (this.mode === 'nation') {
      bindLevelChips(this.container, level => this.setLevel(level));
    }
  }

  private renderRoleplayView(): void {
    const mount = this.container.querySelector('.roleplay-workspace') as HTMLElement;
    if (!mount) return;

    const scenario = this.partnerEngine.getScenario();
    const messages = this.partnerEngine.getMessages();
    const isFinished = this.partnerEngine.isFinished();
    const coachEnabled = this.partnerEngine.isCoachNotesEnabled();
    const summary = isFinished ? this.partnerEngine.generateSummary() : null;

    mount.innerHTML = `
      <div class="roleplay-scenario-bar">
        <span class="telemetry-label">${t('speaking.scenario_select_label', undefined, 'CHOOSE A SCENARIO · A1–C2')}</span>
        <button type="button" class="hud-btn scenario-pill active-pill btn-pick-scenario" aria-haspopup="dialog">
          <span class="scenario-pill-title"><span class="pill-cefr">${scenario.cefrLevel}</span> ${scenario.title}</span>
          ${icon('chevron-right', 16)}
        </button>
      </div>

      <div class="roleplay-briefing-card">
        <div class="briefing-header">
          <div class="briefing-title-group">
            <span class="badge-level-pill cefr-${scenario.cefrLevel.toLowerCase()}">${scenario.cefrLevel}</span>
            <h3 class="briefing-title">${scenario.title}</h3>
          </div>
          <div class="briefing-actions">
            <button class="hud-btn btn-coach-toggle ${coachEnabled ? 'active-coach' : ''}">
              ${coachEnabled ? `${icon('graduationCap', 13)} ${t('speaking.coach_on', undefined, 'Coach Notes: ON')}` : `${icon('graduationCap', 13)} ${t('speaking.coach_off', undefined, 'Coach Notes: OFF')}`}
            </button>
            <button class="hud-btn btn-roleplay-reset">↺ ${t('speaking.restart_scene')}</button>
          </div>
        </div>
        <div class="briefing-meta">
          <div class="meta-item"><span class="meta-label">${t('speaking.setting_label', undefined, 'Setting:')}</span> ${scenario.setting}</div>
          <div class="meta-item"><span class="meta-label">${t('speaking.roles_label', undefined, 'Roles:')}</span> ${t('speaking.roles_pair', { partner: scenario.partnerRole, learner: scenario.learnerRole }, `Partner (${scenario.partnerRole}) ⟷ You (${scenario.learnerRole})`)}</div>
          <div class="meta-item goal-item"><span class="meta-label">${t('speaking.goal_label', undefined, 'Target Goal:')}</span> ${icon('target', 12)} ${scenario.learnerGoal}</div>
        </div>
      </div>

      <div class="roleplay-phrase-box-container">
        <div class="phrase-box-header">
          <span class="phrase-box-title">${icon('lightbulb', 13)} ${t('speaking.phrase_box_title', { level: scenario.cefrLevel }, `Useful Phrases (${scenario.cefrLevel}):`)}</span>
        </div>
        <div class="phrase-chips-rack">
          ${scenario.phraseBox.map(ph => `
            <button class="hud-btn phrase-chip" data-phrase="${ph.replace(/"/g, '&quot;')}">
              "${ph}"
            </button>
          `).join('')}
        </div>
      </div>

      <div class="roleplay-dialogue-thread" aria-live="polite">
        ${messages.map(msg => this.renderMessageBubble(msg)).join('')}
      </div>

      ${!isFinished ? `
        <div class="roleplay-interaction-console">
          <div class="interaction-status-bar">
            <span class="telemetry-label">${t('speaking.turn_progress', { current: messages.filter(m => m.sender === 'learner').length, max: scenario.maxTurns }, `TURN: ${messages.filter(m => m.sender === 'learner').length} / ${scenario.maxTurns}`)}</span>
            ${this.isPartnerRecording ? `<span class="recording-badge pulse">${t('speaking.listening_live', undefined, '● LISTENING...')}</span>` : ''}
          </div>

          <div class="interaction-controls">
            <button class="hud-btn btn-partner-mic ${this.isPartnerRecording ? 'recording-active' : ''}">
              ${this.isPartnerRecording ? `${icon('stop', 13)} ${t('speaking.stop_submit')}` : `${icon('mic', 13)} ${t('speaking.record_mic')}`}
            </button>

            <div class="quick-response-box">
              <input type="text" class="roleplay-text-input" aria-label="${t('speaking.roleplay_input_aria', undefined, 'Type or confirm spoken response')}" placeholder="${t('speaking.roleplay_input_ph', undefined, 'Type or confirm spoken response here...')}" />
              <button class="hud-btn btn-send-turn">${t('speaking.send_turn')}</button>
            </div>
          </div>

          ${this.latestPartnerAnalysis ? this.renderProsodyRadarStrip(this.latestPartnerAnalysis) : ''}
        </div>
      ` : `
        <div class="roleplay-completion-card">
          <div class="completion-header">
            <h4>${icon('trophy', 14)} ${t('speaking.scenario_done', { title: scenario.title, level: scenario.cefrLevel }, `Scenario Completed: ${scenario.title} [${scenario.cefrLevel}]`)}</h4>
            ${summary?.canDoAchieved ? `<span class="badge-success">${t('speaking.cando_badge', undefined, 'GOAL MET')}</span>` : ''}
          </div>
          <div class="completion-grid">
            <div class="completion-col">
              <h5>${icon('check', 13)} ${t('speaking.what_went_well', undefined, 'What Went Well')}</h5>
              <ul>
                <li>${t('speaking.on_topic_turns', { count: summary?.onTopicTurns ?? 0, total: summary?.completedTurns ?? 0 })}</li>
                ${summary?.phrasesUsed.length ? `<li>${t('speaking.phrases_used', { phrases: summary.phrasesUsed.join(' · ') })}</li>` : ''}
              </ul>
            </div>
            <div class="completion-col">
              <h5>${icon('target', 13)} ${t('speaking.key_recasts', undefined, 'Key Recasts & Nuance')}</h5>
              ${summary?.keyErrors.length ? `
                <ul class="error-recasts-list">
                  ${summary.keyErrors.map(e => `
                    <li><strong>${t('speaking.you_said', undefined, 'You said:')}</strong> "${e.original}"<br><strong>${t('speaking.better_said', undefined, 'Better:')}</strong> "${e.better}"</li>
                  `).join('')}
                </ul>
              ` : `<p class="clean-run">${t('speaking.clean_run', undefined, 'Great conversation with no major errors!')}</p>`}
            </div>
          </div>
          <div class="completion-footer">
            <button class="hud-btn btn-replay-scenario">${t('speaking.replay_scenario', undefined, '↺ Replay Scenario')}</button>
            <button class="hud-btn btn-next-scenario">${t('speaking.next_scenario', undefined, 'Next CEFR Scenario →')}</button>
          </div>
        </div>
      `}
    `;

    this.bindRoleplayEvents(mount);

    const thread = mount.querySelector('.roleplay-dialogue-thread');
    if (thread) {
      thread.scrollTop = thread.scrollHeight;
    }
  }

  private renderMessageBubble(msg: RoleplayMessage): string {
    if (msg.sender === 'coach') {
      return `
        <div class="roleplay-bubble coach-bubble">
          <div class="coach-icon">${icon('graduationCap', 16)}</div>
          <div class="coach-content">${msg.text}</div>
        </div>
      `;
    }

    const isPartner = msg.sender === 'partner';
    return `
      <div class="roleplay-bubble ${isPartner ? 'partner-bubble' : 'learner-bubble'}">
        <div class="bubble-meta">
          <span class="sender-name">${isPartner ? this.partnerEngine.getScenario().partnerRole : t('speaking.you_label', undefined, 'You')}</span>
          ${msg.isSurpriseChallenge ? `
            <span class="hud-status-badge" style="background: rgba(251, 191, 36, 0.2); color: var(--warning); border: none; font-weight: 700;">${t('speaking.surprise_followup', undefined, 'FOLLOW-UP QUESTION')}</span>
          ` : ''}
          ${isPartner ? `
            <button class="hud-btn btn-speak-bubble" data-text="${msg.text.replace(/"/g, '&quot;')}" title="${t('speaking.listen_spoken_title', undefined, 'Listen to spoken audio')}">
              ${t('common.listen')}
            </button>
          ` : ''}
          ${msg.prosody ? `
            <span class="prosody-badge" title="${t('speaking.prosody_title', undefined, 'Intonation & speech rhythm')}">
              ${msg.prosody.symbol} ${msg.prosody.contour.toUpperCase()} // nPVI: ${msg.prosody.npvi}
            </span>
          ` : ''}
        </div>
        <div class="bubble-text">${msg.text}</div>
        ${msg.recast ? `
          <div class="bubble-recast-tag">
            <span class="recast-label">${t('speaking.recast_label', undefined, 'More natural:')}</span> "${msg.recast.recast}"
          </div>
        ` : ''}
      </div>
    `;
  }

  private renderProsodyRadarStrip(analysis: AcousticAnalysis): string {
    const into = analysis.intonation;
    const tonic = analysis.tonicProminence;
    const rhythm = analysis.rhythm;

    return `
      <div class="prosody-radar-strip">
        <div class="prosody-telemetry-pill">
          <span class="telemetry-label">${t('speaking.intonation_label', undefined, 'INTONATION:')}</span>
          <span class="telemetry-val">${into ? `${into.symbol} ${into.label} (${Math.round(into.confidence * 100)}%)` : '—'}</span>
        </div>
        <div class="prosody-telemetry-pill">
          <span class="telemetry-label">${t('speaking.tonic_label', undefined, 'MAIN STRESS:')}</span>
          <span class="telemetry-val">${tonic?.isProminent ? t('speaking.tonic_peak', undefined, '● CLEAR FOCUS') : t('speaking.tonic_dist', undefined, '○ EVEN')}</span>
        </div>
        <div class="prosody-telemetry-pill">
          <span class="telemetry-label">${t('speaking.rhythm_label', undefined, 'RHYTHM:')}</span>
          <span class="telemetry-val">${rhythm ? `${rhythm.label}` : '—'}</span>
        </div>
      </div>
    `;
  }

  private bindRoleplayEvents(mount: HTMLElement): void {
    // Scenario selection
    mount.querySelector('.btn-pick-scenario')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      const currentId = this.partnerEngine.getScenario().id;
      openBottomSheet({
        title: t('speaking.scenario_select_label'),
        items: this.scenarios.map(sc => ({
          id: sc.id,
          label: `${sc.cefrLevel} · ${sc.title}`,
          subtitle: sc.learnerGoal,
          active: sc.id === currentId,
          onSelect: () => {
            this.partnerEngine.setScenario(sc.id);
            this.renderRoleplayView();
          },
        })),
      });
    });

    // Coach notes toggle
    mount.querySelector('.btn-coach-toggle')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.partnerEngine.setCoachNotesEnabled(!this.partnerEngine.isCoachNotesEnabled());
      this.renderRoleplayView();
    });

    // Reset scene
    mount.querySelector('.btn-roleplay-reset')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.partnerEngine.reset();
      this.renderRoleplayView();
    });

    // Phrase chips
    mount.querySelectorAll('.phrase-chip').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const phrase = (e.currentTarget as HTMLElement).getAttribute('data-phrase');
        if (phrase) {
          const input = mount.querySelector('.roleplay-text-input') as HTMLInputElement;
          if (input) {
            input.value = phrase;
            input.focus();
          }
          AudioSynthesizer.play('click');
        }
      });
    });

    // Speak partner bubble
    mount.querySelectorAll('.btn-speak-bubble').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const text = (e.currentTarget as HTMLElement).getAttribute('data-text');
        if (text) {
          AudioSynthesizer.speak(text.replace(/\[.*?\]/g, '').trim());
        }
      });
    });

    // Text send
    const input = mount.querySelector('.roleplay-text-input') as HTMLInputElement;
    const sendBtn = mount.querySelector('.btn-send-turn');

    const handleSend = () => {
      const text = input ? input.value.trim() : '';
      if (!text) return;
      this.submitPartnerTurn(text);
    };

    sendBtn?.addEventListener('click', handleSend);
    input?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSend();
      }
    });

    // Mic button
    const micBtn = mount.querySelector('.btn-partner-mic');
    micBtn?.addEventListener('click', () => {
      if (this.isPartnerRecording) {
        this.stopPartnerRecording();
      } else {
        this.startPartnerRecording();
      }
    });

    // Replay / next
    mount.querySelector('.btn-replay-scenario')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.partnerEngine.reset();
      this.renderRoleplayView();
    });

    mount.querySelector('.btn-next-scenario')?.addEventListener('click', () => {
      AudioSynthesizer.play('level-up');
      const curId = this.partnerEngine.getScenario().id;
      const scenarios = this.scenarios;
      const next = scenarios[(scenarios.findIndex(s => s.id === curId) + 1) % scenarios.length];
      this.partnerEngine.setScenario(next.id);
      this.renderRoleplayView();
    });
  }

  private async startPartnerRecording(): Promise<void> {
    if (this.isPartnerRecording) return;
    this.isPartnerRecording = true;
    this.liveTranscriptBuffer = '';
    AudioSynthesizer.play('absorb');

    try {
      await this.acousticEngine.startRecording();
    } catch { }

    if (typeof window !== 'undefined') {
      const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRec) {
        try {
          this.partnerSpeechRecognition = new SpeechRec();
          this.partnerSpeechRecognition.continuous = true;
          this.partnerSpeechRecognition.interimResults = true;
          this.partnerSpeechRecognition.lang = 'en-US';
          this.partnerSpeechRecognition.onresult = (event: any) => {
            let finalStr = '';
            for (let i = 0; i < event.results.length; i++) {
              finalStr += event.results[i][0].transcript + ' ';
            }
            this.liveTranscriptBuffer = finalStr.trim();
            const input = this.container.querySelector('.roleplay-text-input') as HTMLInputElement;
            if (input && this.liveTranscriptBuffer) {
              input.value = this.liveTranscriptBuffer;
            }
          };
          this.partnerSpeechRecognition.start();
        } catch { }
      }
    }

    this.renderRoleplayView();
  }

  private async stopPartnerRecording(discard = false): Promise<void> {
    if (!this.isPartnerRecording) return;
    this.isPartnerRecording = false;

    if (this.partnerSpeechRecognition) {
      try {
        this.partnerSpeechRecognition.stop();
      } catch { }
      this.partnerSpeechRecognition = null;
    }

    let analysis: AcousticAnalysis | null = null;
    try {
      analysis = await this.acousticEngine.stopRecording();
      this.latestPartnerAnalysis = analysis;
    } catch { }
    if (discard) return;

    const textInput = this.container.querySelector('.roleplay-text-input') as HTMLInputElement;
    const spokenText = (this.liveTranscriptBuffer || textInput?.value || '').trim();

    if (spokenText) {
      this.submitPartnerTurn(spokenText, analysis);
    } else {
      AudioSynthesizer.play('tick');
      this.renderRoleplayView();
    }
  }

  private submitPartnerTurn(text: string, analysis?: AcousticAnalysis | null): void {
    let prosodyInfo: any = undefined;
    if (analysis && analysis.intonation && analysis.rhythm) {
      prosodyInfo = {
        contour: analysis.intonation.contour,
        tonicProminent: analysis.tonicProminence?.isProminent ?? false,
        npvi: analysis.rhythm.npvi,
        symbol: analysis.intonation.symbol
      };
    }

    const res = this.partnerEngine.processLearnerTurn(text, prosodyInfo);
    AudioSynthesizer.play('absorb');

    if (res.partnerMessage?.text) {
      setTimeout(() => {
        AudioSynthesizer.speak(res.partnerMessage.text);
      }, 200);
    }

    if (res.isFinished) {
      AudioSynthesizer.play('stage-fanfare');
    }

    this.renderRoleplayView();
  }

  private renderCurrentCard(): void {
    const slot = this.container.querySelector('.dossier-card-slot');
    if (!slot) return;
    slot.innerHTML = '';

    if (this.items.length === 0) return;

    const item = this.items[this.currentIndex];
    const srsState = StorageManager.getCardState(item.id);
    let statusBadge: 'NEW' | 'REVIEW' | 'MASTERED' = 'NEW';
    if (srsState) {
      statusBadge = srsState.repetitions >= 3 ? 'MASTERED' : 'REVIEW';
    }

    // Configure collocation spotter with current prompt targets
    const rawCollocs = item.collocations.split(/[,;]/).map((s) => s.trim()).filter(Boolean);
    this.collocationSpotter.setTargetCollocations(rawCollocs);

    // Front: Prompt, 15s Mental Anchor, 4-3-2 Circular HUD, Radar Strip & Dual-Trace Canvas
    const frontEl = document.createElement('div');
    frontEl.className = 'speaking-front';
    this.updateFrontContent(frontEl, item);

    // Back: 3-Round Compression Matrix, Prosody Targets & Scoring
    const backEl = document.createElement('div');
    backEl.className = 'speaking-back';
    this.updateBackContent(backEl, item);

    const cardHandle = AtomicCard.create({
      id: item.id,
      pillar: 'SPEAK',
      category: '4-3-2',
      indexStr: `${String(this.currentIndex + 1).padStart(2, '0')} / ${this.items.length}`,
      statusBadge,
      hideFrontRating: true,
      front: {
        customContent: frontEl,
        mainText: item.prompt
      },
      back: {
        customContent: backEl,
        mainText: item.collocations
      },
      audioText: item.prompt,
      onRate: (rating) => {
        const nextState = SRSEngine.rateCard(srsState, item.id, rating);
        StorageManager.setCardState(item.id, nextState);
        ProgressionEngine.recordActivity('speaking', 1);
        this.resetPromptState();

        this.currentIndex += 1;
        const finished = this.currentIndex >= this.items.length;
        if (finished) {
          this.items = this.buildSession();
          this.currentIndex = 0;
        }
        this.renderCurrentCard();
        if (finished) this.onBatchComplete?.();
      }
    });

    this.currentCardHandle = cardHandle;
    slot.appendChild(cardHandle.element);

    const counter = this.container.querySelector('.card-counter');
    if (counter) {
      counter.textContent = t('common.prompt_counter', { current: this.currentIndex + 1, total: this.items.length }, `PROMPT ${this.currentIndex + 1} / ${this.items.length}`);
    }
  }

  private updateFrontContent(frontEl: HTMLElement, item: SpeakingItem): void {
    const allocated = this.formatTime(this.rounds[this.currentRoundIdx]);
    const targetStatus = this.collocationSpotter.getStatus();
    const perf = this.roundsPerformance[this.currentRoundIdx];

    frontEl.innerHTML = `
      <div class="card-prompt-label">
        ${t('speaking.drill_round', { round: this.currentRoundIdx + 1, time: allocated })}
      </div>

      <div class="card-main-text" style="font-size: var(--font-body); font-weight: 600; line-height: 1.4; margin-bottom: 8px;">
        "${item.prompt}"
      </div>

      <!-- 15s Mental Anchor -->
      <div style="font-family: var(--font-mono); font-size: var(--font-kicker); color: var(--ink-secondary); margin-bottom: 10px; border: none; border-left: 3px solid var(--accent-gold); padding: 8px 12px; background: var(--bg-surface-sunk); border-radius: 0 var(--radius-btn, 10px) var(--radius-btn, 10px) 0; line-height: 1.45;">
        <strong style="color: var(--accent-gold);">${t('speaking.mental_anchor', undefined, '15S MENTAL ANCHOR:')}</strong> ${item.anchor}
      </div>

      <!-- Collocation Voice Radar Strip -->
      <div style="margin-bottom: 8px;">
        <div style="font-family: var(--font-mono); font-size: var(--font-kicker); color: var(--ink-muted); margin-bottom: 4px;">
          ${t('speaking.target_colloc_radar', undefined, '[TARGET COLLOCATIONS // ACOUSTIC RADAR]')}
        </div>
        <div class="collocation-radar-strip">
          <button type="button" class="ui-filter-pill btn-radar-sheet" style="width: 100%; justify-content: space-between;">
            <span>${t('speaking.target_phrases', undefined, 'Target Phrases')} (${targetStatus.filter(s => s.spotted).length}/${targetStatus.length})</span>
            <span>▾</span>
          </button>
        </div>
      </div>

      <!-- Circular Timer HUD & Waveform Area -->
      <div class="speaking-hud-strip" style="display: flex; align-items: center; justify-content: space-between; border-top: 1px solid var(--border-hairline); padding-top: 8px; gap: 14px; flex-wrap: wrap;">
        <div style="display: flex; flex-direction: row; align-items: center; gap: 12px;">
          <div style="position: relative; width: 64px; height: 64px;">
            <svg viewBox="0 0 36 36" style="width: 100%; height: 100%; transform: rotate(-90deg);" aria-hidden="true">
              <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none" stroke="var(--border-subtle)" stroke-width="2.5" />
              <path class="timer-progress-ring" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none" stroke="var(--accent-gold)" stroke-width="2.5" stroke-dasharray="100, 100" />
            </svg>
            <div class="timer-display-text" role="timer" aria-live="polite" aria-atomic="true" aria-label="${t('speaking.countdown_timer_aria', undefined, 'Speaking take countdown timer')}" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-family: var(--font-mono); font-size: var(--font-body-compact); font-weight: 700;">
              ${this.formatTime(this.secondsRemaining)}
            </div>
          </div>
          <div style="display: flex; gap: 8px; margin-top: 6px;">
            <button type="button" class="ui-primary-cta btn-timer-toggle" aria-label="${t('speaking.timer_toggle_aria', undefined, 'Start or pause timer')}" title="${t('speaking.timer_toggle_aria', undefined, 'Start or pause timer')}" style="min-height: 44px; padding: 8px 16px;">${this.isTimerRunning ? t('speaking.pause_btn', undefined, '⏸ Pause') : t('speaking.start_btn', undefined, '▶ Start')}</button>
            ${this.isTimerRunning ? `<button type="button" class="hud-btn btn-take-complete" aria-label="${t('speaking.stop_take_aria', undefined, 'Stop and finish take')}" title="${t('speaking.stop_take_aria', undefined, 'Stop and finish take')}" style="padding: 8px 14px; min-height: 44px; border-radius: var(--radius-btn, 10px); font-size: var(--font-kicker); display: inline-flex; align-items: center;">${t('speaking.stop_btn', undefined, '⏹ Stop')}</button>` : ''}
          </div>
        </div>

        <!-- Dual-Trace Oscilloscope Canvas -->
        <div class="speaking-oscilloscope-container" style="flex: 1; min-width: 240px; margin-top: 0;">
          <div class="oscilloscope-header">
            <span>${t('speaking.track1_benchmark', undefined, 'TRACK 1: NATIVE BENCHMARK F₀')}</span>
            <span>${this.isTimerRunning ? t('speaking.live_mic_take', undefined, 'LIVE MIC TAKE') : (this.latestAnalysis ? t('speaking.student_pitch_profile', undefined, 'STUDENT PITCH PROFILE') : t('speaking.student_take_idle', undefined, 'STUDENT TAKE IDLE'))}</span>
          </div>
          <canvas class="speaking-waveform-canvas" width="480" height="72" style="max-width: 100%; height: auto; display: block;"></canvas>
        </div>
      </div>

      <!-- Post-Take Review Strip -->
      ${this.hasCompletedTake && perf ? `
        <div class="post-take-strip" style="display: flex; flex-direction: column; gap: 10px;">
          <div class="post-take-metrics" style="display: flex; flex-wrap: wrap; gap: 8px;">
            <span>TAKE ${this.currentRoundIdx + 1}: <strong>${Math.round(perf.actualSeconds)}s</strong> / ${perf.allocatedSeconds}s</span>
            <span>SILENCE: <strong>${Math.round(perf.silenceRatio * 100)}%</strong></span>
            <span>COLLOC: <strong>${perf.spottedCollocations}/${perf.totalCollocations}</strong></span>
          </div>
          <div class="post-take-actions" style="display: flex; flex-wrap: wrap; gap: 8px;">
            <button type="button" class="hud-btn btn-play-exemplar" style="font-size: var(--font-kicker); padding: 8px 14px; min-height: 44px; border-radius: var(--radius-btn, 10px); display: inline-flex; align-items: center;">${t('speaking.play_exemplar', undefined, '▶ Exemplar')}</button>
            <button type="button" class="hud-btn btn-play-take" style="font-size: var(--font-kicker); padding: 8px 14px; min-height: 44px; border-radius: var(--radius-btn, 10px); display: inline-flex; align-items: center;">${t('speaking.play_take', undefined, '▶ Your Take')}</button>
            <button type="button" class="hud-btn btn-stop-audio" style="font-size: var(--font-kicker); padding: 8px 14px; min-height: 44px; border-radius: var(--radius-btn, 10px); display: inline-flex; align-items: center;">${t('speaking.stop_btn', undefined, '⏹ Stop')}</button>
            ${this.currentRoundIdx < 2 ? `
              <button type="button" class="hud-btn btn-advance-round" style="font-size: var(--font-kicker); padding: 8px 14px; min-height: 44px; border-radius: var(--radius-btn, 10px); display: inline-flex; align-items: center; background: var(--accent-gold); color: var(--bg-canvas); font-weight: 700; border: none;">
                ${t('speaking.advance_round', { round: this.currentRoundIdx + 2, time: this.formatTime(this.rounds[this.currentRoundIdx + 1]) })} ${icon('arrowRight')}
              </button>
            ` : `
              <button type="button" class="hud-btn btn-view-matrix" style="font-size: var(--font-kicker); padding: 8px 14px; min-height: 44px; border-radius: var(--radius-btn, 10px); display: inline-flex; align-items: center; background: var(--accent-gold); color: var(--bg-canvas); font-weight: 700; border: none;">
                ${t('speaking.view_matrix', undefined, 'View 3-Round Compression Matrix')} ${icon('arrowRight')}
              </button>
            `}
          </div>
        </div>
      ` : ''}
    `;

    this.bindFrontEvents(frontEl, item);
  }

  private bindFrontEvents(frontEl: HTMLElement, item: SpeakingItem): void {
    // 1. Target Phrases Sheet
    frontEl.querySelector('.btn-radar-sheet')?.addEventListener('click', (e) => {
      e.stopPropagation();
      AudioSynthesizer.play('click');
      const statusList = this.collocationSpotter.getStatus();
      openBottomSheet({
        title: t('speaking.target_phrases', undefined, 'Target Phrases'),
        items: statusList.map((st: { phrase: string; spotted: boolean }) => ({
          id: st.phrase,
          label: `${st.spotted ? '✓' : '○'} ${st.phrase.toUpperCase()}`,
          active: st.spotted,
          onSelect: () => {
            this.collocationSpotter.manualToggle(st.phrase);
            AudioSynthesizer.play('absorb');
            const btn = frontEl.querySelector('.btn-radar-sheet span');
            const updated = this.collocationSpotter.getStatus();
            if (btn) btn.textContent = `${t('speaking.target_phrases', undefined, 'Target Phrases')} (${updated.filter((x: { spotted: boolean }) => x.spotted).length}/${updated.length})`;
          },
        })),
      });
    });

    // 2. Timer Toggle / Hold-to-Speak Morphing CTA
    const timerBtn = frontEl.querySelector('.btn-timer-toggle') as HTMLElement | null;
    if (timerBtn) {
      timerBtn.addEventListener('click', (e) => e.stopPropagation());
      attachHoldButton(timerBtn, {
        onHoldStart: () => {
          if (!this.isTimerRunning) this.toggleTimer(frontEl, item);
        },
        onHoldEnd: () => {
          if (this.isTimerRunning) this.completeCurrentTake(frontEl, item);
        },
        onTap: () => {
          AudioSynthesizer.play('click');
          this.toggleTimer(frontEl, item);
        },
      });
    }

    // 3. Complete Take Button
    frontEl.querySelector('.btn-take-complete')?.addEventListener('click', (e) => {
      e.stopPropagation();
      AudioSynthesizer.play('click');
      this.completeCurrentTake(frontEl, item);
    });

    // 4. A/B Audio Replay Controls
    frontEl.querySelector('.btn-play-exemplar')?.addEventListener('click', (e) => {
      e.stopPropagation();
      AudioSynthesizer.play('click');
      this.acousticEngine.playExemplar(item.prompt, () => {
        AudioSynthesizer.play('click');
      });
    });

    frontEl.querySelector('.btn-play-take')?.addEventListener('click', (e) => {
      e.stopPropagation();
      AudioSynthesizer.play('click');
      this.acousticEngine.playTake(() => {
        AudioSynthesizer.play('click');
      });
    });

    frontEl.querySelector('.btn-stop-audio')?.addEventListener('click', (e) => {
      e.stopPropagation();
      AudioSynthesizer.play('click');
      this.stopPlayback();
    });

    // 5. Advance Round or Flip to Back Face
    frontEl.querySelector('.btn-advance-round')?.addEventListener('click', (e) => {
      e.stopPropagation();
      AudioSynthesizer.play('click');
      this.advanceToNextRound(frontEl, item);
    });

    frontEl.querySelector('.btn-view-matrix')?.addEventListener('click', (e) => {
      e.stopPropagation();
      AudioSynthesizer.play('click');
      if (this.currentCardHandle) {
        this.currentCardHandle.flip();
      }
    });

    // 6. Mount Canvas Dual-Trace
    const canvas = frontEl.querySelector('.speaking-waveform-canvas') as HTMLCanvasElement;
    if (canvas) {
      this.initDualTraceCanvas(canvas);
    }
  }

  private updateBackContent(backEl: HTMLElement, item: SpeakingItem): void {
    backEl.innerHTML = `
      <div class="card-prompt-label">${t('speaking.fluency_matrix_title', undefined, '4-3-2 FLUENCY SPEAKING DRILL')}</div>

      <!-- 3-Round Compression Comparison Table -->
      <div class="compression-table-wrapper">
        <table class="compression-table">
          <thead>
            <tr>
              <th>${t('speaking.th_round', undefined, 'ROUND')}</th>
              <th>${t('speaking.th_allotted', undefined, 'ALLOTTED')}</th>
              <th>${t('speaking.th_time_spoken', undefined, 'TIME SPOKEN')}</th>
              <th>${t('speaking.th_silence', undefined, 'SILENCE %')}</th>
              <th>${t('speaking.th_collocations', undefined, 'COLLOCATIONS ACTIVATED')}</th>
            </tr>
          </thead>
          <tbody>
            ${[0, 1, 2].map((rIdx) => {
      const perf = this.roundsPerformance[rIdx];
      const allocated = this.formatTime(this.rounds[rIdx]);
      const isRound3 = rIdx === 2;
      if (perf) {
        const silencePct = Math.round(perf.silenceRatio * 100);
        const tag = isRound3 ? ` <span style="font-size: var(--font-kicker); opacity: 0.8;">${t('speaking.peak_fluency_tag', undefined, '(Fastest)')}</span>` : '';
        return `
                  <tr class="${isRound3 ? 'highlight-fluency' : ''}">
                    <td><strong>${t('speaking.round_min_label', { round: rIdx + 1, time: allocated })}</strong></td>
                    <td>${allocated}</td>
                    <td>${this.formatTime(Math.round(perf.actualSeconds))}</td>
                    <td>${silencePct}%</td>
                    <td>${perf.spottedCollocations} / ${perf.totalCollocations}${tag}</td>
                  </tr>
                `;
      } else {
        return `
                  <tr>
                    <td>${t('speaking.round_min_label', { round: rIdx + 1, time: allocated })}</td>
                    <td>${allocated}</td>
                    <td style="color: var(--ink-muted);">--:--</td>
                    <td style="color: var(--ink-muted);">--%</td>
                    <td style="color: var(--ink-muted);">--</td>
                  </tr>
                `;
      }
    }).join('')}
          </tbody>
        </table>
      </div>

      <!-- Target Collocations Reference -->
      <div style="margin-top: 12px; font-family: var(--font-sans); font-size: var(--font-body-compact);">
        <strong>${t('speaking.target_collocs_label', undefined, 'Target Collocations:')}</strong>
        <div style="font-family: var(--font-mono); font-size: var(--font-body-compact); background: var(--bg-surface-sunk); border: 1px solid var(--border-subtle); color: var(--ink-primary); border-radius: 4px; padding: 6px 10px; margin-top: 4px;">
          ${item.collocations}
        </div>
      </div>

      ${item.modelAnswer ? `
        <div class="speaking-model-answer">
          <div class="speaking-model-head">
            <strong>${t('speaking.model_answer')}</strong>
            <button type="button" class="hud-btn btn-model-listen">${t('speaking.model_listen')}</button>
          </div>
          <p>${item.modelAnswer}</p>
        </div>
      ` : ''}

      <!-- Phonetics & Prosody Guidance -->
      <div style="font-family: var(--font-sans); font-size: var(--font-body-compact); border-top: 1px solid var(--border-hairline); padding-top: 8px; margin-top: 8px;">
        <strong>${t('speaking.phonetics_check_label', undefined, 'Pronunciation & Rhythm Notes:')}</strong>
        <p style="font-family: var(--font-mono); font-size: var(--font-body-compact); color: var(--ink-secondary); margin-top: 4px;">
          ${item.phonetic}
        </p>
      </div>
    `;
    backEl.querySelector('.btn-model-listen')?.addEventListener('click', e => {
      e.stopPropagation();
      AudioSynthesizer.speak(item.modelAnswer as string, StorageManager.getSkillLevel('speaking').startsWith('A') ? 0.85 : 1.0);
    });
  }

  private toggleTimer(frontEl: HTMLElement, item: SpeakingItem): void {
    if (this.isTimerRunning) {
      // Pause
      clearInterval(this.timerInterval);
      this.isTimerRunning = false;
      this.collocationSpotter.stopListening();
      this.acousticEngine.pauseRecording();
      this.updateFrontContent(frontEl, item);
    } else {
      // Start recording & timer
      this.isTimerRunning = true;
      this.hasCompletedTake = false;

      if (!this.acousticEngine.resumeRecording()) this.acousticEngine.startRecording().catch(() => { });
      this.collocationSpotter.startListening(() => {
        AudioSynthesizer.play('absorb');
        this.updateRadarChipDisplays(frontEl);
      });

      this.timerInterval = setInterval(() => {
        if (this.secondsRemaining > 0) {
          this.secondsRemaining -= 1;
          this.updateTimerDisplay(frontEl);
        } else {
          // Timer reached 0: complete current take
          this.completeCurrentTake(frontEl, item);
        }
      }, 1000);

      this.updateFrontContent(frontEl, item);
    }
  }

  private async completeCurrentTake(frontEl: HTMLElement, item: SpeakingItem): Promise<void> {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    this.isTimerRunning = false;
    if (this.waveformRaf) {
      cancelAnimationFrame(this.waveformRaf);
      this.waveformRaf = null;
    }
    this.collocationSpotter.stopListening();
    AudioSynthesizer.play('alarm');

    const analysis = await this.acousticEngine.stopRecording();
    // The learner may have rated the card or left while the recording was closing
    if (!frontEl.isConnected || this.items[this.currentIndex] !== item) return;
    this.latestAnalysis = analysis;
    this.hasCompletedTake = true;

    const allocatedSec = this.rounds[this.currentRoundIdx];
    const actualSec = Math.max(1, allocatedSec - this.secondsRemaining);
    const spottedList = this.collocationSpotter.getStatus();
    const spottedCount = spottedList.filter((s) => s.spotted).length;

    const performance: RoundPerformance = {
      roundIdx: this.currentRoundIdx,
      allocatedSeconds: allocatedSec,
      actualSeconds: actualSec,
      silenceRatio: analysis.silenceRatio,
      spottedCollocations: spottedCount,
      totalCollocations: spottedList.length,
      analysis
    };

    this.roundsPerformance[this.currentRoundIdx] = performance;

    // Advance Constellation Skill Tree node for speaking
    SkillTreeEngine.advanceBranchMastery('speaking', this.activeLevel, 5);

    // Refresh front and back views with new take data
    this.updateFrontContent(frontEl, item);
    const backEl = this.container.querySelector('.speaking-back') as HTMLElement;
    if (backEl) {
      this.updateBackContent(backEl, item);
    }
  }

  private advanceToNextRound(frontEl: HTMLElement, item: SpeakingItem): void {
    if (this.currentRoundIdx < this.rounds.length - 1) {
      this.stopPlayback();
      this.currentRoundIdx += 1;
      this.secondsRemaining = this.rounds[this.currentRoundIdx];
      this.hasCompletedTake = false;
      this.collocationSpotter.reset();
      this.updateFrontContent(frontEl, item);

      const backEl = this.container.querySelector('.speaking-back') as HTMLElement;
      if (backEl) {
        this.updateBackContent(backEl, item);
      }
    }
  }

  private updateRadarChipDisplays(frontEl: HTMLElement): void {
    const status = this.collocationSpotter.getStatus();
    const chips = frontEl.querySelectorAll('.radar-chip');
    chips.forEach((chip) => {
      const phrase = chip.getAttribute('data-phrase');
      const found = status.find((s) => s.phrase.toLowerCase() === phrase?.toLowerCase());
      if (found && found.spotted) {
        chip.classList.add('spotted');
        const iconSpan = chip.querySelector('span:first-child');
        if (iconSpan) iconSpan.textContent = '[✓]';
      }
    });
  }

  private updateTimerDisplay(frontEl: HTMLElement): void {
    const textEl = frontEl.querySelector('.timer-display-text');
    if (textEl) {
      textEl.textContent = this.formatTime(this.secondsRemaining);
    }
    const ring = frontEl.querySelector('.timer-progress-ring') as SVGPathElement;
    if (ring) {
      const total = this.rounds[this.currentRoundIdx];
      const pct = Math.max(0, (this.secondsRemaining / total) * 100);
      ring.setAttribute('stroke-dasharray', `${pct}, 100`);
    }
  }

  private formatTime(totalSeconds: number): string {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  private setupMotionObserver(): void {
    if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') return;
    if (this.motionObserver) return;
    this.motionObserver = new MutationObserver(() => {
      this.handleMotionChange();
    });
    this.motionObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-motion']
    });

    if (typeof window !== 'undefined' && window.matchMedia) {
      window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', () => {
        this.handleMotionChange();
      });
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          if (this.waveformRaf !== null) {
            cancelAnimationFrame(this.waveformRaf);
            this.waveformRaf = null;
          }
        } else if (this.isTimerRunning && !this.isReducedMotion() && this.activeCanvas && this.activeCanvas.isConnected) {
          this.initDualTraceCanvas(this.activeCanvas);
        }
      });
    }
  }

  private handleMotionChange(): void {
    if (this.isReducedMotion()) {
      if (this.waveformRaf !== null) {
        cancelAnimationFrame(this.waveformRaf);
        this.waveformRaf = null;
      }
      if (this.activeCanvas && this.activeCanvas.isConnected) {
        this.drawWaveformFrame(this.activeCanvas);
      }
    } else {
      if (this.waveformRaf === null && this.activeCanvas && this.activeCanvas.isConnected) {
        this.initDualTraceCanvas(this.activeCanvas);
      }
    }
  }

  private drawWaveformFrame(canvas: HTMLCanvasElement): void {
    const ctx = canvas.getContext('2d')!;
    const w = canvas.width;
    const h = canvas.height;
    const halfH = h / 2;

    ctx.clearRect(0, 0, w, h);

    const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)';
    const track1Color = isDark ? '#a5b4fc' : '#5b5bd6';
    const track2Color = isDark ? '#34d399' : '#059669';

    // Center divider & measurement grid
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, halfH);
    ctx.lineTo(w, halfH);
    for (let x = 0; x < w; x += 48) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    ctx.stroke();

    // TRACK 1: Native Benchmark Intonation (Top Half: 0 to halfH)
    ctx.save();
    ctx.strokeStyle = track1Color;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    const track1Mid = halfH * 0.55;
    for (let x = 0; x < w; x += 3) {
      const t = x / w;
      const peak = Math.exp(-Math.pow((t - 0.38) / 0.18, 2)) * 14;
      const declination = (1 - t * 0.4) * 4;
      const microMod = Math.sin(t * Math.PI * 8) * 2;
      const y = track1Mid - (peak + declination + microMod);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    // TRACK 2: Student Take (Bottom Half: halfH to h)
    ctx.save();
    ctx.strokeStyle = track2Color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const track2Mid = halfH + halfH * 0.5;

    if (this.isTimerRunning && this.acousticEngine.isRecording) {
      // Realtime live microphone oscilloscope
      const buffer = new Float32Array(256);
      this.acousticEngine.getRealtimeAudioData(buffer);
      const sliceWidth = w / buffer.length;
      let x = 0;
      for (let i = 0; i < buffer.length; i++) {
        const v = buffer[i];
        const y = track2Mid + v * (halfH * 0.45);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        x += sliceWidth;
      }
      ctx.stroke();
    } else if (this.latestAnalysis && this.latestAnalysis.pitchSamples.length > 0) {
      // Post-take recorded pitch contour
      const pitches = this.latestAnalysis.pitchSamples;
      const step = w / Math.max(1, pitches.length - 1);
      let started = false;

      for (let i = 0; i < pitches.length; i++) {
        const p = pitches[i];
        const x = i * step;
        if (p > 0) {
          const norm = Math.max(0, Math.min(1, (p - 80) / 320));
          const y = (h - 6) - norm * (halfH * 0.82);
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        } else {
          started = false;
        }
      }
      ctx.stroke();
    } else {
      // Idle baseline
      ctx.moveTo(0, track2Mid);
      ctx.lineTo(w, track2Mid);
      ctx.stroke();
    }
    ctx.restore();
  }

  private initDualTraceCanvas(canvas: HTMLCanvasElement): void {
    this.activeCanvas = canvas;
    if (this.waveformRaf) {
      cancelAnimationFrame(this.waveformRaf);
      this.waveformRaf = null;
    }

    if (this.isReducedMotion()) {
      // Zero-cycle suspension: draw single static frame and do not schedule requestAnimationFrame
      this.drawWaveformFrame(canvas);
      return;
    }

    if (!this.isTimerRunning) {
      // Zero-CPU idle suspension: draw single static frame and do not schedule requestAnimationFrame
      this.drawWaveformFrame(canvas);
      return;
    }

    const draw = () => {
      this.drawWaveformFrame(canvas);

      if (this.isReducedMotion() || !this.isTimerRunning) {
        this.waveformRaf = null;
        return;
      }

      if (typeof document !== 'undefined' && document.hidden) {
        this.waveformRaf = null;
        return;
      }

      if (!canvas.isConnected) {
        this.waveformRaf = null;
        return;
      }

      this.waveformRaf = requestAnimationFrame(draw);
    };

    draw();
  }

  public isReducedMotion(): boolean {
    if (typeof document === 'undefined') return false;
    return (
      document.documentElement.getAttribute('data-motion') === 'reduce' ||
      document.documentElement.dataset.motion === 'reduce' ||
      (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true)
    );
  }

  private stopPlayback(): void {
    this.acousticEngine.stopTake();
    this.acousticEngine.stopExemplar();
  }

  private resetPromptState(): void {
    this.stopPlayback();
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    this.isTimerRunning = false;
    this.currentRoundIdx = 0;
    this.secondsRemaining = this.rounds[0];
    this.roundsPerformance = [null, null, null];
    this.latestAnalysis = null;
    this.hasCompletedTake = false;
    this.collocationSpotter.reset();
    if (this.formantPollInterval) {
      clearInterval(this.formantPollInterval);
      this.formantPollInterval = null;
    }
    this.isFormantTracking = false;
    AudioSynthesizer.stopSpeech();
  }

  // ===========================================================================
  // FORMANT VOWEL LAB & MINIMAL PAIRS DRILL ENGINE
  // ===========================================================================

  private renderFormantView(): void {
    const mount = this.container.querySelector('.formant-workspace') as HTMLElement;
    if (!mount) return;

    const quadPoints = [
      `${svgX(2250)},${svgY(280)}`, // /iː/
      `${svgX(940)},${svgY(310)}`,  // /uː/
      `${svgX(1080)},${svgY(720)}`, // /ɑː/
      `${svgX(1660)},${svgY(750)}`  // /æ/
    ].join(' ');

    mount.innerHTML = `
      <div class="formant-quadrilateral-card">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 8px;">
          <div>
            <h3 style="margin: 0; font-size: var(--font-body); font-weight: 700; color: var(--ink-primary);">${t('speaking.formant_lab_title', undefined, 'IPA Vowel Lab')}</h3>
            <span style="font-family: var(--font-mono); font-size: var(--font-kicker); color: var(--ink-muted);">${t('speaking.formant_lab_subtitle', undefined, '2D VOWEL CHART · REAL-TIME VOICE TRACKING')}</span>
          </div>
          <div style="display: flex; gap: 8px;">
            <button class="hud-btn btn-play-vowel-synth" style="font-size: var(--font-kicker); padding: 4px 10px;">
              ${icon('volume', 12)} ${t('speaking.hear_vowel_sample', undefined, 'Hear Sample Sound')}
            </button>
            <button class="hud-btn btn-toggle-formant-mic ${this.isFormantTracking ? 'recording-active' : ''}" style="font-size: var(--font-kicker); padding: 4px 12px;">
              ${this.isFormantTracking ? `${icon('stop', 12)} ${t('speaking.mic_track_stop', undefined, 'Stop')}` : `${icon('mic', 12)} ${t('speaking.mic_track_start', undefined, 'Use my voice')}`}
            </button>
          </div>
        </div>

        <div class="vowel-pills-bar">
          <span style="font-family: var(--font-mono); font-size: var(--font-kicker); color: var(--ink-muted); align-self: center; margin-right: 4px;">${t('speaking.target_vowel', undefined, 'TARGET VOWEL:')}</span>
          ${VOWEL_BENCHMARKS.map(b => `
            <button class="hud-btn vowel-pill ${b.phoneme === this.activeVowel.phoneme ? 'active-pill' : ''}" data-phoneme="${b.phoneme}">
              <strong>${b.phoneme}</strong> (${b.example})
            </button>
          `).join('')}
        </div>

        <div class="formant-grid">
          <div class="vowel-svg-wrapper" style="position: relative;">
            <svg class="vowel-quadrilateral-svg" viewBox="0 -44 540 389">
              <line x1="60" y1="40" x2="480" y2="40" stroke="var(--border-subtle)" stroke-width="1" />
              <line x1="60" y1="40" x2="60" y2="300" stroke="var(--border-subtle)" stroke-width="1" />
              <text x="60" y="4" class="vowel-axis">← ${t('speaking.chart_front', undefined, 'Tongue forward')}</text>
              <text x="480" y="4" class="vowel-axis" text-anchor="end">${t('speaking.chart_back', undefined, 'Tongue back')} →</text>
              <text x="60" y="-20" class="vowel-axis">${t('speaking.chart_close', undefined, 'Mouth closed')}</text>
              <text x="60" y="336" class="vowel-axis">${t('speaking.chart_open', undefined, 'Mouth open')}</text>

              <polygon points="${quadPoints}" class="vowel-quad-polygon" />

              ${VOWEL_BENCHMARKS.map(b => {
      const cx = svgX(b.f2);
      const cy = svgY(b.f1);
      const isTarget = b.phoneme === this.activeVowel.phoneme;
      return `
                  <g class="vowel-node ${isTarget ? 'active-target-vowel' : ''}" data-phoneme="${b.phoneme}">
                    <circle cx="${cx}" cy="${cy}" r="${isTarget ? 30 : 26}" class="vowel-circle" />
                    <text x="${cx}" y="${cy + 8}" text-anchor="middle" class="vowel-ipa">${b.phoneme.replace(/\//g, '')}</text>
                  </g>
                `;
    }).join('')}

              <g class="live-formant-slot">${this.liveCursorHtml()}</g>
            </svg>
          </div>

          <div class="formant-telemetry-console" style="display: flex; flex-direction: column; gap: 10px;">
            <div class="telemetry-box" style="padding: 12px; background: var(--bg-surface-sunk); border: 1px solid var(--border-subtle); border-radius: 6px;">
              <span class="telemetry-label" style="display: block; font-size: var(--font-kicker); color: var(--ink-muted); margin-bottom: 4px;">${t('speaking.target_vowel_spec', undefined, 'TARGET VOWEL')}</span>
              <div style="font-size: var(--font-body); font-weight: 700; color: var(--accent-gold); margin-bottom: 4px;">
                ${this.activeVowel.phoneme} — "${this.activeVowel.example}"
              </div>
              <div style="font-family: var(--font-mono); font-size: var(--font-kicker); color: var(--ink-secondary);">
                ${t('speaking.target_formant_hz', { f1: this.activeVowel.f1, f2: this.activeVowel.f2 }, `Target F1: <strong>${this.activeVowel.f1} Hz</strong> | Target F2: <strong>${this.activeVowel.f2} Hz</strong>`)}
              </div>
              ${(() => {
        const bio = ArticulatoryBiomechanics.getProfile(this.activeVowel.phoneme);
        if (!bio) return '';
        return `
                  <div style="font-size: var(--font-kicker); color: var(--ink-secondary); margin-top: 6px; line-height: 1.45;">
                    <div><strong>${t('speaking.jaw_aperture', undefined, 'Jaw Opening:')}</strong> ~${bio.jawApertureMm}mm · ${bio.jawInstruction}</div>
                    <div><strong>${t('speaking.tongue_placement', undefined, 'Tongue Position:')}</strong> ${bio.tonguePosition}</div>
                    <div><strong>${t('speaking.lip_posture', undefined, 'Lip Shape:')}</strong> ${bio.lipInstruction}</div>
                  </div>
                `;
      })()}
              <div style="font-size: var(--font-kicker); color: var(--ink-primary); margin-top: 6px;">
                ${icon('alertTriangle', 12)} <em>${this.vowelTip()}</em>
              </div>
            </div>

            <div class="telemetry-box" style="padding: 12px; background: var(--bg-surface-sunk); border: 1px solid var(--border-subtle); border-radius: 6px;">
              <span class="telemetry-label" style="display: block; font-size: var(--font-kicker); color: var(--ink-muted); margin-bottom: 4px;">${t('speaking.live_biofeedback', undefined, 'LIVE VOICE FEEDBACK')}</span>
              <div class="live-voice-slot">${this.liveVoiceHtml()}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="minimal-pairs-card">
        <h4 style="margin: 0 0 4px; font-size: var(--font-body); font-weight: 700; color: var(--ink-primary);">${t('speaking.pairs_title', undefined, 'Two words that sound alike')}</h4>
        <p style="margin: 0 0 10px; font-size: var(--font-body-compact); line-height: 1.45; color: var(--ink-secondary);">${t('speaking.pairs_intro', undefined, 'Record both words, then compare them.')}</p>

        <div class="minimal-pairs-pills-bar">
          ${MINIMAL_PAIRS_CURRICULUM.map(p => `
            <button type="button" class="hud-btn minimal-pair-pill ${p.id === this.activeMinimalPair.id ? 'active-pill' : ''}" data-pair-id="${p.id}">${p.wordA} / ${p.wordB}</button>
          `).join('')}
        </div>

        <div class="minimal-pairs-grid">${this.pairWordHtml('A')}${this.pairWordHtml('B')}</div>
        ${this.pairVerdictHtml()}
        ${(() => {
        const diff = ArticulatoryBiomechanics.getPairDifference(this.activeMinimalPair.vowelA, this.activeMinimalPair.vowelB);
        if (!diff) return '';
        return `
            <div style="font-size: var(--font-body-compact); padding: 8px 12px; background: var(--bg-surface-sunk); border-radius: 6px; margin-top: 10px; color: var(--ink-secondary); line-height: 1.5;">
              <strong style="color: var(--ink-primary);">${t('speaking.pair_diff_title', undefined, 'Mouth & Tongue Difference:')}</strong>
              <div><strong>${t('speaking.jaw_delta', undefined, 'Jaw:')}</strong> ${diff.jawDelta}</div>
              <div><strong>${t('speaking.tongue_delta', undefined, 'Tongue:')}</strong> ${diff.tongueDelta}</div>
              <div><strong>${t('speaking.tactile_check', undefined, 'Feel It Yourself:')}</strong> ${diff.tactileCheckMethod}</div>
            </div>
          `;
      })()}
      </div>
    `;

    this.bindFormantEvents(mount);
  }

  private vowelTip(): string {
    const key = this.activeVowel.phoneme.replace(/[/ː]/g, '') + (this.activeVowel.phoneme.includes('ː') ? '_long' : '');
    return t(`speaking.vowel_tip_${VOWEL_KEYS[key]}`, undefined, this.activeVowel.l1Contrast || '');
  }

  private liveCursorHtml(): string {
    const live = this.currentFormant;
    if (!live?.f1 || !live.f2) return '';
    const x = svgX(live.f2);
    const y = svgY(live.f1);
    return `
                <line x1="${x}" y1="${y}" x2="${svgX(this.activeVowel.f2)}" y2="${svgY(this.activeVowel.f1)}" stroke="var(--accent-gold)" stroke-width="1.5" stroke-dasharray="4,4" />
                <circle cx="${x}" cy="${y}" r="9" class="formant-cursor" />`;
  }

  private liveVoiceHtml(): string {
    const hasLiveFormant = !!this.currentFormant && this.currentFormant.f1 > 0 && this.currentFormant.f2 > 0;
    return `
              <div style="font-family: var(--font-mono); font-size: var(--font-body-compact); color: var(--ink-primary); margin-bottom: 4px;">
                ${t('speaking.live_formant_hz', { f1: hasLiveFormant ? this.currentFormant!.f1 + ' Hz' : '---', f2: hasLiveFormant ? this.currentFormant!.f2 + ' Hz' : '---' }, `F1 (Height): <strong>${hasLiveFormant ? this.currentFormant!.f1 + ' Hz' : '---'}</strong> | F2 (Backness): <strong>${hasLiveFormant ? this.currentFormant!.f2 + ' Hz' : '---'}</strong>`)}
              </div>
              <div style="font-size: var(--font-body-compact); line-height: 1.4; color: ${'var(--ink-secondary)'};">
                ${this.micProblem ? t('speaking.mic_needed', undefined, 'The microphone is off. Allow it in your phone settings to use this.') : hasLiveFormant ? '' : this.isFormantTracking ? t('speaking.tracking_voice', undefined, 'Listening to your voice...') : t('speaking.hold_vowel_prompt', undefined, 'Speak or hold the vowel sound to see where it lands on the chart.')}
              </div>
              ${(() => {
        if (!hasLiveFormant) return '';
        const diag = ArticulatoryBiomechanics.diagnoseFormants(this.activeVowel.phoneme, this.currentFormant!.f1, this.currentFormant!.f2);
        if (!diag) return '';
        if (diag.isWithinAcousticTarget) return `<div style="color: var(--good, #34d399); font-weight: 700; margin-top: 6px;">${icon('check', 13)} ${t('speaking.vowel_match', { ipa: this.activeVowel.phoneme }, `That sounds like ${this.activeVowel.phoneme}.`)}</div>`;
        return `
                  <div style="font-size: var(--font-kicker); background: rgba(56, 189, 248, 0.08); border-left: 2px solid var(--accent-cyan); padding: 6px 10px; border-radius: 4px; margin-top: 8px; line-height: 1.45; color: var(--ink-primary);">
                    <div style="color: var(--accent-cyan); font-weight: 700; margin-bottom: 2px;">${t('speaking.mouth_adjustments', undefined, 'How to Adjust Your Mouth:')}</div>
                    <div>• <strong>${t('speaking.jaw_short', undefined, 'Jaw:')}</strong> ${diag.jawAdjustment}</div>
                    <div>• <strong>${t('speaking.tongue_short', undefined, 'Tongue:')}</strong> ${diag.tongueAdjustment}</div>
                    <div>• <strong>${t('speaking.lips_short', undefined, 'Lips:')}</strong> ${diag.lipAdjustment}</div>
                  </div>
                `;
      })()}
    `;
  }

  /** Only the moving parts change while listening, so buttons stay tappable and the page does not jump. */
  private updateLiveVoice(): void {
    const cursor = this.container.querySelector('.live-formant-slot');
    const voice = this.container.querySelector('.live-voice-slot');
    if (cursor) cursor.innerHTML = this.liveCursorHtml();
    if (voice) voice.innerHTML = this.liveVoiceHtml();
  }

  private pairWordHtml(key: PairKey): string {
    const pair = this.activeMinimalPair;
    const word = key === 'A' ? pair.wordA : pair.wordB;
    const take = this.pairTakes[key];
    const recording = this.pairRecordingKey === key;
    let note = t('speaking.pair_not_recorded', undefined, 'Not recorded yet');
    if (recording) note = t('speaking.pair_say_now', { word }, `Say "${word}", then tap Stop.`);
    else if (take.measured) note = t('speaking.pair_vowel_length', { ms: take.measured.durationMs }, `Vowel length: ${take.measured.durationMs} ms`);
    else if (take.measured === null) note = t('speaking.pair_not_heard', undefined, "I couldn't hear the word clearly. Move closer and try again.");
    return `
          <div class="pair-word-card">
            <div class="pair-word-header">
              <span class="pair-word-text">${word}</span>
              <span class="pair-word-ipa">${key === 'A' ? pair.ipaA : pair.ipaB}</span>
            </div>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <button type="button" class="hud-btn btn-pair-model" data-key="${key}">${icon('volume', 13)} ${t('speaking.pair_model', undefined, 'Model')}</button>
              <button type="button" class="hud-btn btn-pair-record ${recording ? 'recording-active' : ''}" data-key="${key}">${recording ? `${icon('stop', 13)} ${t('speaking.mic_track_stop', undefined, 'Stop')}` : `${icon('mic', 13)} ${t('speaking.pair_record', undefined, 'Record')}`}</button>
              ${take.url && !recording ? `<button type="button" class="hud-btn btn-pair-play" data-key="${key}">${icon('play', 13)} ${t('speaking.pair_my_voice', undefined, 'My voice')}</button>` : ''}
            </div>
            <div style="font-size: var(--font-body-compact); line-height: 1.45; color: var(--ink-secondary);" aria-live="polite">${note}</div>
          </div>`;
  }

  /** The verdict comes only from the learner's own two recordings. */
  private pairVerdictHtml(): string {
    const box = (good: boolean | null, text: string) => `
        <p class="pair-verdict" role="status" style="margin: 10px 0 0; padding: 10px 12px; border-radius: 6px; background: var(--bg-surface-sunk); font-size: var(--font-body-compact); line-height: 1.5; color: ${good ? 'var(--good, #34d399)' : 'var(--ink-primary)'};">${good === null ? '' : `${icon(good ? 'check' : 'alertTriangle', 13)} `}${text}</p>`;
    if (this.micProblem) return box(false, t('speaking.mic_needed', undefined, 'The microphone is off. Allow it in your phone settings to use this.'));
    const pair = this.activeMinimalPair;
    if (pair.category === 'coda-retention') {
      return this.pairTakes.A.url && this.pairTakes.B.url
        ? box(null, t('speaking.pair_listen_end', { word: pair.wordA }, `Play both recordings. Can you hear the last sound of "${pair.wordA}"?`))
        : '';
    }
    const a = this.pairTakes.A.measured;
    const b = this.pairTakes.B.measured;
    if (!a || !b) return '';
    const sameVowel = pair.vowelA === pair.vowelB;
    const target = pair.targetDurationRatio || 1.35;
    const result = AudioSynthesizer.evaluateMinimalPairAcoustics({
      pairId: pair.id,
      durationA: a.durationMs,
      durationB: b.durationMs,
      formantsA: sameVowel ? undefined : a,
      formantsB: sameVowel ? undefined : b,
      expectedRatio: target
    });
    const params = { a: pair.wordA, b: pair.wordB, ratio: result.durationRatio, target };
    if (result.passed) return box(true, t('speaking.pair_good', params, `Clear difference. "${pair.wordA}" is ${result.durationRatio} times as long as "${pair.wordB}".`));
    if (!result.durationPassed) return box(false, t('speaking.pair_longer', params, `Hold the vowel in "${pair.wordA}" longer: it is ${result.durationRatio} times as long as "${pair.wordB}", aim for ${target}.`));
    return box(false, t('speaking.pair_same_vowel', params, `The two vowels sound almost the same. Change your mouth shape between "${pair.wordA}" and "${pair.wordB}".`));
  }

  private bindFormantEvents(mount: HTMLElement): void {
    mount.querySelectorAll('.vowel-pill, .vowel-node').forEach(el => {
      el.addEventListener('click', (e) => {
        const ph = (e.currentTarget as HTMLElement).getAttribute('data-phoneme');
        if (ph) {
          const match = VOWEL_BENCHMARKS.find(b => b.phoneme === ph);
          if (match) {
            AudioSynthesizer.play('click');
            this.activeVowel = match;
            this.renderFormantView();
          }
        }
      });
    });

    mount.querySelector('.btn-play-vowel-synth')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      AudioSynthesizer.playFormantReference(this.activeVowel.f1, this.activeVowel.f2, 0.6);
    });

    mount.querySelector('.btn-toggle-formant-mic')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.toggleFormantTracking();
    });

    mount.querySelectorAll('.minimal-pair-pill').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = (e.currentTarget as HTMLElement).getAttribute('data-pair-id');
        if (id) {
          const match = MINIMAL_PAIRS_CURRICULUM.find(p => p.id === id);
          if (match) {
            AudioSynthesizer.play('click');
            this.activeMinimalPair = match;
            this.resetPairTakes();
            this.renderFormantView();
          }
        }
      });
    });

    const onPairButton = (selector: string, action: (key: PairKey) => void) => {
      mount.querySelectorAll<HTMLElement>(selector).forEach(btn => btn.addEventListener('click', () => action(btn.dataset.key as PairKey)));
    };
    onPairButton('.btn-pair-model', key => AudioSynthesizer.speak(key === 'A' ? this.activeMinimalPair.wordA : this.activeMinimalPair.wordB));
    onPairButton('.btn-pair-record', key => this.togglePairRecording(key));
    onPairButton('.btn-pair-play', key => {
      this.pairAudio?.pause();
      this.pairAudio = new Audio(this.pairTakes[key].url);
      this.pairAudio.play().catch(() => { });
    });
  }

  private async toggleFormantTracking(): Promise<void> {
    if (this.isFormantTracking) {
      this.stopFormantTracking();
      this.renderFormantView();
      return;
    }
    await this.finishPairRecording(true);
    this.isFormantTracking = true;
    this.currentFormant = null;
    this.recentFormants = [];
    if (!(await this.openMicrophone(() => this.isFormantTracking))) return;

    const buf = new Float32Array(2048);
    this.formantPollInterval = setInterval(() => {
      this.acousticEngine.getRealtimeAudioData(buf);
      const heard = measureFormants(buf, this.acousticEngine.sampleRate);
      if (!heard) return;
      // The middle of the last five readings keeps the dot from jumping
      this.recentFormants = [...this.recentFormants, heard].slice(-5);
      const middle = (pick: (f: Formants) => number) => this.recentFormants.map(pick).sort((p, q) => p - q)[Math.floor(this.recentFormants.length / 2)];
      this.currentFormant = { f1: middle(f => f.f1), f2: middle(f => f.f2), confidence: 0.8, isVoiced: true };
      this.updateLiveVoice();
    }, 120);
    this.renderFormantView();
  }

  /** Starts recording. False when the microphone is refused or the learner has moved on meanwhile. */
  private async openMicrophone(stillWanted: () => boolean): Promise<boolean> {
    this.micProblem = false;
    try {
      await this.acousticEngine.startRecording();
    } catch { }
    if (!stillWanted()) return false;
    if (this.acousticEngine.hasMicrophone) return true;
    this.micProblem = true;
    this.isFormantTracking = false;
    this.pairRecordingKey = null;
    this.renderFormantView();
    return false;
  }

  private stopFormantTracking(): void {
    if (this.formantPollInterval) {
      clearInterval(this.formantPollInterval);
      this.formantPollInterval = null;
    }
    if (this.isFormantTracking) this.acousticEngine.stopRecording().catch(() => { });
    this.isFormantTracking = false;
  }

  private async togglePairRecording(key: PairKey): Promise<void> {
    AudioSynthesizer.play('click');
    const wasRecording = this.pairRecordingKey;
    if (wasRecording) await this.finishPairRecording();
    if (wasRecording === key) return;
    this.stopFormantTracking();
    this.pairAudio?.pause();
    AudioSynthesizer.stopSpeech();

    this.pairRecordingKey = key;
    this.pairFrames = [];
    if (!(await this.openMicrophone(() => this.pairRecordingKey === key))) return;
    const buf = new Float32Array(2048);
    this.pairFrameTimer = setInterval(() => {
      this.acousticEngine.getRealtimeAudioData(buf);
      this.pairFrames.push({ timeMs: performance.now(), rms: rmsOf(buf), formants: measureFormants(buf, this.acousticEngine.sampleRate) });
    }, 20);
    this.renderFormantView();
  }

  private async finishPairRecording(discard = false): Promise<void> {
    const key = this.pairRecordingKey;
    if (!key) return;
    this.pairRecordingKey = null;
    if (this.pairFrameTimer) clearInterval(this.pairFrameTimer);
    this.pairFrameTimer = null;
    const takes = this.pairTakes;
    const analysis = await this.acousticEngine.stopRecording().catch(() => null);
    if (discard || takes !== this.pairTakes) return;
    const old = takes[key].url;
    if (old) URL.revokeObjectURL(old);
    takes[key] = {
      measured: measureTake(this.pairFrames),
      url: analysis?.audioBlob?.size ? URL.createObjectURL(analysis.audioBlob) : undefined
    };
    this.renderFormantView();
  }

  private resetPairTakes(): void {
    void this.finishPairRecording(true);
    this.pairAudio?.pause();
    this.pairAudio = null;
    for (const take of Object.values(this.pairTakes)) if (take.url) URL.revokeObjectURL(take.url);
    this.pairTakes = { A: {}, B: {} };
  }

  public teardown(): void {
    this.dispose();
  }

  public dispose(): void {
    this.resetPromptState();
    if (this.isPartnerRecording) {
      this.stopPartnerRecording(true);
    }
    this.stopFormantTracking();
    this.resetPairTakes();
    AudioSynthesizer.stopSpeech();
    if (this.waveformRaf) {
      cancelAnimationFrame(this.waveformRaf);
      this.waveformRaf = null;
    }
    this.motionObserver?.disconnect();
    this.motionObserver = null;
    this.activeCanvas = null;
    this.collocationSpotter.stopListening();
    this.acousticEngine.dispose();
  }

  public handleGlobalKey(key: string): boolean {
    if (!this.currentCardHandle) return false;

    // Check if user is typing into search or form input
    const activeEl = document.activeElement;
    if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) {
      return false;
    }

    if (key === ' ' || key === 'Space') {
      this.currentCardHandle.flip();
      return true;
    }
    if (key === '1' || key === 'ArrowLeft') {
      this.currentCardHandle.rate('again');
      return true;
    }
    if (key === '2' || key === 'ArrowRight') {
      this.currentCardHandle.rate('good');
      return true;
    }
    return false;
  }
}
