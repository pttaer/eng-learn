/**
 * EscapePathEngine: Deprogramming Vietnamese Exam Habits into Spontaneous Autonomous Acquisition.
 *
 * Implements 4-stage cognitive deprogramming:
 * 1. Contrastive L1 Spotting (Calque Radar) - identifies L1 negative transfer traps under time pressure
 * 2. Timed Chunk Jigsaw (Anti-Linear Assembly) - breaks word-by-word translation using multi-word lexical chunks
 * 3. Anti-Template De-Slop Studio - converts Band 5.5 cram-school templates into Band 8.5+ authentic English
 * 4. World Englishes & Connected Speech Demasking - ear-tuner across US, UK, AU, and Indian accents + ghost words
 *
 * 100% offline, zero external LLM dependencies.
 */

import { AccentCadenceType } from './audio-synthesizer';
import { t } from './i18n';
import { ProgressionEngine } from './progression-engine';

export interface ContrastiveToken {
  text: string;
  isFault: boolean;
  faultExplanation?: string;
  faultExplanationVi?: string;
  replacement?: string;
}

export interface ContrastiveSpottingItem {
  id: string;
  title: string;
  cefr: 'B2' | 'C1' | 'C2';
  timeLimitSec: number;
  contextPrompt: string;
  tokens: ContrastiveToken[];
  contrastiveL1Rationale: string;
}

export interface ChunkJigsawItem {
  id: string;
  title: string;
  cefr: 'B2' | 'C1' | 'C2';
  timeLimitSec: number;
  communicativeGoal: string;
  correctOrder: string[];
  distractors: string[];
  grammaticalFrameNote: string;
  grammaticalFrameNoteVi: string;
  vietnameseContrast: string;
}

export interface AntiTemplateParaphraseItem {
  id: string;
  title: string;
  cefr: 'C1' | 'C2';
  bloatedSentence: string;
  detectedCliche: string;
  catalystKeyword: string;
  maxWordCount: number;
  exemplaryRewrite: string;
  forbiddenPhrases: string[];
  requiredConcepts: string[];
  vietnameseAnalysis: string;
}

export interface AccentComparisonItem {
  id: string;
  title: string;
  utterance: string;
  audioPrompt: string;
  divergenceFeatures: Array<{
    word: string;
    us: string;
    uk: string;
    au: string;
    in: string;
    featureNote: string;
  }>;
  cadences: Record<string, { label: string; accentId: AccentCadenceType; ipa: string; characteristics: string }>;
}

export interface GhostWordToken {
  index: number;
  word: string;
  citationIpa: string;
  connectedIpa: string;
  reductionType: 'weak_form' | 'elision' | 'catenation' | 'assimilation';
  explanation: string;
}

export interface GhostWordDemaskingItem {
  id: string;
  title: string;
  fullSentence: string;
  audioText: string;
  ghostTokens: GhostWordToken[];
  pedagogicalTip: string;
}

export const ESCAPE_SPOTTING_BANK: ContrastiveSpottingItem[] = [
  {
    id: 'spot-existential-01',
    title: 'Existential Trap: Locations Possessing Entities',
    cefr: 'B2',
    timeLimitSec: 8,
    contextPrompt: 'Tap the word that sounds translated from Vietnamese:',
    tokens: [
      { text: 'In', isFault: false },
      { text: 'the', isFault: false },
      { text: 'central', isFault: false },
      { text: 'business', isFault: false },
      { text: 'district', isFault: false },
      {
        text: 'has',
        isFault: true,
        faultExplanation: 'Locations cannot possess entities. Vietnamese "có" must be translated as "there are", not "has".',
        faultExplanationVi: 'Chủ ngữ của "has" phải là người hoặc vật sở hữu thứ gì đó. "In the central business district" chỉ là cụm chỉ nơi chốn nên không đi với "has" được.',
        replacement: 'there are'
      },
      { text: 'multiple', isFault: false },
      { text: 'pedestrian', isFault: false },
      { text: 'boulevards.', isFault: false }
    ],
    contrastiveL1Rationale: 'Tiếng Việt nói "Ở khu trung tâm có nhiều phố đi bộ". Để nói ở đâu có cái gì, tiếng Anh dùng "There are", không dùng "has".'
  },
  {
    id: 'spot-dual-conj-02',
    title: 'Dual Conjunction Correlative Trap',
    cefr: 'B2',
    timeLimitSec: 8,
    contextPrompt: 'Spot the redundant connector in this academic summary:',
    tokens: [
      { text: 'Although', isFault: false },
      { text: 'the', isFault: false },
      { text: 'algorithm', isFault: false },
      { text: 'converged', isFault: false },
      { text: 'rapidly,', isFault: false },
      {
        text: 'but',
        isFault: true,
        faultExplanation: 'Subordinating "Although" already establishes the contrast. Coordinating "but" is strictly forbidden.',
        faultExplanationVi: '"Although" ở đầu câu đã nói rõ hai vế trái ngược nhau. Thêm "but" là nói ý đó hai lần, nên bạn bỏ "but" đi.',
        replacement: ''
      },
      { text: 'the', isFault: false },
      { text: 'precision', isFault: false },
      { text: 'decayed.', isFault: false }
    ],
    contrastiveL1Rationale: 'Tiếng Việt nói "Mặc dù... nhưng...". Tiếng Anh chỉ dùng một trong hai từ: "although" hoặc "but".'
  },
  {
    id: 'spot-polysemy-open-03',
    title: 'Polysemy Mismatch: Electrical Aperture',
    cefr: 'B2',
    timeLimitSec: 8,
    contextPrompt: 'Spot the mechanical translation of "mở":',
    tokens: [
      { text: 'Before', isFault: false },
      { text: 'the', isFault: false },
      { text: 'presentation,', isFault: false },
      { text: 'please', isFault: false },
      {
        text: 'open',
        isFault: true,
        faultExplanation: 'Physical containers or doors "open"; electrical circuits are "turned on" or "switched on".',
        faultExplanationVi: '"Open the projector" nghe như mở nắp máy chiếu ra. Muốn máy chạy thì nói "turn on" hoặc "switch on".',
        replacement: 'turn on'
      },
      { text: 'the', isFault: false },
      { text: 'projector', isFault: false },
      { text: 'immediately.', isFault: false }
    ],
    contrastiveL1Rationale: 'Tiếng Việt "mở" được cả cửa lẫn máy chiếu. Tiếng Anh dùng "open" cho cửa, hộp, sách; còn máy móc, đèn đóm thì dùng "turn on".'
  },
  {
    id: 'spot-zero-copula-04',
    title: 'Zero Copula with Stative Adjectives',
    cefr: 'B2',
    timeLimitSec: 8,
    contextPrompt: 'Spot the missing predicate link:',
    tokens: [
      { text: 'The', isFault: false },
      { text: 'proposed', isFault: false },
      { text: 'fiscal', isFault: false },
      { text: 'amendment', isFault: false },
      {
        text: 'very',
        isFault: true,
        faultExplanation: 'Vietnamese adjectives act as verbal predicates ("rất khả thi"), but English adjectives require the copula "is".',
        faultExplanationVi: 'Câu này chưa có động từ. "Feasible" là tính từ, không đứng ngay sau chủ ngữ được, nên trước "very" phải có "is".',
        replacement: 'is very'
      },
      { text: 'feasible', isFault: false },
      { text: 'under', isFault: false },
      { text: 'current', isFault: false },
      { text: 'market', isFault: false },
      { text: 'conditions.', isFault: false }
    ],
    contrastiveL1Rationale: 'Tiếng Việt nói "Đề xuất rất khả thi" là đủ câu. Tiếng Anh cần thêm "is" trước tính từ: "The amendment IS very feasible".'
  },
  {
    id: 'spot-preposition-discuss-05',
    title: 'Transitive Verb Preposition Calque',
    cefr: 'B2',
    timeLimitSec: 8,
    contextPrompt: 'Spot the Vietnamese preposition calque ("về"):',
    tokens: [
      { text: 'The', isFault: false },
      { text: 'committee', isFault: false },
      { text: 'convened', isFault: false },
      { text: 'to', isFault: false },
      { text: 'discuss', isFault: false },
      {
        text: 'about',
        isFault: true,
        faultExplanation: '"Discuss" is a direct transitive verb taking an immediate object. Do not translate "về" as "about".',
        faultExplanationVi: '"Discuss" đã có sẵn nghĩa "bàn về", nên thêm "about" là thừa. Bạn nói "discuss the problem", giống như "talk about the problem".',
        replacement: ''
      },
      { text: 'the', isFault: false },
      { text: 'revenue', isFault: false },
      { text: 'discrepancy.', isFault: false }
    ],
    contrastiveL1Rationale: 'Tiếng Việt nói "thảo luận VỀ vấn đề", nhưng "discuss" đi thẳng với danh từ, không cần "about".'
  },
  {
    id: 'spot-mass-noun-06',
    title: 'Pluralization of Mass Concept',
    cefr: 'B2',
    timeLimitSec: 8,
    contextPrompt: 'Spot the uncountable mass noun infraction:',
    tokens: [
      { text: 'The', isFault: false },
      { text: 'analyst', isFault: false },
      { text: 'retrieved', isFault: false },
      { text: 'vital', isFault: false },
      {
        text: 'informations',
        isFault: true,
        faultExplanation: '"Information" is strictly an uncountable mass noun in English; never add plural -s.',
        faultExplanationVi: '"Information" luôn giữ nguyên dạng này, dù nói về một hay nhiều điều. Muốn đếm thì nói "a piece of information", "two pieces of information".',
        replacement: 'information'
      },
      { text: 'from', isFault: false },
      { text: 'the', isFault: false },
      { text: 'database.', isFault: false }
    ],
    contrastiveL1Rationale: 'Tiếng Việt nói "nhiều thông tin", nhưng "information" không đếm được nên không thêm "-s".'
  }
];

export const ESCAPE_JIGSAW_BANK: ChunkJigsawItem[] = [
  {
    id: 'jigsaw-strain-01',
    title: 'Economic Pressure Formulation',
    cefr: 'B2',
    timeLimitSec: 14,
    communicativeGoal: 'Express that inflation severely harms vulnerable families without word-by-word translation:',
    correctOrder: [
      'Unchecked inflation',
      'places acute strain on',
      'low-income households',
      'across the region.'
    ],
    distractors: [
      'makes very difficult for',
      'in low-income has'
    ],
    grammaticalFrameNote: 'Collocation frame: [ Subject ] + [ places acute strain on ] + [ Noun Phrase ]',
    grammaticalFrameNoteVi: 'Mẫu câu: [ điều gây khó khăn ] + "places acute strain on" + [ người hoặc nơi phải chịu ]. Cụm này luôn đi với "on".',
    vietnameseContrast: 'Đừng dịch từng chữ "Lạm phát làm cho cuộc sống rất khó khăn". Cách nói tự nhiên hơn là "places acute strain on".'
  },
  {
    id: 'jigsaw-underpin-02',
    title: 'Foundational Infrastructure',
    cefr: 'C1',
    timeLimitSec: 14,
    communicativeGoal: 'State that clean energy supports modern industrial expansion (replacing "plays an indispensable role"):',
    correctOrder: [
      'Reliable renewable energy',
      'underpins sustainable growth',
      'in high-tech manufacturing',
      'sectors.'
    ],
    distractors: [
      'plays an indispensable role for',
      'because makes good'
    ],
    grammaticalFrameNote: 'Direct active verb: [ X underpins Y ] replaces the 5-word cram cliché "plays an indispensable role in".',
    grammaticalFrameNoteVi: 'Mẫu câu: [ X ] + "underpins" + [ Y ], nghĩa là X làm nền cho Y. Sau "underpins" là danh từ ngay, không cần giới từ.',
    vietnameseContrast: 'Một động từ "underpins" nói đủ ý của cả cụm "plays an indispensable role in", vốn bị dùng quá nhiều.'
  },
  {
    id: 'jigsaw-concession-03',
    title: 'Academic Concession & Caveat',
    cefr: 'C1',
    timeLimitSec: 14,
    communicativeGoal: 'Concede that while the policy reduces emissions, it demands substantial initial capital:',
    correctOrder: [
      'While the policy curbs emissions,',
      'it entails substantial capital',
      'expenditure during initial',
      'deployment.'
    ],
    distractors: [
      'but it needs much money',
      'although has many cost'
    ],
    grammaticalFrameNote: 'Complex concession: [ While Clause ], [ Subject + entails + Object ] (no "but").',
    grammaticalFrameNoteVi: 'Mẫu câu: "While" + [ điều bạn công nhận ], + [ chủ ngữ ] + "entails" + [ điều kéo theo ]. Hai vế chỉ cách nhau bằng dấu phẩy.',
    vietnameseContrast: 'Không dùng "While" chung với "but". "Needs much money" nên đổi thành "entails substantial capital expenditure".'
  },
  {
    id: 'jigsaw-existential-04',
    title: 'Demographic Shift Formulation',
    cefr: 'B2',
    timeLimitSec: 14,
    communicativeGoal: 'State that urban centers are experiencing an influx of skilled workers:',
    correctOrder: [
      'There is a marked influx',
      'of specialized software engineers',
      'into provincial tech hubs',
      'this quarter.'
    ],
    distractors: [
      'In provincial hubs have',
      'tech hubs are very have'
    ],
    grammaticalFrameNote: 'Existential nominalization: [ There is a marked influx of X into Y ]',
    grammaticalFrameNoteVi: 'Mẫu câu: "There is a marked influx of" + [ ai ] + "into" + [ nơi đến ]. "Influx" là danh từ, nghĩa là rất nhiều người cùng đổ về một nơi.',
    vietnameseContrast: 'Đừng dịch thẳng "Ở các tỉnh có nhiều kỹ sư". Câu này viết là "There is a marked influx of...".'
  }
];

export const ESCAPE_PARAPHRASE_BANK: AntiTemplateParaphraseItem[] = [
  {
    id: 'deslop-role-01',
    title: 'De-Slop: "Plays an Indispensable Role"',
    cefr: 'C1',
    bloatedSentence: 'It is widely known that the internet plays an indispensable role in the daily lives of people in this day and age.',
    detectedCliche: 'plays an indispensable role in ... in this day and age',
    catalystKeyword: 'underpins',
    maxWordCount: 12,
    exemplaryRewrite: 'The internet underpins virtually every aspect of contemporary life.',
    forbiddenPhrases: ['plays an indispensable role', 'in this day and age', 'daily lives of people'],
    requiredConcepts: ['internet', 'underpins', 'life'],
    vietnameseAnalysis: 'Câu gốc 23 từ, câu mới còn 9 từ. Động từ "underpins" thay cho cả cụm dài.'
  },
  {
    id: 'deslop-coin-02',
    title: 'De-Slop: "Every Coin Has Two Sides"',
    cefr: 'C1',
    bloatedSentence: 'Taking all the aforementioned points into consideration, every coin has two sides when it comes to remote work.',
    detectedCliche: 'aforementioned points into consideration ... every coin has two sides',
    catalystKeyword: 'trade-offs',
    maxWordCount: 10,
    exemplaryRewrite: 'Ultimately, remote working models entail complex structural trade-offs.',
    forbiddenPhrases: ['every coin has two sides', 'taking all the aforementioned', 'when it comes to'],
    requiredConcepts: ['remote', 'trade-offs'],
    vietnameseAnalysis: '"Every coin has two sides" bị dùng quá nhiều. "Trade-offs" nói đúng ý hơn: được cái này thì mất cái kia.'
  },
  {
    id: 'deslop-debate-03',
    title: 'De-Slop: "Sparked a Heated Debate"',
    cefr: 'C1',
    bloatedSentence: 'In recent years, whether artificial intelligence will replace teachers has sparked a heated debate among scientists and society.',
    detectedCliche: 'has sparked a heated debate',
    catalystKeyword: 'contentious',
    maxWordCount: 11,
    exemplaryRewrite: 'The potential automation of educational instruction remains deeply contentious.',
    forbiddenPhrases: ['sparked a heated debate', 'whether', 'scientists and society'],
    requiredConcepts: ['automation', 'contentious'],
    vietnameseAnalysis: 'Câu mở đầu theo khuôn được đổi thành một câu nêu thẳng ý, giọng trang trọng.'
  },
  {
    id: 'deslop-horizon-04',
    title: 'De-Slop: "Broaden Horizons & Knowledge"',
    cefr: 'C1',
    bloatedSentence: 'Studying abroad helps international students widen their horizon and broaden their knowledge about foreign cultures.',
    detectedCliche: 'widen their horizon and broaden their knowledge',
    catalystKeyword: 'perspectives',
    maxWordCount: 10,
    exemplaryRewrite: 'Overseas education deepens cultural fluency and academic perspectives.',
    forbiddenPhrases: ['widen their horizon', 'broaden their knowledge'],
    requiredConcepts: ['education', 'perspectives'],
    vietnameseAnalysis: 'Cặp từ sáo được bỏ đi, thay bằng điều cụ thể: "cultural fluency and academic perspectives".'
  }
];

export const WORLD_ACCENTS_BANK: AccentComparisonItem[] = [
  {
    id: 'accent-tech-schedule-01',
    title: 'Global Tech Standup: Schedule & Data Migration',
    utterance: 'We need to schedule the quarterly data migration for next Tuesday.',
    audioPrompt: 'We need to schedule the quarterly data migration for next Tuesday.',
    divergenceFeatures: [
      {
        word: 'schedule',
        us: '/ˈskedʒuːl/',
        uk: '/ˈʃedjuːl/',
        au: '/ˈʃedjʉːl/',
        in: '/ˈskeɖʒuːl/',
        featureNote: 'UK/AU start with /ʃ/ (sh); US starts with /sk/. Indian uses retroflex [ɖ].'
      },
      {
        word: 'quarterly',
        us: '/ˈkwɔːrɾərli/',
        uk: '/ˈkwɔːtəli/',
        au: '/ˈkwoːtəli/',
        in: '/ˈkwaːrʈərli/',
        featureNote: 'US uses flap T [ɾ] and post-vocalic /r/; UK/AU are non-rhotic; Indian articulates retroflex [ʈ].'
      },
      {
        word: 'data',
        us: '/ˈdeɪɾə/',
        uk: '/ˈdeɪtə/',
        au: '/ˈdɑːtə/',
        in: '/ˈɖeːʈaː/',
        featureNote: 'US flaps T; AU uses broad BATH vowel [ˈdɑːtə]; Indian uses unreduced monophthongs [ɖeːʈaː].'
      },
      {
        word: 'Tuesday',
        us: '/ˈtuːzdeɪ/',
        uk: '/ˈtjuːzdeɪ/',
        au: '/ˈtʃʉːzdæɪ/',
        in: '/ˈʈjuːzɖeː/',
        featureNote: 'US drops yod (/tuː/); UK retains yod (/tjuː/); AU coalesces to affricate (/tʃʉː/); Indian applies retroflex.'
      }
    ],
    cadences: {
      us: {
        label: 'General American',
        accentId: 'general-american',
        ipa: '[wi niːd tə ˈskedʒuːl ðə ˈkwɔːrɾərli ˈdeɪɾə maɪˈɡreɪʃn̩ fər neks ˈtuːzdeɪ]',
        characteristics: 'Flap T [ɾ] on "quarterly" & "data", rhotic /r/, yod-dropping on "Tuesday".'
      },
      uk: {
        label: 'UK RP (British)',
        accentId: 'uk-rp',
        ipa: '[wiː niːd tə ˈʃedjuːl ðə ˈkwɔːtəli ˈdeɪtə maɪˈɡreɪʃn̩ fə neks ˈtjuːzdeɪ]',
        characteristics: 'Palato-alveolar [ʃ] in "schedule", crisp alveolar T, non-rhotic schwa in "for".'
      },
      au: {
        label: 'Australian',
        accentId: 'australian',
        ipa: '[wiː niːd tə ˈʃedjʉːl ðə ˈkwoːtəli ˈdɑːtə maɪˈɡræɪʃn̩ fə neks ˈtʃʉːzdæɪ]',
        characteristics: 'Broad BATH vowel in "data" [ˈdɑːtə], Australian diphthong shift in "Tuesday" [dæɪ].'
      },
      in: {
        label: 'Indian English',
        accentId: 'indian',
        ipa: '[ʋiː niːɖ ʈuː ˈskeɖʒuːl d̪ə ˈkwaːrʈərli ˈɖeːʈaː maɪˈɡreːʃən faːr nekst ˈʈjuːzɖeː]',
        characteristics: 'Retroflex stops [ʈ, ɖ], full unreduced vowels in "to" and "for", syllable-timed rhythm.'
      }
    }
  },
  {
    id: 'accent-academic-research-02',
    title: 'Academic Lecture: Empirical Observation',
    utterance: 'The laboratory director cannot verify whether the water sample is pure.',
    audioPrompt: 'The laboratory director cannot verify whether the water sample is pure.',
    divergenceFeatures: [
      {
        word: 'laboratory',
        us: '/ˈlæbrətɔːri/',
        uk: '/ləˈbɒrətri/',
        au: '/ləˈbɔrətri/',
        in: '/ləˈbɔːrəʈoːri/',
        featureNote: 'Stress shift: US stresses 1st syllable (LAB-ra-tory); UK stresses 2nd (la-BOR-a-try).'
      },
      {
        word: 'water',
        us: '/ˈwɑːɾər/',
        uk: '/ˈwɔːtə/',
        au: '/ˈwoːtə/',
        in: '/ˈʋaːʈər/',
        featureNote: 'US flaps T; UK/AU non-rhotic; Indian uses retroflex [ʈ] and labiodental [ʋ].'
      },
      {
        word: 'sample',
        us: '/ˈsæmpəl/',
        uk: '/ˈsɑːmpəl/',
        au: '/ˈsɑːmpəl/',
        in: '/ˈsaːmpəl/',
        featureNote: 'TRAP-BATH split: US uses short flat /æ/; UK/AU use broad back /ɑː/.'
      }
    ],
    cadences: {
      us: {
        label: 'General American',
        accentId: 'general-american',
        ipa: '[ðə ˈlæbrətɔːri dəˈrektər ˈkænɑːt ˈverɪfaɪ ˈweðər ðə ˈwɑːɾər ˈsæmpəl ɪz pjʊr]',
        characteristics: 'First-syllable stress on "laboratory", flat /æ/ in "sample", flap T in "water".'
      },
      uk: {
        label: 'UK RP (British)',
        accentId: 'uk-rp',
        ipa: '[ðə ləˈbɒrətri daɪˈrektə ˈkɑːnɒt ˈverɪfaɪ ˈweðə ðə ˈwɔːtə ˈsɑːmpəl ɪz pjʊə]',
        characteristics: 'Second-syllable stress on "laboratory", broad /ɑː/ in "sample" and "cannot".'
      },
      au: {
        label: 'Australian',
        accentId: 'australian',
        ipa: '[ðə ləˈbɔrətri dəˈrektə ˈkɑːnɔt ˈverəfɑɪ ˈweðə ðə ˈwoːtə ˈsɑːmpəl ɪz pjʉːə]',
        characteristics: 'Broad vowel in "sample", high-rising cadence on clause boundary.'
      },
      in: {
        label: 'Indian English',
        accentId: 'indian',
        ipa: '[d̪ə ləˈbɔːrəʈoːri ɖaɪˈrekʈər ˈkæn nɑːʈ ˈʋerɪfaːɪ ˈʋed̪ər d̪ə ˈʋaːʈər ˈsaːmpəl ɪz pjuːr]',
        characteristics: 'Distinct retroflex [ʈ, ɖ], clear syllable-timed articulation, no flap T.'
      }
    }
  }
];

export const GHOST_WORDS_BANK: GhostWordDemaskingItem[] = [
  {
    id: 'ghost-catenation-01',
    title: 'Catenation & Resyllabification (Liaison)',
    fullSentence: 'Could you hold on an hour until I pick it up?',
    audioText: 'Could you hold on an hour until I pick it up?',
    ghostTokens: [
      {
        index: 2,
        word: 'hold on',
        citationIpa: '/həʊld ɒn/',
        connectedIpa: '/həʊl.dɒn/',
        reductionType: 'catenation',
        explanation: 'Final consonant /d/ migrates to the vowel of "on", sounding like "hol-don".'
      },
      {
        index: 4,
        word: 'an hour',
        citationIpa: '/æn ˈaʊər/',
        connectedIpa: '/ə.naʊ.ə/',
        reductionType: 'catenation',
        explanation: 'Weak "an" /ən/ links /n/ into "hour", sounding like "a nour".'
      },
      {
        index: 8,
        word: 'pick it up',
        citationIpa: '/pɪk ɪt ʌp/',
        connectedIpa: '/pɪ.kɪ.tʌp/',
        reductionType: 'catenation',
        explanation: 'Triple consonant-to-vowel catenation creates a single acoustic wave: "pi-ki-tup".'
      }
    ],
    pedagogicalTip: 'Người Việt hay đọc rời từng từ. Người bản xứ nói nhanh thì nối phụ âm cuối vào nguyên âm đầu của từ sau, nên từ quen nghe cũng thành lạ.'
  },
  {
    id: 'ghost-elision-02',
    title: 'Alveolar Elision in Consonant Clusters',
    fullSentence: 'The next door neighbor asked me for the last night reports.',
    audioText: 'The next door neighbor asked me for the last night reports.',
    ghostTokens: [
      {
        index: 1,
        word: 'next door',
        citationIpa: '/nekst dɔːr/',
        connectedIpa: '/neks dɔːr/',
        reductionType: 'elision',
        explanation: 'The /t/ in "next" is completely dropped before the consonant /d/ of "door".'
      },
      {
        index: 4,
        word: 'asked me',
        citationIpa: '/ɑːskt miː/',
        connectedIpa: '/ɑːsk miː/ or /ɑːst miː/',
        reductionType: 'elision',
        explanation: 'The past tense cluster /skt/ drops /t/ before /m/, causing learners to miss the past tense.'
      },
      {
        index: 7,
        word: 'last night',
        citationIpa: '/lɑːst naɪt/',
        connectedIpa: '/lɑːs naɪt/',
        reductionType: 'elision',
        explanation: 'The final /t/ disappears completely before /n/.'
      }
    ],
    pedagogicalTip: 'Khi /t/ hoặc /d/ nằm giữa hai phụ âm, người bản xứ gần như bỏ luôn âm đó. Nghe "next door" hay "last night", bạn đừng chờ tiếng /t/.'
  },
  {
    id: 'ghost-weakform-can-03',
    title: 'The "Can" vs "Can\'t" Stress Paradox',
    fullSentence: 'I can meet you on Friday, but I can\'t stay long.',
    audioText: 'I can meet you on Friday, but I can\'t stay long.',
    ghostTokens: [
      {
        index: 1,
        word: 'can',
        citationIpa: '/kæn/',
        connectedIpa: '/kən/',
        reductionType: 'weak_form',
        explanation: 'Affirmative "can" is unstressed and reduces to Schwa /kən/ (~40ms, low pitch).'
      },
      {
        index: 7,
        word: 'can\'t',
        citationIpa: '/kɑːnt/ or /kænt/',
        connectedIpa: '/kɑːn/ or /kæn/ (T elided)',
        reductionType: 'weak_form',
        explanation: 'Negative "can\'t" is stressed with full long vowel (~180ms, high pitch), even though /t/ is omitted!'
      }
    ],
    pedagogicalTip: "Đừng chờ âm /t/ ở cuối để biết là phủ định. \"Can\" đọc ngắn và lướt, thành /kən/. \"Can't\" đọc dài hơn và được nhấn."
  }
];

export class EscapePathEngine {
  private static readonly STORAGE_KEY = 'eng_escape_path_progress_v1';

  public static getProgress(): {
    spottingCompleted: string[];
    jigsawCompleted: string[];
    paraphraseCompleted: string[];
    ghostDemasked: string[];
    totalScore: number;
  } {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      const p = raw ? JSON.parse(raw) : null;
      if (p && typeof p === 'object') {
        const list = (v: unknown): string[] => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
        return {
          spottingCompleted: list(p.spottingCompleted),
          jigsawCompleted: list(p.jigsawCompleted),
          paraphraseCompleted: list(p.paraphraseCompleted),
          ghostDemasked: list(p.ghostDemasked),
          totalScore: Number.isFinite(p.totalScore) ? p.totalScore : 0
        };
      }
    } catch {
      // fallback
    }
    return {
      spottingCompleted: [],
      jigsawCompleted: [],
      paraphraseCompleted: [],
      ghostDemasked: [],
      totalScore: 0
    };
  }

  public static markCompleted(category: 'spotting' | 'jigsaw' | 'paraphrase' | 'ghost', id: string, points = 10): void {
    const p = this.getProgress();
    let changed = false;
    if (category === 'spotting' && !p.spottingCompleted.includes(id)) {
      p.spottingCompleted.push(id);
      changed = true;
    } else if (category === 'jigsaw' && !p.jigsawCompleted.includes(id)) {
      p.jigsawCompleted.push(id);
      changed = true;
    } else if (category === 'paraphrase' && !p.paraphraseCompleted.includes(id)) {
      p.paraphraseCompleted.push(id);
      changed = true;
    } else if (category === 'ghost' && !p.ghostDemasked.includes(id)) {
      p.ghostDemasked.push(id);
      changed = true;
    }
    if (changed) {
      p.totalScore += points;
      try {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(p));
      } catch (err) {
        console.warn('[ESCAPE PATH] Storage error:', err);
      }
      // First time only, so repeating a solved item earns nothing
      ProgressionEngine.recordActivity(category === 'ghost' ? 'sounds' : 'drill', 1);
      ProgressionEngine.addXP(points);
    }
  }

  public static evaluateParaphrase(
    userText: string,
    item: AntiTemplateParaphraseItem
  ): { passed: boolean; feedback: string; wordReductionPct: number } {
    const clean = userText.trim();
    if (!clean) {
      return { passed: false, feedback: t('escape.eval_empty', undefined, 'Please write your revised sentence first.'), wordReductionPct: 0 };
    }

    const words = clean.split(/\s+/).filter(w => w.length > 0);
    const originalWords = item.bloatedSentence.split(/\s+/).length;
    const wordReductionPct = Math.round(((originalWords - words.length) / originalWords) * 100);

    // 1. Check forbidden cliché phrases
    const lower = clean.toLowerCase();
    for (const forbidden of item.forbiddenPhrases) {
      if (lower.includes(forbidden.toLowerCase())) {
        return {
          passed: false,
          feedback: t('escape.eval_cliche', { phrase: forbidden }, `Try removing the wordy phrase "${forbidden}".`),
          wordReductionPct
        };
      }
    }

    // 2. Check catalyst keyword usage
    const catRegex = new RegExp(`\\b${item.catalystKeyword}`, 'i');
    if (!catRegex.test(lower)) {
      return {
        passed: false,
        feedback: t('escape.eval_missing_catalyst', { keyword: item.catalystKeyword }, `Include the key verb "${item.catalystKeyword}" (or a form of it).`),
        wordReductionPct
      };
    }

    // 3. Word count ceiling check
    if (words.length > item.maxWordCount) {
      return {
        passed: false,
        feedback: t('escape.eval_too_long', { count: words.length, max: item.maxWordCount }, `A bit too long (${words.length}/${item.maxWordCount} words). Try making it shorter!`),
        wordReductionPct
      };
    }

    return {
      passed: true,
      feedback: t('escape.eval_passed', { pct: wordReductionPct }, `Great job! You shortened the sentence by ${wordReductionPct}% while keeping the full meaning.`),
      wordReductionPct
    };
  }
}
