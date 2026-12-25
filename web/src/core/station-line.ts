export interface StationLineOptions {
  labels: string[];
  /** Index of the stop the learner is at; stops before it are drawn as passed. */
  current: number;
  ariaLabel: string;
  /** Set to make every stop a button carrying `data-station="<index>"`. */
  interactive?: boolean;
}

/** A metro line with one stop per step: exercise steps, questions, CEFR levels. */
export function stationLineHtml({ labels, current, ariaLabel, interactive }: StationLineOptions): string {
  const stops = labels.map((label, i) => {
    const state = i === current ? 'is-active' : i < current ? 'is-done' : '';
    const step = i === current ? ' aria-current="step"' : '';
    return interactive
      ? `<li><button type="button" class="station ${state}" data-station="${i}"${step}>${label}</button></li>`
      : `<li class="station ${state}"${step}>${label}</li>`;
  });
  return `<ol class="station-line" aria-label="${ariaLabel}">${stops.join('')}</ol>`;
}
