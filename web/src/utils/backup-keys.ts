/** Which saved entries belong in a backup: everything the app stores except device-only bookkeeping. */
export const PRE_IMPORT_KEY = 'eng_pre_import_snapshot';

const DEVICE_ONLY = new Set([
  PRE_IMPORT_KEY,
  'eng_last_good_day',
  'eng_notification_logs',
  'eng_last_notification_timestamp',
  'eng_last_exit_time',
  'eng_first_install_time',
  'eng_reminder_day',
  'eng_streak_alert_day',
  'eng_floating_bubble_pos',
  'eng_floating_window_pos',
  'eng_floating_note_maximized'
]);

const isBackupKey = (k: string): boolean => k.startsWith('eng_') && !DEVICE_ONLY.has(k);

export function readBackupEntries(): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && isBackupKey(k)) out[k] = localStorage.getItem(k) || '';
    }
  } catch { /* storage blocked */ }
  return out;
}

/** Replaces the current entries with those from a backup. Unknown keys and non-text values are ignored. */
export function writeBackupEntries(entries: unknown): void {
  if (!entries || typeof entries !== 'object') return;
  const valid = Object.entries(entries as Record<string, unknown>)
    .filter((e): e is [string, string] => isBackupKey(e[0]) && typeof e[1] === 'string');
  if (valid.length === 0) return;
  for (const k of Object.keys(readBackupEntries())) localStorage.removeItem(k);
  for (const [k, v] of valid) localStorage.setItem(k, v);
}
