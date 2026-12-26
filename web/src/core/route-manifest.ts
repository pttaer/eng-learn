import type { RouteId } from './router';

/**
 * Data-driven route registry.
 *
 * Each dossier module is loaded on demand via dynamic import(), so the boot path
 * no longer evaluates (or, in split builds, downloads) every dossier and its JSON.
 * Adding a dossier = one DOSSIERS entry + one ROUTES entry.
 *
 * Note: PHONE_PAGE / APK builds use inlineDynamicImports, so all code still ships
 * in one file there — the win is deferred module evaluation + instantiation.
 */

export type DossierKey =
  | 'read' | 'write' | 'listen' | 'speak' | 'vocab' | 'colloc' | 'grammar'
  | 'habits' | 'blitz' | 'mediate' | 'drills' | 'analytics' | 'settings' | 'tutor';

/**
 * Paid once, when a whole batch is finished. Quests, today's workout and the streak count each answer instead:
 * the dossier calls ProgressionEngine.recordActivity() as the learner goes.
 */
export interface RewardSpec {
  /** Instance callback property to bind (default 'onBatchComplete'). */
  hook?: string;
  activity?: [string, number];
  xp?: number;
  labelKey: string;
  fallback: string;
}

export interface DossierEntry {
  /** Resolves to the dossier class constructor. */
  load: () => Promise<any>;
  /** Name exposed on window once loaded (headless test hooks). */
  windowName?: string;
  reward?: RewardSpec;
}

export const DOSSIERS: Record<DossierKey, DossierEntry> = {
  read: {
    load: () => import('../modules/reading-dossier').then(m => m.ReadingDossier),
    reward: { activity: ['reading', 1], xp: 50, labelKey: 'completion.module_read', fallback: '4-PASS READING COMPLETE' },
  },
  write: {
    load: () => import('../modules/writing-dossier').then(m => m.WritingDossier),
    reward: { xp: 75, labelKey: 'completion.module_write', fallback: 'FRANKLIN COPYWORK COMPLETE' },
  },
  listen: {
    load: () => import('../modules/listening-dossier').then(m => m.ListeningDossier),
    reward: { xp: 50, labelKey: 'completion.module_listen', fallback: 'ACTIVE LISTENING COMPLETE' },
  },
  speak: {
    load: () => import('../modules/speaking-dossier').then(m => m.SpeakingDossier),
    reward: { xp: 75, labelKey: 'completion.module_speak', fallback: '4-3-2 SPEAKING DRILL COMPLETE' },
  },
  vocab: {
    load: () => import('../modules/vocabulary-dossier').then(m => m.VocabularyDossier),
    reward: { xp: 50, labelKey: 'completion.module_vocab', fallback: 'VOCABULARY RUN COMPLETE' },
  },
  colloc: {
    load: () => import('../modules/collocations-dossier').then(m => m.CollocationsDossier),
    reward: { xp: 50, labelKey: 'completion.module_colloc', fallback: 'COLLOCATIONS BATCH COMPLETE' },
  },
  grammar: {
    load: () => import('../modules/grammar-dossier').then(m => m.GrammarDossier),
    reward: { xp: 50, labelKey: 'completion.module_grammar', fallback: 'GRAMMAR PRACTICE COMPLETE' },
  },
  habits: {
    load: () => import('../modules/mission-log').then(m => m.MissionLog),
  },
  blitz: {
    load: () => import('../modules/blitz-dossier').then(m => m.BlitzDossier),
    // No receipt: the sprint has its own summary screen and pays its own XP
    windowName: 'BlitzDossier',
  },
  mediate: {
    load: () => import('../modules/mediation-dossier').then(m => m.MediationDossier),
    windowName: 'MediationDossier',
    reward: { xp: 65, labelKey: 'completion.module_mediate', fallback: 'CEFR MEDIATION COMPLETE' },
  },
  drills: {
    load: () => import('../modules/drills-dossier').then(m => m.DrillsDossier),
  },
  analytics: {
    load: () => import('../modules/analytics-dossier').then(m => m.AnalyticsDossier),
    windowName: 'AnalyticsDossier',
  },
  settings: {
    load: () => import('../modules/settings-dossier').then(m => m.SettingsDossier),
    windowName: 'SettingsDossier',
  },
  tutor: {
    load: () => import('../modules/ai-tutor-dossier').then(m => m.AiTutorDossier),
  },
};

export interface RouteEntry {
  dossier: DossierKey;
  /** Called on the instance before render(). */
  prepare?: (instance: any) => void;
  /** Extra class on the workspace mount. */
  mountClass?: string;
}

const lab = (id: string) => (d: any) => d.openLab(id, true);

export const DOSSIER_ROUTES: Partial<Record<RouteId, RouteEntry>> = {
  read: { dossier: 'read' },
  write: { dossier: 'write' },
  listen: { dossier: 'listen' },
  speak: { dossier: 'speak' },
  vocab: { dossier: 'vocab' },
  colloc: { dossier: 'colloc' },
  grammar: { dossier: 'grammar', prepare: d => d.setSection('syntax') },
  tenses: { dossier: 'grammar', prepare: d => d.setSection('tenses') },
  habits: { dossier: 'habits' },
  blitz: { dossier: 'blitz' },
  mediate: { dossier: 'mediate' },
  drills: { dossier: 'drills', prepare: lab('drills') },
  escape: { dossier: 'drills', prepare: lab('escape') },
  sounds: { dossier: 'drills', prepare: lab('sounds') },
  email: { dossier: 'drills', prepare: lab('email') },
  analytics: { dossier: 'analytics' },
  settings: { dossier: 'settings' },
  tutor: { dossier: 'tutor' },
};
