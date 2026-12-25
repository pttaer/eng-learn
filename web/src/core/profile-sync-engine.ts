import { cefrIndex } from './cefr';
import {
  ALL_SKILLS,
  AppStorageState,
  PreFlightChecklistRule,
  SkillId,
  SkillProfile,
  StorageManager
} from '../utils/storage';
import { PRE_IMPORT_KEY, readBackupEntries, writeBackupEntries } from '../utils/backup-keys';

export interface ProfileMetadata {
  appVersion: string;
  exportedAt: string;
  schemaVersion: number;
  checksum: string;
  totalCards?: number;
  totalReviews?: number;
  environment?: string;
}

export interface UnifiedProfile {
  version: 5;
  metadata: ProfileMetadata;
  singularity: AppStorageState;
  /** Everything else the app saves: XP, quests, notes, mistakes, guide unlocks, drafts, settings. */
  extras?: Record<string, string>;
}

export type ImportMode = 'merge' | 'overwrite';

export interface ImportResult {
  success: boolean;
  mode: ImportMode;
  detectedVersion: number;
  migratedFromLegacy: boolean;
  itemsRestored: {
    singularityCards: number;
    errorRecords: number;
  };
  errors?: string[];
}

export class ProfileSyncEngine {
  public static readonly SCHEMA_VERSION = 5;
  public static readonly APP_VERSION = '0.5.4';

  /**
   * Fast, deterministic 32-bit FNV-1a hash algorithm returning an 8-character hex string.
   */
  public static computeChecksum(data: string): string {
    let hash = 0x811c9dc5;
    for (let i = 0; i < data.length; i++) {
      hash ^= data.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(16).padStart(8, '0');
  }

  /**
   * Constructs a complete v5 UnifiedProfile envelope with metadata and checksum.
   */
  public static createUnifiedProfile(): UnifiedProfile {
    const singularity = StorageManager.loadState();
    const exportedAt = new Date().toISOString();

    const payload = JSON.stringify({ singularity });
    const checksum = this.computeChecksum(payload);

    return {
      version: 5,
      metadata: {
        appVersion: this.APP_VERSION,
        exportedAt,
        schemaVersion: this.SCHEMA_VERSION,
        checksum,
        totalCards: Object.keys(singularity.cardStates || {}).length,
        totalReviews: singularity.totalCardsReviewed || 0
      },
      singularity,
      extras: readBackupEntries()
    };
  }

  /** How the last export left the app: 'native' finishes later through window.__onBackupSaved. */
  public static lastExport: 'download' | 'native' | 'failed' = 'download';

  private static backupFileName(): string {
    return `english-singularity-profile-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
  }

  /** True when the progress replaced by the last import can still be brought back. */
  public static canUndoImport(): boolean {
    try {
      return localStorage.getItem(PRE_IMPORT_KEY) !== null;
    } catch {
      return false;
    }
  }

  public static undoImport(): boolean {
    try {
      const raw = localStorage.getItem(PRE_IMPORT_KEY);
      if (!raw) return false;
      const snapshot = JSON.parse(raw);
      writeBackupEntries(snapshot.extras);
      StorageManager.saveState(this.migrateSingularityState(snapshot.singularity));
      StorageManager.clearCache();
      localStorage.removeItem(PRE_IMPORT_KEY);
      return true;
    } catch (err) {
      console.error('[PROFILE-SYNC] Undo import failed:', err);
      return false;
    }
  }

  /**
   * Serializes the unified profile to formatted JSON and optionally triggers browser download.
   */
  public static exportProfile(triggerDownload: boolean = true): string {
    const profile = this.createUnifiedProfile();
    const jsonStr = JSON.stringify(profile, null, 2);

    this.lastExport = 'download';
    const bridge = typeof window !== 'undefined' ? (window as any).AndroidWidgetBridge : undefined;
    if (triggerDownload && typeof bridge?.saveTextFile === 'function') {
      // The Android shell has no download manager: the system file picker saves it and reports back
      this.lastExport = 'native';
      bridge.saveTextFile(this.backupFileName(), jsonStr);
    } else if (triggerDownload && typeof window !== 'undefined' && typeof document !== 'undefined') {
      try {
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = this.backupFileName();
        document.body.appendChild(a);
        a.click();
        a.remove();
        // Safari reads the blob after click() returns, so give it time
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      } catch (err) {
        this.lastExport = 'failed';
        console.error('[PROFILE-SYNC] Failed to trigger browser profile download:', err);
      }
    }

    return jsonStr;
  }

  /**
   * Validates schema, performs backward migration (v1-v4 -> v5), restores Singularity + IELTS
   * state cleanly, and dispatches storage update events.
   */
  public static importProfile(jsonStr: string, mode: ImportMode = 'overwrite'): ImportResult {
    let parsed: any;
    try {
      parsed = JSON.parse(jsonStr);
    } catch {
      return {
        success: false,
        mode,
        detectedVersion: 0,
        migratedFromLegacy: false,
        itemsRestored: { singularityCards: 0, errorRecords: 0 },
        errors: ['Invalid JSON syntax']
      };
    }

    if (!parsed || typeof parsed !== 'object') {
      return {
        success: false,
        mode,
        detectedVersion: 0,
        migratedFromLegacy: false,
        itemsRestored: { singularityCards: 0, errorRecords: 0 },
        errors: ['Import payload must be a non-null object']
      };
    }

    let detectedVersion = 5;
    let migratedFromLegacy = false;
    let rawSingularity: any;

    // Detect Envelope vs Legacy Backup
    if (parsed.version === 5 || parsed.singularity) {
      detectedVersion = 5;
      rawSingularity = parsed.singularity || {};

      // Optional checksum verification (non-blocking warning)
      if (parsed.metadata?.checksum) {
        const expectedPayload = JSON.stringify({ singularity: rawSingularity });
        const calcHash = this.computeChecksum(expectedPayload);
        if (calcHash !== parsed.metadata.checksum) {
          console.warn(`[PROFILE-SYNC] Checksum mismatch. Expected ${parsed.metadata.checksum}, calculated ${calcHash}`);
        }
      }
    } else if (parsed.cardStates || parsed.learnerLevel || typeof parsed.version === 'number') {
      // Legacy backup format (v1 - v4)
      migratedFromLegacy = true;
      detectedVersion = typeof parsed.version === 'number' ? parsed.version : 1;
      rawSingularity = parsed;
    } else {
      return {
        success: false,
        mode,
        detectedVersion: 0,
        migratedFromLegacy: false,
        itemsRestored: { singularityCards: 0, errorRecords: 0 },
        errors: ['Unrecognized backup schema: missing both singularity envelope and legacy card states']
      };
    }

    // Sanitize & migrate Singularity state to current schema invariants
    const migratedSingularity = this.migrateSingularityState(rawSingularity);

    if (mode === 'overwrite') {
      const snapshot = JSON.stringify(this.createUnifiedProfile());
      try {
        if (parsed.extras) writeBackupEntries(parsed.extras);
        StorageManager.saveState(migratedSingularity);
      } catch (err) {
        // Ran out of space half way: put everything back
        const before = JSON.parse(snapshot);
        try { writeBackupEntries(before.extras); } catch { /* nothing more can be done */ }
        StorageManager.saveState(before.singularity);
        return {
          success: false,
          mode,
          detectedVersion,
          migratedFromLegacy,
          itemsRestored: { singularityCards: 0, errorRecords: 0 },
          errors: ['Not enough storage space']
        };
      }
      try {
        localStorage.setItem(PRE_IMPORT_KEY, snapshot);
      } catch { /* no room for the undo copy */ }
    } else {
      // Merge mode
      this.mergeSingularity(migratedSingularity);
    }

    // Bust storage cache so subsequent reads immediately reflect fresh data
    StorageManager.clearCache();

    // Dispatch system events
    this.dispatchUpdateEvents(mode);

    return {
      success: true,
      mode,
      detectedVersion,
      migratedFromLegacy,
      itemsRestored: {
        singularityCards: Object.keys(migratedSingularity.cardStates || {}).length,
        errorRecords: Object.keys(migratedSingularity.errorLedger?.records || {}).length
      }
    };
  }

  /**
   * Validates and backfills legacy fields (v1-v4) to guarantee zero corruption and invariant compliance.
   */
  private static migrateSingularityState(raw: any): AppStorageState {
    return {
      // Keeps every field, including skill-tree progress and the onboarding answers
      ...StorageManager.sanitizeState(raw),
      placementDone: raw.placementDone ?? (raw.version >= 2),
      soundMuted: Boolean(raw.soundMuted),
      notificationsEnabled: Boolean(raw.notificationsEnabled),
      musicVolume: typeof raw.musicVolume === 'number' ? raw.musicVolume : 0.35,
      musicMode: typeof raw.musicMode === 'string' ? raw.musicMode : 'off'
    };
  }

  /**
   * Intelligently merges an incoming Singularity state into the current stored state.
   */
  private static mergeSingularity(incoming: AppStorageState): void {
    const current = StorageManager.loadState();

    // 1. Merge Card States (prioritize card with more reviews or newer activity)
    for (const [id, incCard] of Object.entries(incoming.cardStates || {})) {
      const curCard = current.cardStates[id];
      if (!curCard) {
        current.cardStates[id] = incCard;
      } else {
        const curRev = curCard.totalReviews ?? curCard.repetitions ?? 0;
        const incRev = incCard.totalReviews ?? incCard.repetitions ?? 0;
        if (incRev > curRev) {
          current.cardStates[id] = incCard;
        } else if (incRev === curRev && (incCard.lastReviewed ?? 0) > (curCard.lastReviewed ?? 0)) {
          current.cardStates[id] = incCard;
        }
      }
    }

    // 2. Merge Streaks (preserve highest achievements)
    current.streak.currentStreak = Math.max(current.streak.currentStreak, incoming.streak?.currentStreak || 0);
    current.streak.longestStreak = Math.max(current.streak.longestStreak, incoming.streak?.longestStreak || 0);
    if ((incoming.streak?.lastActiveDate || '') > (current.streak.lastActiveDate || '')) {
      current.streak.lastActiveDate = incoming.streak.lastActiveDate;
    }

    // 3. Merge Habit Progress
    for (const [dayStr, incDay] of Object.entries(incoming.habitProgress || {})) {
      const dayNum = Number(dayStr);
      const curDay = current.habitProgress[dayNum];
      if (!curDay) {
        current.habitProgress[dayNum] = incDay;
      } else {
        const tasksUnion = Array.from(new Set([...curDay.completedTasks, ...(incDay.completedTasks || [])]));
        curDay.completedTasks = tasksUnion;
        curDay.completed = curDay.completed || Boolean(incDay.completed);
        curDay.completedAt = Math.max(curDay.completedAt || 0, incDay.completedAt || 0);
      }
    }

    // 4. Merge Skill Levels (prefer higher CEFR tier)
    for (const skill of ALL_SKILLS) {
      const curLevel = current.skillLevels?.[skill] || current.learnerLevel || 'A1';
      const incLevel = incoming.skillLevels?.[skill] || incoming.learnerLevel || 'A1';
      if (cefrIndex(incLevel) > cefrIndex(curLevel)) {
        if (!current.skillLevels) current.skillLevels = { ...incoming.skillLevels };
        current.skillLevels[skill] = incLevel;
      }
    }

    // 5. Merge Learner Level
    if (cefrIndex(incoming.learnerLevel) > cefrIndex(current.learnerLevel)) {
      current.learnerLevel = incoming.learnerLevel;
    }

    // 6. Merge Placement status & Total reviews
    current.placementDone = current.placementDone || incoming.placementDone;
    current.totalCardsReviewed = Math.max(current.totalCardsReviewed, incoming.totalCardsReviewed || 0);

    // 7. Merge Skill Profile History
    const historyMap = new Map<string, SkillProfile>();
    for (const p of current.skillProfileHistory || []) historyMap.set(p.assessedAt, p);
    for (const p of incoming.skillProfileHistory || []) historyMap.set(p.assessedAt, p);
    current.skillProfileHistory = Array.from(historyMap.values()).sort(
      (a, b) => new Date(a.assessedAt).getTime() - new Date(b.assessedAt).getTime()
    );

    // 8. Merge Error Ledger
    if (!current.errorLedger) {
      current.errorLedger = incoming.errorLedger;
    } else if (incoming.errorLedger) {
      for (const [errId, incRec] of Object.entries(incoming.errorLedger.records || {})) {
        const curRec = current.errorLedger.records[errId];
        if (!curRec) {
          current.errorLedger.records[errId] = incRec;
        } else {
          curRec.recurrenceCount = Math.max(curRec.recurrenceCount, incRec.recurrenceCount);
          if (incRec.timestamp > curRec.timestamp) {
            curRec.timestamp = incRec.timestamp;
            curRec.contextPhrase = incRec.contextPhrase;
            curRec.correction = incRec.correction;
          }
          if (curRec.status !== 'resolved' && incRec.status === 'resolved') {
            curRec.status = 'resolved';
          }
        }
      }

      // Merge Checklist rules
      const ruleMap = new Map<string, PreFlightChecklistRule>();
      for (const r of current.errorLedger.checklist || []) ruleMap.set(r.id, r);
      for (const r of incoming.errorLedger.checklist || []) {
        if (!ruleMap.has(r.id)) {
          ruleMap.set(r.id, r);
        } else {
          const existing = ruleMap.get(r.id)!;
          existing.cleanStreak = Math.max(existing.cleanStreak, r.cleanStreak);
        }
      }
      current.errorLedger.checklist = Array.from(ruleMap.values()).slice(0, 5);
      current.errorLedger.totalLogged = Object.keys(current.errorLedger.records).length;
      current.errorLedger.totalResolved = Object.values(current.errorLedger.records).filter(r => r.status === 'resolved').length;
    }

    // Merge skill-tree progress (keep the higher score) and onboarding answers
    const curTree = ((current as any).treeProgress ||= {}) as Record<string, number>;
    for (const [id, pct] of Object.entries(((incoming as any).treeProgress || {}) as Record<string, number>)) {
      curTree[id] = Math.max(curTree[id] ?? 0, pct);
    }
    current.onboardingProfile ??= incoming.onboardingProfile;
    for (const [day, count] of Object.entries(incoming.studyHistory || {})) {
      current.studyHistory = { ...current.studyHistory, [day]: Math.max(count, current.studyHistory?.[day] ?? 0) };
    }
    if (incoming.savedWords) current.savedWords = { ...incoming.savedWords, ...current.savedWords };

    // 9. Merge CAT Profiles
    if (!current.catProfiles) current.catProfiles = {};
    for (const [sk, incCat] of Object.entries(incoming.catProfiles || {})) {
      const skillKey = sk as SkillId;
      const curCat = current.catProfiles[skillKey];
      if (!curCat || incCat.itemsAdministered > curCat.itemsAdministered) {
        current.catProfiles[skillKey] = incCat;
      }
    }

    StorageManager.saveState(current);
  }

  /**
   * Dispatches storage and learner change events across the browser environment.
   */
  private static dispatchUpdateEvents(mode: ImportMode): void {
    if (typeof window === 'undefined') return;

    try {
      if (typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new CustomEvent('eng-storage-update', {
          detail: { mode, schemaVersion: this.SCHEMA_VERSION }
        }));
        window.dispatchEvent(new CustomEvent('learner-level-change'));
        window.dispatchEvent(new Event('storage'));
      }
    } catch {}
  }
}

// Bind globally for decoupled discovery across environments
if (typeof globalThis !== 'undefined') {
  (globalThis as any).ProfileSyncEngine = ProfileSyncEngine;
}

// Auto-wire ProfileSyncEngine as the conductor for StorageManager if available
if (typeof StorageManager !== 'undefined' && typeof (StorageManager as any).registerSyncEngine === 'function') {
  StorageManager.registerSyncEngine(ProfileSyncEngine);
}

