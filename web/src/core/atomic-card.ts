import { SlashMotion } from './slash-motion';
import { icon } from '../utils/icons';
import { AudioSynthesizer } from './audio-synthesizer';
import { HapticEngine } from './haptic-engine';
import { AcousticHaptics } from './acoustic-haptics';
import { t } from './i18n';

export interface AtomicCardConfig {
  id: string;
  /** Place of this card in the session, counted from 1 */
  position: { current: number; total: number };
  front: {
    mainText?: string;
    subText?: string;
    /** The question of a custom front; shown in the colour field above customContent */
    ask?: HTMLElement;
    customContent?: HTMLElement;
  };
  back: {
    subText?: string;
    ipa?: string;
    definition?: string;
    vietnamese?: string;
    example?: string;
    /** Shown in the colour field above the answer; without it the field repeats front.mainText */
    ask?: HTMLElement;
    customContent?: HTMLElement;
  };
  audioText?: string;
  /** Replaces the default reading of audioText, e.g. for dialogues with several voices */
  onSpeak?: () => void;
  onRate?: (rating: 'again' | 'good') => void;
  onFlip?: (isFlipped: boolean) => void;
}

export type CardConfig = AtomicCardConfig;

export interface AtomicCardHandle {
  element: HTMLElement;
  flip: () => void;
  rate: (rating: 'again' | 'good') => void;
  isFlipped: () => boolean;
  focus: () => void;
  destroy: () => void;
}

export class AtomicCard {
  public static create(config: AtomicCardConfig): AtomicCardHandle {
    const wrapper = document.createElement('div');
    wrapper.className = 'atomic-card-perspective-wrapper interactive';

    const container = document.createElement('div');
    container.className = 'atomic-card-container atomic-card dossier-card';
    container.id = `card-${config.id}`;
    container.setAttribute('role', 'region');
    container.setAttribute('aria-roledescription', 'flashcard');
    const { current, total } = config.position;
    container.setAttribute('aria-label', t('vocab.card_counter', { current, total }));
    // A bare word or phrase fills the screen; prompts with their own controls keep their natural height
    if (!config.front.customContent) container.classList.add('is-recall');
    container.tabIndex = 0;

    const flipper = document.createElement('div');
    flipper.className = 'atomic-card-inner atomic-card-flipper';
    flipper.setAttribute('aria-live', 'polite');

    let isFlipped = false;

    // Pronunciation via Web Speech API with dialect fallback
    const speakText = (text: string) => {
      AudioSynthesizer.speak(text, 0.95);
    };

    // Flip Action & Focus Management
    const doFlip = () => {
      const hadFlipFocus = Boolean((document.activeElement as HTMLElement | null)?.closest?.('.card-gesture-note') && container.contains(document.activeElement));
      isFlipped = !isFlipped;
      flipper.classList.toggle('is-flipped', isFlipped);
      faceFront.setAttribute('aria-hidden', String(isFlipped));
      faceBack.setAttribute('aria-hidden', String(!isFlipped));
      faceFront.inert = isFlipped;
      faceBack.inert = !isFlipped;
      container.querySelectorAll('.card-gesture-note').forEach(btn => btn.setAttribute('aria-expanded', String(isFlipped)));
      // The face holding focus just became inert; carry focus to the other face's flip button
      if (hadFlipFocus) {
        (isFlipped ? faceBack.querySelector<HTMLElement>('.btn-rate-good, .card-gesture-note') : faceFront.querySelector<HTMLElement>('.card-gesture-note'))?.focus({ preventScroll: true });
      }

      AcousticHaptics.flip();
      AudioSynthesizer.play('flip');
      if (config.onFlip) {
        config.onFlip(isFlipped);
      }
    };

    // Rate Action (Forgiving & Gentle)
    const doRate = (rating: 'again' | 'good') => {
      if (rating === 'again') {
        AcousticHaptics.nudge();
        container.classList.remove('apple-shake');
        void container.offsetWidth;
        container.classList.add('apple-shake');
        setTimeout(() => container.classList.remove('apple-shake'), 360);
      } else {
        AcousticHaptics.tap();
        AudioSynthesizer.play('click');
      }
      SlashMotion.stamp(rating === 'good' ? t('card.remembered', undefined, 'Got it') : t('card.again', undefined, 'Again'), rating);
      if (config.onRate) {
        config.onRate(rating);
      }
    };

    // ==========================================
    // 1. FRONT FACE
    // ==========================================
    const faceFront = document.createElement('div');
    faceFront.className = 'card-face card-face-front face-front';
    faceFront.setAttribute('aria-hidden', 'false');

    // One header for both faces: how far along, and the sound
    const buildHeader = (): HTMLElement => {
      const header = document.createElement('div');
      header.className = 'card-header-bar card-header-hud';
      header.innerHTML = `
        <span class="card-progress" aria-hidden="true"><i style="width: ${Math.round(((current - 1) / Math.max(1, total)) * 100)}%"></i></span>
        <span class="card-index-counter">${current}/${total}</span>
        ${config.audioText ? `<button type="button" class="card-audio-btn btn-audio-speak" aria-label="${t('card.audio_aria', undefined, 'Listen to pronunciation of prompt')}">${icon('volume')}</button>` : ''}
      `;
      header.querySelector('.card-audio-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        config.onSpeak ? config.onSpeak() : speakText(config.audioText!);
      });
      return header;
    };
    const frontHeader = buildHeader();

    // Body Content Zone
    const frontBody = document.createElement('div');
    frontBody.className = 'card-body card-content-slot';
    if (config.front.customContent) {
      frontBody.appendChild(config.front.customContent);
    } else {
      const mainText = config.front.mainText || '';
      // The longest word decides the size, so a long one shrinks instead of breaking
      const longest = Math.max(1, ...mainText.replace(/<[^>]*>/g, '').split(/\s+/).map(w => w.length));
      frontBody.innerHTML = `
        <div class="card-main-text card-stimulus-text" style="--longest-word: ${longest}">${mainText}</div>
        ${config.front.subText ? `<div class="card-sub-text card-context-text">${config.front.subText}</div>` : ''}
      `;
    }

    // Bottom Gesture Note (tap anywhere on card to flip)
    const frontDock = document.createElement('div');
    frontDock.className = 'card-bottom-dock card-action-dock card-gesture-dock';
    frontDock.innerHTML = `
      <button type="button" class="card-gesture-note card-reveal-btn" aria-expanded="false">${t('card.reveal', undefined, 'Show answer')}</button>
    `;
    frontDock.addEventListener('click', (e) => {
      e.stopPropagation();
      doFlip();
    });

    const askField = (header: HTMLElement, ask: HTMLElement): HTMLElement => {
      const field = document.createElement('div');
      field.className = 'ask-field';
      field.append(header, ask);
      ask.addEventListener('click', () => doFlip());
      return field;
    };

    // Body click flips card (unless user clicked on interactive elements)
    frontBody.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.closest('button') || target.closest('textarea') || target.closest('input')) return;
      doFlip();
    });

    faceFront.appendChild(config.front.ask ? askField(frontHeader, config.front.ask) : frontHeader);
    faceFront.appendChild(frontBody);
    faceFront.appendChild(frontDock);

    // ==========================================
    // 2. BACK FACE
    // ==========================================
    const faceBack = document.createElement('div');
    faceBack.inert = true; // hidden face must not take focus until flipped
    faceBack.className = 'card-face card-face-back face-back';
    faceBack.setAttribute('aria-hidden', 'true');

    const backHeader = buildHeader();

    // The answer side keeps what was asked in view
    const recallAsk = document.createElement('div');
    recallAsk.innerHTML = `
      ${config.front.mainText ? `<div class="card-main-text${config.front.customContent ? '' : ' card-stimulus-text'}">${config.front.mainText}</div>` : ''}
      ${config.back.ipa ? `<div class="card-ipa-text card-phonetic-text">${config.back.ipa}</div>` : ''}
    `;

    const backBody = document.createElement('div');
    backBody.className = 'card-body card-content-slot';
    if (config.back.customContent) {
      backBody.appendChild(config.back.customContent);
    } else {
      const { definition, vietnamese, example, subText } = config.back;
      backBody.innerHTML = `
        ${vietnamese ? `<p class="card-vietnamese-box card-vietnamese-text">${vietnamese}</p>` : ''}
        ${definition ? `<p class="card-definition-box card-definition-text">${definition}</p>` : ''}
        ${example ? `<p class="card-example-box card-example-text">${example}</p>` : ''}
        ${subText ? `<div class="card-sub-text card-morphology-box">${subText}</div>` : ''}
      `;
    }

    const backDock = document.createElement('div');
    backDock.className = 'card-bottom-dock card-rating-dock card-gesture-dock';
    if (config.onRate) {
      backDock.classList.remove('card-gesture-dock');
      backDock.innerHTML = `
        <button type="button" class="card-rate-btn btn-rate-again" aria-label="${t('card.again_aria', undefined, 'Rate repetition Again: failed recall, reset interval')}">${t('card.again', undefined, 'Again')}</button>
        <button type="button" class="card-rate-btn btn-rate-good" aria-label="${t('card.good_aria', undefined, 'Rate repetition Good: successful recall, advance interval')}">${t('card.remembered', undefined, 'Got it')}</button>
      `;
      // One rating per card: the parent swaps in the next card right after onRate
      let rated = false;
      const rateOnce = (rating: 'again' | 'good') => (e: Event) => {
        e.stopPropagation();
        if (rated) return;
        rated = true;
        doRate(rating);
        if (wrapper.isConnected) rated = false;
      };
      backDock.querySelector('.btn-rate-again')?.addEventListener('click', rateOnce('again'));
      backDock.querySelector('.btn-rate-good')?.addEventListener('click', rateOnce('good'));
    } else {
      backDock.innerHTML = `
        <button type="button" class="card-gesture-note card-gesture-note--swipe" aria-expanded="false" aria-label="${t('card.flip_return_aria', undefined, 'Flip card back to prompt face')}. ${t('card.swipe_to_rate_note', undefined, '← Swipe left: Study again · Swipe right: Remembered →')}">${t('card.swipe_to_rate_note', undefined, '← Swipe left: Study again · Swipe right: Remembered →')}</button>
      `;
      backDock.addEventListener('click', (e) => {
        e.stopPropagation();
        doFlip();
      });
    }

    backBody.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.closest('button') || target.closest('textarea') || target.closest('input')) return;
      doFlip();
    });

    faceBack.appendChild(askField(backHeader, config.back.ask ?? recallAsk));
    faceBack.appendChild(backBody);
    faceBack.appendChild(backDock);

    flipper.appendChild(faceFront);
    flipper.appendChild(faceBack);
    container.appendChild(flipper);
    wrapper.appendChild(container);

    // ==========================================
    // 3. MOBILE GESTURE SWIPE DECK & GYRO TILT
    // ==========================================
    const hintLeft = document.createElement('div');
    hintLeft.className = 'card-swipe-hint hint-left';
    hintLeft.innerHTML = `<span>${t('card.again_hint', undefined, '◄ AGAIN')}</span>`;

    const hintRight = document.createElement('div');
    hintRight.className = 'card-swipe-hint hint-right';
    hintRight.innerHTML = `<span>${t('card.good_hint', undefined, 'GOOD ►')}</span>`;

    container.appendChild(hintLeft);
    container.appendChild(hintRight);

    let tiltRaf: number | null = null;
    const maxTilt = 7;

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || isSwiping) return; // Do not apply parallax gyro tilt on touch screens or during drag
      if (document.documentElement.getAttribute('data-motion') === 'reduce') return;
      if (tiltRaf) cancelAnimationFrame(tiltRaf);

      tiltRaf = requestAnimationFrame(() => {
        const rect = container.getBoundingClientRect();
        const cardX = e.clientX - rect.left;
        const cardY = e.clientY - rect.top;

        const normX = (cardX / rect.width) * 2 - 1;
        const normY = (cardY / rect.height) * 2 - 1;

        const rotX = -normY * maxTilt;
        const rotY = normX * maxTilt;

        container.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
      });
    };

    const onPointerLeave = () => {
      if (isSwiping) return;
      if (tiltRaf) cancelAnimationFrame(tiltRaf);
      container.style.transform = 'rotateX(0deg) rotateY(0deg)';
    };

    // --- Gesture Drag Physics State ---
    let startX = 0;
    let startY = 0;
    let currentX = 0;
    let currentY = 0;
    let isPointerDown = false;
    let isSwiping = false;
    let startTime = 0;
    let dragEndedAt = 0;
    let crossedThreshold = false;
    let activePointerId: number | null = null;

    const onSwipePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('button, a, input, textarea, select')) return;

      isPointerDown = true;
      isSwiping = false;
      crossedThreshold = false;
      startX = e.clientX;
      startY = e.clientY;
      currentX = e.clientX;
      currentY = e.clientY;
      startTime = Date.now();
      activePointerId = e.pointerId;
    };

    const onSwipePointerMove = (e: PointerEvent) => {
      if (!isPointerDown || e.pointerId !== activePointerId) return;
      currentX = e.clientX;
      currentY = e.clientY;
      const dx = currentX - startX;
      const dy = currentY - startY;

      if (!isSwiping) {
        // Horizontal drags only; vertical movement is page scroll
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
          isSwiping = true;
          try {
            container.setPointerCapture(e.pointerId);
          } catch {}
        }
      }

      if (isSwiping) {
        e.preventDefault();
        container.style.transition = 'none';
        const rot = (dx / 320) * 14;
        container.style.transform = `translate3d(${dx}px, ${dy * 0.35}px, 0) rotate(${rot}deg)`;

        // Update hints
        if (dx < -30) {
          hintLeft.style.opacity = String(Math.min(1, (-dx - 30) / 70));
          hintRight.style.opacity = '0';
        } else if (dx > 30) {
          hintRight.style.opacity = String(Math.min(1, (dx - 30) / 70));
          hintLeft.style.opacity = '0';
        } else {
          hintLeft.style.opacity = '0';
          hintRight.style.opacity = '0';
        }

        // Haptic feedback at decision boundary
        if (Math.abs(dx) >= 100) {
          if (!crossedThreshold) {
            crossedThreshold = true;
            HapticEngine.trigger('selection');
          }
        } else {
          crossedThreshold = false;
        }
      }
    };

    const resetCardPosition = () => {
      container.style.transition = 'transform 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
      container.style.transform = 'translate3d(0, 0, 0) rotate(0deg)';
      hintLeft.style.opacity = '0';
      hintRight.style.opacity = '0';
    };

    // Used after a committed swipe when the parent did not replace this card
    const resetCardAfterRate = () => {
      container.style.transition = 'none';
      container.style.transform = '';
      container.style.opacity = '';
    };

    const onSwipePointerUp = (e: PointerEvent) => {
      if (!isPointerDown || e.pointerId !== activePointerId) return;
      isPointerDown = false;
      activePointerId = null;

      try {
        if (container.hasPointerCapture(e.pointerId)) {
          container.releasePointerCapture(e.pointerId);
        }
      } catch {}

      if (!isSwiping) return;
      isSwiping = false;
      dragEndedAt = Date.now();

      const dx = currentX - startX;
      const dy = currentY - startY;
      const elapsed = Date.now() - startTime;
      const velocity = Math.abs(dx) / Math.max(1, elapsed);

      if (dx > 100 || (dx > 60 && velocity > 0.45)) {
        // Swipe Right -> Good
        HapticEngine.trigger('light');
        container.style.transition = 'transform 0.28s ease-out, opacity 0.28s ease-out';
        container.style.transform = `translate3d(${window.innerWidth}px, ${dy}px, 0) rotate(22deg)`;
        container.style.opacity = '0';
        setTimeout(() => {
          doRate('good');
          if (wrapper.isConnected) resetCardAfterRate();
        }, 200);
      } else if (dx < -100 || (dx < -60 && velocity > 0.45)) {
        // Swipe Left -> Again
        HapticEngine.trigger('warning');
        container.style.transition = 'transform 0.28s ease-out, opacity 0.28s ease-out';
        container.style.transform = `translate3d(-${window.innerWidth}px, ${dy}px, 0) rotate(-22deg)`;
        container.style.opacity = '0';
        setTimeout(() => {
          doRate('again');
          if (wrapper.isConnected) resetCardAfterRate();
        }, 200);
      } else {
        // Spring back to center
        resetCardPosition();
      }
    };

    // A cancelled pointer (browser took the gesture) never commits a rating
    const onSwipePointerCancel = (e: PointerEvent) => {
      if (!isPointerDown || e.pointerId !== activePointerId) return;
      isPointerDown = false;
      activePointerId = null;
      if (isSwiping) {
        isSwiping = false;
        dragEndedAt = Date.now();
        resetCardPosition();
      }
    };

    // A drag that ends on the card must not also register as a tap (which flips it)
    const suppressClickAfterDrag = (e: MouseEvent) => {
      if (Date.now() - dragEndedAt < 400) {
        e.stopPropagation();
        e.preventDefault();
      }
    };

    const onCardKeyDown = (e: KeyboardEvent) => {
      if (e.target !== container) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        doFlip();
      }
    };

    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);
    container.addEventListener('pointerdown', onSwipePointerDown);
    container.addEventListener('pointermove', onSwipePointerMove);
    container.addEventListener('pointerup', onSwipePointerUp);
    container.addEventListener('pointercancel', onSwipePointerCancel);
    container.addEventListener('click', suppressClickAfterDrag, true);
    container.addEventListener('keydown', onCardKeyDown);

    SlashMotion.dealCard(wrapper);
    return {
      element: wrapper,
      flip: doFlip,
      rate: doRate,
      isFlipped: () => isFlipped,
      focus: () => {
        container.focus({ preventScroll: true });
      },
      destroy: () => {
        if (tiltRaf) cancelAnimationFrame(tiltRaf);
        container.removeEventListener('pointermove', onPointerMove);
        container.removeEventListener('pointerleave', onPointerLeave);
        container.removeEventListener('pointerdown', onSwipePointerDown);
        container.removeEventListener('pointermove', onSwipePointerMove);
        container.removeEventListener('pointerup', onSwipePointerUp);
        container.removeEventListener('pointercancel', onSwipePointerCancel);
        container.removeEventListener('click', suppressClickAfterDrag, true);
        container.removeEventListener('keydown', onCardKeyDown);
        wrapper.remove();
      }
    };
  }
}
