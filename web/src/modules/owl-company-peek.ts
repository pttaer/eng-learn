import { t } from '../core/i18n';
import { companyMood, loadCompanyMemory, pickCompanyLine, saveCompanyMemory } from '../core/owl-company';
import { MistakeVault } from '../core/mistake-vault';
import { lessonName } from '../core/owl-lesson';
import { getToday, TaskRoute } from '../core/progress';
import { getTodayString, ProgressionEngine } from '../core/progression-engine';
import { escapeHtml } from '../utils/html';
import { getTutorTone, owl } from '../utils/owl';

/** Cô Cú drops in over the header of the task she was tapped for, says one line and leaves. Taps go through her. */
export function owlComesAlong(route: string, left: number): void {
  document.querySelector('.owl-peek')?.remove();
  const tone = getTutorTone() ?? 'gentle';
  const { line, memory } = pickCompanyLine({
    route,
    left,
    hour: new Date().getHours(),
    today: getTodayString(),
    lastActive: ProgressionEngine.getState().lastActiveDate,
    random: Math.random,
  }, loadCompanyMemory());

  const peek = document.createElement('div');
  peek.className = 'owl-peek';
  peek.dataset.line = line;
  peek.setAttribute('role', 'status');
  document.body.appendChild(peek);

  const leave = (): void => {
    window.removeEventListener('hashchange', moved);
    peek.remove();
  };
  // The first change is the task itself opening
  const moved = (): void => { if (!location.hash.startsWith(`#${route}`)) leave(); };
  window.addEventListener('hashchange', moved);

  window.setTimeout(() => {
    if (!peek.isConnected) return;
    // A first-visit guide already has her on it
    if (document.querySelector('.tip-screen')) return leave();
    saveCompanyMemory(memory);
    peek.innerHTML = `${owl({ mood: companyMood(line, tone) })}<p>${t(`company.${line}_${tone}`)}</p>`;
    peek.classList.add('is-here');
    window.setTimeout(leave, 4500);
  }, 500);
}

/** Opens a task from Cô Cú's side; she comes along. Old mistakes are a sheet over the current screen. */
export function openLesson(route: TaskRoute): void {
  MistakeVault.close();
  if (route === 'mistakes') return MistakeVault.open();
  if (location.hash === `#${route}`) return;
  owlComesAlong(route, getToday().left);
  location.hash = `#${route}`;
}

/** When one of today's tasks gets done, she drops in with a kind word and a button for the next one. */
export function owlFollowsProgress(): void {
  const finished = (): TaskRoute[] => getToday().tasks.filter(task => task.ok).map(task => task.route);
  let known = finished();
  ProgressionEngine.onProgressUpdate(() => window.setTimeout(() => {
    const now = finished();
    const isNew = now.some(route => !known.includes(route));
    known = now;
    if (isNew) owlCheers();
  }));
}

function owlCheers(): void {
  // A guide or the talk itself has her on it already
  if (document.querySelector('.tip-screen')) return;
  document.querySelector('.owl-peek')?.remove();
  const tone = getTutorTone() ?? 'gentle';
  const { left, next } = getToday();
  const peek = document.createElement('div');
  peek.className = 'owl-peek is-here is-cheer';
  peek.setAttribute('role', 'status');
  peek.innerHTML = `${owl({ mood: tone === 'snark' ? 'surprised' : left ? 'cheer' : 'love' })}
    <p>${t(`company.${left ? 'done' : 'all_done'}_${tone}`)}</p>
    ${left ? `<button type="button">${escapeHtml(t('company.next', { name: lessonName(next) }))}</button>` : ''}`;
  const leave = (): void => {
    window.removeEventListener('hashchange', leave);
    peek.remove();
  };
  peek.querySelector('button')?.addEventListener('click', () => { leave(); openLesson(next); });
  window.addEventListener('hashchange', leave);
  document.body.appendChild(peek);
  window.setTimeout(leave, 8000);
}
