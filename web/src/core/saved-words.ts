/**
 * Words the learner saves from the dictionary or the reader.
 * A word that already lives in a deck uses that deck's card, so its reviews are shared.
 * Any other word keeps a copy of its entry in the saved state and is reviewed in Vocabulary.
 */

import vocabularyData from '../assets/data/vocabulary.json';
import collocationsData from '../assets/data/collocations.json';
import { Cefr, isCefr } from './cefr';
import { SRSEngine } from './srs-engine';
import { SavedWord, StorageManager } from '../utils/storage';

export const SAVED_PREFIX = 'saved-';

interface DeckIndex {
  idByText: Map<string, string>;
  textById: Map<string, string>;
}

let index: DeckIndex | null = null;

function deckIndex(): DeckIndex {
  if (index) return index;
  const idByText = new Map<string, string>();
  const textById = new Map<string, string>();
  const add = (id: string, text: string) => {
    textById.set(id, text);
    const key = text.trim().toLowerCase();
    if (!idByText.has(key)) idByText.set(key, id);
  };
  for (const v of vocabularyData as Array<{ id: string; wordOrChunk: string }>) add(v.id, v.wordOrChunk);
  for (const c of collocationsData as Array<{ id: string; phrase: string }>) add(c.id, c.phrase);
  index = { idByText, textById };
  return index;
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
  if (id.startsWith(SAVED_PREFIX)) {
    const state = StorageManager.loadState();
    state.savedWords = {
      ...state.savedWords,
      [id]: { ...entry, cefrLevel: isCefr(entry.cefrLevel) ? entry.cefrLevel : undefined, savedAt: Date.now() }
    };
  }
  if (!StorageManager.getCardState(id)) StorageManager.addCardState(id, SRSEngine.createInitialState(id, level));
  return id;
}

export function unsaveWord(cardId: string): void {
  const state = StorageManager.loadState();
  if (state.savedWords) delete state.savedWords[cardId];
  StorageManager.deleteCardState(cardId);
}

/** Saved words in the shape of a vocabulary card. */
export function savedVocabItems(fallbackLevel: Cefr) {
  return Object.entries(StorageManager.loadState().savedWords ?? {}).map(([id, w]) => ({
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
 * Moves each one to the matching deck card. Runs once per start; does nothing when there is nothing to move.
 */
export function adoptLegacyWordCards(): void {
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
}
