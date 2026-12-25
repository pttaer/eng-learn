import { AudioSynthesizer } from './audio-synthesizer';
import { backStack } from './back-stack';
import { t } from './i18n';
import { icon } from '../utils/icons';

export interface SheetOption {
  id: string;
  label: string;
  subtitle?: string;
  active?: boolean;
  danger?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}

export interface BottomSheetOptions {
  title: string;
  subtitle?: string;
  items?: SheetOption[];
  content?: HTMLElement;
  onClose?: () => void;
}

let activeSheetClose: (() => void) | null = null;

/**
 * Open a single reusable mobile bottom sheet for filters, pickers, or overflow menus.
 * Guarantees >=44px touch targets, backdrop blur, Escape/scrim dismissal, and focus return.
 */
export function openBottomSheet(opts: BottomSheetOptions): () => void {
  if (activeSheetClose) activeSheetClose();

  const previousFocus = document.activeElement as HTMLElement | null;
  const backdrop = document.createElement('div');
  backdrop.className = 'ui-sheet-backdrop interactive';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', opts.title);

  const panel = document.createElement('div');
  panel.className = 'ui-sheet-panel';

  const handle = document.createElement('div');
  handle.className = 'ui-sheet-handle';
  handle.setAttribute('aria-hidden', 'true');
  panel.appendChild(handle);

  const header = document.createElement('div');
  header.className = 'ui-sheet-header';

  const titleWrap = document.createElement('div');
  titleWrap.className = 'ui-sheet-title-wrap';
  const titleEl = document.createElement('h2');
  titleEl.className = 'ui-sheet-title';
  titleEl.textContent = opts.title;
  titleWrap.appendChild(titleEl);

  if (opts.subtitle) {
    const subEl = document.createElement('p');
    subEl.className = 'ui-sheet-subtitle';
    subEl.textContent = opts.subtitle;
    titleWrap.appendChild(subEl);
  }

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'ui-sheet-close';
  closeBtn.setAttribute('aria-label', t('common.close', undefined, 'Close'));
  closeBtn.textContent = '✕';

  header.appendChild(titleWrap);
  header.appendChild(closeBtn);
  panel.appendChild(header);

  const body = document.createElement('div');
  body.className = 'ui-sheet-body';

  const close = () => {
    window.removeEventListener('keydown', onKey);
    backStack.remove('bottom-sheet');
    backdrop.remove();
    if (activeSheetClose === close) activeSheetClose = null;
    opts.onClose?.();
    if (previousFocus && typeof previousFocus.focus === 'function' && document.contains(previousFocus)) {
      previousFocus.focus();
    }
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };

  if (opts.items && opts.items.length > 0) {
    const list = document.createElement('div');
    list.className = 'ui-sheet-list';
    for (const item of opts.items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ui-sheet-item';
      if (item.active) btn.classList.add('is-active');
      if (item.danger) btn.classList.add('is-danger');
      if (item.disabled) btn.disabled = true;

      const textCol = document.createElement('span');
      textCol.className = 'ui-sheet-item-text';
      const lbl = document.createElement('span');
      lbl.className = 'ui-sheet-item-label';
      lbl.textContent = item.label;
      textCol.appendChild(lbl);

      if (item.subtitle) {
        const sub = document.createElement('span');
        sub.className = 'ui-sheet-item-sub';
        sub.textContent = item.subtitle;
        textCol.appendChild(sub);
      }

      btn.appendChild(textCol);
      if (item.active) {
        const check = document.createElement('span');
        check.className = 'ui-sheet-item-check';
        check.setAttribute('aria-hidden', 'true');
        check.innerHTML = icon('check', 16);
        btn.appendChild(check);
      }

      btn.addEventListener('click', () => {
        AudioSynthesizer.play('click');
        close();
        item.onSelect();
      });
      list.appendChild(btn);
    }
    body.appendChild(list);
  }

  if (opts.content) {
    body.appendChild(opts.content);
  }

  panel.appendChild(body);
  backdrop.appendChild(panel);

  closeBtn.addEventListener('click', () => {
    AudioSynthesizer.play('click');
    close();
  });
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) {
      AudioSynthesizer.play('click');
      close();
    }
  });
  window.addEventListener('keydown', onKey);

  activeSheetClose = close;
  backStack.push('bottom-sheet', close);
  document.body.appendChild(backdrop);
  closeBtn.focus();

  return close;
}

export interface SegmentedTabItem {
  id: string;
  label: string;
  active: boolean;
  onSelect: () => void;
}

/**
 * Reusable mobile segmented control (2-4 tabs) with role="tablist" semantics.
 */
export function renderSegmentedControl(items: SegmentedTabItem[], ariaLabel: string): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'ui-segmented';
  wrap.setAttribute('role', 'tablist');
  wrap.setAttribute('aria-label', ariaLabel);

  for (const item of items) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `ui-segmented-tab${item.active ? ' is-active' : ''}`;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', item.active ? 'true' : 'false');
    btn.dataset.tabId = item.id;
    btn.textContent = item.label;
    btn.addEventListener('click', () => {
      if (item.active) return;
      AudioSynthesizer.play('click');
      item.onSelect();
    });
    wrap.appendChild(btn);
  }
  return wrap;
}

/**
 * Reusable 44x44 overflow menu button ("⋯") that opens secondary actions in a bottom sheet.
 */
export function renderOverflowButton(title: string, items: SheetOption[], ariaLabel?: string): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'ui-overflow-btn';
  btn.setAttribute('aria-label', ariaLabel || title);
  btn.textContent = '⋯';
  btn.addEventListener('click', () => {
    AudioSynthesizer.play('click');
    openBottomSheet({ title, items });
  });
  return btn;
}

export interface AccordionSectionOptions {
  id: string;
  title: string;
  summary?: string;
  expanded: boolean;
  onToggle?: (expanded: boolean) => void;
  content: HTMLElement;
}

/**
 * Reusable collapsible accordion section for dense screens like Settings.
 */
export function renderAccordionSection(opts: AccordionSectionOptions): HTMLElement {
  const section = document.createElement('section');
  section.className = `ui-accordion${opts.expanded ? ' is-open' : ''}`;
  section.dataset.accordionId = opts.id;

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'ui-accordion-trigger';
  trigger.setAttribute('aria-expanded', opts.expanded ? 'true' : 'false');

  const textWrap = document.createElement('span');
  textWrap.className = 'ui-accordion-title-wrap';
  const titleEl = document.createElement('span');
  titleEl.className = 'ui-accordion-title';
  titleEl.textContent = opts.title;
  textWrap.appendChild(titleEl);

  if (opts.summary) {
    const sumEl = document.createElement('span');
    sumEl.className = 'ui-accordion-summary';
    sumEl.textContent = opts.summary;
    textWrap.appendChild(sumEl);
  }

  const chev = document.createElement('span');
  chev.className = 'ui-accordion-chev';
  chev.setAttribute('aria-hidden', 'true');
  chev.innerHTML = icon('chevronRight', 16);

  trigger.appendChild(textWrap);
  trigger.appendChild(chev);

  const body = document.createElement('div');
  body.className = 'ui-accordion-body';
  body.hidden = !opts.expanded;
  body.appendChild(opts.content);

  trigger.addEventListener('click', () => {
    AudioSynthesizer.play('click');
    const next = !section.classList.contains('is-open');
    const topBefore = trigger.getBoundingClientRect().top;
    section.classList.toggle('is-open', next);
    trigger.setAttribute('aria-expanded', next ? 'true' : 'false');
    body.hidden = !next;
    opts.onToggle?.(next);
    // A section closing above must not push the tapped title off screen
    const moved = trigger.getBoundingClientRect().top - topBefore;
    let scroller: HTMLElement | null = section;
    while (scroller && !(scroller.scrollHeight > scroller.clientHeight && /auto|scroll/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
    if (moved) (scroller ?? document.scrollingElement)?.scrollBy({ top: moved, behavior: 'instant' });
  });

  // Heading wrapper lets screen readers jump between sections
  const heading = document.createElement('h2');
  heading.className = 'ui-accordion-heading';
  heading.appendChild(trigger);

  section.appendChild(heading);
  section.appendChild(body);
  return section;
}

export interface StepperOptions {
  label: string;
  canPrev: boolean;
  canNext: boolean;
  prevLabel?: string;
  nextLabel?: string;
  onPrev: () => void;
  onNext: () => void;
}

/**
 * Reusable Prev / Step Label / Next stepper bar.
 */
export function renderStepper(opts: StepperOptions): HTMLElement {
  const bar = document.createElement('div');
  bar.className = 'ui-stepper';

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'ui-stepper-btn';
  prevBtn.disabled = !opts.canPrev;
  prevBtn.setAttribute('aria-label', opts.prevLabel || t('common.prev', undefined, 'Previous'));
  prevBtn.innerHTML = icon('arrowLeft', 16);
  prevBtn.addEventListener('click', () => {
    if (!opts.canPrev) return;
    AudioSynthesizer.play('click');
    opts.onPrev();
  });

  const label = document.createElement('span');
  label.className = 'ui-stepper-label';
  label.textContent = opts.label;

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'ui-stepper-btn';
  nextBtn.disabled = !opts.canNext;
  nextBtn.setAttribute('aria-label', opts.nextLabel || t('common.next', undefined, 'Next'));
  nextBtn.innerHTML = icon('arrowRight', 16);
  nextBtn.addEventListener('click', () => {
    if (!opts.canNext) return;
    AudioSynthesizer.play('click');
    opts.onNext();
  });

  bar.appendChild(prevBtn);
  bar.appendChild(label);
  bar.appendChild(nextBtn);
  return bar;
}
