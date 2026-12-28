/**
 * WIDGET BRIDGE
 * 100% Offline bridge between English Singularity Web Telemetry & Android Native Widget.
 * Communicates via window.AndroidWidgetBridge injected by MainActivity.java.
 */

import { getToday } from './progress';
import { ProgressionEngine } from './progression-engine';
import { StorageManager } from '../utils/storage';
import { SRSEngine } from './srs-engine';
import { I18n, LOCALE_EVENT } from './i18n';
import { NotificationCatalog } from './notification-catalog';
import { getDiscoveryTier } from './progressive-guide';
import { getAppSkin } from './app-skin';
import { AccentThemeManager } from './accent-theme';
import { wordForCard, ensureDeckIndex } from './saved-words';

declare global {
  interface Window {
    AndroidWidgetBridge?: {
      updateWidgetData(json: string): void;
      postNotification?(title: string, body: string, route: string): void;
      scheduleNotification?(title: string, body: string, route: string, delayMs: number): void;
      consumeWidgetQuizScore?(): number;
      isTtsAvailable?(): boolean;
      speakText?(text: string, langTag: string, rate: number, pitch: number, utteranceId: string): void;
      stopSpeak?(): void;
    };
    __onNativeTtsEvent?: (utteranceId: string, eventType: string) => void;
  }
}

export interface WidgetCustomWord {
  word: string;
  phonetic?: string;
  meaning?: string;
  definition?: string;
  vietnamese?: string;
  example?: string;
  tags?: string;
}

export interface WidgetPayload {
  streak: number;
  progress: string;
  word?: string;
  phonetic?: string;
  meaning?: string;
  example?: string;
  tags?: string;
  words?: WidgetCustomWord[];
  notification_hook?: string;
  notification_tip?: string;
  locale?: string;
  /** Visual style and accent colour, so the widget looks like the app */
  skin?: string;
  accent?: string;
  level?: number;
  cefr_level?: string;
  guide_tier?: 1 | 2 | 3;
  reviews_count?: number;
  completed_quests?: number;
  quests_total?: number;
  quests?: {
    title: string;
    completed: boolean;
    category: string;
  }[];
}

const FALLBACK_WORDS: WidgetCustomWord[] = [
  {
    word: 'Ephemeral',
    phonetic: '/ɪˈfem.ər.əl/ • adj',
    definition: 'Lasting for only a short period of time; fleeting or transient.',
    vietnamese: 'ngắn ngủi, chóng qua',
    example: '"Fame in the digital era is intensely ephemeral, vanishing as swiftly as it emerges."',
    tags: 'Collocations: ephemeral nature, ephemeral pleasure  •  Synonyms: transient, fleeting'
  },
  {
    word: 'Ubiquitous',
    phonetic: '/juːˈbɪk.wɪ.təs/ • adj',
    definition: 'Present, appearing, or found everywhere simultaneously.',
    vietnamese: 'có ở khắp nơi',
    example: '"Mobile devices have become ubiquitous in daily modern life."',
    tags: 'Collocations: ubiquitous presence, ubiquitous influence  •  Synonyms: omnipresent, pervasive'
  },
  {
    word: 'Paradigm',
    phonetic: '/ˈpær.ə.daɪm/ • n',
    definition: 'A typical example, pattern, model, or conceptual framework.',
    vietnamese: 'mô hình, khuôn mẫu',
    example: '"The shift marked an entirely new paradigm in economic thought."',
    tags: 'Collocations: paradigm shift, dominant paradigm  •  Synonyms: archetype, model, standard'
  },
  {
    word: 'Salient',
    phonetic: '/ˈseɪ.li.ənt/ • adj',
    definition: 'Most noticeable, prominent, or of pivotal importance.',
    vietnamese: 'nổi bật nhất, đáng chú ý nhất',
    example: '"She highlighted the salient features of the academic proposal."',
    tags: 'Collocations: salient point, salient feature  •  Synonyms: prominent, conspicuous, pivotal'
  },
  {
    word: 'Mitigate',
    phonetic: '/ˈmɪt.ɪ.ɡeɪt/ • v',
    definition: 'Make less severe, serious, painful, or damaging.',
    vietnamese: 'làm nhẹ bớt, giảm bớt',
    example: '"Stringent safeguards mitigate systemic failure risk."',
    tags: 'Collocations: mitigate risk, mitigate impact  •  Synonyms: alleviate, attenuate, reduce'
  },
  {
    word: 'Juxtapose',
    phonetic: '/ˌdʒʌk.stəˈpəʊz/ • v',
    definition: 'Place close together for contrasting effect.',
    vietnamese: 'đặt cạnh nhau để so sánh',
    example: '"The essay juxtaposes urban decay with modern technology."',
    tags: 'Collocations: juxtapose with, starkly juxtaposed  •  Synonyms: compare, contrast, collate'
  },
  {
    word: 'Plausible',
    phonetic: '/ˈplɔː.zə.bəl/ • adj',
    definition: 'Reasonable or probable; having an appearance of truth.',
    vietnamese: 'nghe hợp lý, có thể đúng',
    example: '"The investigator offered a plausible explanation for the anomaly."',
    tags: 'Collocations: plausible explanation, highly plausible  •  Synonyms: credible, believable'
  },
  {
    word: 'Exacerbate',
    phonetic: '/ɪɡˈzæs.ə.beɪt/ • v',
    definition: 'Make a problem, bad situation, or negative feeling worse.',
    vietnamese: 'làm cho tệ hơn',
    example: '"Budget cutbacks will exacerbate the existing labor shortage."',
    tags: 'Collocations: exacerbate tension, exacerbate crisis  •  Synonyms: aggravate, worsen'
  },
  {
    word: 'Proponent',
    phonetic: '/prəˈpəʊ.nənt/ • n',
    definition: 'A person who advocates a theory, proposal, or course of action.',
    vietnamese: 'người ủng hộ',
    example: '"He was an articulate proponent of sustainable clean energy."',
    tags: 'Collocations: leading proponent, vocal proponent  •  Synonyms: advocate, champion'
  },
  {
    word: 'Pragmatic',
    phonetic: '/præɡˈmæt.ɪk/ • adj',
    definition: 'Dealing with things sensibly and realistically based on practical results.',
    vietnamese: 'thực tế, thực dụng',
    example: '"They adopted a pragmatic approach to resolve the complex dilemma."',
    tags: 'CEFR: C1  •  Collocations: pragmatic approach, pragmatic solution'
  }
];

const STARTER_WORDS: WidgetCustomWord[] = [
  {
    word: 'Adapt',
    phonetic: '/əˈdæpt/ • v',
    definition: 'To change your behavior or ideas to fit a new situation.',
    vietnamese: 'thích nghi, điều chỉnh cho phù hợp',
    example: '"Students adapt quickly when practice stays short and clear."',
    tags: 'CEFR: B1  •  Collocations: adapt to, adapt quickly'
  },
  {
    word: 'Focus',
    phonetic: '/ˈfəʊ.kəs/ • v/n',
    definition: 'To give full attention to one specific task or idea.',
    vietnamese: 'tập trung, trọng tâm',
    example: '"Five minutes of focus builds stronger memory than one tired hour."',
    tags: 'CEFR: A2  •  Collocations: stay focused, main focus'
  },
  {
    word: 'Improve',
    phonetic: '/ɪmˈpruːv/ • v',
    definition: 'To become better or make something better step by step.',
    vietnamese: 'cải thiện, tiến bộ hơn',
    example: '"Reading aloud each morning will steadily improve your fluency."',
    tags: 'CEFR: A2  •  Collocations: improve skills, steadily improve'
  },
  {
    word: 'Reliable',
    phonetic: '/rɪˈlaɪ.ə.bəl/ • adj',
    definition: 'Able to be trusted to work well or do what is promised.',
    vietnamese: 'đáng tin cậy, ổn định',
    example: '"A daily 5-card habit is the most reliable way to build vocabulary."',
    tags: 'CEFR: B1  •  Collocations: reliable method, reliable source'
  },
  {
    word: 'Explore',
    phonetic: '/ɪkˈsplɔːr/ • v',
    definition: 'To examine or try out a new subject, place, or skill.',
    vietnamese: 'khám phá, tìm hiểu',
    example: '"You can explore extra labs whenever you feel ready."',
    tags: 'CEFR: A2  •  Collocations: explore ideas, explore further'
  },
  {
    word: 'Balance',
    phonetic: '/ˈbæl.əns/ • n/v',
    definition: 'A steady state where different parts exist in healthy amounts.',
    vietnamese: 'sự cân bằng, giữ cân đối',
    example: '"Good communication keeps a clear balance between speed and accuracy."',
    tags: 'CEFR: B1  •  Collocations: strike a balance, healthy balance'
  },
  {
    word: 'Clarify',
    phonetic: '/ˈklær.ɪ.faɪ/ • v',
    definition: 'To make an idea or statement easier to understand.',
    vietnamese: 'làm rõ, giải thích rõ ràng',
    example: '"One concrete example can clarify a difficult grammar rule."',
    tags: 'CEFR: B1  •  Collocations: clarify a point, help clarify'
  },
  {
    word: 'Curious',
    phonetic: '/ˈkjʊə.ri.əs/ • adj',
    definition: 'Eager to learn, ask questions, or understand new things.',
    vietnamese: 'tò mò, ham học hỏi',
    example: '"Curious learners notice useful phrases in everyday conversations."',
    tags: 'CEFR: A2  •  Collocations: stay curious, curious mind'
  },
  {
    word: 'Support',
    phonetic: '/səˈpɔːt/ • v/n',
    definition: 'To help, encourage, or give evidence for something.',
    vietnamese: 'hỗ trợ, ủng hộ, dẫn chứng',
    example: '"Short hints support recall without giving away the answer too soon."',
    tags: 'CEFR: A2  •  Collocations: support an argument, daily support'
  },
  {
    word: 'Effective',
    phonetic: '/ɪˈfek.tɪv/ • adj',
    definition: 'Producing the result you want clearly and successfully.',
    vietnamese: 'hiệu quả, có tác dụng tốt',
    example: '"Active recall is far more effective than passively rereading notes."',
    tags: 'CEFR: B1  •  Collocations: effective habit, cost-effective'
  }
];

export class WidgetBridge {
  private static instance: WidgetBridge | null = null;
  private lastSyncTime: number = 0;
  private lastWord?: WidgetCustomWord;
  private collocationMap: Map<string, any> | null = null;
  private lexiconDict: Record<string, any> | null = null;
  private dataLoadPromise: Promise<void> | null = null;

  private ensureDataLoaded(): void {
    if (this.collocationMap && this.lexiconDict) return;
    if (this.dataLoadPromise) return;
    this.dataLoadPromise = Promise.all([
      import('../assets/data/collocations.json'),
      import('../assets/data/lexicon-dictionary.json'),
      typeof ensureDeckIndex === 'function' ? ensureDeckIndex().catch(() => undefined) : Promise.resolve(),
    ])
      .then(([collocMod, lexMod]) => {
        const map = new Map<string, any>();
        const list = (collocMod as any).default ?? collocMod;
        if (Array.isArray(list)) {
          for (const item of list) {
            if (item && item.id) map.set(item.id, item);
          }
        }
        this.collocationMap = map;
        this.lexiconDict = ((lexMod as any).default ?? lexMod ?? {}) as Record<string, any>;
        this.lastSyncTime = 0;
        this.sync(this.lastWord);
      })
      .catch((err) => {
        this.dataLoadPromise = null;
        console.warn('[WidgetBridge] Failed to load dictionary data:', err);
      });
  }

  public static getInstance(): WidgetBridge {
    if (!WidgetBridge.instance) {
      WidgetBridge.instance = new WidgetBridge();
    }
    return WidgetBridge.instance;
  }

  private constructor() {
    this.initListeners();
  }

  private initListeners(): void {
    // Check and claim any pending quiz XP earned on the home screen widget
    this.claimWidgetQuizXp();

    // Sync on page load / visibility change (e.g., app resumed)
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
          this.sync();
        } else if (document.visibilityState === 'visible') {
          this.claimWidgetQuizXp();
        }
      });
    }

    // Custom event dispatch hook for card review / quest completion / locale toggle
    if (typeof window !== 'undefined') {
      window.addEventListener('eng:progress-update', () => {
        this.sync();
      });

      window.addEventListener('eng:guide-changed', () => {
        this.sync(this.lastWord);
      });

      window.addEventListener('eng:level-changed', () => {
        this.sync();
      });

      window.addEventListener('es:resume', () => {
        this.claimWidgetQuizXp();
        this.sync(this.lastWord);
      });

      // Real-time widget update on language change
      window.addEventListener(LOCALE_EVENT, () => {
        this.sync(this.lastWord);
      });

      window.addEventListener('eng:word-reviewed', ((e: CustomEvent) => {
        if (e.detail) {
          this.sync({
            word: e.detail.word,
            phonetic: e.detail.phonetic,
            meaning: e.detail.meaning,
            definition: e.detail.definition,
            vietnamese: e.detail.vietnamese,
            example: e.detail.example,
            tags: e.detail.tags
          });
        }
      }) as EventListener);
    }

    // Direct i18n subscriber fallback
    I18n.onLocaleChange(() => {
      this.sync(this.lastWord);
    });
  }

  /**
   * Consumes and awards any pending XP earned by answering quizzes on the phone widget.
   */
  public claimWidgetQuizXp(): void {
    if (typeof window !== 'undefined' && window.AndroidWidgetBridge?.consumeWidgetQuizScore) {
      try {
        const score = window.AndroidWidgetBridge.consumeWidgetQuizScore();
        if (score > 0) {
          const xp = score * 10;
          ProgressionEngine.addXP(xp);
          window.dispatchEvent(new CustomEvent('eng:progress-update'));
        }
      } catch (err) {
        console.warn('[WidgetBridge] Failed to claim widget quiz XP:', err);
      }
    }
  }

  /**
   * Builds an active queue of up to 15 personalized words for the widget
   * based on the learner's overdue SRS cards and current progress.
   */
  public getPersonalizedWordsQueue(isVi: boolean, useStarterPool: boolean = false): WidgetCustomWord[] {
    const queue: WidgetCustomWord[] = [];
    const seenWords = new Set<string>();
    const seenMeanings = new Set<string>();

    try {
      const states = StorageManager.loadState().cardStates || {};
      const saved: Record<string, any> = StorageManager.loadState().savedWords || {};
      const now = Date.now();
      // Sort by urgency: overdue first, then lowest repetitions (least mastered)
      const sortedCards = Object.entries(states)
        .sort((a, b) => {
          const aOverdue = a[1].dueDate <= now;
          const bOverdue = b[1].dueDate <= now;
          if (aOverdue && !bOverdue) return -1;
          if (!aOverdue && bOverdue) return 1;
          return (a[1].repetitions || 0) - (b[1].repetitions || 0);
        });

      const collocMap = this.collocationMap;
      const lexDict = this.lexiconDict;
      for (const [cardId] of sortedCards) {
        if (queue.length >= 15) break;
        if (collocMap && collocMap.has(cardId)) {
          const c = collocMap.get(cardId);
          const w = c.phrase || '';
          const vn = (c.vietnamese || '').trim();
          const def = (c.meaning || c.category || '').trim();
          const meaningKey = (def || vn).toLowerCase();
          if (w && def && !seenWords.has(w.toLowerCase()) && !seenMeanings.has(meaningKey)) {
            seenWords.add(w.toLowerCase());
            seenMeanings.add(meaningKey);
            const meaning = isVi && vn ? (def && def !== vn ? `${def}\n\n🇻🇳 ${vn}` : `🇻🇳 ${vn}`) : def;
            queue.push({
              word: w,
              phonetic: c.cefrLevel ? `[${c.cefrLevel}] • ${c.category || 'Collocation'}` : '',
              meaning,
              definition: def,
              vietnamese: vn,
              example: c.example ? `"${c.example}"` : '',
              tags: `CEFR: ${c.cefrLevel || 'B2'}  •  ${c.category || 'Academic'}`
            });
          }
        } else {
          // Vocabulary cards and saved words; other cards (grammar, listening) have no word
          const rawWord = (cardId.startsWith('lex-') ? cardId.slice(4).replace(/-/g, ' ') : wordForCard(cardId) ?? '').trim().toLowerCase();
          const lexEntry = rawWord ? (lexDict ? lexDict[rawWord] : undefined) ?? saved[cardId] : undefined;
          if (lexEntry) {
            const w = lexEntry.word || rawWord;
            const def = (lexEntry.definition || '').trim();
            const vn = (lexEntry.vietnamese || '').trim();
            const meaningKey = (def || vn).toLowerCase();
            if (w && def && !seenWords.has(w.toLowerCase()) && !seenMeanings.has(meaningKey)) {
              seenWords.add(w.toLowerCase());
              seenMeanings.add(meaningKey);
              const meaning = isVi && vn ? (def && def !== vn ? `${def}\n\n🇻🇳 ${vn}` : `🇻🇳 ${vn}`) : def;
              const collocText = Array.isArray(lexEntry.collocations) && lexEntry.collocations.length > 0
                ? `Collocations: ${lexEntry.collocations.slice(0, 3).join(', ')}`
                : '';
              queue.push({
                word: w.charAt(0).toUpperCase() + w.slice(1),
                phonetic: `${lexEntry.ipa || ''} • ${lexEntry.pos || 'vocab'}`.trim(),
                meaning,
                definition: def,
                vietnamese: vn,
                example: lexEntry.contextSentence ? `"${lexEntry.contextSentence}"` : '',
                tags: collocText || 'Source: Lexicon Notebook'
              });
            }
          }
        }
      }
    } catch (e) {
      console.warn('[WidgetBridge] Failed to load personalized SRS cards:', e);
    }

    // Complement with CEFR-matched curated fallback words to guarantee at least 10 words
    const fallbackPool = useStarterPool ? [...STARTER_WORDS, ...FALLBACK_WORDS] : FALLBACK_WORDS;
    for (const fb of fallbackPool) {
      if (queue.length >= 15) break;
      const baseDef = (fb.definition || fb.meaning || '').trim();
      const meaningKey = baseDef.toLowerCase();
      if (!seenWords.has(fb.word.toLowerCase()) && !seenMeanings.has(meaningKey)) {
        seenWords.add(fb.word.toLowerCase());
        seenMeanings.add(meaningKey);
        let meaning = baseDef;
        if (isVi && fb.vietnamese) {
          meaning = baseDef && baseDef !== fb.vietnamese ? `${baseDef}\n\n🇻🇳 ${fb.vietnamese}` : `🇻🇳 ${fb.vietnamese}`;
        }
        queue.push({
          word: fb.word,
          phonetic: fb.phonetic,
          meaning,
          definition: fb.definition,
          vietnamese: fb.vietnamese,
          example: fb.example,
          tags: fb.tags
        });
      }
    }

    return queue;
  }

  /**
   * Syncs latest learning telemetry to the Android native home screen widget.
   */
  public sync(customWord?: WidgetCustomWord): void {
    if (typeof window === 'undefined' || !window.AndroidWidgetBridge) {
      return;
    }

    this.claimWidgetQuizXp();

    if (customWord) {
      this.lastWord = customWord;
    }

    const now = Date.now();
    // Throttle rapid repeated sync calls to at most once per 300ms
    if (now - this.lastSyncTime < 300 && !customWord) {
      return;
    }
    this.lastSyncTime = now;

    try {
      const isVi = I18n.getLocale() === 'vi';
      let streak = 0;
      let level = 1;
      let completedQuests = 0;
      let questsLeft = 3;
      let questItems: { title: string; completed: boolean; category: string }[] = [];

      try {
        const prog = ProgressionEngine.getInstance().getState();
        streak = prog.streak;
        level = prog.level || 1;
        const { tasks, left } = getToday();
        questsLeft = left;
        completedQuests = tasks.length - left;
        questItems = tasks.map(task => ({ title: task.label, completed: task.ok, category: task.route }));
      } catch {
        streak = StorageManager.getStreak();
      }

      let dueCount = 0;
      try {
        const states = StorageManager.loadState().cardStates;
        dueCount = SRSEngine.getDueCount(states);
      } catch {
        dueCount = 0;
      }

      // Generate attractive dynamic progress hook for the widget
      const hook = NotificationCatalog.getWidgetAlertHook({
        dueCount,
        streak,
        questsLeft,
        completedQuests,
        level
      }, isVi ? 'vi' : 'en');

      const curiosityTip = NotificationCatalog.getWidgetCuriosityTip(isVi ? 'vi' : 'en');

      const appState = StorageManager.loadState();
      const cefrLevel = appState.learnerLevel || 'A1';
      const reviewsCount = appState.totalCardsReviewed || 0;
      const guideTier = getDiscoveryTier();
      const useStarterPool = guideTier === 1 && (cefrLevel === 'A1' || cefrLevel === 'A2' || cefrLevel === 'B1');

      if ((!this.collocationMap || !this.lexiconDict) && Object.keys(appState.cardStates || {}).length > 0) {
        this.ensureDataLoaded();
      }

      const personalizedQueue = this.getPersonalizedWordsQueue(isVi, useStarterPool);
      if (customWord && customWord.word) {
        personalizedQueue.unshift(customWord);
      }

      const payload: WidgetPayload = {
        notification_tip: `${curiosityTip.kicker}: ${curiosityTip.text}`,
        streak,
        progress: hook,
        notification_hook: hook,
        locale: isVi ? 'vi' : 'en',
        skin: getAppSkin(),
        accent: AccentThemeManager.getTheme(),
        level,
        cefr_level: cefrLevel,
        guide_tier: guideTier,
        reviews_count: reviewsCount,
        completed_quests: completedQuests,
        quests_total: questItems.length > 0 ? questItems.length : 3,
        quests: questItems,
        words: personalizedQueue
      };

      const defaultFallback = useStarterPool ? STARTER_WORDS[0] : FALLBACK_WORDS[0];
      const wordToSync = customWord || this.lastWord || personalizedQueue[0] || defaultFallback;
      if (wordToSync && wordToSync.word) {
        payload.word = wordToSync.word;
        payload.phonetic = wordToSync.phonetic || '';

        const baseDef = wordToSync.definition || wordToSync.meaning || '';
        let meaning = baseDef;
        if (isVi && wordToSync.vietnamese) {
          if (baseDef && baseDef !== wordToSync.vietnamese) {
            meaning = `${baseDef}\n\n🇻🇳 ${wordToSync.vietnamese}`;
          } else {
            meaning = `🇻🇳 ${wordToSync.vietnamese}`;
          }
        }
        payload.meaning = meaning;
        payload.example = wordToSync.example || '';
        payload.tags = wordToSync.tags || '';
      }

      window.AndroidWidgetBridge.updateWidgetData(JSON.stringify(payload));
    } catch (err) {
      console.warn('[WidgetBridge] Failed to update Android widget:', err);
    }
  }
}

// Convenience global trigger
export function syncAndroidWidget(customWord?: WidgetCustomWord): void {
  WidgetBridge.getInstance().sync(customWord);
}
