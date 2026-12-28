/**
 * Words the learner saves from the dictionary or the reader.
 * A word that already lives in a deck uses that deck's card, so its reviews are shared.
 * Any other word keeps a copy of its entry in the saved state and is reviewed in Vocabulary.
 */

import { Cefr, isCefr } from './cefr';
import { SRSCardState, SRSEngine } from './srs-engine';
import { SavedWord, StorageManager } from '../utils/storage';

export const SAVED_PREFIX = 'saved-';

interface DeckIndex {
  idByText: Map<string, string>;
  textById: Map<string, string>;
}

const EMPTY_INDEX: DeckIndex = { idByText: new Map(), textById: new Map() };
let index: DeckIndex | null = null;
let indexPromise: Promise<void> | null = null;

/** Lazily loads vocabulary and collocation decks once so they stay out of the entry bundle. */
export function ensureDeckIndex(): Promise<void> {
  if (index) return Promise.resolve();
  if (!indexPromise) {
    indexPromise = Promise.all([
      import('../assets/data/vocabulary.json'),
      import('../assets/data/collocations.json'),
    ])
      .then(([vocabMod, collocMod]) => {
        const vocabularyData = ((vocabMod as any).default ?? vocabMod) as Array<{ id: string; wordOrChunk: string }>;
        const collocationsData = ((collocMod as any).default ?? collocMod) as Array<{ id: string; phrase: string }>;
        const idByText = new Map<string, string>();
        const textById = new Map<string, string>();
        const add = (id: string, text: string) => {
          textById.set(id, text);
          const key = text.trim().toLowerCase();
          if (!idByText.has(key)) idByText.set(key, id);
        };
        for (const v of vocabularyData) add(v.id, v.wordOrChunk);
        for (const c of collocationsData) add(c.id, c.phrase);
        index = { idByText, textById };
      })
      .catch((err) => {
        indexPromise = null;
        throw err;
      });
  }
  return indexPromise;
}

function deckIndex(): DeckIndex {
  return index ?? EMPTY_INDEX;
}

/** The card id a word is reviewed under. */
export function cardIdForWord(word: string): string {
  const key = word.trim().toLowerCase();
  return deckIndex().idByText.get(key) ?? SAVED_PREFIX + key.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
}

/** The word or phrase on a card, or null when the card is not a word. */
export function wordForCard(cardId: string): string | null {
  return deckIndex().textById.get(cardId) ?? StorageManager.loadState().savedWords?.[cardId]?.word ?? null;
}

/** Adds a word to the review queue. Returns its card id, or null when there is no meaning to review. */
export function saveWord(entry: Omit<SavedWord, 'savedAt' | 'cefrLevel'> & { cefrLevel?: string }, level = 1): string | null {
  if (!entry.definition && !entry.vietnamese) return null;
  const id = cardIdForWord(entry.word);
  if (id === SAVED_PREFIX) return null;
  const state = StorageManager.loadState();
  state.savedWords = {
    ...state.savedWords,
    [id]: { ...entry, cefrLevel: isCefr(entry.cefrLevel) ? entry.cefrLevel : undefined, savedAt: Date.now() }
  };
  StorageManager.saveState(state);
  if (!StorageManager.getCardState(id)) StorageManager.addCardState(id, SRSEngine.createInitialState(id, level));
  return id;
}

/**
 * Takes a word out of the saved list, and out of review. A deck's own card that was already reviewed stays in review.
 * Returns a function that puts everything back.
 */
export function unsaveWord(cardId: string): () => void {
  const state = StorageManager.loadState();
  const word = state.savedWords?.[cardId];
  const card = state.cardStates[cardId];
  if (state.savedWords) delete state.savedWords[cardId];
  if (cardId.startsWith(SAVED_PREFIX) || !card?.totalReviews) delete state.cardStates[cardId];
  StorageManager.saveState(state);
  return () => {
    const now = StorageManager.loadState();
    if (word) now.savedWords = { ...now.savedWords, [cardId]: word };
    if (card && !now.cardStates[cardId]) now.cardStates[cardId] = card;
    StorageManager.saveState(now);
  };
}

export interface SavedWordEntry extends SavedWord {
  id: string;
  card?: SRSCardState;
}

/** Every word the learner saved, newest first. */
export function listSavedWords(): SavedWordEntry[] {
  const { savedWords, cardStates } = StorageManager.loadState();
  return Object.entries(savedWords ?? {})
    .map(([id, w]) => ({ ...w, id, savedAt: w.savedAt || 0, card: cardStates[id] }))
    .sort((a, b) => b.savedAt - a.savedAt);
}

/** Saved words no deck has, in the shape of a vocabulary card. */
export function savedVocabItems(fallbackLevel: Cefr) {
  return Object.entries(StorageManager.loadState().savedWords ?? {}).filter(([id]) => id.startsWith(SAVED_PREFIX)).map(([id, w]) => ({
    id,
    mode: 'CEFR_ASCENT',
    level: 1,
    cefrLevel: w.cefrLevel ?? fallbackLevel,
    wordOrChunk: w.word,
    definition: w.definition,
    ipa: w.ipa ?? '',
    vietnamese: w.vietnamese,
    contextSentence: w.example ?? '',
    partOfSpeech: w.pos,
    breakdown: {}
  }));
}

/**
 * Older builds saved words under ids no deck shows ('awl-12', 'word-ext-climate'), so they stayed due forever.
 * Moves each one to the matching deck card. Skips loading deck JSON when no legacy candidates exist.
 */
export function adoptLegacyWordCards(): void {
  const migrate = () => {
    const state = StorageManager.loadState();
    const { textById, idByText } = deckIndex();
    let moved = false;
    for (const [id, card] of Object.entries(state.cardStates)) {
      const target = textById.has(`vocab-${id}`) ? `vocab-${id}`
        : id.startsWith('word-ext-') ? idByText.get(id.slice('word-ext-'.length))
          : undefined;
      if (!target) continue;
      const existing = state.cardStates[target];
      if (!existing || (card.totalReviews ?? 0) > (existing.totalReviews ?? 0)) state.cardStates[target] = { ...card, cardId: target };
      delete state.cardStates[id];
      moved = true;
    }
    if (moved) StorageManager.saveState(state);
  };

  if (index) {
    migrate();
    return;
  }

  const cardIds = Object.keys(StorageManager.loadState().cardStates);
  const hasLegacyCandidate = cardIds.some(
    (id) => id.startsWith('word-ext-') || (!id.startsWith('vocab-') && !id.startsWith('colloc') && !id.startsWith(SAVED_PREFIX))
  );
  if (!hasLegacyCandidate) return;

  void ensureDeckIndex()
    .then(migrate)
    .catch((err) => console.warn('[saved-words] Failed to load deck index for migration:', err));
}
