// Inline vector icons (Apple SF-Symbol / Phosphor inspired).
// Supports crisp hairline 'outline', layered 'duotone', and filled 'solid' active states.
const PATHS = {
  sun: '<circle class="icon-fill" cx="12" cy="12" r="4.2"/><path d="M12 2.2v2.1M12 19.7v2.1M5.1 5.1l1.5 1.5M17.4 17.4l1.5 1.5M2.2 12h2.1M19.7 12h2.1M5.1 18.9l1.5-1.5M17.4 6.6l1.5-1.5"/>',
  moon: '<path class="icon-fill" d="M20.2 14.4A8.5 8.5 0 0 1 9.6 3.8a8.5 8.5 0 1 0 10.6 10.6Z"/>',
  volume: '<path class="icon-fill" d="M11 5.2 6.2 9H2.8A1 1 0 0 0 1.8 10v4a1 1 0 0 0 1 1h3.4L11 18.8V5.2Z"/><path d="M15.4 8.6a4.8 4.8 0 0 1 0 6.8M18.8 5.2a9.6 9.6 0 0 1 0 13.6"/>',
  mute: '<path class="icon-fill" d="M11 5.2 6.2 9H2.8A1 1 0 0 0 1.8 10v4a1 1 0 0 0 1 1h3.4L11 18.8V5.2Z"/><path d="m21.5 9.5-5 5M16.5 9.5l5 5"/>',
  settings: '<circle class="icon-fill" cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
  compass: '<circle cx="12" cy="12" r="9.5"/><path class="icon-fill" d="m15.9 8.1-1.9 5.8-5.9 2 2-5.9 5.8-1.9Z"/>',
  flame: '<path class="icon-fill" d="M12.2 2.4c.5 2.4 2 4.5 3.9 6 1.8 1.5 2.9 3.3 2.9 5.4a7 7 0 1 1-14 0c0-1.3.45-2.5 1.2-3.4.5 1.2 1.4 2 2.5 2 .95 0 1.65-.7 1.65-1.75 0-1.35-.6-2.45-1.15-3.45.2-1.85 1.25-3.65 3-4.8Z"/>',
  download: '<path d="M21 15v3.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5V15M7.5 10.5 12 15l4.5-4.5M12 15V3"/>',
  upload: '<path d="M21 15v3.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5V15M16.5 7.5 12 3 7.5 7.5M12 3v12"/>',
  book: '<path class="icon-fill" d="M2.8 5.2A1.7 1.7 0 0 1 4.5 3.5h4.3c1.6 0 2.7 1.1 2.7 2.6v13.2a2.6 2.6 0 0 0-2.4-1.5H4.5a1.7 1.7 0 0 1-1.7-1.7V5.2Z"/><path class="icon-fill" d="M21.2 5.2a1.7 1.7 0 0 0-1.7-1.7h-4.3c-1.6 0-2.7 1.1-2.7 2.6v13.2a2.6 2.6 0 0 1 2.4-1.5h4.6a1.7 1.7 0 0 0 1.7-1.7V5.2Z"/>',
  zap: '<path class="icon-fill" d="M13.2 2.2 4.2 13.4h7.1l-1.1 8.4 9.6-11.4h-7.2l.6-8.2Z"/>',
  eye: '<path d="M2.3 12s3.5-6.5 9.7-6.5 9.7 6.5 9.7 6.5-3.5 6.5-9.7 6.5S2.3 12 2.3 12Z"/><circle class="icon-fill" cx="12" cy="12" r="3.1"/>',
  target: '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.5"/><circle class="icon-fill" cx="12" cy="12" r="2.2"/>',
  arrowLeft: '<path d="M19 12H5M11.5 18.5 5 12l6.5-6.5"/>',
  arrowRight: '<path d="M5 12h14M12.5 5.5 19 12l-6.5 6.5"/>',
  chevronLeft: '<path d="m14.5 17.5-5.5-5.5 5.5-5.5"/>',
  chevronRight: '<path d="m9.5 17.5 5.5-5.5-5.5-5.5"/>',
  lock: '<rect class="icon-fill" x="4" y="10.5" width="16" height="10.5" rx="2.8"/><path d="M7.5 10.5V7a4.5 4.5 0 0 1 9 0v3.5"/>',
  clock: '<circle class="icon-fill" cx="12" cy="12" r="9.5"/><path d="M12 6.8v5.4l3.6 2"/>',
  keyboard: '<rect class="icon-fill" x="2.5" y="4.5" width="19" height="15" rx="2.8"/><path d="M6.5 8.5h.01M10 8.5h.01M13.5 8.5h.01M17 8.5h.01M8 12h.01M12 12h.01M16 12h.01M7.5 15.5h9"/>',
  trophy: '<path d="M6 9H4.6a2.3 2.3 0 0 1 0-4.6H6M18 9h1.4a2.3 2.3 0 0 0 0-4.6H18M5.5 21.2h13M10 14.5V17c0 .6-.45 1.1-.95 1.3-.9.4-1.6 1.5-1.6 2.9M14 14.5V17c0 .6.45 1.1.95 1.3.9.4 1.6 1.5 1.6 2.9"/><path class="icon-fill" d="M18 2.8H6v6.4a6 6 0 0 0 12 0V2.8Z"/>',
  landmark: '<path d="M3.5 21h17M6.5 17.5v-6M10.2 17.5v-6M13.8 17.5v-6M17.5 17.5v-6"/><path class="icon-fill" d="M12 3 3.5 7.5h17L12 3Z"/>',
  bell: '<path class="icon-fill" d="M6.2 8.5a5.8 5.8 0 0 1 11.6 0c0 6.5 2.7 8.5 2.7 8.5H3.5s2.7-2 2.7-8.5Z"/><path d="M10.3 20.5a2 2 0 0 0 3.4 0"/>',
  music: '<path d="M9.5 17.5V5.2l11-2v12.3"/><circle class="icon-fill" cx="6.8" cy="17.5" r="2.8"/><circle class="icon-fill" cx="17.8" cy="15.5" r="2.8"/>',
  rotateCcw: '<path d="M3.5 12a8.5 8.5 0 1 0 8.5-8.5 9.2 9.2 0 0 0-6.2 2.4L3.5 8.2"/><path d="M3.5 3.5v4.7h4.7"/>',
  alarm: '<circle class="icon-fill" cx="12" cy="12" r="9.5"/><line x1="12" y1="8" x2="12" y2="12.2"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
  headphones: '<path d="M3.5 14v-2a8.5 8.5 0 0 1 17 0v2"/><rect class="icon-fill" x="3.5" y="13.5" width="4" height="6.5" rx="1.8"/><rect class="icon-fill" x="16.5" y="13.5" width="4" height="6.5" rx="1.8"/>',
  mic: '<rect class="icon-fill" x="9" y="2.5" width="6" height="11" rx="3"/><path d="M18.5 10.5v1.5a6.5 6.5 0 0 1-13 0v-1.5M12 18.5V21.5M8.5 21.5h7"/>',
  edit: '<path d="M12.5 4.2H5.8A2.8 2.8 0 0 0 3 7v11.2A2.8 2.8 0 0 0 5.8 21H17a2.8 2.8 0 0 0 2.8-2.8v-6.7"/><path class="icon-fill" d="M18.3 2.9a2.1 2.1 0 0 1 3 3l-8.8 8.8-3.8.9.9-3.8 8.7-8.9Z"/>',
  layers: '<path d="M8 3.6h8M5.8 6.6h12.4"/><rect class="icon-fill" x="3.5" y="9.6" width="17" height="10.8" rx="2.6"/>',
  grid: '<rect class="icon-fill" width="7.2" height="7.2" x="3.2" y="3.2" rx="2"/><rect width="7.2" height="7.2" x="13.6" y="3.2" rx="2"/><rect width="7.2" height="7.2" x="13.6" y="13.6" rx="2"/><rect class="icon-fill" width="7.2" height="7.2" x="3.2" y="13.6" rx="2"/>',
  dice: '<rect class="icon-fill" width="18" height="18" x="3" y="3" rx="3.2"/><circle cx="8" cy="8" r="1.2" fill="currentColor"/><circle cx="16" cy="8" r="1.2" fill="currentColor"/><circle cx="8" cy="16" r="1.2" fill="currentColor"/><circle cx="16" cy="16" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  sparkles: '<path class="icon-fill" d="M11.5 2.6C11.9 7.6 15.9 11.6 20.9 12c-5 .4-9 4.4-9.4 9.4-.4-5-4.4-9-9.4-9.4 5-.4 9-4.4 9.4-9.4Z"/><circle class="icon-fill" cx="19" cy="5" r="1.5"/>',
  graduationCap: '<path class="icon-fill" d="M21.2 10.5a.9.9 0 0 0 0-1.6l-8.4-3.8a1.9 1.9 0 0 0-1.6 0L2.8 8.9a.9.9 0 0 0 0 1.6l8.4 3.8a1.9 1.9 0 0 0 1.6 0l8.4-3.8Z"/><path d="M21 10v5.5M6.5 12.4v3.4c0 1.8 2.5 3.2 5.5 3.2s5.5-1.4 5.5-3.2v-3.4"/>',
  owl: '<path class="icon-fill" d="M3.2 3.2c2 2.2 5.2 3.1 8.8 3.1s6.8-.9 8.8-3.1c1.2 4 1.4 7.6.8 10.8-.9 4.7-4.4 7.3-9.6 7.3s-8.7-2.6-9.6-7.3c-.6-3.2-.4-6.8.8-10.8Z"/><circle cx="8" cy="12" r="3.2"/><circle cx="16" cy="12" r="3.2"/><path d="m12 14.5 1.2 1.5-1.2 2-1.2-2Z"/>',
  menu: '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6.5" y2="6.5"/><line x1="4" x2="20" y1="17.5" y2="17.5"/>',
  scale: '<path d="m16.2 15.8 2.8-7.3 2.8 7.3a3.6 3.6 0 0 1-5.6 0Z"/><path d="m2.2 15.8 2.8-7.3 2.8 7.3a3.6 3.6 0 0 1-5.6 0Z"/><path d="M7.5 20.5h9M12 3.5v17M4.2 7.2h2c1.8 0 4.3-.9 5.8-1.8 1.5.9 4 1.8 5.8 1.8h2"/>',
  rocket: '<path class="icon-fill" d="M12.2 14.8 9.2 11.8a21 21 0 0 1 2.1-3.9A12.5 12.5 0 0 1 21 2.6c0 2.6-.7 7.1-5.5 10.3a21 21 0 0 1-3.3 1.9Z"/><path d="M4.6 16.4c-1.4 1.2-1.8 4.6-1.8 4.6s3.4-.4 4.6-1.8c.7-.8.7-2-.1-2.7a2 2 0 0 0-2.7-.1Z"/><path d="M9.2 11.8H4.4s.5-2.8 1.9-3.7c1.4-1 4.4 0 4.4 0M12.2 14.8v4.8s2.8-.5 3.7-1.9c1-1.4 0-4.4 0-4.4"/>',
  stop: '<rect class="icon-fill" width="15" height="15" x="4.5" y="4.5" rx="3"/>',
  check: '<path d="M19.5 6.5 9.5 16.5 4.5 11.5"/>',
  search: '<circle class="icon-fill" cx="11" cy="11" r="7.5"/><path d="m20.5 20.5-4.1-4.1"/>',
  lightbulb: '<path class="icon-fill" d="M14.8 14.2c.2-1 .7-1.6 1.4-2.3.9-.9 1.5-2.1 1.5-3.4a5.7 5.7 0 0 0-11.4 0c0 1.3.6 2.5 1.5 3.4.7.7 1.2 1.3 1.4 2.3h5.6Z"/><path d="M9.5 17.8h5M10.5 21.2h3"/>',
  globe: '<circle cx="12" cy="12" r="9.5"/><path class="icon-fill" d="M12 2.5a13.5 13.5 0 0 0 0 19 13.5 13.5 0 0 0 0-19Z"/><path d="M2.5 12h19"/>',
  star: '<polygon class="icon-fill" points="12 2.4 14.9 8.3 21.4 9.2 16.7 13.8 17.8 20.3 12 17.2 6.2 20.3 7.3 13.8 2.6 9.2 9.1 8.3 12 2.4"/>',
  alertTriangle: '<path class="icon-fill" d="M10.4 3.8 2.8 17.2a1.8 1.8 0 0 0 1.6 2.8h15.2a1.8 1.8 0 0 0 1.6-2.8L13.6 3.8a1.8 1.8 0 0 0-3.2 0Z"/><line x1="12" y1="9.2" x2="12" y2="13"/><line x1="12" y1="16.4" x2="12.01" y2="16.4"/>',
  play: '<polygon class="icon-fill" points="6 4 19 12 6 20 6 4"/>',
  pause: '<rect class="icon-fill" x="6" y="4.5" width="4.2" height="15" rx="1.4"/><rect class="icon-fill" x="13.8" y="4.5" width="4.2" height="15" rx="1.4"/>',
  skipBack: '<polygon class="icon-fill" points="18.5 19.5 9.5 12 18.5 4.5 18.5 19.5"/><line x1="5.5" y1="18.5" x2="5.5" y2="5.5"/>',
  skipForward: '<polygon class="icon-fill" points="5.5 4.5 14.5 12 5.5 19.5 5.5 4.5"/><line x1="18.5" y1="5.5" x2="18.5" y2="18.5"/>',
  x: '<path d="M17.5 6.5 6.5 17.5M6.5 6.5l11 11"/>',
  note: '<path class="icon-fill" d="M15.5 3.2H5.8A2.6 2.6 0 0 0 3.2 5.8v12.4a2.6 2.6 0 0 0 2.6 2.6h12.4a2.6 2.6 0 0 0 2.6-2.6V8.5l-5.3-5.3Z"/><path d="M15.2 3.2v5.3h5.6M8.5 13h7M8.5 16.5h4.5"/>',
  copy: '<rect class="icon-fill" width="13.5" height="13.5" x="8" y="8" rx="2.5"/><path d="M4.5 15.5c-1.1 0-2-.9-2-2V4.5c0-1.1.9-2 2-2h9c1.1 0 2 .9 2 2"/>',
  trash: '<path d="M3.5 6.5h17"/><path class="icon-fill" d="M18.5 6.5v12a2.2 2.2 0 0 1-2.2 2.2H7.7a2.2 2.2 0 0 1-2.2-2.2v-12h13Z"/><path d="M9 6.5V4.8A1.8 1.8 0 0 1 10.8 3h2.4A1.8 1.8 0 0 1 15 4.8v1.7"/>',
  maximize: '<polyline points="15 3.5 20.5 3.5 20.5 9"/><polyline points="9 20.5 3.5 20.5 3.5 15"/><line x1="20.5" y1="3.5" x2="14" y2="10"/><line x1="3.5" y1="20.5" x2="10" y2="14"/>',
  minimize: '<polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="20.5" y2="3.5"/><line x1="3.5" y1="20.5" x2="10" y2="14"/>',
  plus: '<path d="M5.5 12h13"/><path d="M12 5.5v13"/>',
  power: '<path d="M12 2.5v9.5M18 6.4a8.5 8.5 0 1 1-12 0"/>',
  grip: '<circle cx="9" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="9" cy="6" r="1.4" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1.4" fill="currentColor" stroke="none"/>',
  user: '<circle class="icon-fill" cx="12" cy="7.5" r="3.8"/><path class="icon-fill" d="M4.6 20.2c0-3.5 3.2-5.7 7.4-5.7s7.4 2.2 7.4 5.7c0 .45-.35.8-.8.8H5.4a.8.8 0 0 1-.8-.8Z"/>',
  chart: '<rect class="icon-fill" x="4" y="13" width="3.6" height="7.5" rx="1.4"/><rect class="icon-fill" x="10.2" y="8.5" width="3.6" height="12" rx="1.4"/><rect class="icon-fill" x="16.4" y="4" width="3.6" height="16.5" rx="1.4"/>',
  database: '<ellipse class="icon-fill" cx="12" cy="5.5" rx="8.5" ry="2.8"/><path d="M20.5 12c0 1.55-3.8 2.8-8.5 2.8S3.5 13.55 3.5 12"/><path d="M3.5 5.5v13c0 1.55 3.8 2.8 8.5 2.8s8.5-1.25 8.5-2.8v-13"/>',
  'chevron-right': '<polyline points="9.5 17.5 15 12 9.5 6.5"/>',
  mail: '<rect class="icon-fill" width="19" height="14.5" x="2.5" y="4.8" rx="2.8"/><path d="m21 7.2-7.9 5.1a2.1 2.1 0 0 1-2.2 0L3 7.2"/>',
  calendar: '<rect class="icon-fill" width="18" height="17" x="3" y="4.2" rx="2.8"/><line x1="16" x2="16" y1="2.2" y2="5.8"/><line x1="8" x2="8" y1="2.2" y2="5.8"/><line x1="3" x2="21" y1="9.6" y2="9.6"/>',
  languages: '<path d="m5 8.2 5.6 5.6M4.2 13.8 9.8 8.2l1.8-2.8M2.5 5.4h11M7.2 2.6v1.2"/><path class="icon-fill" d="m21.2 21-4.4-9.5L12.4 21h2.1l.9-2h2.8l.9 2h2.1Z"/>',
  fileText: '<path class="icon-fill" d="M14.8 2.8H6.5A2.5 2.5 0 0 0 4 5.3v13.4a2.5 2.5 0 0 0 2.5 2.5h11a2.5 2.5 0 0 0 2.5-2.5V8l-5.2-5.2Z"/><path d="M14.5 2.8V8H20M8.5 12.2h7M8.5 16h4.8"/>',
  audioLines: '<path d="M3 10.5v3M7 6.5v11M11 3.5v17M15 8v8M19 5.5v13"/>',
  sliders: '<line x1="4" x2="4" y1="20.5" y2="14"/><line x1="4" x2="4" y1="10" y2="3.5"/><line x1="12" x2="12" y1="20.5" y2="12"/><line x1="12" x2="12" y1="8" y2="3.5"/><line x1="20" x2="20" y1="20.5" y2="16"/><line x1="20" x2="20" y1="12" y2="3.5"/><circle class="icon-fill" cx="4" cy="12" r="2"/><circle class="icon-fill" cx="12" cy="10" r="2"/><circle class="icon-fill" cx="20" cy="14" r="2"/>',
  wrench: '<path class="icon-fill" d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  helpCircle: '<circle cx="12" cy="12" r="9.5"/><path d="M9.4 9.2a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.3-2.6 3.9"/><circle cx="12" cy="17.2" r="0.9" fill="currentColor" stroke="none"/>',
} as const;

export type IconName = keyof typeof PATHS;

export interface IconOptions {
  variant?: 'outline' | 'duotone' | 'solid';
  strokeWidth?: number;
}

export function icon(name: IconName, size = 14, opts?: IconOptions): string {
  const sw = opts?.strokeWidth ?? (size >= 20 ? 1.65 : size >= 16 ? 1.75 : 1.9);
  const variantClass = opts?.variant === 'solid'
    ? ' icon--solid'
    : opts?.variant === 'duotone'
      ? ' icon--duotone'
      : '';
  return `<svg class="icon${variantClass}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${PATHS[name]}</svg>`;
}
