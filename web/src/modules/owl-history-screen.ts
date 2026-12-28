import { backStack } from '../core/back-stack';
import { BUILTIN_SCENARIOS } from '../core/conversation-partner-engine';
import { HapticEngine } from '../core/haptic-engine';
import { getLocale, t } from '../core/i18n';
import { deleteOwlSession, listOwlSessions, OwlChatSession, OwlSessionKind, OwlSessionMessage } from '../core/owl-history';
import { TALK_TOPICS } from '../core/owl-talk';
import { dayGroupsHtml, filterBarHtml, formatTime, rememberDayToggle } from '../utils/day-groups';
import { escapeHtml } from '../utils/html';
import { icon } from '../utils/icons';
import { markedHtml } from '../utils/marked-html';
import { owl } from '../utils/owl';

const KIND_KEY: Record<OwlSessionKind, string> = {
  'talk': 'history.kind_talk',
  'desk-talk': 'history.kind_desk_talk',
  'desk-fix': 'history.kind_desk_fix',
  'desk-ask': 'history.kind_desk_ask',
};

function formatWhen(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const localeTag = getLocale() === 'vi' ? 'vi-VN' : 'en-US';
  const sameDay = date.toDateString() === now.toDateString();
  if (sameDay) {
    return date.toLocaleTimeString(localeTag, { hour: '2-digit', minute: '2-digit' });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) {
    return t('history.yesterday');
  }
  return date.toLocaleDateString(localeTag, { day: 'numeric', month: 'short' });
}

function sessionSubtitle(session: OwlChatSession): string {
  const parts = [t(KIND_KEY[session.kind])];
  if (session.kind === 'talk' && session.topicId) {
    const topic = TALK_TOPICS.find(x => x.id === session.topicId);
    if (topic) parts.push(topic.title[getLocale()]);
  } else if (session.kind === 'desk-talk' && session.sceneId) {
    const scene = BUILTIN_SCENARIOS.find(x => x.id === session.sceneId);
    if (scene) parts.push(scene.title);
  }
  if (session.mode === 'script') parts.push(t('history.mode_script'));
  parts.push(t('history.count', { n: session.messages.length }));
  return parts.join(' · ');
}

function sessionPreview(session: OwlChatSession): string {
  const last = [...session.messages].reverse().find(m => m.text.trim());
  if (!last) return '';
  const flat = last.text.replace(/\s+/g, ' ').trim();
  return flat.length > 96 ? `${flat.slice(0, 95).trimEnd()}…` : flat;
}

function speakerLabel(session: OwlChatSession, msg: OwlSessionMessage): string {
  if (msg.who === 'learner') return t('tutor.you');
  if (msg.who === 'partner' && session.kind === 'desk-talk') {
    return BUILTIN_SCENARIOS.find(x => x.id === session.sceneId)?.partnerRole ?? t('tutor.name');
  }
  return t('tutor.name');
}

export interface OpenOwlHistoryOptions {
  onResume: (session: OwlChatSession) => void;
  onStartNew?: () => void;
}

/**
 * Full-screen chat history overlay for Cô Cú. Supports browsing saved sessions,
 * inspecting full transcripts with inline corrections, deleting (2-tap confirm),
 * and reopening any session to continue talking.
 */
export function openOwlHistory(options: OpenOwlHistoryOptions): void {
  if (document.querySelector('.owl-history')) return;

  let activeSession: OwlChatSession | null = null;
  let armedDeleteId: string | null = null;
  let armTimer: number | undefined;
  let filter: OwlSessionKind | 'all' = 'all';
  /** Days the learner opened or closed by hand; the newest day starts open, the rest closed. */
  const dayOpen = new Map<string, boolean>();
  const previousFocus = document.activeElement as HTMLElement | null;

  const page = document.createElement('div');
  page.className = 'ios-hub-help-overlay ios-advisor-popup tip-screen owl-history';
  page.setAttribute('role', 'dialog');
  page.setAttribute('aria-modal', 'true');
  page.setAttribute('aria-label', t('history.title'));
  page.tabIndex = -1;
  page.innerHTML = `
    <div class="owl-history-bar">
      <button type="button" class="owl-history-icon" data-do="back" aria-label="${t('common.back')}">${icon('chevronLeft', 22)}</button>
      <h2 class="owl-history-title"></h2>
      <button type="button" class="owl-history-icon owl-history-del-top" data-do="delete-active" aria-label="${t('history.delete')}" hidden>${icon('trash', 20)}</button>
    </div>
    <div class="tip-scroll owl-history-scroll"></div>
    <div class="owl-history-footer" hidden>
      <button type="button" class="ios-hub-help-ok" data-do="resume"></button>
    </div>`;

  const el = <T extends HTMLElement = HTMLElement>(sel: string): T => page.querySelector<T>(sel)!;
  const scroll = el('.owl-history-scroll');
  const titleEl = el('.owl-history-title');
  const delTopBtn = el<HTMLButtonElement>('[data-do="delete-active"]');
  const footerEl = el('.owl-history-footer');
  const resumeBtn = el<HTMLButtonElement>('[data-do="resume"]');

  const disarmDelete = (): void => {
    window.clearTimeout(armTimer);
    armedDeleteId = null;
  };

  const paintDeleteTop = (): void => {
    const armed = activeSession !== null && armedDeleteId === activeSession.id;
    delTopBtn.classList.toggle('is-armed', armed);
    delTopBtn.setAttribute('aria-label', t(armed ? 'history.delete_sure' : 'history.delete'));
    delTopBtn.title = t(armed ? 'history.delete_sure' : 'history.delete');
  };

  const renderList = (): void => {
    activeSession = null;
    titleEl.textContent = t('history.title');
    delTopBtn.hidden = true;
    footerEl.hidden = true;
    const sessions = listOwlSessions();
    if (!sessions.length) {
      scroll.innerHTML = `
        <div class="owl-history-empty" data-mood="curious">
          ${owl()}
          <p class="owl-history-empty-title">${t('history.empty_title')}</p>
          <p class="owl-history-empty-desc">${t('history.empty_desc')}</p>
          <button type="button" class="ui-primary-cta" data-do="start-new">${t('talk.open')}</button>
        </div>`;
      scroll.scrollTop = 0;
      return;
    }
    const kinds = (Object.keys(KIND_KEY) as OwlSessionKind[]).filter(kind => sessions.some(s => s.kind === kind));
    if (filter !== 'all' && !kinds.includes(filter)) filter = 'all';
    const shown = filter === 'all' ? sessions : sessions.filter(s => s.kind === filter);
    const filterHtml = kinds.length > 1 ? filterBarHtml(
      [{ id: 'all', label: t('history.filter_all') }, ...kinds.map(kind => ({ id: kind, label: t(KIND_KEY[kind]) }))], filter) : '';
    scroll.innerHTML = `
      <div class="owl-history-list">
        ${filterHtml}
        ${dayGroupsHtml(shown, s => s.updatedAt, session => {
          const armed = armedDeleteId === session.id;
          const preview = sessionPreview(session);
          return `
            <div class="owl-history-item" role="listitem" data-session-row="${escapeHtml(session.id)}">
              <button type="button" class="owl-history-open" data-open-id="${escapeHtml(session.id)}">
                <span class="owl-history-item-head">
                  <span class="owl-history-item-title">${escapeHtml(session.title)}</span>
                  <span class="owl-history-item-when">${escapeHtml(formatTime(session.updatedAt))}</span>
                </span>
                <span class="owl-history-item-meta">${escapeHtml(sessionSubtitle(session))}</span>
                ${preview ? `<span class="owl-history-item-preview">${escapeHtml(preview)}</span>` : ''}
              </button>
              <button type="button" class="owl-history-del ${armed ? 'is-armed' : ''}" data-delete-id="${escapeHtml(session.id)}"
                aria-label="${escapeHtml(t(armed ? 'history.delete_sure' : 'history.delete'))}">${icon('trash', 18)}</button>
            </div>`;
        }, dayOpen)}
      </div>`;
    scroll.scrollTop = 0;
  };

  const renderDetail = (session: OwlChatSession): void => {
    disarmDelete();
    activeSession = session;
    titleEl.textContent = session.title;
    delTopBtn.hidden = false;
    paintDeleteTop();
    footerEl.hidden = false;
    resumeBtn.textContent = t(session.mode === 'script' && session.done ? 'history.new_topic' : 'history.continue');

    const rows = session.messages.map(msg => {
      const lang = msg.who === 'learner' && session.kind === 'desk-ask' ? getLocale() : 'en';
      const bodyHtml = msg.fixed ? markedHtml(msg.text, msg.fixed) : escapeHtml(msg.text);
      const viHtml = msg.vi && msg.vi !== msg.text && getLocale() === 'vi'
        ? `<p class="owl-history-msg-vi" lang="vi">${escapeHtml(msg.vi)}</p>`
        : '';
      return `
        <div class="owl-history-msg is-${msg.who}">
          <span class="owl-history-msg-who">${escapeHtml(speakerLabel(session, msg))}</span>
          <p class="owl-history-msg-text${msg.fixed ? ' is-marked' : ''}" lang="${lang}">${bodyHtml}</p>
          ${viHtml}
        </div>`;
    }).join('');

    scroll.innerHTML = `
      <div class="owl-history-detail">
        <p class="owl-history-detail-meta">${escapeHtml(sessionSubtitle(session))} · ${escapeHtml(formatWhen(session.updatedAt))}</p>
        <div class="owl-history-thread">${rows}</div>
      </div>`;
    scroll.scrollTop = scroll.scrollHeight;
  };

  const armOrDelete = (id: string, onList: boolean): void => {
    if (armedDeleteId === id) {
      disarmDelete();
      deleteOwlSession(id);
      HapticEngine.trigger('light');
      renderList();
      return;
    }
    disarmDelete();
    armedDeleteId = id;
    HapticEngine.trigger('light');
    if (onList) {
      const btn = page.querySelector<HTMLButtonElement>(`[data-delete-id="${CSS.escape(id)}"]`);
      if (btn) {
        btn.classList.add('is-armed');
        btn.setAttribute('aria-label', t('history.delete_sure'));
      }
    } else {
      paintDeleteTop();
    }
    armTimer = window.setTimeout(() => {
      armedDeleteId = null;
      if (!page.isConnected) return;
      if (activeSession) paintDeleteTop();
      else {
        page.querySelectorAll<HTMLButtonElement>('.owl-history-del.is-armed').forEach(btn => {
          btn.classList.remove('is-armed');
          btn.setAttribute('aria-label', t('history.delete'));
        });
      }
    }, 4000);
  };

  const close = (): void => {
    disarmDelete();
    document.removeEventListener('keydown', onKey, true);
    window.removeEventListener('hashchange', close);
    backStack.remove('owl-history');
    page.remove();
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
  };

  const stepBack = (): boolean => {
    if (activeSession) {
      disarmDelete();
      renderList();
      el<HTMLButtonElement>('[data-do="back"]').focus({ preventScroll: true });
      return true;
    }
    close();
    return true;
  };

  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      e.preventDefault();
      stepBack();
    } else if (e.key === 'Tab') {
      const stops = Array.from(page.querySelectorAll<HTMLElement>('button, summary'))
        .filter(x => x.offsetParent !== null && !(x as HTMLButtonElement).disabled);
      if (!stops.length) return;
      const at = stops.indexOf(document.activeElement as HTMLElement);
      e.preventDefault();
      stops[e.shiftKey ? (at <= 0 ? stops.length - 1 : at - 1) : (at + 1) % stops.length].focus();
    }
    e.stopPropagation();
  };

  page.addEventListener('click', e => {
    if (rememberDayToggle(e.target as HTMLElement, dayOpen)) return;
    const btn = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!btn) return;
    if (btn.dataset.openId) {
      const found = listOwlSessions().find(s => s.id === btn.dataset.openId);
      if (found) renderDetail(found);
      return;
    }
    if (btn.dataset.filter) {
      disarmDelete();
      filter = btn.dataset.filter as typeof filter;
      renderList();
      const active = page.querySelector<HTMLElement>('.day-filter .is-active');
      active?.focus({ preventScroll: true });
      active?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      return;
    }
    if (btn.dataset.deleteId) {
      armOrDelete(btn.dataset.deleteId, true);
      return;
    }
    switch (btn.dataset.do) {
      case 'back':
        stepBack();
        return;
      case 'delete-active':
        if (activeSession) armOrDelete(activeSession.id, false);
        return;
      case 'resume':
        if (activeSession) {
          const picked = activeSession;
          close();
          options.onResume(picked);
        }
        return;
      case 'start-new':
        close();
        options.onStartNew?.();
        return;
    }
  });

  document.addEventListener('keydown', onKey, true);
  window.addEventListener('hashchange', close);
  backStack.push('owl-history', stepBack);
  document.body.appendChild(page);
  HapticEngine.trigger('light');
  renderList();
  page.focus({ preventScroll: true });
}
