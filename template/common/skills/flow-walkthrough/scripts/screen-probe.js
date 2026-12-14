// In-page probe of a screen (points 6 to 13). Load it once per page (paste it into the browser
// automation tool, or fetch it from serve-probe.mjs) and call:
//   await __sddProbe(options)                          → current window
//   await __sddProbeAtWidth('/route', 390, options)    → the route in a 390 px iframe (same origin)
//   await __sddShowAtWidth('/route', 390)              → shows the route at 390 px for a screenshot; __sddCloseShow()
//   await __sddDesignFacts()                           → design facts of the current window (design scan)
//   await __sddDesignFactsAtWidth('/route', 390)       → the same facts in a 390 px iframe (same origin)
// Returns a short summary (JSON). It does not replace the capture: it says where to look.
// options (all optional; scan-screens.mjs fills them from sdd.config.json):
//   minTouchTargetPx (40), missingAccents (words), pluralNouns (words), connectives (words),
//   sentenceCase (true), wrongMoney (regex source), toastSelector ('[data-sonner-toast]')
(() => {
  const INTERACTIVE = 'button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=tab], [role=switch], [role=checkbox], [role=combobox]';
  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const words = (list) => (list && list.length ? new RegExp(`\\b(${list.map(escapeRe).join('|')})\\b`, 'gi') : null);

  function visible(el) {
    const r = el.getBoundingClientRect();
    const st = el.ownerDocument.defaultView.getComputedStyle(el);
    return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && st.display !== 'none' && Number(st.opacity) > 0.05;
  }
  function nameOf(el) {
    return (el.getAttribute('aria-label') || el.innerText || el.labels?.[0]?.innerText || el.closest('label')?.innerText || el.value || el.placeholder || el.title || el.tagName)
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 40);
  }

  function analyze(doc, options = {}) {
    const o = { minTouchTargetPx: 40, connectives: [], sentenceCase: true, toastSelector: '[data-sonner-toast]', ...options };
    const win = doc.defaultView;
    const root = doc.querySelector('main') || doc.body;
    const width = win.innerWidth;
    const r = { width, horizontalScroll: doc.documentElement.scrollWidth > width + 1 };

    // Off screen to the right (carousels with their own scroll are ignored).
    r.offScreen = [...root.querySelectorAll('*')]
      .filter((el) => {
        const b = el.getBoundingClientRect();
        if (!(b.width > 0 && b.right > width + 2)) return false;
        if (win.getComputedStyle(el).position === 'fixed') return false;
        return !el.closest('[class*="overflow-x"],[class*="snap-x"],[class*="overflow-hidden"],[class*="overflow-auto"]');
      })
      .slice(0, 6)
      .map((el) => `${el.tagName.toLowerCase()}: ${nameOf(el)}`);

    // Out of the count: what is hidden from screen readers (`aria-hidden`, e.g. the mirror <input> of a
    // custom switch or select) and what is clipped by a scrolling container (a tab out of view).
    const hidden = (el) => !!el.closest('[aria-hidden="true"]');
    const clipped = (el) => {
      const b = el.getBoundingClientRect();
      const cx = b.left + b.width / 2;
      for (let p = el.parentElement; p && p !== doc.body; p = p.parentElement) {
        if (win.getComputedStyle(p).overflowX === 'visible') continue;
        const pb = p.getBoundingClientRect();
        if (cx < pb.left || cx > pb.right) return true;
      }
      return false;
    };
    // A small control with a big label bound to it (label[for] or wrapping label) is a big enough target.
    const bigLabel = (el, min) => {
      const l = (el.id && doc.querySelector(`label[for="${CSS.escape(el.id)}"]`)) || el.closest('label');
      if (!l) return false;
      const lb = l.getBoundingClientRect();
      return lb.height >= min && lb.width >= min;
    };
    const who = (el) =>
      [el.tagName.toLowerCase(), el.id && `#${el.id}`, el.name && `name=${el.name}`, el.type && el.tagName === 'INPUT' && `type=${el.type}`,
        el.getAttribute('href') && `href=${el.getAttribute('href').slice(0, 40)}`, el.placeholder && `ph="${el.placeholder.slice(0, 20)}"`]
        .filter(Boolean)
        .join(' ');
    const interactive = [...doc.querySelectorAll(INTERACTIVE)].filter(visible).filter((el) => !hidden(el));

    // Touch (phone, < 768 px): minTouchTargetPx. With a mouse: 24 px. A link inside a paragraph is tolerated.
    const min = width < 768 ? o.minTouchTargetPx : 24;
    r.smallTargets = interactive
      .filter((el) => {
        const b = el.getBoundingClientRect();
        const inText = el.tagName === 'A' && el.closest('p, li') && b.height >= 18;
        return !inText && !bigLabel(el, min) && (b.height < min || b.width < min) && !(b.width > 200 && b.height >= min - 4);
      })
      .slice(0, 10)
      .map((el) => {
        const b = el.getBoundingClientRect();
        return `${nameOf(el)} (${Math.round(b.width)}×${Math.round(b.height)})`;
      });

    // Overlap: the centre of the control is covered by another element (e.g. a floating button).
    r.covered = interactive
      .filter((el) => {
        const b = el.getBoundingClientRect();
        const x = b.left + b.width / 2;
        const y = b.top + b.height / 2;
        if (x < 0 || y < 0 || x > width || y > win.innerHeight || clipped(el)) return false;
        const top = doc.elementFromPoint(x, y);
        return top && top !== el && !el.contains(top) && !top.contains(el);
      })
      .slice(0, 8)
      .map((el) => {
        const b = el.getBoundingClientRect();
        const top = doc.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
        return `${nameOf(el)} ← covered by ${top.tagName.toLowerCase()} ${nameOf(top)}`;
      });

    r.noName = interactive.filter((el) => !nameOf(el) || nameOf(el) === el.tagName).slice(0, 8).map(who);
    r.fieldsWithoutLabel = [...root.querySelectorAll('input:not([type=hidden]):not([type=file]), select, textarea')]
      .filter(visible)
      .filter((el) => !hidden(el))
      .filter((el) => {
        if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')) return false;
        if (el.id && doc.querySelector(`label[for="${CSS.escape(el.id)}"]`)) return false;
        return !el.closest('label');
      })
      .slice(0, 8)
      .map(who);
    r.imagesWithoutAlt = [...root.querySelectorAll('img')].filter((i) => visible(i) && !i.hasAttribute('alt')).length;
    r.linkWithButton = [...root.querySelectorAll('a button, button a')].length;

    const text = root.innerText;
    if (o.wrongMoney) r.wrongMoney = [...new Set(text.match(new RegExp(o.wrongMoney, 'g')) || [])].slice(0, 5);
    // Count 1 with the noun in the plural ("1 orders"): the singular is not handled.
    if (o.pluralNouns?.length) {
      const re = new RegExp(`(?:^|[^\\d.,])1 (?:[a-zà-ú]+ )?(?:${o.pluralNouns.map(escapeRe).join('|')})\\b`, 'gi');
      r.pluralWithOne = [...new Set((text.match(re) || []).map((p) => p.trim()))].slice(0, 8);
    }
    const accents = words(o.missingAccents);
    if (accents) r.missingAccents = [...new Set((text.match(accents) || []).map((p) => p.toLowerCase()))].slice(0, 12);
    r.garbage = [...new Set(text.match(/\b(undefined|null|NaN|\[object Object\]|Invalid Date)\b/g) || [])];
    if (o.sentenceCase) {
      const connectives = new Set(o.connectives.map((c) => c.toLowerCase()));
      r.titleCase = [...root.querySelectorAll('h1,h2,h3,h4,button,label,th')]
        .filter(visible)
        .map((el) => el.innerText.trim())
        .filter((t) => {
          const rest = t.replace(/^[\d.]+\s+/, '').split(/\s+/).slice(1).filter((x) => x.length > 2 && !connectives.has(x.toLowerCase()));
          return rest.length >= 1 && rest.every((x) => /^[A-ZÀ-Ú][a-zà-ú]/.test(x));
        })
        .slice(0, 8);
    }

    // Repeated text blocks (≥ 25 characters), e.g. the same address twice.
    const seen = new Map();
    for (const el of root.querySelectorAll('p, span, h2, h3, li, dd, div')) {
      if (el.children.length) continue;
      const t = el.innerText?.trim();
      if (!t || t.length < 25 || !visible(el)) continue;
      seen.set(t, (seen.get(t) || 0) + 1);
    }
    r.repeatedText = [...seen].filter(([, n]) => n > 1).map(([t, n]) => `${n}× ${t.slice(0, 60)}`).slice(0, 6);
    r.toasts = o.toastSelector ? [...doc.querySelectorAll(o.toastSelector)].map((t) => t.innerText.trim().slice(0, 60)) : [];
    r.alertsOnScreen = [...root.querySelectorAll('[role=alert]')].filter(visible).map((e) => e.innerText.trim().slice(0, 80));

    // Drop empty lists so the answer stays short.
    for (const k of Object.keys(r)) if (Array.isArray(r[k]) && !r[k].length) delete r[k];
    if (r.imagesWithoutAlt === 0) delete r.imagesWithoutAlt;
    if (r.linkWithButton === 0) delete r.linkWithButton;
    return r;
  }

  // ---- Design facts (design scan): raw, measured values; the rules live in lib/design-rules.mjs ----
  const toHex = (css) => {
    const m = String(css).match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const [r, g, b, a = 1] = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    if (a < 0.5) return null;
    return `#${[r, g, b].map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}`;
  };
  const lum = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100;
  };
  const generic = (stack) => {
    const s = stack.toLowerCase();
    if (/\bmonospace\b|ui-monospace/.test(s)) return 'monospace';
    if (/(^|,)\s*(ui-)?serif\b/.test(s)) return 'serif';
    return 'sans-serif';
  };
  const family = (stack) => stack.split(',')[0].trim().replace(/^["']|["']$/g, '');
  const bump = (map, key, n = 1) => {
    if (key !== null && key !== undefined) map[key] = (map[key] || 0) + n;
  };
  const selectorOf = (el) => [el.tagName.toLowerCase(), el.id && `#${el.id}`, typeof el.className === 'string' && el.className.trim() && `.${el.className.trim().split(/\s+/)[0]}`].filter(Boolean).join('');

  function backgroundBehind(el, win) {
    for (let p = el; p; p = p.parentElement) {
      const st = win.getComputedStyle(p);
      if (st.backgroundImage !== 'none') return null;
      const hex = toHex(st.backgroundColor);
      if (hex) return hex;
    }
    return '#ffffff';
  }

  async function collectDesignFacts(doc, options = {}) {
    const win = doc.defaultView;
    const root = doc.querySelector('main') || doc.body;
    const width = win.innerWidth;
    const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
    const settle = options.settleMs ?? 250; // pause after each scroll step, for reveal-on-scroll content
    const f = {
      route: win.location.pathname, width,
      fonts: { loaded: [], used: {} }, type: { sizes: {} }, colors: { text: {}, background: {}, border: {} },
      radii: {}, shadows: {}, lowContrast: [], motion: { keyframes: 0, reducedMotionRules: 0, scrollLinked: 0, running: 0, durations: {}, easings: {} },
      media: [], hiddenText: 0, focus: [], targets: { under24: [], under44: [] }, inputsUnder16: 0, iconControlsWithoutName: 0,
      heroMedia: 'none', signals: { glows: 0, monoLabels: 0, gradients: 0, eyebrows: 0, middleDots: 0, arrowActions: 0, centeredHero: false },
    };
    f.fonts.loaded = [...new Set([...(doc.fonts || [])].filter((x) => x.status === 'loaded').map((x) => x.family.replace(/^["']|["']$/g, '')))];

    // Scroll the whole page once so reveal-on-scroll content gets its chance, sampling painted backgrounds.
    const samples = {};
    let total = 0;
    const pages = Math.min(6, Math.ceil(doc.documentElement.scrollHeight / win.innerHeight));
    for (let page = 0; page < pages; page += 1) {
      win.scrollTo(0, page * win.innerHeight);
      await wait(settle);
      for (let gx = 0; gx < 12; gx += 1)
        for (let gy = 0; gy < 12; gy += 1) {
          const el = doc.elementFromPoint((gx + 0.5) * (width / 12), (gy + 0.5) * (win.innerHeight / 12));
          if (!el) continue;
          bump(samples, backgroundBehind(el, win) ?? 'image');
          total += 1;
        }
    }
    win.scrollTo(0, 0);
    await wait(settle);
    for (const [hex, n] of Object.entries(samples)) if (hex !== 'image') f.colors.background[hex] = Math.round((n / total) * 1000) / 1000;

    // Text, type, color, radius, shadow, motion and signals from computed styles.
    let chars = 0;
    for (const el of doc.body.querySelectorAll('*')) {
      const st = win.getComputedStyle(el);
      const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
      const box = st.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(st.borderTopWidth) > 0;
      if (box && visible(el)) bump(f.radii, st.borderTopLeftRadius);
      if (st.boxShadow !== 'none') {
        bump(f.shadows, st.boxShadow);
        if (/(^|,\s*)rgba?\([^)]*\)\s+0px\s+0px\s+([1-9]\d*)px/.test(st.boxShadow) && !/rgba\(0, 0, 0/.test(st.boxShadow)) f.signals.glows += 1;
      }
      if (st.textShadow !== 'none' && /0px 0px [1-9]/.test(st.textShadow)) f.signals.glows += 1;
      if (st.backgroundImage.includes('gradient(')) f.signals.gradients += 1;
      const border = parseFloat(st.borderTopWidth) > 0 ? toHex(st.borderTopColor) : null;
      bump(f.colors.border, border);
      for (const [d, e] of [[st.transitionDuration, st.transitionTimingFunction], [st.animationDuration, st.animationTimingFunction]]) {
        const ds = d.split(',').map((x) => x.trim());
        const es = e.split(/,(?![^(]*\))/).map((x) => x.trim());
        ds.forEach((x, i) => {
          if (parseFloat(x) > 0) {
            bump(f.motion.durations, x.endsWith('ms') ? x : `${Math.round(parseFloat(x) * 1000)}ms`);
            bump(f.motion.easings, es[i] ?? es[0]);
          }
        });
      }
      if (st.animationTimeline && !['auto', 'none', ''].includes(st.animationTimeline)) f.motion.scrollLinked += 1;
      if (!own || !visible(el)) continue;
      const size = parseFloat(st.fontSize);
      const hex = toHex(st.color);
      chars += own.length;
      bump(f.fonts.used, family(st.fontFamily), own.length);
      bump(f.type.sizes, `${Math.round(size * 10) / 10}px`);
      bump(f.colors.text, hex);
      if (size <= 13 && generic(st.fontFamily) === 'monospace' && own.length <= 30) f.signals.monoLabels += 1;
      const tracking = parseFloat(st.letterSpacing) / size;
      if (size <= 14 && tracking >= 0.08 && (st.textTransform === 'uppercase' || own === own.toUpperCase())) f.signals.eyebrows += 1;
      if (own.includes(' · ')) f.signals.middleDots += 1;
      if (el.closest('a, button') && /(→|↗|->)\s*$/.test(own)) f.signals.arrowActions += 1;
      const behind = backgroundBehind(el, win);
      if (hex && behind) {
        const large = size >= 24 || (size >= 18.66 && Number(st.fontWeight) >= 700);
        const r = ratio(hex, behind);
        if (r < (large ? 3 : 4.5) && f.lowContrast.length < 12) f.lowContrast.push({ selector: selectorOf(el), ratio: r, size: Math.round(size) });
      }
      if (Number(st.opacity) === 0 || el.closest('[style*="opacity: 0"]')) f.hiddenText += 1;
    }
    for (const k of Object.keys(f.fonts.used)) f.fonts.used[k] = Math.round((f.fonts.used[k] / (chars || 1)) * 1000) / 1000;

    // h1 and body paragraph.
    const h1 = [...doc.querySelectorAll('h1')].find(visible);
    if (h1) {
      const st = win.getComputedStyle(h1);
      const size = parseFloat(st.fontSize);
      f.type.h1 = { size, lineHeight: Math.round((parseFloat(st.lineHeight) / size || 1.2) * 100) / 100, weight: Number(st.fontWeight), tracking: Math.round((parseFloat(st.letterSpacing) / size || 0) * 1000) / 1000, generic: generic(st.fontFamily) };
      const b = h1.getBoundingClientRect();
      f.signals.centeredHero = st.textAlign === 'center' && b.top < win.innerHeight;
    }
    const para = [...root.querySelectorAll('p')].filter(visible).sort((a, b) => b.innerText.length - a.innerText.length)[0];
    if (para && para.innerText.length >= 80) {
      const st = win.getComputedStyle(para);
      const size = parseFloat(st.fontSize);
      const lh = parseFloat(st.lineHeight) || size * 1.5;
      // Measured from the rendered line boxes: characters ÷ lines would let a short last line drag the average down.
      const range = doc.createRange();
      range.selectNodeContents(para);
      const rows = [];
      for (const r of [...range.getClientRects()].filter((r) => r.width).sort((a, b) => a.top - b.top)) {
        const row = rows[rows.length - 1];
        if (row && r.top < row.top + lh / 2) Object.assign(row, { left: Math.min(row.left, r.left), right: Math.max(row.right, r.right) });
        else rows.push({ top: r.top, left: r.left, right: r.right });
      }
      const widths = rows.map((row) => row.right - row.left);
      const total = widths.reduce((sum, w) => sum + w, 0);
      const charsPerLine = widths.length > 1 ? Math.round((para.innerText.length * Math.max(...widths)) / total) : para.innerText.length;
      f.type.body = { size, lineHeight: Math.round((lh / size) * 100) / 100, charsPerLine };
    }

    // Style sheets: keyframes and reduced-motion rules (cross-origin sheets are skipped).
    const walk = (rules) => {
      for (const rule of rules) {
        if (rule.type === 7) f.motion.keyframes += 1;
        if (rule.conditionText && /prefers-reduced-motion/.test(rule.conditionText)) f.motion.reducedMotionRules += 1;
        if (rule.cssRules) walk(rule.cssRules);
        if (rule.style?.getPropertyValue?.('animation-timeline')) f.motion.scrollLinked += 1;
      }
    };
    for (const sheet of doc.styleSheets) {
      try { walk(sheet.cssRules); } catch { /* cross-origin */ }
    }
    f.motion.running = (doc.getAnimations?.() || []).filter((a) => a.playState === 'running').length;

    // Media with autoplay and its own pause control.
    for (const m of doc.querySelectorAll('video, audio')) {
      const scope = m.closest('section, figure, article, [role=region]') || m.parentElement;
      const pause = m.controls || [...scope.querySelectorAll('button, [role=button]')].some((b) => /paus|stop|parar|pausar|detener/i.test(nameOf(b)));
      f.media.push({ kind: m.tagName.toLowerCase(), autoplay: m.autoplay, loop: m.loop, durationS: Number.isFinite(m.duration) ? Math.round(m.duration) : null, pauseControl: pause });
    }

    // Hero media in the first fold.
    for (const el of doc.querySelectorAll('video, canvas, img, picture, svg, [style*="background-image"]')) {
      const b = el.getBoundingClientRect();
      if (b.top >= win.innerHeight || b.width < width * 0.4 || b.height < 200 || !visible(el)) continue;
      const kind = { VIDEO: 'video', CANVAS: 'canvas' }[el.tagName] || 'image';
      if (kind === 'video' || kind === 'canvas' || f.heroMedia === 'none') f.heroMedia = kind;
    }

    // Targets, inputs and icon-only controls.
    const interactive = [...doc.querySelectorAll(INTERACTIVE)].filter(visible).filter((el) => !el.closest('[aria-hidden="true"]'));
    for (const el of interactive) {
      const b = el.getBoundingClientRect();
      const inText = el.tagName === 'A' && el.closest('p, li') && b.height >= 18;
      if (!inText && (b.width < 24 || b.height < 24)) f.targets.under24.push(`${nameOf(el)} (${Math.round(b.width)}×${Math.round(b.height)})`);
      else if (!inText && (b.width < 44 || b.height < 44)) f.targets.under44.push(nameOf(el));
      if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && parseFloat(win.getComputedStyle(el).fontSize) < 16) f.inputsUnder16 += 1;
      const named = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.title || el.innerText.trim();
      if (!named && el.querySelector('svg, img, i')) f.iconControlsWithoutName += 1;
    }
    f.targets.under24 = f.targets.under24.slice(0, 10);
    f.targets.under44 = f.targets.under44.slice(0, 10);

    // Focus: focus each control (up to 12), compare the indicator with the resting state. Programmatic
    // focus does not match :focus-visible, so the author's :focus-visible rules are copied as :focus for
    // the measurement, under a zero-specificity stand-in for the browser's own ring; both are removed after.
    const active = doc.activeElement;
    const visibleRules = [];
    const collect = (rules) => {
      for (const rule of rules) {
        if (rule.selectorText?.includes(':focus-visible')) visibleRules.push(rule.cssText.replace(/:focus-visible/g, ':focus'));
        else if (rule.cssRules && rule.conditionText !== undefined && rule.cssText.includes(':focus-visible')) visibleRules.push(rule.cssText.replace(/:focus-visible/g, ':focus'));
      }
    };
    for (const sheet of doc.styleSheets) {
      try { collect(sheet.cssRules); } catch { /* cross-origin */ }
    }
    const keyboard = doc.createElement('style');
    keyboard.textContent = `:where(:focus){outline:auto 1px -webkit-focus-ring-color}\n${visibleRules.join('\n')}`;
    doc.head.appendChild(keyboard);
    for (const el of interactive.slice(0, 12)) {
      const props = ['outlineStyle', 'outlineWidth', 'outlineColor', 'boxShadow', 'backgroundColor', 'borderTopColor', 'textDecorationLine'];
      const before = win.getComputedStyle(el);
      const rest = Object.fromEntries(props.map((p) => [p, before[p]]));
      el.focus({ preventScroll: false });
      if (doc.activeElement !== el) continue;
      const st = win.getComputedStyle(el);
      const changed = props.filter((p) => st[p] !== rest[p]);
      const outline = st.outlineStyle !== 'none' ? parseFloat(st.outlineWidth) : 0;
      const ring = (st.boxShadow.match(/(\d+(?:\.\d+)?)px(?=\s*(?:inset)?\s*(?:,|$))/) || [])[1];
      const indicator = outline ? toHex(st.outlineColor) : changed.includes('boxShadow') ? toHex(st.boxShadow) : null;
      const behind = backgroundBehind(el.parentElement || el, win);
      const b = el.getBoundingClientRect();
      const top = doc.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      const cover = top && top !== el && !el.contains(top) && !top.contains(el) ? top.closest('*') : null;
      const fixed = cover && ['fixed', 'sticky'].includes(win.getComputedStyle(cover).position);
      f.focus.push({
        selector: `${selectorOf(el)} "${nameOf(el)}"`,
        visible: changed.length > 0,
        width: outline || (ring ? Number(ring) : changed.length ? 0 : undefined),
        contrast: indicator && behind ? ratio(indicator, behind) : undefined,
        obscured: !!fixed,
      });
    }
    keyboard.remove();
    active?.focus?.({ preventScroll: true });
    win.scrollTo(0, 0);
    return f;
  }

  window.__sddProbe = async (options) => analyze(document, options);
  window.__sddDesignFacts = async (options) => collectDesignFacts(document, options);
  // Loads a same-origin route in a fixed iframe of `width` px and runs `fn(doc)` on it.
  async function inFrame(url, width, height, wait, fn) {
    const f = document.createElement('iframe');
    f.style.cssText = `position:fixed;left:0;top:0;width:${width}px;height:${height}px;border:0;z-index:2147483647;background:#fff`;
    f.src = url;
    document.body.appendChild(f);
    await new Promise((ok) => (f.onload = ok));
    await new Promise((ok) => setTimeout(ok, wait));
    try {
      return await fn(f.contentDocument);
    } finally {
      f.remove();
    }
  }
  window.__sddDesignFactsAtWidth = (url, width = 390, options = {}, height = 844, wait = 5000) => inFrame(url, width, height, wait, (doc) => collectDesignFacts(doc, options));
  window.__sddProbeAtWidth = (url, width = 390, options = {}, height = 844, wait = 5000) => inFrame(url, width, height, wait, (doc) => analyze(doc, options));
  // For a phone capture when the browser window does not shrink: shows the route in a `width` px
  // iframe, centred and scaled to fit. Take the screenshot, then call __sddCloseShow().
  // `scroll` moves the iframe content down (px) to capture the rest of the page.
  window.__sddShowAtWidth = async (url, width = 390, height = 844, wait = 5000, scroll = 0) => {
    window.__sddCloseShow?.();
    const backdrop = document.createElement('div');
    backdrop.id = '__sddShow';
    backdrop.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#0b0b0f;display:flex;align-items:center;justify-content:center;overflow:hidden';
    const scale = Math.min(1, (window.innerHeight - 8) / height, (window.innerWidth - 8) / width);
    const f = document.createElement('iframe');
    f.style.cssText = `width:${width}px;height:${height}px;border:0;background:#fff;transform:scale(${scale});transform-origin:center center;flex:none`;
    f.src = url;
    backdrop.appendChild(f);
    document.body.appendChild(backdrop);
    await new Promise((ok) => (f.onload = ok));
    await new Promise((ok) => setTimeout(ok, wait));
    if (scroll) f.contentWindow.scrollTo(0, scroll);
    await new Promise((ok) => setTimeout(ok, 400));
    return `showing ${url} at ${width}px (scale ${scale.toFixed(2)})`;
  };
  window.__sddCloseShow = () => document.getElementById('__sddShow')?.remove();
  return 'screen-probe ready: __sddProbe(options) | __sddProbeAtWidth(url, 390, options) | __sddDesignFacts() | __sddDesignFactsAtWidth(url, 390) | __sddShowAtWidth(url, 390) + screenshot + __sddCloseShow()';
})();
