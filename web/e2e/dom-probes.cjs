'use strict';

const { BANNED_PATTERNS } = require('./routes-manifest.cjs');

function parseRgbString(str) {
  if (!str) return null;
  const m = String(str).match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (!m) return null;
  return {
    r: Number(m[1]),
    g: Number(m[2]),
    b: Number(m[3]),
    a: m[4] === undefined ? 1 : Number(m[4]),
  };
}

function relativeLuminance(rgb) {
  if (!rgb) return 0;
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

function computeContrastRatio(fgRgb, bgRgb) {
  const l1 = relativeLuminance(fgRgb);
  const l2 = relativeLuminance(bgRgb);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

async function runCoreDomScan(page, opts = {}) {
  const vp = opts.viewport || { width: 375, height: 812, isMobile: true, hasTouch: true };
  const expectedTheme = opts.theme || 'dark';
  const expectedLocale = opts.locale || 'en';
  const reducedMotion = Boolean(opts.reducedMotion);
  const isTouch = Boolean(vp.hasTouch || vp.width <= 768);
  const isMobile = vp.width <= 768;

  const raw = await page.evaluate((cfg) => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const docEl = document.documentElement;
    const scrollWidth = docEl.scrollWidth;

    const getClassStr = (el) => (typeof el.className === 'string' ? el.className : (el.getAttribute && el.getAttribute('class')) || '');

    const isVis = (el) => {
      if (!el || !el.getBoundingClientRect) return false;
      if (el.closest('#lexicon-drawer:not(.open), [aria-hidden="true"]')) return false;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      if (r.width <= 0.5 || r.height <= 0.5) return false;
      const drawer = el.closest('.lexicon-drawer');
      if (drawer && !drawer.classList.contains('open')) return false;
      return true;
    };

    const hasScrollAncestor = (el) => {
      let cur = el.parentElement;
      while (cur && cur !== document.body) {
        const ox = getComputedStyle(cur).overflowX;
        if (ox === 'auto' || ox === 'scroll' || ox === 'hidden') return true;
        cur = cur.parentElement;
      }
      return false;
    };

    // 1. Horizontal overflow & bleed
    const bleeds = [];
    for (const el of document.querySelectorAll('header, nav, main, section, article, button, input, select, textarea, h1, h2, h3, table, [class*="card"]')) {
      if (!isVis(el) || hasScrollAncestor(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.right > vw + 2 || r.left < -2) {
        bleeds.push(`${el.tagName.toLowerCase()}.${(el.className || '').toString().trim().split(/\s+/).slice(0, 2).join('.')} [${Math.round(r.left)}..${Math.round(r.right)} > ${vw}]`);
        if (bleeds.length >= 6) break;
      }
    }

    // 2. Touch targets >= 44x44px on mobile/touch
    const crushedTargets = [];
    if (cfg.isTouch) {
      const seen = new Set();
      const sel = 'button, a, [role="button"], [role="tab"], input:not([type="hidden"]), select, textarea, .deck-branch-card .btn-enter-dossier, .ie-lang-pill, .ie-subnav-link, .ie-path-step-btn, .bnav-btn, .ie-bnav-btn';
      for (const el of document.querySelectorAll(sel)) {
        if (!isVis(el)) continue;
        // Skip inline prose anchor links and inline highlighted target words inside paragraphs/lists/tables
        if ((el.tagName === 'A' || el.tagName === 'MARK' || el.tagName === 'SPAN') && el.closest('p, li, td, .ie-para, .article-content, .reading-prose, .reading-text') && getComputedStyle(el).display === 'inline') continue;
        let boxEl = el;
        if (el.tagName === 'INPUT' && (el.type === 'checkbox' || el.type === 'radio') && el.closest('label')) {
          boxEl = el.closest('label');
        }
        if (seen.has(boxEl)) continue;
        seen.add(boxEl);
        const r = boxEl.getBoundingClientRect();
        if (r.width < 43.9 || r.height < 43.9) {
          const clsFirst = getClassStr(boxEl).trim().split(/\s+/).slice(0, 2).join('.');
          const idTag = boxEl.id ? `#${boxEl.id}` : `.${clsFirst}`;
          crushedTargets.push(`${boxEl.tagName.toLowerCase()}${idTag} (${Math.round(r.width)}x${Math.round(r.height)})`);
          if (crushedTargets.length >= 8) break;
        }
      }
    }

    // 3. Mobile input font-size >= 16px
    const smallInputs = [];
    if (cfg.isMobile) {
      for (const el of document.querySelectorAll('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, select')) {
        if (!isVis(el)) continue;
        const fs = parseFloat(getComputedStyle(el).fontSize);
        if (fs < 15.9) {
          smallInputs.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''} (${fs}px)`);
        }
      }
    }

    // 4. Font floor >= 11px
    const smallFonts = [];
    for (const el of document.querySelectorAll('button, a, span, p, div, label, small, li, td, th, h1, h2, h3, h4, input, select, textarea')) {
      if (!isVis(el) || el.closest('svg')) continue;
      let hasDirectText = false;
      for (const n of el.childNodes) {
        if (n.nodeType === 3 && n.textContent.trim().length > 0) { hasDirectText = true; break; }
      }
      if (!hasDirectText && el.tagName !== 'INPUT' && el.tagName !== 'SELECT' && el.tagName !== 'TEXTAREA') continue;
      const cs = getComputedStyle(el);
      const fs = parseFloat(cs.fontSize);
      if (fs > 0 && fs < 10.9) {
        smallFonts.push(`${el.tagName.toLowerCase()}.${(el.className || '').toString().trim().split(/\s+/)[0] || ''} (${fs}px: "${(el.textContent || '').trim().slice(0, 18)}")`);
        if (smallFonts.length >= 6) break;
      }
    }

    // 5. Button radius (--radius-btn: 10px) & icon flex centering
    const badRadiusBtns = [];
    // Each skin sets its own button radius
    const btnRadius = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--radius-btn')) || 10;
    const badIconBtns = [];
    for (const btn of document.querySelectorAll('button, [role="button"]')) {
      if (!isVis(btn)) continue;
      if (btn.closest('.hud-bottom-nav, .ie-bottom-nav, .hud-tabs, .tenses-family-tabs, .dossier-tabs')) continue;
      if (btn.classList.contains('bnav-btn') || btn.classList.contains('ie-bnav-btn') || btn.classList.contains('ie-tab') || btn.classList.contains('mode-tab') || btn.classList.contains('filter-tab') || btn.classList.contains('view-toggle-btn')) continue;
      const clsStr = getClassStr(btn);
      const cs = getComputedStyle(btn);
      // Skip Card-as-Button surfaces (cards use 12-16px squircle radius) and inline prose highlights
      if (btn.tagName !== 'BUTTON' && (/[-\s](card|tile)\b/i.test(clsStr) || btn.tagName === 'ARTICLE' || (btn.tagName === 'MARK' && cs.display === 'inline'))) continue;
      if (btn.tagName === 'G' || btn.namespaceURI === 'http://www.w3.org/2000/svg') continue;
      const r = btn.getBoundingClientRect();
      const tl = parseFloat(cs.borderTopLeftRadius) || 0;
      const isCircle = Math.abs(r.width - r.height) <= 2 && tl >= r.width * 0.45;
      const isFolderTab = tl >= 7.5 && tl <= 8.5 && parseFloat(cs.borderBottomLeftRadius) === 0;
      if (!isCircle && !isFolderTab && (tl < 9.5 || tl > 11.5) && Math.abs(tl - btnRadius) > 0.5) {
        badRadiusBtns.push(`${btn.tagName.toLowerCase()}.${clsStr.trim().split(/\s+/)[0] || ''} (r=${tl}px)`);
        if (badRadiusBtns.length >= 6) break;
      }
      const hasSvg = Boolean(btn.querySelector('svg'));
      const txt = (btn.textContent || '').trim();
      if (hasSvg && txt.length >= 2) {
        const disp = cs.display;
        const gap = parseFloat(cs.columnGap) || parseFloat(cs.gap) || 0;
        if ((disp !== 'flex' && disp !== 'inline-flex') || cs.alignItems !== 'center' || gap < 3.5) {
          badIconBtns.push(`.${clsStr.trim().split(/\s+/)[0] || 'btn'} (disp=${disp}, gap=${gap})`);
        }
      }
    }

    // 6. Concentric double borders
    const doubleBorders = [];
    const hasVisibleBorder = (el) => {
      const cs = getComputedStyle(el);
      const sides = [
        [cs.borderTopWidth, cs.borderTopColor, cs.borderTopStyle],
        [cs.borderRightWidth, cs.borderRightColor, cs.borderRightStyle],
        [cs.borderBottomWidth, cs.borderBottomColor, cs.borderBottomStyle],
        [cs.borderLeftWidth, cs.borderLeftColor, cs.borderLeftStyle],
      ];
      return sides.some(([w, c, s]) => {
        if (!s || s === 'none') return false;
        if ((parseFloat(w) || 0) < 0.8) return false;
        if (!c || c === 'transparent' || /rgba?\([^)]+,\s*0(?:\.0+)?\)/.test(c)) return false;
        return true;
      });
    };
    const innerSel = '[class*="-card"], [class*="-pill"], [class*="-badge"], [class*="-section"], [class*="-box"], .ie-suite-subpill, .deck-branch-icon-badge, .rule-choice-card, .notif-diagnostics-section, .vault-hero-l1-card';
    for (const inner of document.querySelectorAll(innerSel)) {
      if (inner.tagName === 'BUTTON' || inner.tagName === 'INPUT' || inner.tagName === 'SELECT') continue;
      if (!isVis(inner) || !hasVisibleBorder(inner)) continue;
      let parent = inner.parentElement;
      while (parent && parent !== document.body && parent !== docEl) {
        const cls = getClassStr(parent);
        if (/(card|modal|sheet|section|panel|shell|banner|vault|container)/i.test(cls) && hasVisibleBorder(parent)) {
          doubleBorders.push(`.${getClassStr(inner).trim().split(/\s+/)[0]} inside .${cls.trim().split(/\s+/)[0]}`);
          break;
        }
        parent = parent.parentElement;
      }
      if (doubleBorders.length >= 6) break;
    }

    // 7. Z-index scale check
    const badZ = [];
    for (const sel of ['.hud-bottom-nav', '.ie-bottom-nav', '.hud-header', '.ie-header', '#tourOverlay', '#tourCard']) {
      const el = document.querySelector(sel);
      if (!el || !isVis(el)) continue;
      const z = parseInt(getComputedStyle(el).zIndex, 10);
      if (!Number.isNaN(z)) {
        if ((sel.includes('bottom-nav') || sel.includes('header')) && z > 400) {
          badZ.push(`${sel} z=${z} (>400)`);
        }
        if (sel.includes('tour') && z > 2000) {
          badZ.push(`${sel} z=${z} (>2000)`);
        }
      }
    }

    // 8. contain: size & wide tables
    const containSizeHits = [];
    for (const el of document.querySelectorAll('*')) {
      if (!isVis(el)) continue;
      const c = getComputedStyle(el).contain || '';
      if (c.includes('size')) {
        containSizeHits.push(`${el.tagName.toLowerCase()}.${(el.className || '').toString().trim().split(/\s+/)[0] || ''}`);
        if (containSizeHits.length >= 4) break;
      }
    }
    const crushedTables = [];
    for (const tbl of document.querySelectorAll('table')) {
      if (!isVis(tbl)) continue;
      const r = tbl.getBoundingClientRect();
      const parent = tbl.parentElement;
      const pox = parent ? getComputedStyle(parent).overflowX : '';
      if (cfg.isMobile && r.width <= vw && (pox !== 'auto' && pox !== 'scroll') && tbl.querySelectorAll('th, td').length >= 4) {
        if (r.width < 480 && tbl.querySelectorAll('tr:first-child th, tr:first-child td').length >= 4) {
          crushedTables.push(`table (${Math.round(r.width)}px without horizontal scroll wrapper)`);
        }
      }
    }

    // 9. Reduced motion & text scans
    const motionViolations = [];
    if (cfg.reducedMotion) {
      for (const el of document.querySelectorAll('button, [class*="card"], [class*="modal"], [class*="toast"], .floating-note-window')) {
        if (!isVis(el)) continue;
        const cs = getComputedStyle(el);
        const td = parseFloat(cs.transitionDuration) || 0;
        const ad = parseFloat(cs.animationDuration) || 0;
        if (td > 0.08 || (cs.animationName !== 'none' && ad > 0.08)) {
          motionViolations.push(`.${(el.className || '').toString().trim().split(/\s+/)[0]} (td=${td}s, ad=${ad}s)`);
          if (motionViolations.length >= 5) break;
        }
      }
    }

    // 10. Theme, colorScheme & contrast sample
    const actualTheme = docEl.dataset.theme || 'unset';
    const bodyBg = getComputedStyle(document.body).backgroundColor;
    const appEl = document.getElementById('app') || document.body;
    const appBg = getComputedStyle(appEl).backgroundColor;
    const rootColorScheme = getComputedStyle(docEl).colorScheme;
    const darkInputsInLight = [];
    if (cfg.expectedTheme === 'light') {
      for (const inp of document.querySelectorAll('input, select, textarea')) {
        if (!isVis(inp)) continue;
        if (getComputedStyle(inp).colorScheme === 'dark') {
          darkInputsInLight.push(inp.id || inp.tagName.toLowerCase());
        }
      }
    }

    const contrastSamples = [];
    for (const el of document.querySelectorAll('h1, h2, h3, p, button, .ie-title, .ie-lead, .hud-brand-title')) {
      if (!isVis(el) || !(el.textContent || '').trim()) continue;
      const cs = getComputedStyle(el);
      let bg = cs.backgroundColor;
      let cur = el;
      while (cur && (!bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent')) {
        cur = cur.parentElement;
        if (cur) bg = getComputedStyle(cur).backgroundColor;
      }
      contrastSamples.push({
        tag: `${el.tagName.toLowerCase()}.${(el.className || '').toString().trim().split(/\s+/)[0] || ''}`,
        fg: cs.color,
        bg: bg || bodyBg,
        fs: parseFloat(cs.fontSize) || 14,
        fw: parseInt(cs.fontWeight, 10) || 400,
      });
      if (contrastSamples.length >= 16) break;
    }

    // 11. Landmarks & interactive count
    const bodyText = (document.body.innerText || '').trim();
    const interactiveCount = Array.from(document.querySelectorAll('button, a, input, select, textarea, [role="button"]')).filter(isVis).length;
    const headingCount = Array.from(document.querySelectorAll('h1, h2, h3, [role="heading"], .ie-title, .dossier-header-title, .hud-brand-title, .vocab-apple-header, .copywork-header-row, .doc-title, .workbench-title-group')).filter(isVis).length;
    const navEl = document.querySelector('.hud-bottom-nav, .ie-bottom-nav');
    const navVisible = isVis(navEl);
    const compassEl = document.querySelector('.corner-compass, #compass-mount > *');
    const compassVisible = isVis(compassEl);

    return {
      vw,
      vh,
      scrollWidth,
      bleeds,
      crushedTargets,
      smallInputs,
      smallFonts,
      badRadiusBtns,
      badIconBtns,
      doubleBorders,
      badZ,
      containSizeHits,
      crushedTables,
      motionViolations,
      actualTheme,
      bodyBg,
      appBg,
      rootColorScheme,
      darkInputsInLight,
      contrastSamples,
      bodyText,
      interactiveCount,
      headingCount,
      navVisible,
      compassVisible,
      nativeDialogs: (window.__e2eNativeDialogs || []).slice(),
    };
  }, { isTouch, isMobile, expectedTheme, expectedLocale, reducedMotion });

  // Contrast computation in Node
  const lowContrast = [];
  for (const s of raw.contrastSamples) {
    const fg = parseRgbString(s.fg);
    const bg = parseRgbString(s.bg);
    if (!fg || !bg || fg.a < 0.1 || bg.a < 0.1) continue;
    const ratio = computeContrastRatio(fg, bg);
    const isLarge = s.fs >= 24 || (s.fs >= 18.66 && s.fw >= 700);
    const minRatio = isLarge ? 3.0 : 4.5;
    if (ratio < minRatio) {
      lowContrast.push(`${s.tag} (${ratio.toFixed(2)}:1 < ${minRatio}:1)`);
    }
  }
  raw.lowContrast = lowContrast;
  const appRgb = parseRgbString(raw.appBg);
  const bodyRgb = parseRgbString(raw.bodyBg);
  const effectiveBg = (appRgb && appRgb.a > 0.1) ? appRgb : bodyRgb;
  raw.bgLuminance = relativeLuminance(effectiveBg);
  return raw;
}

async function checkDockClearance(page) {
  return page.evaluate(() => {
    const nav = document.querySelector('.hud-bottom-nav, .ie-bottom-nav');
    if (!nav) return { applicable: false, ok: true, detail: 'No bottom nav present' };
    const navCs = getComputedStyle(nav);
    if (navCs.display === 'none' || navCs.visibility === 'hidden') {
      return { applicable: false, ok: true, detail: 'Bottom nav hidden at viewport' };
    }
    const navRect = nav.getBoundingClientRect();
    const mount = document.getElementById('workspace-mount');
    const scroller = (mount && mount.scrollHeight > mount.clientHeight + 2)
      ? mount
      : (document.scrollingElement || document.documentElement);

    const overflowBlocked = scroller.scrollHeight > scroller.clientHeight + 4 && getComputedStyle(scroller).overflowY === 'hidden';
    scroller.scrollTop = scroller.scrollHeight;

    let maxBottom = 0;
    let lowestDesc = '';
    const scope = mount && mount.children.length > 0 ? mount : document.body;
    for (const el of scope.querySelectorAll('button, a, input, [class*="card"], section, footer, .ie-card, .deck-branch-card')) {
      if (el.closest('.hud-bottom-nav, .ie-bottom-nav, .floating-note-bubble, .apple-toast')) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.position === 'fixed') continue;
      const r = el.getBoundingClientRect();
      if (r.height > 0 && r.bottom > maxBottom) {
        maxBottom = r.bottom;
        lowestDesc = `${el.tagName.toLowerCase()}.${(el.className || '').toString().trim().split(/\s+/)[0] || ''}`;
      }
    }
    const clearance = navRect.top - maxBottom;
    const ok = !overflowBlocked && (maxBottom === 0 || clearance >= 15.5);
    return {
      applicable: true,
      ok,
      overflowBlocked,
      clearance: Math.round(clearance),
      detail: overflowBlocked
        ? 'Vertical scroll clipped by overflow-y: hidden'
        : `Lowest element ${lowestDesc} bottom=${Math.round(maxBottom)} vs navTop=${Math.round(navRect.top)} (clearance=${Math.round(clearance)}px)`,
    };
  });
}

async function inspectModalLayer(page, opts = {}) {
  const expectedLocale = opts.locale || 'en';
  const isTouch = opts.isTouch !== false;
  const isFloatingWidget = Boolean(opts.isFloatingWidget);
  const modalSelector = opts.modalSelector || '[role="dialog"][aria-modal="true"], #tourOverlay.open, .completion-modal-overlay';
  const res = await page.evaluate((sel) => {
    const modal = document.querySelector(sel);
    if (!modal) return { found: false };
    const cs = getComputedStyle(modal);
    const siblingBackdrop = modal.id === 'lexicon-drawer' ? document.querySelector('.lexicon-drawer-backdrop.open, .lexicon-drawer-backdrop') : null;
    const backdropEl = siblingBackdrop || (modal.matches('.completion-modal-overlay, .tour-overlay, .lexicon-drawer-backdrop, .mistake-vault-modal-overlay, .commute-player-overlay, .ui-sheet-backdrop')
      ? modal
      : (modal.closest('.completion-modal-overlay, .lexicon-drawer-backdrop, .mistake-vault-modal-overlay, .commute-player-overlay') || modal));
    const bcs = getComputedStyle(backdropEl);
    const bf = bcs.backdropFilter || bcs.webkitBackdropFilter || '';
    const blurMatch = bf.match(/blur\(([\d.]+)px\)/i);
    const blurPx = blurMatch ? parseFloat(blurMatch[1]) : 0;

    const modalZ = parseInt(cs.zIndex, 10) || parseInt(bcs.zIndex, 10) || 0;
    const navEl = document.querySelector('.hud-bottom-nav, .ie-bottom-nav');
    const navZ = navEl && getComputedStyle(navEl).display !== 'none'
      ? (parseInt(getComputedStyle(navEl).zIndex, 10) || 0)
      : 0;

    const toastVisible = Array.from(document.querySelectorAll('#notification-toast-container, .apple-toast')).some((toastEl) => {
      const tcs = getComputedStyle(toastEl);
      return tcs.display !== 'none' && tcs.visibility !== 'hidden' && parseFloat(tcs.opacity) > 0;
    });
    const bubbleEl = document.querySelector('.floating-note-bubble');
    const bubbleVisible = Boolean(bubbleEl && getComputedStyle(bubbleEl).display !== 'none' && getComputedStyle(bubbleEl).visibility !== 'hidden');

    const smallModalBtns = [];
    for (const btn of modal.querySelectorAll('button, [role="button"]')) {
      const r = btn.getBoundingClientRect();
      if (r.width > 0 && (r.width < 43.9 || r.height < 43.9)) {
        smallModalBtns.push(`.${(typeof btn.className === 'string' ? btn.className : '').trim().split(/\s+/)[0]} (${Math.round(r.width)}x${Math.round(r.height)})`);
      }
    }

    const modalText = (modal.innerText || '').trim();
    return {
      found: true,
      blurPx,
      modalZ,
      navZ,
      toastVisible,
      bubbleVisible,
      smallModalBtns,
      modalText,
      nativeDialogs: (window.__e2eNativeDialogs || []).slice(),
    };
  }, modalSelector);

  if (!res.found) {
    return { ok: false, checks: [{ name: 'modal-present', ok: false, detail: `Modal not found: ${modalSelector}` }] };
  }

  const leakPattern = expectedLocale === 'en' ? BANNED_PATTERNS.viLeaksInEn : BANNED_PATTERNS.enLeaksInViChrome;
  const leakMatch = res.modalText.match(leakPattern);
  const rawKeyMatch = res.modalText.match(BANNED_PATTERNS.rawI18nLeak);

  const checks = [];
  if (!isFloatingWidget) {
    checks.push({ name: 'modal-backdrop-blur-12px', ok: res.blurPx >= 11.5, detail: `backdrop-filter blur=${res.blurPx}px (expected >=12px)` });
    checks.push({ name: 'modal-suppresses-toasts', ok: !res.toastVisible && !res.bubbleVisible, detail: `toastVisible=${res.toastVisible}, bubbleVisible=${res.bubbleVisible}` });
  }
  checks.push({ name: 'modal-z-above-nav', ok: res.navZ === 0 || (res.modalZ > res.navZ && res.modalZ <= 2000), detail: `modalZ=${res.modalZ}, navZ=${res.navZ}` });
  if (isTouch) {
    checks.push({ name: 'modal-touch-targets-44px', ok: res.smallModalBtns.length === 0, detail: res.smallModalBtns.join(', ') || 'All >=44px' });
  }
  checks.push({ name: 'modal-single-locale-no-raw-keys', ok: !leakMatch && !rawKeyMatch, detail: leakMatch ? `Mixed-locale leak: "${leakMatch[0]}"` : (rawKeyMatch ? `Raw key: "${rawKeyMatch[0]}"` : 'Clean locale') });
  checks.push({ name: 'no-native-alert-confirm', ok: res.nativeDialogs.length === 0, detail: res.nativeDialogs.map((d) => d.type).join(', ') || 'None' });
  return { ok: checks.every((c) => c.ok), checks };
}

async function inspectKeyboardFocus(page, steps = 4) {
  const focusResults = [];
  for (let i = 0; i < steps; i++) {
    await page.keyboard.press('Tab');
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return { focused: false };
      const cs = getComputedStyle(el);
      const outlineW = parseFloat(cs.outlineWidth) || 0;
      const outlineStyle = cs.outlineStyle || 'none';
      const boxShadow = cs.boxShadow || 'none';
      const hasIndicator = (outlineStyle !== 'none' && outlineW >= 1) || (boxShadow !== 'none' && !boxShadow.startsWith('none'));
      return {
        focused: true,
        tag: `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : '.' + (el.className || '').toString().trim().split(/\s+/)[0]}`,
        hasIndicator,
        outline: `${outlineW}px ${outlineStyle}`,
      };
    });
    if (info.focused) focusResults.push(info);
  }
  const missing = focusResults.filter((r) => !r.hasIndicator).map((r) => `${r.tag} (${r.outline})`);
  return {
    ok: focusResults.length > 0 && missing.length === 0,
    detail: focusResults.length === 0 ? 'Tab never reached any focusable element' : (missing.length ? `Missing focus ring: ${missing.join(', ')}` : `${focusResults.length} focusable elements showed ring`),
  };
}

function summarizeProbeChecks(raw, routeMeta, pageErrors) {
  const errList = [
    ...(pageErrors?.pageErrors || []),
    ...(pageErrors?.consoleErrors || []),
    ...(pageErrors?.httpErrors || []),
  ];
  const nanMatch = raw.bodyText.match(BANNED_PATTERNS.telemetryNaN);
  const starMatch = raw.bodyText.match(BANNED_PATTERNS.ornamentStars);
  const rawKeyMatch = raw.bodyText.match(BANNED_PATTERNS.rawI18nLeak);

  return {
    errors: { name: 'zero-runtime-errors', ok: errList.length === 0, detail: errList.slice(0, 3).join(' | ') || '0 errors' },
    landmarks: { name: 'landmarks-rendered', ok: raw.headingCount >= 1 && raw.interactiveCount >= 1, detail: `headings=${raw.headingCount}, interactive=${raw.interactiveCount}` },
    overflow: { name: 'zero-horizontal-overflow', ok: raw.scrollWidth <= raw.vw + 1 && raw.bleeds.length === 0, detail: `scrollWidth=${raw.scrollWidth}/${raw.vw}; bleeds=${raw.bleeds.join(', ') || 'none'}` },
    touchTargets: { name: 'touch-targets-44px', ok: raw.crushedTargets.length === 0, detail: raw.crushedTargets.slice(0, 4).join(', ') || 'All >=44x44px' },
    inputZoom: { name: 'mobile-input-16px', ok: raw.smallInputs.length === 0, detail: raw.smallInputs.join(', ') || 'All >=16px' },
    fontFloor: { name: 'font-floor-11px', ok: raw.smallFonts.length === 0, detail: raw.smallFonts.slice(0, 4).join(', ') || 'All >=11px' },
    btnTokens: { name: 'btn-radius-10px-and-icon-flex', ok: raw.badRadiusBtns.length === 0 && raw.badIconBtns.length === 0, detail: [...raw.badRadiusBtns, ...raw.badIconBtns].slice(0, 4).join(', ') || 'Consistent 10px & centered icons' },
    doubleBorders: { name: 'no-concentric-double-borders', ok: raw.doubleBorders.length === 0, detail: raw.doubleBorders.slice(0, 3).join(', ') || 'Single-border hierarchy clean' },
    zScale: { name: 'canonical-z-index-scale', ok: raw.badZ.length === 0, detail: raw.badZ.join(', ') || 'Z-scale compliant' },
    containAndTables: { name: 'no-contain-size-or-crushed-tables', ok: raw.containSizeHits.length === 0 && raw.crushedTables.length === 0, detail: [...raw.containSizeHits, ...raw.crushedTables].join(', ') || 'Clean' },
    telemetryAndOrnaments: { name: 'no-nan-undefined-stars-rawkeys', ok: !nanMatch && !starMatch && !rawKeyMatch && raw.nativeDialogs.length === 0, detail: [nanMatch && `telemetry:${nanMatch[0]}`, starMatch && `star:${starMatch[0]}`, rawKeyMatch && `key:${rawKeyMatch[0]}`, raw.nativeDialogs.length && 'nativeDialog'].filter(Boolean).join(', ') || 'Clean' },
    motion: { name: 'prefers-reduced-motion', ok: raw.motionViolations.length === 0, detail: raw.motionViolations.join(', ') || 'Compliant' },
    contrast: { name: 'wcag-contrast-and-theme', ok: raw.lowContrast.length === 0 && raw.darkInputsInLight.length === 0, detail: [...raw.lowContrast.slice(0, 3), ...raw.darkInputsInLight.map((i) => `dark-scheme:${i}`)].join(', ') || `Contrast OK (${raw.actualTheme})` },
  };
}

module.exports = {
  parseRgbString,
  relativeLuminance,
  computeContrastRatio,
  runCoreDomScan,
  checkDockClearance,
  inspectModalLayer,
  inspectKeyboardFocus,
  summarizeProbeChecks,
};
