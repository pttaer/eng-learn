import { Cefr } from '../core/cefr';
import { defaultLevel, levelRowHtml, bindLevelChips } from '../core/level-filter';
import { icon } from '../utils/icons';
import { AtomicCard } from '../core/atomic-card';
import { SRSEngine } from '../core/srs-engine';
import { StorageManager } from '../utils/storage';
import { AudioSynthesizer } from '../core/audio-synthesizer';
import { SkillTreeEngine } from '../core/skill-tree-engine';
import readingData from '../assets/data/reading.json';
import { t } from '../core/i18n';
import { ExtensiveReaderDossier } from './extensive-reader-dossier';
import { backStack } from '../core/back-stack';
import { openBottomSheet, renderOverflowButton } from '../core/mobile-ui-kit';
import { attachHorizontalSwipe, attachTapContent } from '../core/gesture-kit';

export interface ReadingArticle {
  id: string;
  title: string;
  stage: string;
  cefrLevel: Cefr;
  genre: string;
  source: string;
  wordCount: number;
  readingTime: string;
  content: string[] | string;
  fourPassProtocol: {
    pass1ColdRead: {
      thesisGist: string;
      markedLexicalTargets: string[];
      comprehensionChecks: Array<{ question: string; answer: string }>;
    };
    pass2SyntaxDissection: Array<{
      sentenceIndex: number;
      sentence: string;
      coreSVO: { subject: string; verb: string; objectOrComplement: string };
      subordinateClauses: Array<{ type: string; clause: string; function: string }>;
      syntacticAnalysis: string;
    }>;
    pass3SentenceMining: Array<{
      id: string;
      targetWord: string;
      partOfSpeech: string;
      ipa: string;
      definition: string;
      vietnamese: string;
      contextSentence: string;
      collocations: string[];
      etymology: string;
    }>;
    pass4Synthesis: {
      modelPrécis: string;
      incorporatedVocabulary: string[];
      reconstructionPrompt: string;
    };
  };
}

export type ReadingPass = 1 | 2 | 3 | 4;

export interface ArticlePassConfig {
  pass: ReadingPass;
  title: string;
  badge: string;
  instruction: string;
}

export const getReadingPassBadge = (pass: ReadingPass): string => {
  if (pass === 1) return t('reading.pass1_badge');
  if (pass === 2) return t('reading.pass2_badge');
  if (pass === 3) return t('reading.pass3_badge');
  return t('reading.pass4_badge');
};

export const getReadingPassTitle = (pass: ReadingPass): string => {
  if (pass === 1) return t('reading.pass1_title');
  if (pass === 2) return t('reading.pass2_title');
  if (pass === 3) return t('reading.pass3_title');
  return t('reading.pass4_title');
};

export const getReadingPassInstruction = (pass: ReadingPass): string => {
  if (pass === 1) return t('reading.pass1_instruction');
  if (pass === 2) return t('reading.pass2_instruction');
  if (pass === 3) return t('reading.pass3_instruction');
  return t('reading.pass4_instruction');
};

export const READING_PASS_CONFIGS: ArticlePassConfig[] = [
  {
    pass: 1,
    badge: '01 GIST SKIM',
    title: 'PASS 1: COLD READ & THESIS EXTRACTION',
    instruction: 'Scan the macro-structure within 60 seconds. Extract overarching thesis before lexical details distract cognitive bandwidth.'
  },
  {
    pass: 2,
    badge: '02 SKELETON',
    title: 'PASS 2: CLAUSAL & SYNTACTIC ARCHITECTURE',
    instruction: 'Dissect the core Subject-Verb-Object spine and subordinate clausal geometry across key argument milestones.'
  },
  {
    pass: 3,
    badge: '03 LEXICON',
    title: 'PASS 3: INTENSIVE SENTENCE MINING',
    instruction: 'Internalize target C1/C2 collocations, lexical anchors, and etymological roots with contextual SRS cards.'
  },
  {
    pass: 4,
    badge: '04 SYNTHESIS',
    title: 'PASS 4: CRITICAL SYNTHESIS & PRÉCIS',
    instruction: 'Analyze the 50-word benchmark précis and reverse-engineer the core thesis into your personal writing buffer.'
  }
];

export interface VocabItemInfo {
  targetWord: string;
  partOfSpeech: string;
  ipa?: string;
  definition: string;
  vietnamese: string;
  contextSentence?: string;
  collocations: string[];
  etymology?: string;
}

const CURATED_LEXICAL_DICTIONARY: Record<string, VocabItemInfo> = {
  // Article 1
  'epistemic commons': {
    targetWord: 'epistemic commons',
    partOfSpeech: 'noun phrase',
    ipa: '/ˌep.ɪˈstiː.mɪk ˈkɒm.ənz/',
    definition: 'The shared societal ecosystem of verifiable knowledge, mutual factual agreement, and trusted communication channels.',
    vietnamese: 'Không gian tri thức chung; hệ sinh thái thông tin và niềm tin xã hội có thể kiểm chứng.',
    collocations: ['preserve the epistemic commons', 'degrade the epistemic commons', 'structural crisis of the epistemic commons'],
    etymology: 'Greek episteme (knowledge) + English commons (shared resource held in collective trust).'
  },
  'ubiquitous proliferation': {
    targetWord: 'ubiquitous proliferation',
    partOfSpeech: 'noun phrase',
    ipa: '/juːˈbɪk.wɪ.təs prəˌlɪf.əˈreɪ.ʃən/',
    definition: 'Extremely rapid, widespread reproduction or multiplication of something in virtually every sphere.',
    vietnamese: 'Sự sinh sôi, lan tràn khắp mọi nơi với tốc độ chóng mặt.',
    collocations: ['ubiquitous proliferation of synthetic media', 'halt ubiquitous proliferation'],
    etymology: 'Latin ubique (everywhere) + proles (offspring) + ferre (to bear).'
  },
  'perceptual heuristic': {
    targetWord: 'perceptual heuristic',
    partOfSpeech: 'noun phrase',
    ipa: '/pəˈsep.tʃu.əl hjʊəˈrɪs.tɪk/',
    definition: 'An intuitive mental shortcut based on direct sensory observation (e.g. \"seeing is believing\") used to form judgments quickly.',
    vietnamese: 'Nguyên tắc phỏng đoán tri giác; đường tắt nhận thức dựa trên mắt thấy tai nghe.',
    collocations: ['rely on perceptual heuristic', 'implicit perceptual heuristic', 'cognitive heuristic'],
    etymology: 'Latin perceptio (gathering) + Greek heuriskein (to find/discover).'
  },
  'factual veracity': {
    targetWord: 'factual veracity',
    partOfSpeech: 'noun phrase',
    ipa: '/ˈfæk.tʃu.əl vəˈræs.ə.ti/',
    definition: 'Conformity to empirical facts; the objective truthfulness and verifiable accuracy of documented evidence.',
    vietnamese: 'Tính xác thực khách quan của dữ kiện; độ tin cậy của sự thật.',
    collocations: ['anchor upon factual veracity', 'verify factual veracity', 'ascertain veracity'],
    etymology: 'Latin verax (truthful) from verus (true).'
  },
  'pernicious consequence': {
    targetWord: 'pernicious consequence',
    partOfSpeech: 'noun phrase',
    ipa: '/pəˈnɪʃ.əs ˈkɒn.sɪ.kwəns/',
    definition: 'A destructive, highly damaging outcome that unfolds subtly, gradually, or imperceptibly.',
    vietnamese: 'Hậu quả hiểm độc, nguy hại ngấm ngầm tàn phá về lâu dài.',
    collocations: ['pernicious consequence', 'unintended pernicious effect', 'suffer pernicious consequences'],
    etymology: 'Latin perniciosus (destructive) from per- (completely) + necis (violent death).'
  },
  'liar’s dividend': {
    targetWord: 'liar’s dividend',
    partOfSpeech: 'idiomatic noun phrase',
    ipa: '/ˈlaɪ.əz ˈdɪv.ɪ.dend/',
    definition: 'The cynical benefit gained by guilty actors who can dismiss real, incriminating evidence by claiming it was artificially fabricated.',
    vietnamese: 'Lợi tức của kẻ dối trá; việc lợi dụng tin giả để phủ nhận bằng chứng xác thực về tội lỗi của mình.',
    collocations: ['exploit the liar’s dividend', 'weaponize the liar’s dividend', 'legal defense of the liar’s dividend'],
    etymology: 'Coined by legal scholars Chesney and Citron in algorithmic media studies.'
  },
  'culpable actors': {
    targetWord: 'culpable actors',
    partOfSpeech: 'noun phrase',
    ipa: '/ˈkʌl.pə.bəl ˈæk.tərz/',
    definition: 'Individuals, organizations, or entities deserving blame, moral condemnation, or legal sanction for wrongful deeds.',
    vietnamese: 'Những cá nhân hoặc tổ chức có tội, chịu trách nhiệm pháp lý/đạo đức.',
    collocations: ['hold culpable actors accountable', 'shield culpable actors', 'identify culpable actors'],
    etymology: 'Latin culpare (to blame) from culpa (fault/guilt).'
  },
  'cryptographic provenance': {
    targetWord: 'cryptographic provenance',
    partOfSpeech: 'noun phrase',
    ipa: '/ˌkrɪp.təˈɡræf.ɪk ˈprɒv.ən.əns/',
    definition: 'Verifiable historical origin of digital data authenticated by mathematical cryptography and hardware signatures.',
    vietnamese: 'Nguồn gốc xuất xứ mật mã học; việc chứng thực tính nguyên bản bằng chữ ký số phần cứng.',
    collocations: ['cryptographic provenance standards', 'hardware-anchored provenance', 'verify provenance'],
    etymology: 'Greek kryptos (hidden) + graphein (to write) + French provenir (to come forth).'
  },
  'obviate consensus reality': {
    targetWord: 'obviate consensus reality',
    partOfSpeech: 'verbal phrase',
    ipa: '/ˈɒb.vi.eɪt kənˈsen.səs riˈæl.ə.ti/',
    definition: 'To completely preclude or make impossible any shared collective recognition of factual truth across society.',
    vietnamese: 'Triệt tiêu/vô hiệu hóa khả năng đồng thuận về thực tại khách quan.',
    collocations: ['obviate consensus reality', 'obviate the possibility of consensus'],
    etymology: 'Latin obviare (to prevent) + consensus (agreement).'
  },

  // Article 2
  'neuronal recycling': {
    targetWord: 'neuronal recycling',
    partOfSpeech: 'noun phrase',
    ipa: '/njʊəˈrɒn.əl riːˈsaɪ.klɪŋ/',
    definition: 'The neurobiological repurposing of evolutionary brain pathways (e.g. visual object recognition) to process written language.',
    vietnamese: 'Sự tái sử dụng nơ-ron thần kinh; giả thuyết não bộ thích ứng mạch thị giác để nhận diện chữ viết.',
    collocations: ['theory of neuronal recycling', 'Dehaene’s neuronal recycling', 'cortical recycling'],
    etymology: 'Greek neuron (nerve) + English recycling.'
  },
  'cognitive bandwidth': {
    targetWord: 'cognitive bandwidth',
    partOfSpeech: 'noun phrase',
    ipa: '/ˈkɒɡ.nɪ.tɪv ˈbænd.wɪtθ/',
    definition: 'The finite computational capacity of human working memory available for simultaneous reasoning and comprehension.',
    vietnamese: 'Băng thông nhận thức; dung lượng giới hạn của trí óc trong việc xử lý thông tin tại một thời điểm.',
    collocations: ['exhaust cognitive bandwidth', 'conserve cognitive bandwidth', 'bandwidth depletion'],
    etymology: 'Latin cognoscere (to know) + bandwidth (signal channel width).'
  },
  'subvocalization': {
    targetWord: 'subvocalization',
    partOfSpeech: 'noun',
    ipa: '/ˌsʌb.voʊ.kəl.aɪˈzeɪ.ʃən/',
    definition: 'The internal acoustic simulation or silent pronunciation of words while reading.',
    vietnamese: 'Hiện tượng phát âm thầm khi đọc; lời nói thầm trong óc.',
    collocations: ['suppress subvocalization', 'rate of subvocalization', 'inner subvocalization'],
    etymology: 'Latin sub (under) + vocalis (voice).'
  },
  'phonological scaffolding': {
    targetWord: 'phonological scaffolding',
    partOfSpeech: 'noun phrase',
    ipa: '/ˌfəʊ.nəˈlɒdʒ.ɪ.kəl ˈskæf.əl.dɪŋ/',
    definition: 'Internal sound-based cognitive framework that reinforces letter perception and aids grammatical processing.',
    vietnamese: 'Giàn giáo ngữ âm học; sự hỗ trợ của âm thanh trong đầu giúp hiểu cấu trúc câu.',
    collocations: ['phonological scaffolding', 'acoustic scaffolding in reading'],
    etymology: 'Greek phone (voice/sound) + Old French eschafaud (platform).'
  },
  'involuntary acoustic simulation': {
    targetWord: 'involuntary acoustic simulation',
    partOfSpeech: 'noun phrase',
    ipa: '/ɪnˈvɒl.ən.tər.i əˈkuː.stɪk ˌsɪm.jʊˈleɪ.ʃən/',
    definition: 'The spontaneous neural generation of voice intonation and spoken cadence while silently reading text.',
    vietnamese: 'Sự mô phỏng âm thanh vô thức; tiếng đọc thầm tự động vang lên trong não.',
    collocations: ['involuntary acoustic simulation', 'trigger acoustic simulation'],
    etymology: 'Latin involuntarius + Greek akoustikos (hearing) + simulare (to imitate).'
  },
  'high-order inference': {
    targetWord: 'high-order inference',
    partOfSpeech: 'noun phrase',
    ipa: '/haɪ ˈɔː.dər ˈɪn.fər.əns/',
    definition: 'Sophisticated cognitive deductions regarding implicit premises, underlying rhetorical intent, and logical coherence.',
    vietnamese: 'Suy luận bậc cao; khả năng đọc giữa các dòng chữ và phát hiện dụng ý tu từ.',
    collocations: ['draw high-order inferences', 'facilitate high-order inference'],
    etymology: 'Latin inferre (to bring in/deduce).'
  },
  'input hypothesis': {
    targetWord: 'input hypothesis',
    partOfSpeech: 'noun phrase',
    ipa: '/ˈɪn.pʊt haɪˈpɒθ.ə.sɪs/',
    definition: 'Stephen Krashen’s foundational SLA principle that learners acquire language most efficiently through comprehensible input at the i+1 level.',
    vietnamese: 'Giả thuyết thụ đắc đầu vào (Krashen); tiếp nhận ngôn ngữ vượt một nấc so với trình độ hiện tại (i+1).',
    collocations: ['Krashen’s input hypothesis', 'comprehensible input hypothesis'],
    etymology: 'English input + Greek hypothesis (foundation/supposition).'
  },
  'retrievable engrams': {
    targetWord: 'retrievable engrams',
    partOfSpeech: 'noun phrase',
    ipa: '/rɪˈtriː.və.bəl ˈen.ɡræmz/',
    definition: 'Physical neurochemical memory traces consolidated in synapses that can be reliably recalled under deliberate retrieval cues.',
    vietnamese: 'Vết hằn ký ức có thể truy xuất; các dấu vết thần kinh được củng cố trong não.',
    collocations: ['consolidate retrievable engrams', 'encode retrievable engrams'],
    etymology: 'French retrouver (to find again) + Greek engramma (something written in).'
  },

  // Article 3
  'conflated with': {
    targetWord: 'conflated with',
    partOfSpeech: 'verb participle phrase',
    ipa: '/kənˈfleɪ.tɪd wɪð/',
    definition: 'Mistakenly combined or treated as interchangeable with an entirely different concept.',
    vietnamese: 'Bị đánh đồng với; bị gộp nhầm lẫn thành một.',
    collocations: ['conflated with', 'often conflated with', 'conflate distinction'],
    etymology: 'Latin conflare (to blow together/fuse).'
  },
  'insidious side effect': {
    targetWord: 'insidious side effect',
    partOfSpeech: 'noun phrase',
    ipa: '/ɪnˈsɪd.i.əs saɪd ɪˈfekt/',
    definition: 'A subtle, treacherous byproduct that causes cumulative impairment without initial alarm.',
    vietnamese: 'Tác dụng phụ ngấm ngầm; tác hại âm ỉ và khó nhận biết ban đầu.',
    collocations: ['insidious side effect', 'insidious consequences of multitasking'],
    etymology: 'Latin insidiosus (treacherous/deceitful) from insidere (to sit in ambush).'
  },
  'cognitive throughput': {
    targetWord: 'cognitive throughput',
    partOfSpeech: 'noun phrase',
    ipa: '/ˈkɒɡ.nɪ.tɪv ˈθruː.pʊt/',
    definition: 'The rate and clarity at which the intellect processes, synthesizes, and outputs complex solutions.',
    vietnamese: 'Lưu lượng xử lý nhận thức; hiệu năng tư duy chiều sâu trong một đơn vị thời gian.',
    collocations: ['maximize cognitive throughput', 'impair cognitive throughput'],
    etymology: 'Latin cognoscere + English through + put.'
  },
  'attention residue': {
    targetWord: 'attention residue',
    partOfSpeech: 'noun phrase',
    ipa: '/əˈten.ʃən ˈrez.ɪ.dʒuː/',
    definition: 'Sophie Leroy’s psychological phenomenon where mental focus remains tethered to a previous task after switching to a new one.',
    vietnamese: 'Cặn dư chú ý; phần năng lượng tâm trí vẫn vương vấn ở công việc trước làm giảm hiệu quả việc sau.',
    collocations: ['accumulate attention residue', 'eliminate attention residue'],
    etymology: 'Latin attendere (to stretch toward) + residuum (that which remains).'
  },
  'syntactic immersion': {
    targetWord: 'syntactic immersion',
    partOfSpeech: 'noun phrase',
    ipa: '/sɪnˈtæk.tɪk ɪˈmɜː.ʃən/',
    definition: 'Complete mental absorption in the nuanced architecture of subordinate clauses and complex propositions.',
    vietnamese: 'Sự đắm chìm cú pháp; tập trung cao độ vào kết cấu ngữ pháp phức hợp.',
    collocations: ['syntactic immersion', 'require syntactic immersion'],
    etymology: 'Greek syntaxis (arrangement) + Latin immergere (to plunge into).'
  },
  'cognitive autonomy': {
    targetWord: 'cognitive autonomy',
    partOfSpeech: 'noun phrase',
    ipa: '/ˈkɒɡ.nɪ.tɪv ɔːˈtɒn.ə.mi/',
    definition: 'The independent self-governance of one’s conscious focus, shielded from algorithmic interruptions and notification loops.',
    vietnamese: 'Quyền tự chủ nhận thức; quyền tự quyết tâm trí không bị thuật toán thao túng.',
    collocations: ['defend cognitive autonomy', 'surrender cognitive autonomy'],
    etymology: 'Greek autonomos (having its own laws) from autos (self) + nomos (law).'
  },
  'low-entropy sanctuaries': {
    targetWord: 'low-entropy sanctuaries',
    partOfSpeech: 'noun phrase',
    ipa: '/ləʊ ˈen.trə.pi ˈsæŋk.tʃu.ər.iz/',
    definition: 'Calm, highly orderly physical and mental environments with minimal chaotic noise or unexpected intrusions.',
    vietnamese: 'Những vùng trú ẩn trật tự tĩnh tại; không gian ít hỗn loạn thuận lợi cho tư duy sâu.',
    collocations: ['retreat to low-entropy sanctuaries', 'design low-entropy sanctuaries'],
    etymology: 'Greek entropia (transformation) + Latin sanctuarium (holy place).'
  }
};

export class ReadingDossier {
  private container: HTMLElement;
  private allArticles: ReadingArticle[];
  private articles: ReadingArticle[];
  private activeLevel: Cefr;
  private currentArticleIndex: number = 0;
  private currentPass: ReadingPass = 1;
  private miningCardIndex: number = 0;
  /** Word cards of the open article, in play order; a forgotten card is played again. */
  private miningQueue: { articleId: string; cards: any[] } | null = null;
  private currentCardHandle: any = null;
  private skimTimerInterval: any = null;
  private skimSecondsRemaining: number = 60;
  private isSkimTimerRunning: boolean = false;
  private isFocusModeActive: boolean = false;
  private activeVocabDrawerWord: string | null = null;
  public onBatchComplete?: () => void;

  // Mobile Tabbed Split-Screen State (<= 768px)
  private mobileActiveTab: 'text' | 'analysis' = 'text';

  public getMobileActiveTab(): 'text' | 'analysis' {
    return this.mobileActiveTab;
  }

  public setMobileActiveTab(tab: 'text' | 'analysis'): void {
    this.mobileActiveTab = tab;
    this.applyMobileTabState();
  }

  public toggleMobileActiveTab(): void {
    this.setMobileActiveTab(this.mobileActiveTab === 'text' ? 'analysis' : 'text');
  }

  public applyMobileTabState(): void {
    const layout = this.container.querySelector('.reading-pass1-layout') as HTMLElement | null;
    if (layout) {
      layout.setAttribute('data-mobile-active', this.mobileActiveTab);
    }

    const mobileTabBtns = this.container.querySelectorAll('.reading-mobile-tab-btn');
    mobileTabBtns.forEach(btn => {
      const isCur = (btn as HTMLElement).dataset.tab === this.mobileActiveTab;
      btn.classList.toggle('is-active', isCur);
      btn.setAttribute('aria-selected', String(isCur));
    });
  }

  private readingMode: 'intensive' | 'extensive' = 'intensive';
  private extensiveReader: ExtensiveReaderDossier;

  constructor() {
    this.container = document.createElement('div');
    this.container.className = 'dossier-workspace dossier-reading interactive';
    this.allArticles = (readingData as any).articles as ReadingArticle[];
    this.activeLevel = defaultLevel(this.allArticles, StorageManager.getSkillLevel('reading'));
    this.articles = this.allArticles.filter(a => a.cefrLevel === this.activeLevel);
    this.extensiveReader = new ExtensiveReaderDossier();
    window.addEventListener('learner-level-change', () => this.setLevel(defaultLevel(this.allArticles, StorageManager.getSkillLevel('reading'))));
  }

  private setLevel(level: Cefr): void {
    this.activeLevel = level;
    this.articles = this.allArticles.filter(a => a.cefrLevel === level);
    this.currentArticleIndex = 0;
    this.currentPass = 1;
    this.miningCardIndex = 0;
    this.extensiveReader.setLevel(level);
    if (this.container.isConnected) this.render();
  }

  public render(): HTMLElement {
    if (this.readingMode === 'extensive') {
      this.container.innerHTML = `
        <div class="dossier-control-bar reading-control-bar">
          <div class="reading-controls-primary">
            <div class="reading-mode-bar" role="group" aria-label="${t('reading.mode_group_aria', undefined, 'Reading mode')}">
              <button class="hud-btn btn-mode-intensive" title="${t('reading.mode_intensive_title', undefined, 'Intensive (4-Pass)')}">${t('reading.mode_intensive', undefined, 'Intensive')}</button>
              <button class="hud-btn btn-mode-extensive active" title="${t('reading.mode_extensive_title', undefined, 'Extensive (Comprehensible Input)')}">${t('reading.mode_extensive', undefined, 'Extensive')}</button>
            </div>
          </div>
        </div>
        <div class="extensive-container-slot"></div>
      `;
      const slot = this.container.querySelector('.extensive-container-slot') as HTMLElement;
      slot.appendChild(this.extensiveReader.render());
      this.bindModeEvents();
      return this.container;
    }

    const article = this.articles[this.currentArticleIndex];
    const mm = String(Math.floor(this.skimSecondsRemaining / 60)).padStart(2, '0');
    const ss = String(this.skimSecondsRemaining % 60).padStart(2, '0');

    this.container.innerHTML = `
      <div class="dossier-control-bar reading-topbar">
        <button type="button" class="reading-article-pill" aria-label="${t('reading.articles', undefined, 'Articles')}">
          <span class="reading-article-pill-label">${t('reading.article_n', { n: this.currentArticleIndex + 1 }, `Article ${this.currentArticleIndex + 1}`)}/${this.articles.length}</span>
          <span class="reading-article-pill-sep">·</span>
          <span class="reading-article-pill-time">${this.formatReadingTime(article.readingTime, true)}</span>
          <span class="reading-article-pill-caret" aria-hidden="true">▾</span>
        </button>
        <div class="reading-topbar-actions">
          ${this.currentPass === 1 ? `
            <button type="button" class="reading-skim-chip btn-toggle-timer ${this.isSkimTimerRunning ? 'is-running' : ''}" title="${t('reading.start_timer', undefined, 'Start 60s Skim Timer')}" aria-label="${t('reading.start_timer', undefined, 'Start 60s Skim Timer')}">
              <span aria-hidden="true">⏱</span>
              <span class="timer-display-text val-time" role="timer" aria-live="polite" aria-atomic="true">${mm}:${ss}</span>
            </button>
          ` : ''}
          ${levelRowHtml(this.allArticles, this.activeLevel)}
          <div class="reading-overflow-slot"></div>
        </div>
      </div>

      <nav class="reading-pass-pills reading-pass-stepper" role="tablist" aria-label="${t('reading.reading_passes', undefined, 'Reading passes')}">
        ${READING_PASS_CONFIGS.map(cfg => `
          <button
            type="button"
            id="reading-pass-tab-${cfg.pass}"
            class="reading-pass-pill stepper-step ${cfg.pass === this.currentPass ? 'is-active' : ''}"
            data-pass="${cfg.pass}"
            role="tab"
            aria-selected="${cfg.pass === this.currentPass}"
            aria-controls="reading-pass-panel"
            tabindex="${cfg.pass === this.currentPass ? '0' : '-1'}"
          >
            ${getReadingPassBadge(cfg.pass)}
          </button>
        `).join('')}
      </nav>

      <div class="reading-content-slot" id="reading-pass-panel" role="tabpanel" aria-labelledby="reading-pass-tab-${this.currentPass}"></div>
    `;

    this.container.querySelector('.reading-article-pill')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      openBottomSheet({
        title: t('reading.articles', undefined, 'Articles'),
        items: this.articles.map((art, idx) => ({
          id: `art-${idx}`,
          label: `${idx + 1}. ${art.title}`,
          subtitle: `${art.genre} · ${this.formatReadingTime(art.readingTime)}`,
          active: idx === this.currentArticleIndex,
          onSelect: () => {
            this.clearSkimTimer();
            this.currentArticleIndex = idx;
            this.miningCardIndex = 0;
            this.currentPass = 1;
            this.activeVocabDrawerWord = null;
            this.render();
          },
        })),
      });
    });

    const panelSlot = this.container.querySelector('.reading-content-slot') as HTMLElement | null;
    if (panelSlot) {
      attachHorizontalSwipe(panelSlot, {
        onSwipeLeft: () => { if (this.currentPass < 4) this.switchPass((this.currentPass + 1) as ReadingPass); },
        onSwipeRight: () => { if (this.currentPass > 1) this.switchPass((this.currentPass - 1) as ReadingPass); },
      });
    }

    const overflowSlot = this.container.querySelector('.reading-overflow-slot');
    if (overflowSlot) {
      overflowSlot.appendChild(
        renderOverflowButton(t('reading.reading_passes', undefined, 'Reading Controls'), [
          {
            id: 'mode-extensive',
            label: t('reading.mode_extensive', undefined, 'Switch to Extensive Reader'),
            onSelect: () => { this.readingMode = 'extensive'; this.render(); },
          },
          ...this.articles.map((art, idx) => ({
            id: `art-${idx}`,
            label: `Art 0${idx + 1}: ${art.title}`,
            active: idx === this.currentArticleIndex,
            onSelect: () => {
              this.clearSkimTimer();
              this.currentArticleIndex = idx;
              this.currentPass = 1;
              this.render();
            },
          })),
          ...READING_PASS_CONFIGS.map(cfg => ({
            id: `pass-${cfg.pass}`,
            label: getReadingPassBadge(cfg.pass),
            active: cfg.pass === this.currentPass,
            onSelect: () => { this.switchPass(cfg.pass); },
          })),
          {
            id: 'toggle-skim',
            label: this.isSkimTimerRunning ? t('reading.pause_timer', undefined, '⏸ Pause 60s Skim') : t('reading.start_skim', undefined, '⏱ Start 60s Skim'),
            onSelect: () => {
              const btn = this.container.querySelector('.btn-toggle-timer') as HTMLElement | null;
              if (btn) btn.click();
              else {
                this.isSkimTimerRunning = !this.isSkimTimerRunning;
                this.renderCurrentPass();
              }
            },
          },
          {
            id: 'toggle-focus',
            label: this.isFocusModeActive ? t('reading.unblur_detail', undefined, 'Unblur Detail') : t('reading.focus_headings', undefined, 'Focus Headings'),
            onSelect: () => {
              this.isFocusModeActive = !this.isFocusModeActive;
              this.renderCurrentPass();
            },
          },
        ])
      );
    }

    this.bindModeEvents();
    this.bindEvents();
    this.renderCurrentPass();
    this.revealActivePass();
    return this.container;
  }

  private bindModeEvents(): void {
    this.container.querySelector('.btn-mode-intensive')?.addEventListener('click', () => {
      if (this.readingMode !== 'intensive') {
        this.readingMode = 'intensive';
        this.extensiveReader.destroy();
        this.render();
      }
    });
    this.container.querySelector('.btn-mode-extensive')?.addEventListener('click', () => {
      if (this.readingMode !== 'extensive') {
        this.readingMode = 'extensive';
        this.clearSkimTimer();
        this.render();
      }
    });
  }

  public switchPass(pass: ReadingPass, focusTab: boolean = false): void {
    this.clearSkimTimer();
    this.currentPass = pass;
    this.activeVocabDrawerWord = null;
    AudioSynthesizer.play('click');
    this.render();
    if (focusTab) {
      const targetTab = this.container.querySelector(`.stepper-step[data-pass="${pass}"]`) as HTMLElement | null;
      targetTab?.focus();
    }
  }

  /** The strip is rebuilt at its start on every render; bring the selected pass back into view. */
  private revealActivePass(): void {
    const strip = this.container.querySelector<HTMLElement>('.reading-pass-pills');
    const tab = strip?.querySelector<HTMLElement>('.is-active');
    if (!strip || !tab) return;
    const s = strip.getBoundingClientRect();
    const r = tab.getBoundingClientRect();
    strip.scrollLeft += r.left - s.left - (s.width - r.width) / 2;
  }

  private bindEvents(): void {
    bindLevelChips(this.container, level => this.setLevel(level));

    // Article tabs
    const artTabs = this.container.querySelectorAll('.article-tab');
    artTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        this.clearSkimTimer();
        this.currentArticleIndex = parseInt((tab as HTMLElement).dataset.idx || '0', 10);
        this.miningCardIndex = 0;
        this.currentPass = 1;
        this.activeVocabDrawerWord = null;
        AudioSynthesizer.play('click');
        this.render();
      });
    });

    const artTablist = this.container.querySelector('.article-tabs');
    if (artTablist) {
      artTablist.addEventListener('keydown', (e: Event) => {
        const ke = e as KeyboardEvent;
        const total = this.articles.length;
        if (total <= 1) return;
        let targetIdx: number | null = null;
        if (ke.key === 'ArrowRight' || ke.key === 'ArrowDown') {
          ke.preventDefault();
          ke.stopPropagation();
          targetIdx = (this.currentArticleIndex + 1) % total;
        } else if (ke.key === 'ArrowLeft' || ke.key === 'ArrowUp') {
          ke.preventDefault();
          ke.stopPropagation();
          targetIdx = (this.currentArticleIndex - 1 + total) % total;
        } else if (ke.key === 'Home') {
          ke.preventDefault();
          ke.stopPropagation();
          targetIdx = 0;
        } else if (ke.key === 'End') {
          ke.preventDefault();
          ke.stopPropagation();
          targetIdx = total - 1;
        }
        if (targetIdx !== null) {
          this.clearSkimTimer();
          this.currentArticleIndex = targetIdx;
          this.miningCardIndex = 0;
          this.currentPass = 1;
          this.activeVocabDrawerWord = null;
          AudioSynthesizer.play('click');
          this.render();
          const targetTab = this.container.querySelector(`.article-tab[data-idx="${targetIdx}"]`) as HTMLElement | null;
          targetTab?.focus();
        }
      });
    }

    // Stepper pass tabs
    const stepTabs = this.container.querySelectorAll('.stepper-step');
    stepTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const pass = parseInt((tab as HTMLElement).dataset.pass || '1', 10) as ReadingPass;
        this.switchPass(pass, false);
      });
    });

    const stepper = this.container.querySelector('.reading-pass-stepper');
    if (stepper) {
      stepper.addEventListener('keydown', (e: Event) => {
        const ke = e as KeyboardEvent;
        let targetPass: ReadingPass | null = null;
        if (ke.key === 'ArrowRight' || ke.key === 'ArrowDown') {
          ke.preventDefault();
          ke.stopPropagation();
          targetPass = (this.currentPass % 4 + 1) as ReadingPass;
        } else if (ke.key === 'ArrowLeft' || ke.key === 'ArrowUp') {
          ke.preventDefault();
          ke.stopPropagation();
          targetPass = (this.currentPass === 1 ? 4 : this.currentPass - 1) as ReadingPass;
        } else if (ke.key === 'Home') {
          ke.preventDefault();
          ke.stopPropagation();
          targetPass = 1;
        } else if (ke.key === 'End') {
          ke.preventDefault();
          ke.stopPropagation();
          targetPass = 4;
        }
        if (targetPass !== null) {
          this.switchPass(targetPass, true);
        }
      });
    }
  }

  private clearSkimTimer(): void {
    if (this.skimTimerInterval) {
      clearInterval(this.skimTimerInterval);
      this.skimTimerInterval = null;
    }
    this.isSkimTimerRunning = false;
    this.skimSecondsRemaining = 60;
  }

  private renderCurrentPass(): void {
    const slot = this.container.querySelector('.reading-content-slot');
    if (!slot) return;
    slot.innerHTML = '';
    const article = this.articles[this.currentArticleIndex];
    const proto = article.fourPassProtocol;

    switch (this.currentPass) {
      case 1:
        this.renderPass1ColdRead(slot, article, proto.pass1ColdRead);
        break;
      case 2:
        this.renderPass2SyntaxDissection(slot, proto.pass2SyntaxDissection);
        break;
      case 3:
        this.renderPass3SentenceMining(slot, proto.pass3SentenceMining);
        break;
      case 4:
        this.renderPass4Synthesis(slot, proto.pass4Synthesis);
        break;
    }
  }

  public showVocabDrawer(term: string): void {
    this.openVocabDrawer(term);
  }

  public openVocabDrawer(term: string): void {
    this.activeVocabDrawerWord = term;
    AudioSynthesizer.play('click');

    const article = this.articles[this.currentArticleIndex];
    const info = this.getVocabInfo(term, article);

    // Update active highlight class on matching targets
    const targets = this.container.querySelectorAll('.vocab-target');
    targets.forEach(el => {
      const w = (el as HTMLElement).dataset.word || el.textContent || '';
      if (w.trim().toLowerCase() === term.trim().toLowerCase()) {
        el.classList.add('active');
      } else {
        el.classList.remove('active');
      }
    });

    if (window.innerWidth <= 768) {
      const sheetBody = document.createElement('div');
      sheetBody.className = 'reading-vocab-sheet-content';
      sheetBody.innerHTML = `
        <div class="reading-vocab-sheet-actions">
          <button type="button" class="hud-btn btn-vocab-speak" title="${t('action.pronounce', undefined, 'Listen to pronunciation')}">
            ${icon('volume')} ${t('common.listen', undefined, 'Listen')}
          </button>
        </div>
        <div class="vocab-drawer-field">
          <span class="vocab-field-label">${t('reading.english_definition', undefined, 'ENGLISH DEFINITION')}</span>
          <p class="vocab-field-value">${this.escapeHtml(info.definition)}</p>
        </div>
        <div class="vocab-drawer-field vocab-vietnamese-field">
          <span class="vocab-field-label">${t('reading.vietnamese_meaning', undefined, 'VIETNAMESE MEANING')}</span>
          <p class="vocab-field-value vietnamese-meaning">${this.escapeHtml(info.vietnamese)}</p>
        </div>
        ${info.collocations && info.collocations.length > 0 ? `
          <div class="vocab-drawer-field">
            <span class="vocab-field-label">${t('reading.collocation_partners', undefined, 'COLLOCATION PARTNERS')}</span>
            <div class="vocab-colloc-tags">
              ${info.collocations.map(c => `<span class="colloc-pill">${this.escapeHtml(c)}</span>`).join('')}
            </div>
          </div>
        ` : ''}
        ${info.etymology ? `
          <div class="vocab-drawer-field">
            <span class="vocab-field-label">${t('reading.etymology_roots', undefined, 'ETYMOLOGY & ROOTS')}</span>
            <p class="vocab-field-value" style="font-size: var(--font-kicker); font-style: italic; color: var(--ink-muted);">${this.escapeHtml(info.etymology)}</p>
          </div>
        ` : ''}
      `;
      sheetBody.querySelector('.btn-vocab-speak')?.addEventListener('click', () => {
        AudioSynthesizer.speak(info.targetWord);
      });
      openBottomSheet({
        title: info.targetWord,
        subtitle: `${info.partOfSpeech}${info.ipa ? ` · ${info.ipa}` : ''}`,
        content: sheetBody,
        onClose: () => {
          this.activeVocabDrawerWord = null;
          this.container.querySelectorAll('.vocab-target').forEach(el => el.classList.remove('active'));
        },
      });
      return;
    }

    backStack.push('reading-vocab-drawer', () => {
      this.closeVocabDrawer();
      return true;
    });

    const drawerSlot = this.container.querySelector('.vocab-drawer-slot');
    if (drawerSlot) {
      this.renderVocabDrawerInto(drawerSlot as HTMLElement, info);
    }
  }

  public closeVocabDrawer(): void {
    backStack.remove('reading-vocab-drawer');
    this.activeVocabDrawerWord = null;
    const targets = this.container.querySelectorAll('.vocab-target');
    targets.forEach(el => el.classList.remove('active'));

    const drawerSlot = this.container.querySelector('.vocab-drawer-slot');
    if (drawerSlot) {
      this.renderVocabDrawerInto(drawerSlot as HTMLElement, null);
    }
  }

  private getVocabInfo(term: string, article: ReadingArticle): VocabItemInfo {
    const key = term.trim().toLowerCase();

    // 1. Check Pass 3 Mining in current article
    const mined = article.fourPassProtocol.pass3SentenceMining.find(
      m => m.targetWord.toLowerCase() === key || key.includes(m.targetWord.toLowerCase())
    );
    if (mined) {
      return {
        targetWord: mined.targetWord,
        partOfSpeech: mined.partOfSpeech,
        ipa: mined.ipa,
        definition: mined.definition,
        vietnamese: mined.vietnamese,
        contextSentence: mined.contextSentence,
        collocations: mined.collocations || [],
        etymology: mined.etymology
      };
    }

    // 2. Check Curated Dictionary
    if (CURATED_LEXICAL_DICTIONARY[key]) {
      return CURATED_LEXICAL_DICTIONARY[key];
    }

    // 3. Check partial match in Curated Dictionary
    for (const dictKey of Object.keys(CURATED_LEXICAL_DICTIONARY)) {
      if (dictKey.includes(key) || key.includes(dictKey)) {
        return CURATED_LEXICAL_DICTIONARY[dictKey];
      }
    }

    // 4. Clean fallback
    return {
      targetWord: term,
      partOfSpeech: 'lexical target',
      definition: 'Contextual C1/C2 collocation highlighted in this article.',
      vietnamese: 'Từ vựng/cụm từ trọng tâm cần nắm trong văn cảnh bài đọc.',
      collocations: [term],
      etymology: 'Contextual reading anchor.'
    };
  }

  private renderVocabDrawerInto(slot: HTMLElement, info: VocabItemInfo | null): void {
    if (!info) {
      slot.innerHTML = `
        <div class="vocab-drawer-empty">
          <div class="telemetry-label" style="margin-bottom: 6px;">${t('reading.vocab_drawer_title', undefined, 'Vocabulary Notes')}</div>
          <p>${t('reading.vocab_drawer_empty_hint', undefined, 'Tap any highlighted word in the text to see its meaning, Vietnamese translation, and common phrases.')}</p>
        </div>
      `;
      return;
    }

    slot.innerHTML = `
      <div class="vocab-drawer" role="dialog" aria-label="${t('reading.vocab_def_aria', { word: info.targetWord }, `Vocabulary definition for ${info.targetWord}`)}">
        <div class="vocab-drawer-header">
          <div class="vocab-drawer-title-cluster">
            <span class="telemetry-label">${t('reading.lexical_target_footnote', undefined, 'Key Word · Note')}</span>
            <h3 class="vocab-drawer-word">${this.escapeHtml(info.targetWord)}</h3>
            <span class="vocab-drawer-pos">${this.escapeHtml(info.partOfSpeech)}${info.ipa ? ` • ${this.escapeHtml(info.ipa)}` : ''}</span>
          </div>
          <div class="vocab-drawer-actions">
            <button type="button" class="hud-btn btn-vocab-speak" title="${t('action.pronounce', undefined, 'Listen to pronunciation')}">${icon('volume')} ${t('common.listen', undefined, 'Listen')}</button>
            <button type="button" class="hud-btn btn-close-drawer" title="${t('reading.close_drawer_tooltip', undefined, 'Close drawer')}" aria-label="${t('reading.close_drawer_aria', undefined, 'Close vocabulary drawer')}">${t('common.close_cross', undefined, '✕ Close')}</button>
          </div>
        </div>
        <div class="vocab-drawer-body">
          <div class="vocab-drawer-field">
            <span class="vocab-field-label">${t('reading.english_definition', undefined, 'ENGLISH DEFINITION')}</span>
            <p class="vocab-field-value">${this.escapeHtml(info.definition)}</p>
          </div>
          <div class="vocab-drawer-field vocab-vietnamese-field">
            <span class="vocab-field-label">${t('reading.vietnamese_meaning', undefined, 'VIETNAMESE MEANING')}</span>
            <p class="vocab-field-value vietnamese-meaning">${this.escapeHtml(info.vietnamese)}</p>
          </div>
          ${info.collocations && info.collocations.length > 0 ? `
            <div class="vocab-drawer-field">
              <span class="vocab-field-label">${t('reading.collocation_partners', undefined, 'COLLOCATION PARTNERS')}</span>
              <div class="vocab-colloc-tags">
                ${info.collocations.map(c => `<span class="colloc-pill">${this.escapeHtml(c)}</span>`).join('')}
              </div>
            </div>
          ` : ''}
          ${info.etymology ? `
            <div class="vocab-drawer-field">
              <span class="vocab-field-label">${t('reading.etymology_roots', undefined, 'ETYMOLOGY & ROOTS')}</span>
              <p class="vocab-field-value" style="font-size: var(--font-kicker); font-style: italic; color: var(--ink-muted);">${this.escapeHtml(info.etymology)}</p>
            </div>
          ` : ''}
          <div class="apple-modal-footer">
            <button type="button" class="apple-bottom-close-btn btn-close-drawer" aria-label="${t('common.close', undefined, 'Close')}">
              ${t('common.close', undefined, 'Close')}
            </button>
          </div>
        </div>
      </div>
    `;

    slot.querySelector('.btn-vocab-speak')?.addEventListener('click', () => {
      AudioSynthesizer.speak(info.targetWord);
    });

    slot.querySelectorAll('.btn-close-drawer').forEach(btn => {
      btn.addEventListener('click', () => {
        this.closeVocabDrawer();
      });
    });
  }

  private formatReadingTime(timeStr: string, compact: boolean = false): string {
    if (!timeStr) return '';
    const base = compact ? timeStr.replace(/\s*\([^)]*\)\s*$/, '').trim() : timeStr;
    return base
      .replace(/^([\d.]+)\.0\b/, "$1")
      .replace(/\bmin\b/i, t('common.minute_short', undefined, 'min'))
      .replace(/\(Intensive\)/i, `(${t('reading.mode_intensive_label', undefined, 'Intensive')})`)
      .replace(/\(Extensive\)/i, `(${t('reading.mode_extensive_label', undefined, 'Extensive')})`)
      .replace(/\s*@\s*\d+\s*WPM/i, "");
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  private renderPass1ColdRead(slot: Element, article: ReadingArticle, data: any): void {
    const rawParagraphs: string[] = Array.isArray(article.content)
      ? article.content
      : typeof article.content === 'string'
        ? (article.content as string).split('\n\n').filter(p => p.trim().length > 0)
        : [];

    // Combine markedLexicalTargets and mined target words
    const allTargets = [
      ...data.markedLexicalTargets,
      ...article.fourPassProtocol.pass3SentenceMining.map(m => m.targetWord)
    ];
    const uniqueTargets = Array.from(new Set(allTargets.map(t => t.trim()))).filter(t => t.length > 0);
    // Sort descending by length so longer multi-word collocations match first
    uniqueTargets.sort((a, b) => b.length - a.length);

    const highlightedContent = rawParagraphs.map(p => {
      let text = p;
      for (const target of uniqueTargets) {
        const escaped = target.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        const regex = new RegExp(`\\b(${escaped})\\b`, 'gi');
        const parts = text.split(/(<[^>]+>)/g);
        let markDepth = 0;
        for (let i = 0; i < parts.length; i++) {
          const part = parts[i];
          if (i % 2 === 1) {
            if (/^<mark\b/i.test(part)) markDepth += 1;
            else if (/^<\/mark>/i.test(part)) markDepth = Math.max(0, markDepth - 1);
          } else if (markDepth === 0) {
            parts[i] = part.replace(
              regex,
              `<mark class="reading-target-word vocab-target" data-word="${this.escapeHtml(target)}" title="${t('reading.word_tooltip_hint', undefined, 'Tap to view definition & Vietnamese meaning')}">$1</mark>`
            );
          }
        }
        text = parts.join('');
      }
      return `<p class="reading-paragraph">${text}</p>`;
    }).join('');

    slot.innerHTML = `
      <!-- Mobile Segmented Split-Screen Tab Switcher (<= 768px) -->
      <nav class="reading-mobile-tab-bar" role="tablist" aria-label="${t('reading.mobile_view_switcher_aria', undefined, 'Reading Mobile View Switcher')}">
        <button
          type="button"
          class="reading-mobile-tab-btn ${this.mobileActiveTab === 'text' ? 'is-active' : ''}"
          data-tab="text"
          role="tab"
          aria-selected="${this.mobileActiveTab === 'text'}"
        >
          ${icon('book', 14)} ${t('reading.tab_text', undefined, 'Reading Text')}
        </button>
        <button
          type="button"
          class="reading-mobile-tab-btn ${this.mobileActiveTab === 'analysis' ? 'is-active' : ''}"
          data-tab="analysis"
          role="tab"
          aria-selected="${this.mobileActiveTab === 'analysis'}"
        >
          ${icon('search', 14)} ${t('reading.tab_analysis', undefined, 'Analysis & Exercises')}
        </button>
      </nav>

      <div class="reading-pass1-layout" data-mobile-active="${this.mobileActiveTab}">
        <!-- Calm Document Reader (Strict 68ch measure & relaxed 1.72 line-height) -->
        <article class="calm-reader reading-text-pane">
          <header class="reading-header">
            <div class="reading-meta-row">
              <span class="reading-genre-pill">${this.escapeHtml(article.genre)}</span>
              <span class="reading-meta-dot">${t('reading.words_short', { count: article.wordCount }, `${article.wordCount} words`)} · ${this.formatReadingTime(article.readingTime)}</span>
            </div>
            <h2 class="reading-article-title">${this.escapeHtml(article.title)}</h2>
          </header>
          <div class="reading-body ${this.isFocusModeActive ? 'skim-focused' : ''}">
            ${highlightedContent}
          </div>

          <div class="pass-progression-bar">
            <button type="button" class="hud-btn btn-proceed-next reading-proceed-btn">
              ${t('reading.proceed_pass2', undefined, 'Proceed to Pass 2: Structure')} ${icon('arrowRight')}
            </button>
          </div>
        </article>

        <aside class="reading-sidebar-pane">
          <!-- Dedicated Vocabulary Drawer Slot (Desktop) -->
          <div class="vocab-drawer-slot reading-desktop-only"></div>

          <div class="reading-sidebar-card reading-gist-card">
            <div class="telemetry-label">${t('reading.thesis_gist', undefined, 'Thesis Gist')}</div>
            <p class="reading-gist-text">${data.thesisGist}</p>
          </div>

          <div class="reading-sidebar-card">
            <div class="telemetry-label">${t('reading.marked_targets', undefined, 'Key Vocabulary')} (${data.markedLexicalTargets.length})</div>
            <div class="reading-vocab-chips">
              ${(data.markedLexicalTargets || []).map((w: string) => `
                <button type="button" class="reading-vocab-chip" data-word="${this.escapeHtml(w)}">${this.escapeHtml(w)}</button>
              `).join('')}
            </div>
          </div>

          <div class="reading-sidebar-card">
            <div class="telemetry-label" style="margin-bottom: 10px;">${t('reading.comprehension_checks', undefined, 'COMPREHENSION CHECKS')}</div>
            <div class="reading-checks-list">
              ${data.comprehensionChecks.map((check: any, idx: number) => `
                <div class="comp-check-item">
                  <div class="comp-question">${idx + 1}. ${check.question}</div>
                  <details class="comp-answer-reveal">
                    <summary class="comp-reveal-summary">${t('reading.reveal_verification', undefined, 'Reveal Verification')}</summary>
                    <p class="comp-answer">${check.answer}</p>
                  </details>
                </div>
              `).join('')}
            </div>
          </div>
        </aside>
      </div>
    `;

    // Render initial drawer state
    const drawerSlot = slot.querySelector('.vocab-drawer-slot') as HTMLElement;
    if (drawerSlot) {
      if (this.activeVocabDrawerWord) {
        const info = this.getVocabInfo(this.activeVocabDrawerWord, article);
        this.renderVocabDrawerInto(drawerSlot, info);
      } else {
        this.renderVocabDrawerInto(drawerSlot, null);
      }
    }

    // Mobile Segmented Tab Switcher Buttons
    const mobileBtns = slot.querySelectorAll('.reading-mobile-tab-btn');
    mobileBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = (btn as HTMLElement).dataset.tab as 'text' | 'analysis';
        if (tab) {
          AudioSynthesizer.play('click');
          this.setMobileActiveTab(tab);
        }
      });
    });


    // Bind clickable vocabulary targets in reading text
    const vocabTargets = slot.querySelectorAll('.vocab-target');
    vocabTargets.forEach(el => {
      const word = (el as HTMLElement).dataset.word || el.textContent || '';
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this.openVocabDrawer(word);
      });
      el.addEventListener('keydown', (e) => {
        const ke = e as KeyboardEvent;
        if (ke.key === 'Enter' || ke.key === ' ') {
          ke.preventDefault();
          this.openVocabDrawer(word);
        }
      });
    });

    slot.querySelectorAll('.reading-vocab-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        const w = (btn as HTMLElement).dataset.word || '';
        if (w) this.openVocabDrawer(w);
      });
    });

    // Timer controls (mounted in .reading-topbar)
    const toggleTimerBtn = this.container.querySelector('.btn-toggle-timer');
    const toggleFocusBtn = slot.querySelector('.btn-toggle-focus');
    const timerText = this.container.querySelector('.timer-display-text');
    const readingBody = slot.querySelector('.reading-body');
    if (readingBody) {
      attachTapContent(readingBody as HTMLElement, '.reading-target-word', {
        onTap: (el) => {
          const w = el.dataset.word || el.textContent || '';
          if (w) AudioSynthesizer.speak(w);
        },
        onLongPress: (el) => {
          const w = el.dataset.word || el.textContent || '';
          if (w) this.openVocabDrawer(w);
        },
      });
    }
    const proceedBtn = slot.querySelector('.btn-proceed-next');

    toggleTimerBtn?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      if (this.isSkimTimerRunning) {
        if (this.skimTimerInterval) clearInterval(this.skimTimerInterval);
        this.isSkimTimerRunning = false;
        toggleTimerBtn.classList.remove('is-running');
      } else {
        this.isSkimTimerRunning = true;
        toggleTimerBtn.classList.remove('is-completed');
        toggleTimerBtn.classList.add('is-running');
        this.skimTimerInterval = setInterval(() => {
          if (this.skimSecondsRemaining > 0) {
            this.skimSecondsRemaining -= 1;
            if (timerText) timerText.textContent = `${String(Math.floor(this.skimSecondsRemaining / 60)).padStart(2, '0')}:${String(this.skimSecondsRemaining % 60).padStart(2, '0')}`;
          } else {
            clearInterval(this.skimTimerInterval);
            this.isSkimTimerRunning = false;
            AudioSynthesizer.play('chime');
            toggleTimerBtn.classList.remove('is-running');
            toggleTimerBtn.classList.add('is-completed');
          }
        }, 1000);
      }
    });

    toggleFocusBtn?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.isFocusModeActive = !this.isFocusModeActive;
      if (this.isFocusModeActive) {
        readingBody?.classList.add('skim-focused');
        toggleFocusBtn.classList.add('is-active');
        toggleFocusBtn.innerHTML = icon('eye') + ' ' + t('reading.unblur_detail', undefined, 'Unblur Detail');
      } else {
        readingBody?.classList.remove('skim-focused');
        toggleFocusBtn.classList.remove('is-active');
        toggleFocusBtn.innerHTML = icon('target') + ' ' + t('reading.focus_headings', undefined, 'Focus Headings');
      }
    });

    proceedBtn?.addEventListener('click', () => {
      this.clearSkimTimer();
      this.currentPass = 2;
      AudioSynthesizer.play('click');
      this.render();
    });
  }

  private renderPass2SyntaxDissection(slot: Element, dissections: any[]): void {
    slot.innerHTML = `
      <div class="reading-syntax-layout">
        <div class="syntax-intro-bar">
          <span class="telemetry-label">${t('reading.pass2_kicker', undefined, 'Pass 2 · Sentence Structure')}</span>
          <p class="syntax-subtitle">${t('reading.pass2_sub', undefined, 'Breaking down main Subject-Verb-Object cores and subordinate clauses.')}</p>
        </div>
        <div class="syntax-cards-grid">
          ${dissections.map((d, idx) => `
            <div class="syntax-card">
              <div class="syntax-header">
                <span class="telemetry-label">${t('reading.dissection_n', { n: `0${idx + 1}` }, `Sentence 0${idx + 1}`)}</span>
              </div>
              <blockquote class="syntax-sentence" style="max-width: 68ch; line-height: 1.62;">"${d.sentence}"</blockquote>

              <div class="syntax-svo-breakdown">
                <div class="svo-field">
                  <span class="svo-label">${t('reading.svo_subject', undefined, 'SUBJECT')}</span>
                  <span class="svo-value">${d.coreSVO.subject}</span>
                </div>
                <div class="svo-field">
                  <span class="svo-label">${t('reading.svo_predicate', undefined, 'VERB')}</span>
                  <span class="svo-value">${d.coreSVO.verb}</span>
                </div>
                <div class="svo-field">
                  <span class="svo-label">${t('reading.svo_object', undefined, 'OBJECT / COMPLEMENT')}</span>
                  <span class="svo-value">${d.coreSVO.objectOrComplement}</span>
                </div>
              </div>

              ${d.subordinateClauses && d.subordinateClauses.length > 0 ? `
                <div class="syntax-clauses-box">
                  <div class="telemetry-label" style="margin-bottom: 8px;">${t('reading.sub_clauses', undefined, 'Subordinate Clauses')}</div>
                  ${d.subordinateClauses.map((c: any) => `
                    <div class="sub-clause-item">
                      <div class="clause-type">${c.type}</div>
                      <div class="clause-text">"${c.clause}"</div>
                      <div class="clause-func">${c.function}</div>
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              <div class="syntax-rhetoric-box">
                <span class="telemetry-label">${t('reading.rhetoric_analysis', undefined, 'Why It Works')}</span>
                <p class="syntax-analysis-text" style="max-width: 68ch; line-height: 1.5;">${d.syntacticAnalysis}</p>
              </div>
            </div>
          `).join('')}
        </div>

        <div class="pass-progression-bar">
          <button class="hud-btn btn-proceed-next" style="padding: 8px 16px; font-weight: 700;">
            ${t('reading.proceed_pass3', undefined, 'Proceed to Pass 3: Vocabulary')} ${icon('arrowRight')}
          </button>
        </div>
      </div>
    `;

    slot.querySelector('.btn-proceed-next')?.addEventListener('click', () => {
      this.currentPass = 3;
      AudioSynthesizer.play('click');
      this.render();
    });
  }

  private renderPass3SentenceMining(slot: Element, articleCards: any[]): void {
    const articleId = this.articles[this.currentArticleIndex].id;
    if (this.miningQueue?.articleId !== articleId) {
      this.miningQueue = { articleId, cards: articleCards };
      this.miningCardIndex = 0;
    }
    const miningCards = this.miningQueue!.cards;
    if (this.miningCardIndex >= miningCards.length) this.miningCardIndex = 0;
    if (miningCards.length === 0) {
      slot.innerHTML = `<div class="empty-state-notice"><div class="telemetry-label">${t('reading.no_mining', undefined, 'NO VOCABULARY CARDS')}</div></div>`;
      return;
    }

    const item = miningCards[this.miningCardIndex];
    slot.innerHTML = `
      <div class="reading-mining-layout">
        <div class="mining-card-mount"></div>

        <div class="pass-progression-bar" style="margin-top: 16px;">
          <button class="hud-btn btn-proceed-next" style="padding: 8px 16px; font-weight: 700;">
            ${t('reading.proceed_pass4', undefined, 'Proceed to Pass 4: Summary')} ${icon('arrowRight')}
          </button>
        </div>
      </div>
    `;

    const cardMount = slot.querySelector('.mining-card-mount');
    if (!cardMount) return;

    const srsState = StorageManager.getCardState(item.id);
    let statusBadge: 'NEW' | 'REVIEW' | 'MASTERED' = 'NEW';
    if (srsState) {
      statusBadge = srsState.repetitions >= 3 ? 'MASTERED' : 'REVIEW';
    }

    this.currentCardHandle = AtomicCard.create({
      id: item.id,
      pillar: 'READ',
      category: `${t('reading.word_card', undefined, 'WORD')} · ${item.partOfSpeech.toUpperCase()}`,
      indexStr: `${this.miningCardIndex + 1} / ${miningCards.length}`,
      statusBadge,
      front: {
        promptLabel: t('reading.word_card_prompt', undefined, 'WHAT DOES IT MEAN HERE?'),
        mainText: item.targetWord,
        subText: `"${item.contextSentence}"`
      },
      back: {
        promptLabel: t('reading.word_card_answer', undefined, 'MEANING & ORIGIN'),
        definition: item.definition,
        vietnamese: item.vietnamese,
        example: item.contextSentence,
        subText: `${t('vocab.lbl_collocates', undefined, 'Collocates')}: ${item.collocations.join(', ')} • ${item.etymology}`,
        ipa: item.ipa
      },
      audioText: item.targetWord,
      onRate: (rating: 'again' | 'good') => {
        this.handleRate(item.id, rating);
      }
    });

    cardMount.appendChild(this.currentCardHandle.element);

    slot.querySelector('.btn-proceed-next')?.addEventListener('click', () => {
      this.currentPass = 4;
      AudioSynthesizer.play('click');
      this.render();
    });
  }

  private handleRate(cardId: string, rating: 'again' | 'good'): void {
    const srsState = StorageManager.getCardState(cardId);
    const nextCardState = SRSEngine.rateCard(srsState, cardId, rating);
    StorageManager.setCardState(cardId, nextCardState);

    const queue = this.miningQueue;
    if (!queue) return;
    if (rating === 'again' && queue.cards.length > 1) {
      queue.cards = SRSEngine.requeue(queue.cards, this.miningCardIndex);
    } else if (rating === 'good') {
      this.miningCardIndex += 1;
    }
    if (this.miningCardIndex >= queue.cards.length) {
      // Every word is done: go on to the summary
      this.miningQueue = null;
      this.miningCardIndex = 0;
      this.switchPass(4);
      return;
    }
    const slot = this.container.querySelector('.reading-content-slot');
    if (slot) {
      const article = this.articles[this.currentArticleIndex];
      this.renderPass3SentenceMining(slot, article.fourPassProtocol.pass3SentenceMining);
    }
  }

  private renderPass4Synthesis(slot: Element, synthesis: any): void {
    slot.innerHTML = `
      <div class="reading-synthesis-layout">
        <div class="synthesis-card">
          <div class="telemetry-label">${t('reading.pass4_precis_label', undefined, 'Pass 4 · 50-Word Model Summary')}</div>
          <blockquote class="synthesis-precis-box" style="max-width: 68ch; line-height: 1.62;">
            ${synthesis.modelPrécis}
          </blockquote>
          <div class="synthesis-meta">
            ${t('reading.pass4_word_meta', { count: `<span class="telemetry-value">${synthesis.modelPrécis.split(/\s+/).length}</span>` }, `Length: ~<span class="telemetry-value">${synthesis.modelPrécis.split(/\s+/).length}</span> words`)}
          </div>
        </div>

        <div class="synthesis-card">
          <div class="telemetry-label">${t('reading.integrated_vocab', undefined, 'Target Vocabulary Used')}</div>
          <div class="reading-tag-cloud" style="margin-top: 12px;">
            ${synthesis.incorporatedVocabulary.map((v: string) => `<span class="reading-tag active">${v}</span>`).join('')}
          </div>
        </div>

        <div class="synthesis-card">
          <div class="telemetry-label">${t('reading.reconstruction_prompt_label', undefined, 'Reverse-Engineering Reconstruction Prompt')}</div>
          <p class="synthesis-reconstruction-prompt" style="max-width: 68ch; line-height: 1.62;">
            ${synthesis.reconstructionPrompt || 'Close this dossier. In your notebook or writing buffer, reconstruct the central thesis of the article in exactly 3 complex sentences utilizing at least 3 of the mined vocabulary items.'}
          </p>
          <div style="margin-top: 16px;">
            <button class="hud-btn btn-finish-reading" style="width: 100%; min-height: 44px; display: inline-flex; align-items: center; justify-content: center; padding: 10px 20px; font-weight: 700; background: var(--accent-gold); color: var(--bg-canvas); border: none; border-radius: var(--radius-btn, 10px); box-shadow: var(--shadow-glow);">
              ${t('reading.btn_complete_pass', undefined, 'Complete Intensive Pass & Log to Record')}
            </button>
          </div>
        </div>
      </div>
    `;

    slot.querySelector('.btn-finish-reading')?.addEventListener('click', () => {
      AudioSynthesizer.play('absorb');
      SkillTreeEngine.advanceBranchMastery('reading', this.activeLevel, 10);
      if (this.onBatchComplete) {
        this.onBatchComplete();
      }
    });
  }

  public handleGlobalKey(key: string): boolean {
    if (key === 'Escape' && this.activeVocabDrawerWord) {
      this.closeVocabDrawer();
      return true;
    }

    // Guard if focus is inside tabs or stepper buttons
    const active = document.activeElement;
    if (active?.closest('.reading-pass-stepper') || active?.closest('.article-tabs')) {
      return true;
    }

    if (this.currentPass === 3 && this.currentCardHandle) {
      if (key === 'ArrowRight' || key === 'l') {
        const article = this.articles[this.currentArticleIndex];
        const cards = article.fourPassProtocol.pass3SentenceMining;
        this.miningCardIndex = (this.miningCardIndex + 1) % cards.length;
        const slot = this.container.querySelector('.reading-content-slot');
        if (slot) this.renderPass3SentenceMining(slot, cards);
        return true;
      }
      if (key === 'ArrowLeft' || key === 'h') {
        const article = this.articles[this.currentArticleIndex];
        const cards = article.fourPassProtocol.pass3SentenceMining;
        this.miningCardIndex = (this.miningCardIndex - 1 + cards.length) % cards.length;
        const slot = this.container.querySelector('.reading-content-slot');
        if (slot) this.renderPass3SentenceMining(slot, cards);
        return true;
      }
      if (key === ' ') {
        this.currentCardHandle.flip();
        return true;
      }
      if (key === '1') {
        this.currentCardHandle.rate('again');
        return true;
      }
      if (key === '2') {
        this.currentCardHandle.rate('good');
        return true;
      }
    } else {
      // In passes 1, 2, 4 (or pass 3 without card handle), Arrow keys cycle passes 1-4
      if (key === 'ArrowRight') {
        const nextPass = (this.currentPass % 4 + 1) as ReadingPass;
        this.switchPass(nextPass);
        return true;
      }
      if (key === 'ArrowLeft') {
        const prevPass = (this.currentPass === 1 ? 4 : this.currentPass - 1) as ReadingPass;
        this.switchPass(prevPass);
        return true;
      }
    }
    return false;
  }

  public teardown(): void {
    this.clearSkimTimer();
    this.extensiveReader.destroy();
    this.closeVocabDrawer();
    this.currentCardHandle = null;
  }
}
