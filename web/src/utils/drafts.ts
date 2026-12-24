/** Unfinished writing, saved on every keystroke so leaving a screen or losing the app never loses it. */
const key = (id: string): string => `eng_draft_${id}`;

export const Drafts = {
  get(id: string): string {
    try {
      return localStorage.getItem(key(id)) || '';
    } catch {
      return '';
    }
  },
  save(id: string, text: string): void {
    try {
      if (text.trim()) localStorage.setItem(key(id), text);
      else localStorage.removeItem(key(id));
    } catch { /* storage full or blocked: the text stays on screen */ }
  },
  clear(id: string): void {
    this.save(id, '');
  }
};
