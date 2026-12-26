import { markSentence } from '../core/ai-tutor';
import { escapeHtml } from './html';

/** The learner's sentence with corrections written on it. <del> and <ins> also carry the meaning for screen readers. */
export function markedHtml(text: string, fixed: string): string {
  return markSentence(text, fixed).map(m => {
    const words = escapeHtml(m.text);
    return m.kind === 'cut' ? `<del>${words}</del>` : m.kind === 'add' ? `<ins>${words}</ins>` : words;
  }).join(' ');
}
