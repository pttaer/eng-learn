/**
 * STARK // English Singularity HUD - Living Sea Urchin Kinetics
 * Upgraded with Second-Order Spring-Damper Physics, Gaussian Angular Parting,
 * Multi-Touch Gestural State Machine, and Gateway Wavefront Ripples.
 * 100% Binary Monochrome & Frame-Rate Independent.
 */

import { animate, spring, utils } from 'animejs';
import { AudioSynthesizer } from './audio-synthesizer';

const OPEN_TRIGGER_RADIUS = 120;
const KEEP_ALIVE_ENVELOPE = 220;
const CLOSE_GRACE_FRAMES = 16; // ~260ms grace period
const GATEWAY_HOVER_MARGIN = 16;
const PARTING_SPRING_STIFFNESS = 190;
const PARTING_INTERACT_THRESHOLD = 0.35;
const PARTING_DRAW_THRESHOLD = 0.25;
const RIPPLE_MAX_RADIUS = 64;
const RIPPLE_DURATION_MS = 400;
const BASE_GATEWAY_RADIUS = 28;
const MAX_FRAME_DT_SECONDS = 0.033;

export type PillarId = 'singularity' | 'read' | 'write' | 'listen' | 'speak' | 'vocab' | 'colloc' | 'grammar';

export interface PillarGateway {
  id: PillarId;
  label: string;
  code: string;
  angle: number; // in radians
  distance: number;
  x: number;
  y: number;
  radius: number;
  hitRadius: number;
  hovered: boolean;
}

export type TouchState = 'COLLAPSED' | 'AIMING' | 'COMMITTED' | 'RESET';

interface WavefrontRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  durationMs: number;
  elapsedMs: number;
}

export class SeaUrchin {
  private spineCount: number = 96;
  private baseRadius: number = 46; // Base resting radius
  private spineLengths: number[] = [];
  private spineAngles: number[] = [];

  // Anime.js spring state for parting progress
  private partingState = { value: 0 };
  private partingTarget: number = 0;
  public partingProgress: number = 0; // 0 (closed) to 1 (fully parted)

  private pulsePhase: number = 0;
  private gateways: PillarGateway[] = [];
  private hoveredPillar: PillarId | null = null;
  private closeGraceCounter: number = 0; // Hysteresis grace counter in frames
  private ripples: WavefrontRipple[] = [];

  // Multi-Touch Gestural State Machine
  private touchState: TouchState = 'COLLAPSED';
  private isTouchActive: boolean = false;
  private touchX: number = 0;
  private touchY: number = 0;

  private reducedMotion: boolean = false;
  public onPillarClick?: (pillar: PillarId) => void;

  private boundTouchStart: ((e: TouchEvent) => void) | null = null;
  private boundTouchMove: ((e: TouchEvent) => void) | null = null;
  private boundTouchEnd: (() => void) | null = null;
  private boundTouchCancel: (() => void) | null = null;

  constructor() {
    this.checkReducedMotion();

    this.initSpines();
    this.initGateways();
    this.initTouchHandling();
  }

  private checkReducedMotion(): void {
    // In-app setting (Settings → Motion), not the OS flag
    this.reducedMotion = typeof document !== 'undefined' && document.documentElement.dataset.motion === 'reduce';
  }

  private initSpines(): void {
    for (let i = 0; i < this.spineCount; i++) {
      const angle = (i / this.spineCount) * Math.PI * 2;
      this.spineAngles.push(angle);

      // Crystalline biological variation
      const variance = Math.sin(angle * 4) * 18 + Math.cos(angle * 7) * 14;
      this.spineLengths.push(95 + variance);
    }
  }

  private initGateways(): void {
    // 7 Radial Pillars spaced at exact 2*PI/7 (~51.43 deg)
    const step = (Math.PI * 2) / 7;
    const baseAngle = -Math.PI / 2; // Pillar 01 (READ) anchored at 12 o'clock (-90 deg)
    const dist = 115; // Scaled outward distance from core
    const visualRadius = 28; // Scaled node radius
    const hitRadius = 38; // Generous hit radius eliminating inter-node gaps

    const specs: Array<{ id: PillarId; label: string; code: string }> = [
      { id: 'read', label: 'READ', code: '01' },
      { id: 'write', label: 'WRITE', code: '02' },
      { id: 'listen', label: 'LISTEN', code: '03' },
      { id: 'speak', label: 'SPEAK', code: '04' },
      { id: 'vocab', label: 'VOCAB', code: '05' },
      { id: 'colloc', label: 'COLLOC', code: '06' },
      { id: 'grammar', label: 'GRAMMAR', code: '07' }
    ];

    this.gateways = specs.map((spec, i) => {
      const angle = baseAngle + (i * step);
      return {
        id: spec.id,
        label: spec.label,
        code: spec.code,
        angle,
        distance: dist,
        x: 0,
        y: 0,
        radius: visualRadius,
        hitRadius,
        hovered: false
      };
    });
  }

  private initTouchHandling(): void {
    if (typeof window === 'undefined') return;

    this.boundTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const touch = e.touches[0];
      this.isTouchActive = true;
      this.touchX = touch.clientX;
      this.touchY = touch.clientY;
      this.touchState = 'AIMING';
    };

    this.boundTouchMove = (e: TouchEvent) => {
      if (!this.isTouchActive || e.touches.length !== 1) return;
      const touch = e.touches[0];
      this.touchX = touch.clientX;
      this.touchY = touch.clientY;
    };

    this.boundTouchEnd = () => {
      if (!this.isTouchActive) return;
      this.isTouchActive = false;
      if (this.hoveredPillar) {
        this.touchState = 'COMMITTED';
        AudioSynthesizer.play('void-open');
        this.onPillarClick?.(this.hoveredPillar);
      } else {
        this.touchState = 'RESET';
      }
    };

    this.boundTouchCancel = () => {
      this.isTouchActive = false;
      this.touchState = 'COLLAPSED';
    };

    window.addEventListener('touchstart', this.boundTouchStart, { passive: true });
    window.addEventListener('touchmove', this.boundTouchMove, { passive: true });
    window.addEventListener('touchend', this.boundTouchEnd, { passive: true });
    window.addEventListener('touchcancel', this.boundTouchCancel, { passive: true });
  }

  public destroy(): void {
    if (typeof window === 'undefined') return;
    if (this.boundTouchStart) window.removeEventListener('touchstart', this.boundTouchStart);
    if (this.boundTouchMove) window.removeEventListener('touchmove', this.boundTouchMove);
    if (this.boundTouchEnd) window.removeEventListener('touchend', this.boundTouchEnd);
    if (this.boundTouchCancel) window.removeEventListener('touchcancel', this.boundTouchCancel);
    this.boundTouchStart = null;
    this.boundTouchMove = null;
    this.boundTouchEnd = null;
    this.boundTouchCancel = null;
    utils.remove(this.partingState);
  }

  private setPartingTarget(target: number): void {
    if (this.reducedMotion) {
      utils.remove(this.partingState);
      this.partingTarget = target;
      this.partingState.value = target;
      return;
    }
    if (this.partingTarget === target) return;
    this.partingTarget = target;
    utils.remove(this.partingState);
    animate(this.partingState, {
      value: target,
      ease: spring({ stiffness: PARTING_SPRING_STIFFNESS, damping: 2 * Math.sqrt(PARTING_SPRING_STIFFNESS) }),
    });
  }

  public update(
    cx: number,
    cy: number,
    mouseX: number,
    mouseY: number,
    dtSeconds: number = 0.016
  ): void {
    const dt = Number.isFinite(dtSeconds) && dtSeconds > 0 ? Math.min(dtSeconds, MAX_FRAME_DT_SECONDS) : 0.016;

    // If touch active, override pointer coordinates with touch location
    const px = this.isTouchActive ? this.touchX : mouseX;
    const py = this.isTouchActive ? this.touchY : mouseY;

    if (!this.reducedMotion) {
      this.pulsePhase += 0.035 * (dt / 0.016);
    }

    const dx = px - cx;
    const dy = py - cy;
    const distToCenter = Math.hypot(dx, dy);

    // Check if pointer is near any gateway node
    let isNearAnyGateway = false;
    if (this.partingProgress > 0.2) {
      for (const gw of this.gateways) {
        if (Math.hypot(px - gw.x, py - gw.y) <= gw.hitRadius + GATEWAY_HOVER_MARGIN) {
          isNearAnyGateway = true;
          break;
        }
      }
    }

    const isInsideKeepAlive = this.partingProgress > 0.15 && distToCenter < KEEP_ALIVE_ENVELOPE;
    const isInsideTrigger = distToCenter < OPEN_TRIGGER_RADIUS;
    const isTouchAiming = this.isTouchActive && this.touchState === 'AIMING';
    const shouldStayOpen = isInsideKeepAlive || isInsideTrigger || isNearAnyGateway || isTouchAiming;

    if (shouldStayOpen) {
      this.closeGraceCounter = CLOSE_GRACE_FRAMES;
      this.setPartingTarget(1.0);
    } else if (this.closeGraceCounter > 0) {
      this.closeGraceCounter--;
      this.setPartingTarget(1.0);
    } else {
      this.setPartingTarget(0.0);
    }

    this.partingProgress = Math.max(0, Math.min(1.0, this.partingState.value));

    // Place gateways directly along the animated parting radius
    for (const gw of this.gateways) {
      gw.x = cx + Math.cos(gw.angle) * (gw.distance * this.partingProgress);
      gw.y = cy + Math.sin(gw.angle) * (gw.distance * this.partingProgress);
    }

    // Evaluate individual pillar hover states & spawn ripples
    this.hoveredPillar = null;
    for (const gw of this.gateways) {
      if (this.partingProgress <= PARTING_INTERACT_THRESHOLD) {
        gw.hovered = false;
        continue;
      }

      const wasHovered = gw.hovered;
      gw.hovered = Math.hypot(px - gw.x, py - gw.y) <= gw.hitRadius;
      if (!gw.hovered) continue;

      this.hoveredPillar = gw.id;
      if (!wasHovered) {
        AudioSynthesizer.play('click');
        this.ripples.push({
          x: gw.x,
          y: gw.y,
          radius: gw.radius,
          maxRadius: RIPPLE_MAX_RADIUS,
          durationMs: RIPPLE_DURATION_MS,
          elapsedMs: 0
        });
      }
    }

    // Update active ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.elapsedMs += dt * 1000;
      const ratio = r.durationMs > 0 ? r.elapsedMs / r.durationMs : 1;
      r.radius = gwRadiusEased(ratio, r.maxRadius);
      if (r.elapsedMs >= r.durationMs) {
        this.ripples.splice(i, 1);
      }
    }
  }

  public draw(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    mouseX: number,
    mouseY: number
  ): void {
    const px = this.isTouchActive ? this.touchX : mouseX;
    const py = this.isTouchActive ? this.touchY : mouseY;

    const dx = px - cx;
    const dy = py - cy;
    const distToCenter = Math.hypot(dx, dy);
    const mouseAngle = Math.atan2(dy, dx);

    const isDark = typeof document !== 'undefined' ? document.documentElement.getAttribute('data-theme') !== 'light' : true;

    ctx.save();

    // 1. Draw Wavefront Ripples
    for (const r of this.ripples) {
      const progress = r.elapsedMs / r.durationMs;
      const alpha = Math.max(0, 0.75 * (1 - progress));
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.strokeStyle = isDark ? `rgba(165, 180, 252, ${alpha.toFixed(3)})` : `rgba(0, 0, 0, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // 2. Draw Magnetic Radial Needle Spines with Gaussian Parting Cleft
    ctx.lineWidth = 1;
    ctx.strokeStyle = isDark ? '#e2e8f0' : '#000000';

    const omegaMax = 0.42; // Max parting deflection in radians (~24 deg)
    const sigmaTheta = 0.55; // Spread of Gaussian envelope (~31.5 deg)

    for (let i = 0; i < this.spineCount; i++) {
      const baseAngle = this.spineAngles[i];
      let angle = baseAngle;
      let len = this.spineLengths[i];

      // Angular difference to cursor [-PI, PI]
      let angleDiff = angle - mouseAngle;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

      // Magnetic attraction calculations
      const influenceRadius = 420;
      if (distToCenter < influenceRadius) {
        const proximity = 1 - (distToCenter / influenceRadius);
        const angularWeight = Math.exp(-(angleDiff * angleDiff) / 0.85);

        // Gaussian parting deflection envelope
        const gaussianDeflection =
          Math.sign(angleDiff) * omegaMax * Math.exp(-(angleDiff * angleDiff) / (2 * sigmaTheta * sigmaTheta));

        const deflection = -angleDiff * proximity * angularWeight * 0.42 + (gaussianDeflection * this.partingProgress * 0.5);

        angle += deflection;
        // Stretch spine towards cursor
        len += proximity * angularWeight * 38;
      }

      // Dynamic parting effect when hovering center
      if (this.partingProgress > 0.01) {
        const partedOffset = this.reducedMotion ? 0 : Math.sin(this.pulsePhase + i * 0.2) * 5;
        len += this.partingProgress * (24 + partedOffset);
      }

      // Root point on singularity core perimeter (sub-pixel crispness)
      const currentRadius = this.baseRadius + (this.partingProgress * 36);
      const rootX = cx + Math.cos(angle) * currentRadius;
      const rootY = cy + Math.sin(angle) * currentRadius;

      // Tip point
      const tipX = cx + Math.cos(angle) * (currentRadius + len);
      const tipY = cy + Math.sin(angle) * (currentRadius + len);

      // Spine tapered line
      ctx.beginPath();
      ctx.moveTo(Math.round(rootX) + 0.5, Math.round(rootY) + 0.5);
      ctx.lineTo(Math.round(tipX) + 0.5, Math.round(tipY) + 0.5);
      ctx.stroke();

      // Subtle needle tip micro-bead
      ctx.fillStyle = isDark ? '#a5b4fc' : '#000000';
      ctx.fillRect(Math.round(tipX) - 0.5, Math.round(tipY) - 0.5, 1.5, 1.5);
    }

    // 3. Draw Singularity Core
    const pulseOffset = this.reducedMotion ? 0 : Math.sin(this.pulsePhase) * 1.5;
    const coreR = this.baseRadius + pulseOffset;

    // Hairline outer event horizon
    ctx.beginPath();
    ctx.arc(cx, cy, coreR + 10 + (this.partingProgress * 18), 0, Math.PI * 2);
    ctx.strokeStyle = isDark ? 'rgba(165, 180, 252, 0.45)' : 'rgba(0, 0, 0, 0.25)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Solid core body
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? '#080a0f' : '#000000';
    ctx.fill();
    if (isDark) {
      ctx.strokeStyle = 'rgba(165, 180, 252, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // 4. Central Telemetry / Core Void Center
    if (this.partingProgress > 0.1) {
      ctx.beginPath();
      ctx.arc(cx, cy, 18 * this.partingProgress, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? '#111622' : '#ffffff';
      ctx.fill();
      ctx.strokeStyle = isDark ? '#38bdf8' : '#000000';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Core glyph
      ctx.fillStyle = isDark ? '#38bdf8' : '#000000';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ENG', cx, cy);
    }

    // 5. Render 7 Pillar Gateways
    if (this.partingProgress > PARTING_DRAW_THRESHOLD) {
      const alpha = Math.min(1, (this.partingProgress - PARTING_DRAW_THRESHOLD) / (1 - PARTING_DRAW_THRESHOLD));
      ctx.globalAlpha = alpha;

      for (const gw of this.gateways) {
        this.drawGatewayNode(ctx, gw, cx, cy, isDark);
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  private drawGatewayNode(
    ctx: CanvasRenderingContext2D,
    gw: PillarGateway,
    _cx: number,
    _cy: number,
    isDark: boolean = true
  ): void {
    ctx.save();

    // Connecting filament to center
    ctx.beginPath();
    ctx.moveTo(_cx, _cy);
    ctx.lineTo(gw.x, gw.y);
    ctx.strokeStyle = isDark ? 'rgba(165, 180, 252, 0.35)' : 'rgba(0, 0, 0, 0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Node body
    ctx.beginPath();
    ctx.arc(gw.x, gw.y, gw.radius, 0, Math.PI * 2);

    if (gw.hovered) {
      // Inverted highlight
      ctx.fillStyle = isDark ? '#38bdf8' : '#000000';
      ctx.fill();
      ctx.strokeStyle = isDark ? '#ffffff' : '#000000';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Outer focus ring
      ctx.beginPath();
      ctx.arc(gw.x, gw.y, gw.radius + 6, 0, Math.PI * 2);
      ctx.strokeStyle = isDark ? '#38bdf8' : '#000000';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Text inverted to white
      ctx.fillStyle = isDark ? '#080a0f' : '#ffffff';
    } else {
      ctx.fillStyle = isDark ? '#111622' : '#ffffff';
      ctx.fill();
      ctx.strokeStyle = isDark ? 'rgba(165, 180, 252, 0.6)' : '#000000';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Text is primary ink
      ctx.fillStyle = isDark ? '#f8fafc' : '#000000';
    }

    // Text: Pillar Label
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(gw.label, gw.x, gw.y - 3);

    // Subtext: Code
    ctx.font = '9px "JetBrains Mono", monospace';
    if (!gw.hovered && isDark) {
      ctx.fillStyle = '#94a3b8';
    }
    ctx.fillText(gw.code, gw.x, gw.y + 9);

    ctx.restore();
  }

  public handleClick(x: number, y: number): boolean {
    if (this.partingProgress < PARTING_DRAW_THRESHOLD) return false;

    for (const gw of this.gateways) {
      const dist = Math.hypot(x - gw.x, y - gw.y);
      if (dist <= gw.hitRadius) {
        AudioSynthesizer.play('void-open');
        if (this.onPillarClick) {
          this.onPillarClick(gw.id);
        }
        return true;
      }
    }
    return false;
  }

  public getHoveredPillar(): PillarId | null {
    return this.hoveredPillar;
  }
}

function gwRadiusEased(progress: number, maxRadius: number): number {
  const p = Math.max(0, Math.min(1, progress));
  // Ease-out cubic
  const ease = 1 - Math.pow(1 - p, 3);
  return BASE_GATEWAY_RADIUS + ease * (maxRadius - BASE_GATEWAY_RADIUS);
}
