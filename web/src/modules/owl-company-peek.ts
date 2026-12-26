import { t } from '../core/i18n';
import { companyMood, loadCompanyMemory, pickCompanyLine, saveCompanyMemory } from '../core/owl-company';
import { getTodayString, ProgressionEngine } from '../core/progression-engine';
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
