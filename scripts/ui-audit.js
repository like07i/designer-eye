/*
 * ui-audit.js — 界面量化审计脚本（designer-eye）
 * 用法：在目标页面打开控制台，粘贴本文件全部内容回车。
 * 返回 window.__UI_AUDIT__ 并打印报告；不修改页面任何内容。
 * 无依赖；现代 Chrome/Safari/Firefox/Edge 可用。
 */
(() => {
  const SCALE = [0, 1, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 56, 64, 80, 96, 128];
  const onScale = (v) => SCALE.some((s) => Math.abs(s - v) < 0.6);

  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

  function parseColor(str) {
    if (!str || str === 'transparent' || str === 'none') return null;
    const m = str.match(/rgba?\(([^)]+)\)/);
    if (!m) {
      if (str.startsWith('#')) {
        const h = str.slice(1);
        const n = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
        return {
          r: parseInt(n.slice(0, 2), 16),
          g: parseInt(n.slice(2, 4), 16),
          b: parseInt(n.slice(4, 6), 16),
          a: n.length === 8 ? parseInt(n.slice(6, 8), 16) / 255 : 1,
        };
      }
      return null;
    }
    const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    return { r: p[0] || 0, g: p[1] || 0, b: p[2] || 0, a: p.length > 3 ? p[3] : 1 };
  }

  // 现代颜色（lab / oklch / color(display-p3)）交给浏览器自身解析
  const colorCache = new Map();
  let cv = null;
  let cx = null;
  function toRgb(str) {
    if (!str) return null;
    if (colorCache.has(str)) return colorCache.get(str);
    let out = parseColor(str);
    if (!out) {
      try {
        if (!cv) {
          cv = document.createElement('canvas');
          cv.width = cv.height = 1;
          cx = cv.getContext('2d', { willReadFrequently: true });
        }
        cx.clearRect(0, 0, 1, 1);
        cx.fillStyle = str;
        cx.fillRect(0, 0, 1, 1);
        const d = cx.getImageData(0, 0, 1, 1).data;
        out = { r: d[0], g: d[1], b: d[2], a: d[3] / 255 };
      } catch (e) {
        out = null;
      }
    }
    colorCache.set(str, out);
    return out;
  }

  function blend(fg, bg) {
    if (!fg) return bg;
    const a = fg.a == null ? 1 : fg.a;
    if (a >= 1) return fg;
    return {
      r: fg.r * a + bg.r * (1 - a),
      g: fg.g * a + bg.g * (1 - a),
      b: fg.b * a + bg.b * (1 - a),
      a: 1,
    };
  }

  function lum(c) {
    const f = (v) => {
      const x = v / 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  }

  function contrast(a, b) {
    const l1 = lum(a);
    const l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  function effectiveBg(el) {
    let node = el;
    const stack = [];
    let gradient = false;
    while (node && node !== document.documentElement) {
      const cs = getComputedStyle(node);
      const c = toRgb(cs.backgroundColor);
      const hasSolid = c && c.a > 0.02;
      if (!hasSolid && cs.backgroundImage && cs.backgroundImage.includes('gradient')) {
        // 只有渐变、无可近似纯色时，对比度不可靠计算
        if (!stack.length) { gradient = true; break; }
      }
      if (hasSolid) {
        stack.push(c);
        if (c.a >= 0.98) break;
      }
      node = node.parentElement;
    }
    let base = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = stack.length - 1; i >= 0; i--) base = blend(stack[i], base);
    return { color: base, gradient };
  }

  const visible = (el) => {
    if (el.closest('[aria-hidden="true"]')) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    if (typeof el.checkVisibility === 'function') {
      return el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    }
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.05;
  };

  const hasDirectText = (el) =>
    [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);

  const findings = [];
  const add = (level, rule, detail, samples, count) =>
    findings.push({ level, rule, detail, count: count || (samples ? samples.length : 0), samples: (samples || []).slice(0, 6) });

  const label = (el) => {
    const id = el.id ? `#${el.id}` : '';
    const cls = el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    const txt = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24);
    return (el.tagName.toLowerCase() + id + cls + (txt ? ` "${txt}"` : '')).slice(0, 90);
  };

  const all = [...document.body.querySelectorAll('*')];

  /* ---------- 1. 对比度 ---------- */
  const lowContrast = [];
  const gradientBgTexts = [];
  const fontSizes = new Set();
  const weights = new Set();

  all.forEach((el) => {
    if (!hasDirectText(el) || !visible(el)) return;
    const ownText = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('');
    if (ownText.length < 2) return; // 单字符分隔符不计对比度
    const cs = getComputedStyle(el);
    const size = parseFloat(cs.fontSize);
    const weight = Number(cs.fontWeight) || 400;
    fontSizes.add(Math.round(size * 10) / 10);
    weights.add(weight);
    const fg = toRgb(cs.color);
    if (!fg || fg.a < 0.05) return; // 透明文字属渐变文字，不重复计
    const { color: bg, gradient } = effectiveBg(el);
    if (gradient) {
      gradientBgTexts.push(label(el));
      return;
    }
    const ratio = contrast(blend(fg, bg), bg);
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    const need = large ? 3 : 4.5;
    if (ratio < need) {
      lowContrast.push({ el: label(el), ratio: Math.round(ratio * 100) / 100, need, size });
    }
  });

  if (lowContrast.length) {
    lowContrast.sort((a, b) => a.ratio - b.ratio);
    add('P0', '对比度', `正文需 ≥4.5:1，大字号 ≥3:1。命中 ${lowContrast.length} 处`, lowContrast.map((x) => `${x.el} → ${x.ratio}:1（需 ${x.need}）`), lowContrast.length);
  }
  if (gradientBgTexts.length) {
    add('P1', '渐变背景上的文字', '无法自动计算对比度，需人工核对（建议截图检查最浅处）', gradientBgTexts, gradientBgTexts.length);
  }

  /* ---------- 2. 触控目标 ---------- */
  const clickable = all.filter((el) => {
    const tag = el.tagName.toLowerCase();
    const role = el.getAttribute('role');
    return tag === 'a' || tag === 'button' || tag === 'input' || tag === 'select' || tag === 'textarea' || role === 'button' || role === 'link' || el.hasAttribute('onclick');
  });
  const smallTargets = [];
  const minTouch = innerWidth <= 640 ? 44 : 24; // WCAG 2.2 AA: 24px；移动端 44px
  clickable.forEach((el) => {
    if (!visible(el)) return;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (cs.display === 'inline') return;
    const transparentBg = !toRgb(cs.backgroundColor);
    const isTextLink = el.tagName === 'A' && transparentBg && parseFloat(cs.borderTopWidth || 0) === 0 && r.height < 32;
    if (isTextLink) return; // WCAG 2.2 对行内文字链接的行高豁免
    if (r.width < minTouch || r.height < minTouch) {
      smallTargets.push(`${label(el)} → ${Math.round(r.width)}×${Math.round(r.height)}`);
    }
  });
  if (smallTargets.length) {
    add('P0', '触控目标', `可点区域应 ≥${minTouch}×${minTouch}px。命中 ${smallTargets.length}/${clickable.length} 个`, smallTargets, smallTargets.length);
  }

  /* ---------- 3. 字号阶梯 ---------- */
  const sizes = [...fontSizes].filter((s) => s > 0).sort((a, b) => a - b);
  const gaps = [];
  for (let i = 1; i < sizes.length; i++) {
    const d = sizes[i] - sizes[i - 1];
    if (d < 2) gaps.push(`${sizes[i - 1]}→${sizes[i]}（差 ${Math.round(d * 10) / 10}px）`);
  }
  if (sizes.length > 6) add(sizes.length > 9 ? 'P1' : 'P2', '字号种数', `页面出现 ${sizes.length} 种字号（含图标文字），建议 ≤6 种`, sizes.map(String), sizes.length);
  if (gaps.length > 2) add('P1', '字号阶梯', `相邻字号差 <2px，肉眼无层级：${gaps.length} 处`, gaps, gaps.length);
  if (sizes.length && sizes[0] < 13) add('P1', '最小字号', `出现 ${sizes[0]}px 文字，移动端正文建议 ≥15px`, sizes.slice(0, 3).map(String), 1);
  if (weights.size > 3) add('P2', '字重种数', `用了 ${weights.size} 种字重，全站建议 ≤3 档`, [...weights].sort().map(String), weights.size);

  /* ---------- 4. 间距标尺 ---------- */
  const spacingValues = new Map();
  let offScale = 0;
  all.forEach((el) => {
    if (!visible(el)) return;
    const cs = getComputedStyle(el);
    ['marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'rowGap', 'columnGap'].forEach((k) => {
      const raw = cs[k];
      if (!raw || raw === 'auto' || raw === 'normal') return;
      const v = parseFloat(raw);
      if (!Number.isFinite(v) || v < 2) return;
      const key = Math.round(v * 10) / 10;
      spacingValues.set(key, (spacingValues.get(key) || 0) + 1);
      if (!onScale(key)) offScale++;
    });
  });
  const uniqueSpacing = [...spacingValues.keys()].sort((a, b) => a - b);
  if (uniqueSpacing.length > 8) {
    add(uniqueSpacing.length > 12 ? 'P1' : 'P2', '间距取值', `出现 ${uniqueSpacing.length} 种间距值，建议收敛到 4/8/12/16/24/32/48/64`, uniqueSpacing.slice(0, 12).map((v) => v + 'px'), uniqueSpacing.length);
  }
  if (offScale > 12) {
    add('P2', '间距脱离标尺', `${offScale} 处间距不在 4px 标尺上`, [], offScale);
  }

  /* ---------- 5. 圆角 / 阴影 / 渐变 ---------- */
  const radii = new Map();
  const shadows = new Map();
  let glowCount = 0;
  let gradientText = 0;
  let gradientBg = 0;

  all.forEach((el) => {
    if (!visible(el)) return;
    const cs = getComputedStyle(el);
    const rawRad = cs.borderTopLeftRadius || '0';
    const rad = rawRad.endsWith('%') ? 0 : parseFloat(rawRad) || 0;
    if (rad > 0) radii.set(rad, (radii.get(rad) || 0) + 1);
    const sh = cs.boxShadow;
    if (sh && sh !== 'none') {
      shadows.set(sh, (shadows.get(sh) || 0) + 1);
      const parts = sh.match(/-?\d+(\.\d+)?px/g) || [];
      if (parts.length >= 3) {
        const x = parseFloat(parts[0]);
        const y = parseFloat(parts[1]);
        const blur = parseFloat(parts[2]);
        if (Math.abs(x) < 1 && Math.abs(y) < 1 && blur > 8) glowCount++;
      }
    }
    if (cs.backgroundImage && cs.backgroundImage.includes('gradient')) gradientBg++;
    if (cs.webkitBackgroundClip === 'text' && cs.backgroundImage.includes('gradient')) gradientText++;
  });

  const bigRadius = [...radii.entries()].filter(([r]) => r >= 20);
  if (radii.size > 4) add('P2', '圆角种数', `出现 ${radii.size} 种圆角，建议控件/卡片/弹层各一档`, [...radii.keys()].sort((a, b) => a - b).map((v) => v + 'px'), radii.size);
  if (bigRadius.length && bigRadius.reduce((s, [, n]) => s + n, 0) > 2) {
    add('P1', '圆角过大', `≥20px 圆角使用 ${bigRadius.reduce((s, [, n]) => s + n, 0)} 次，形状失去语义`, bigRadius.map(([r, n]) => `${r}px ×${n}`), bigRadius.length);
  }
  if (shadows.size > 6) add('P2', '阴影层级', `出现 ${shadows.size} 种阴影，建议 ≤3 档`, [], shadows.size);
  if (glowCount) add('P1', '发光阴影', `${glowCount} 处零偏移彩色光晕，属装饰而非层次`, [], glowCount);
  if (gradientText) add('P0', '渐变文字', `${gradientText} 处文字使用渐变裁剪，可读性与对比度不可控`, [], gradientText);
  if (gradientBg > 6) add('P2', '渐变背景', `${gradientBg} 个元素使用渐变背景，确认每处都有物理依据`, [], gradientBg);

  /* ---------- 6. 状态线索 ---------- */
  const bodyText = document.body.innerText || '';
  const hasListLike = document.querySelectorAll('table, li, [class*="list-item"], [class*="listItem"]').length > 3;
  const emptyish = /暂无|没有数据|空空如也|nothing here/i.test(bodyText);
  const actionNearEmpty = /创建|新建|添加|去绑定|试试|导入/.test(bodyText);
  if (emptyish && !actionNearEmpty && hasListLike) add('P1', '空状态', '出现"暂无数据"类文案，但没有给下一步操作', [], 1);
  const imgsNoAlt = [...document.querySelectorAll('img')].filter((i) => visible(i) && !i.getAttribute('alt')).length;
  if (imgsNoAlt) add('P1', '图片缺 alt', `${imgsNoAlt} 张图片无 alt`, [], imgsNoAlt);
  const skeleton = document.querySelectorAll('[aria-busy="true"], .skeleton, [class*="skeleton"]').length;
  const spinOnly = [...document.querySelectorAll('*')].filter((e) => /loading|spinner/i.test(String(e.className)) && e.offsetParent).length;
  if (spinOnly && !skeleton) add('P2', '加载态', '只有转圈/遮罩，长列表建议骨架屏', [], spinOnly);
  const noFocus = (() => {
    const style = [...document.styleSheets].map((s) => { try { return [...s.cssRules].map((r) => r.cssText).join('\n'); } catch { return ''; } }).join('\n');
    return /outline\s*:\s*(none|0)/.test(style) && !/focus-visible/.test(style);
  })();
  if (noFocus) add('P0', '焦点可见性', '检测到 outline:none 且无 focus-visible 替代，键盘用户不可用', [], 1);

  /* ---------- 7. 模板结构与套话 ---------- */
  let equalCardSets = 0;
  const cardSamples = [];
  [...document.querySelectorAll('div,section,ul')].forEach((c) => {
    if (!visible(c)) return;
    const kids = [...c.children].filter((k) => visible(k) && (k.innerText || '').trim().length > 10);
    if (kids.length < 3) return;
    const rects = kids.map((k) => k.getBoundingClientRect());
    const w = Math.round(rects[0].width);
    const h = Math.round(rects[0].height);
    if (w < 80 || h < 60) return;
    const sameSize = rects.every((r) => Math.abs(r.width - w) < 2 && Math.abs(r.height - h) < 2);
    if (sameSize) {
      equalCardSets++;
      if (cardSamples.length < 4) cardSamples.push(`${kids.length} 个 ${w}×${h} 等大块：${c.tagName.toLowerCase()}.${String(c.className || '').split(' ')[0]}`);
    }
  });
  if (equalCardSets) add('P1', '等大卡片组', `检测到 ${equalCardSets} 组同尺寸图文块（图标+标题+文案模板）`, cardSamples, equalCardSets);

  const glassCount = all.filter((el) => visible(el) && /blur/.test(getComputedStyle(el).backdropFilter || '')).length;
  if (glassCount) add('P1', '玻璃拟态', `${glassCount} 个元素使用 backdrop-filter 模糊，多为装饰性用法`, [], glassCount);

  const cliche = bodyText.match(/赋能|一站式|闭环|革命性|无限可能|极致体验|抓手|全方位解决方案/g) || [];
  if (cliche.length) add('P1', '套话文案', `出现 ${cliche.length} 处空词（赋能/一站式/解锁无限可能等）`, [...new Set(cliche)], cliche.length);

  const heroGradient = [...document.querySelectorAll('body *')].some((el) => {
    if (!visible(el)) return false;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return cs.backgroundImage.includes('gradient') && r.width * r.height > innerWidth * innerHeight * 0.4;
  });
  if (heroGradient) add('P1', '大面积渐变底', '首屏 40% 以上区域使用渐变背景，通常与业务无关', [], 1);

  /* ---------- 8. 内容宽度 ---------- */
  const wideText = [];
  all.forEach((el) => {
    if (!hasDirectText(el) || !visible(el)) return;
    const r = el.getBoundingClientRect();
    const size = parseFloat(getComputedStyle(el).fontSize);
    if (!size || r.width < 40) return;
    const chPerLine = r.width / (size * 0.52);
    if (chPerLine > 95 && (el.textContent || '').length > 80) wideText.push(`${label(el)} → 约 ${Math.round(chPerLine)} 字符/行`);
  });
  if (wideText.length) add('P2', '行宽过长', `${wideText.length} 段文字每行超过 95 字符，阅读疲劳`, wideText, wideText.length);

  /* ---------- 评分（按阈值扣分并封顶，避免大页面被数量惩罚） ---------- */
  const bigRadiusCount = bigRadius.reduce((s, [, n]) => s + n, 0);
  const touchRatio = clickable.length ? smallTargets.length / clickable.length : 0;

  const contrastDed = Math.min(3, lowContrast.length * 0.5);
  const gradientTextDed = gradientText ? 1.5 : 0;
  const fontCountDed = sizes.length > 9 ? 2 : sizes.length > 6 ? 1 : 0;
  const gapDed = gaps.length > 2 ? 1 : 0;
  const minSizeDed = sizes.length && sizes[0] < 13 ? 1.5 : 0;
  const wideDed = wideText.length ? 0.5 : 0;
  const weightDed = weights.size > 4 ? 0.5 : 0;
  const spacingDed = uniqueSpacing.length > 8 ? Math.min(2, (uniqueSpacing.length - 8) * 0.4) : 0;
  const offScaleDed = offScale > 12 ? 1 : 0;
  const radiusTypeDed = radii.size > 4 ? 0.5 : 0;
  const bigRadiusDed = bigRadiusCount > 2 ? 1 : 0;
  const touchDed = touchRatio > 0.3 ? 2.5 : touchRatio > 0.15 ? 1.5 : touchRatio > 0 ? 0.5 : 0;
  const shadowDed = shadows.size > 6 ? 0.5 : 0;
  const glowDed = glowCount ? Math.min(2, glowCount * 0.1) : 0;
  const gradBgDed = gradientBg > 6 ? 0.5 : 0;
  const emptyDed = emptyish && !actionNearEmpty && hasListLike ? 1.5 : 0;
  const altDed = Math.min(1, imgsNoAlt * 0.2);
  const loadDed = spinOnly && !skeleton ? 1 : 0;
  const focusDed = noFocus ? 3 : 0;

  const dim = (...deds) => Math.max(0, 10 - Math.min(10, deds.reduce((a, b) => a + b, 0)));
  const clicheDed = Math.min(2, cliche.length * 0.25);
  const hierarchy = dim(contrastDed * 0.5, gradientTextDed * 0.5, fontCountDed * 0.5, equalCardSets ? 1.5 : 0, clicheDed);
  const type = dim(fontCountDed, gapDed, minSizeDed, wideDed, weightDed, cliche.length ? 0.5 : 0, bigRadiusCount > 2 ? 0.5 : 0);
  const color = dim(contrastDed, gradientTextDed, glowDed, gradBgDed, heroGradient ? 1 : 0);
  const density = dim(spacingDed, offScaleDed, radiusTypeDed, bigRadiusDed, touchDed, shadowDed, glassCount ? 1.5 : 0);
  const states = dim(emptyDed, altDed, loadDed, focusDed);
  const round1 = (n) => Math.round(n * 10) / 10;
  const total = round1(hierarchy + type + color + density + states);

  const report = {
    url: location.href,
    viewport: { w: innerWidth, h: innerHeight, dpr: devicePixelRatio },
    score: { total, hierarchy: round1(hierarchy), type: round1(type), color: round1(color), density: round1(density), states: round1(states) },
    verdict: total >= 40 ? '可上线' : total >= 30 ? '需打磨' : total >= 20 ? '需要重排' : '重做视觉',
    metrics: {
      fontSizes: sizes,
      weights: [...weights].sort(),
      spacing: uniqueSpacing,
      offScaleSpacing: offScale,
      radii: [...radii.keys()].sort((a, b) => a - b),
      shadowCount: shadows.size,
      clickables: clickable.length,
      smallTargets: smallTargets.length,
      lowContrast: lowContrast.length,
    },
    findings: findings.sort((a, b) => a.level.localeCompare(b.level)),
    generatedAt: new Date().toISOString(),
  };

  window.__UI_AUDIT__ = report;
  try {
    console.group(`%cUI 审计 ${total}/50 · ${report.verdict}`, 'font-weight:700');
    console.log(`层级 ${report.score.hierarchy} / 排版 ${report.score.type} / 色彩 ${report.score.color} / 密度 ${report.score.density} / 状态 ${report.score.states}`);
    findings.forEach((f) => console.log(`[${f.level}] ${f.rule} ×${f.count}`, f.detail, f.samples));
    console.log('完整数据：window.__UI_AUDIT__（可 JSON.stringify 复制）');
    console.groupEnd();
  } catch (e) {
    /* console 不可用时静默 */
  }
  return report;
})();
