import type { LifeFireSignatureV3, WuXing } from '../../types/cosmos.schema';
import type { CosmosClientBundle } from './cosmosClient';
import { WUXING_META, WUXING_ORDER } from './cosmosClient';
import {
  buildPlainLifeFirePortrait,
  buildPlainWindowFocusHint,
  classifyPlainWindowStance,
  sanitizePlainArchetype,
  toPlainWindowHook,
} from './plainLanguage';
import { generateQrMatrix } from './qrMatrix';

export const POSTER_WIDTH = 1080;
export const POSTER_HEIGHT = 1920;
export const DEFAULT_PUBLIC_SHARE_URL = 'https://qkxq.famli.cn/';

/**
 * Sanitizes poster download filename by removing `:`, `/`, `\`, parens, dots, and whitespace
 * (fixes V4.8 residual filename issue on macOS/Windows/iOS).
 */
export function sanitizePosterFilename(rawSeed: string): string {
  const safeSlug = rawSeed
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `qiankun-xingqiong-poster-${safeSlug || 'share'}.png`;
}

const NURTURING_DIM_TITLES: Readonly<Record<string, { titleCn: string; archetype: string }>> = {
  career: { titleCn: '成长潜质', archetype: '循序舒展 · 稳步积蓄' },
  wealth: { titleCn: '日常滋养', archetype: '规律起居 · 温润打底' },
  vitality: { titleCn: '体能底气', archetype: '元气充盈 · 节奏护养' },
  emotion: { titleCn: '情绪感知', archetype: '细腻敏锐 · 安心依恋' },
  logic: { titleCn: '感官思考', archetype: '清亮好奇 · 温和启蒙' },
  talent: { titleCn: '原生禀赋', archetype: '天然灵气 · 自由生长' },
  social: { titleCn: '亲友缘分', archetype: '温情呼应 · 家庭护持' },
  resilience: { titleCn: '身心复原', archetype: '静谧好眠 · 柔韧蓄能' },
};

const WX_RGB: Record<WuXing, readonly [number, number, number]> = {
  wood: [104, 198, 152],
  fire: [238, 134, 94],
  earth: [224, 186, 110],
  metal: [220, 228, 240],
  water: [100, 174, 236],
};

export interface SharePosterStrengthItem {
  titleCn: string;
  score: number;
  styleArchetype: string;
  accentHex: string;
}

export interface SharePosterModel {
  width: number;
  height: number;
  title: string;
  temperamentTag: string;
  /** V5.1: 3 everyday plain-language trait tags replacing raw topological fingerprint codes */
  traitTags?: [string, string, string];
  poeticSummary: string;
  fingerprintCode: string;
  dominantElement: WuXing;
  secondaryElement: WuXing;
  weights: Record<WuXing, number>;
  topStrengths: SharePosterStrengthItem[];
  peakWindowLabel: string;
  peakWindowSpan: string;
  peakWindowHeadline: string;
  /** V5.1: Clear semantic status label (🟢 顺风机会期 / 🟠 减速避坑期) replacing misleading scores */
  peakWindowStatusLabel?: string;
  peakWindowScore: number | null;
  peakFocusText: string | null;
  qrUrl: string;
  displayHost: string;
  footerNote: string;
}

function sanitizePublicShareUrl(rawUrl?: string): string {
  const trimmed = rawUrl?.trim();
  if (!trimmed || /^https?:\/\/(?:127\.0\.0\.1|localhost|192\.168\.|10\.|0\.0\.0\.0)/i.test(trimmed)) {
    return DEFAULT_PUBLIC_SHARE_URL;
  }
  return trimmed;
}

/**
 * Builds a strictly privacy-preserving 9:16 poster data model.
 * NEVER includes concrete birth year, month, day, hour, minute, or BaZi year GanZhi.
 */
export function buildSharePosterModel(
  bundle: CosmosClientBundle,
  options: { shareUrl?: string } = {},
): SharePosterModel {
  const { snapshot, lifeFireV3, natalProfileV4, rhythmV3, lifelongCurveV52 } = bundle;
  const lifeStage = rhythmV3.observationGuard?.lifeStage ?? 'adult';
  const minorSubStage = rhythmV3.observationGuard?.minorSubStage;
  const isYouthWindow = minorSubStage === 'youth_study';
  const isNurturingWindow = lifeStage === 'infant_child' && !isYouthWindow;
  // P2-1: Portrait & Top-2 Strengths reflect the person's actual present age (never flip adult to baby on birth-year drill-down)
  const isNatalChild =
    lifelongCurveV52?.currentAgeIndex !== null && lifelongCurveV52?.currentAgeIndex !== undefined
      ? lifelongCurveV52.currentAgeIndex < 12
      : isNurturingWindow;
  const plainPortrait = buildPlainLifeFirePortrait(snapshot, lifeFireV3, natalProfileV4, {
    isNurturing: isNatalChild,
  });

  const topStrengths: SharePosterStrengthItem[] = natalProfileV4.topStrengthIds
    .slice(0, 2)
    .map((id) => natalProfileV4.dimensions.find((d) => d.id === id))
    .filter((d): d is NonNullable<typeof d> => Boolean(d))
    .map((d) => {
      if (isNatalChild) {
        const safe = NURTURING_DIM_TITLES[d.id];
        return {
          titleCn: safe?.titleCn ?? d.titleCn,
          score: d.score,
          styleArchetype: safe?.archetype ?? '温润舒展 · 稳步成长',
          accentHex: d.accentHex,
        };
      }
      return {
        titleCn: d.titleCn,
        score: d.score,
        styleArchetype: sanitizePlainArchetype(d.styleArchetype) || d.titleCn,
        accentHex: d.accentHex,
      };
    });

  const peakWin = rhythmV3.windows.find((w) => w.isAnnualPeak) ?? rhythmV3.windows[0] ?? null;
  const peakStance = peakWin ? classifyPlainWindowStance(peakWin) : null;

  // For birth_year mode, keep only MM.dd – MM.dd span so birth year is never leaked onto the poster
  const safeWindowSpan = peakWin
    ? bundle.transitMode === 'birth_year'
      ? `${peakWin.shortSpanLabel}（共 ${peakWin.durationDays} 天）`
      : peakWin.fullSpanLabel
    : '平稳静观期';

  // P1-4: Accurately label drilled past/future years (e.g. "2052年最值得关注的关键期") instead of mislabeling as "今年"
  const realCurrentYear =
    lifelongCurveV52?.currentAgeIndex !== null && lifelongCurveV52?.currentAgeIndex !== undefined
      ? lifelongCurveV52.birthBaziYear + lifelongCurveV52.currentAgeIndex
      : new Date().getUTCFullYear();
  const birthYear = snapshot.layer1.input.year;
  const drilledNonBirthYear =
    bundle.focusedCalendarYear !== null &&
    bundle.focusedCalendarYear !== birthYear &&
    bundle.focusedCalendarYear !== realCurrentYear
      ? bundle.focusedCalendarYear
      : null;

  let peakWindowLabel: string;
  if (lifeStage === 'pre_birth') {
    peakWindowLabel = '纯粹天象背景参考';
  } else if (bundle.transitMode === 'birth_year') {
    peakWindowLabel = '出生首年重点照护期';
  } else if (drilledNonBirthYear !== null) {
    peakWindowLabel = isYouthWindow
      ? `${drilledNonBirthYear}年最值得关注的成长关键期`
      : isNurturingWindow
        ? `${drilledNonBirthYear}年年度照护重点期`
        : `${drilledNonBirthYear}年最值得关注的关键期`;
  } else if (isYouthWindow) {
    peakWindowLabel = '今年最值得关注的成长关键期';
  } else if (isNurturingWindow) {
    peakWindowLabel = '年度照护重点期';
  } else {
    peakWindowLabel = '今年最值得关注的关键期';
  }

  const qrUrl = sanitizePublicShareUrl(options.shareUrl);
  const displayHost = qrUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');

  return {
    width: POSTER_WIDTH,
    height: POSTER_HEIGHT,
    title: lifeFireV3.title,
    temperamentTag: plainPortrait.subtitle.slice(0, 18),
    traitTags: plainPortrait.traitTags,
    poeticSummary: plainPortrait.shortPortrait,
    fingerprintCode: lifeFireV3.fingerprintCode,
    dominantElement: lifeFireV3.dominantElement,
    secondaryElement: lifeFireV3.secondaryElement,
    weights: { ...lifeFireV3.weights },
    topStrengths,
    peakWindowLabel,
    peakWindowSpan: safeWindowSpan,
    peakWindowHeadline:
      lifeStage === 'pre_birth'
        ? '当前观测区间早于出生日期，仅作纯天象参考'
        : peakWin
          ? toPlainWindowHook(peakWin.hookTitle)
          : '平稳蓄能 · 节奏自主',
    // P1-4: 100% reuse page classifyPlainWindowStance(peakWin) — NEVER override yellow breakthrough to orange!
    peakWindowStatusLabel:
      lifeStage === 'pre_birth'
        ? '纯天象静观期'
        : (peakStance?.badge ?? '🟢 顺风机会期'),
    peakWindowScore: lifeStage === 'pre_birth' ? null : (peakWin?.personalRelevanceScore ?? null),
    peakFocusText:
      lifeStage === 'pre_birth' || !peakWin
        ? null
        : buildPlainWindowFocusHint(peakWin),
    qrUrl,
    displayHost,
    footerNote: '纯本地离线生成 · 生辰绝不上传 · 仅供理性自我觉察参考',
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapChineseLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const lines: string[] = [];
  let current = '';
  for (const ch of text) {
    const next = current + ch;
    if (ctx.measureText(next).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
      if (lines.length === maxLines - 1) break;
    } else {
      current = next;
    }
  }
  if (current) {
    if (lines.length === maxLines - 1) {
      let rest = text.slice(lines.join('').length);
      if (ctx.measureText(rest).width > maxWidth) {
        while (rest.length > 1 && ctx.measureText(`${rest}…`).width > maxWidth) {
          rest = rest.slice(0, -1);
        }
        rest = `${rest}…`;
      }
      lines.push(rest);
    } else {
      lines.push(current);
    }
  }
  return lines;
}

function drawFallbackLifeFireArtwork(
  ctx: CanvasRenderingContext2D,
  sig: LifeFireSignatureV3,
  cx: number,
  cy: number,
  radius: number,
): void {
  const dom = WX_RGB[sig.dominantElement];
  const sec = WX_RGB[sig.secondaryElement];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius * 0.96);
  g.addColorStop(0, `rgba(${dom[0]},${dom[1]},${dom[2]},0.34)`);
  g.addColorStop(0.5, `rgba(${sec[0]},${sec[1]},${sec[2]},0.14)`);
  g.addColorStop(1, 'rgba(8,10,15,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  for (const rb of sig.ribbons) {
    const rgb = WX_RGB[rb.element];
    ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(0.24 + rb.weightNorm * 0.35).toFixed(2)})`;
    ctx.lineWidth = 1.6 + rb.weightNorm * 1.4;
    ctx.beginPath();
    const steps = 120;
    for (let i = 0; i <= steps; i += 1) {
      const u = (i / steps) * Math.PI * 2;
      const rScale = radius * (0.42 + rb.shell * 0.24) * (1 + Math.sin(u * sig.lobeHarmonic + rb.phase) * 0.14);
      const px = cx + Math.cos(u * sig.knotP + rb.lonAnchorRad) * rScale;
      const py = cy + Math.sin(u * sig.knotQ + rb.basePhi) * rScale * 0.88;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  const core = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius * 0.24);
  core.addColorStop(0, 'rgba(255,252,240,0.92)');
  core.addColorStop(0.4, `rgba(${dom[0]},${dom[1]},${dom[2]},0.45)`);
  core.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export interface RenderPosterOptions {
  shareUrl?: string;
  liveLifeFireCanvas?: HTMLCanvasElement | null;
}

/**
 * Renders the complete 1080x1920 (9:16) black-gold observatory share poster onto a Canvas 2D context.
 */
export function renderCosmosPosterToCanvas(
  canvas: HTMLCanvasElement,
  bundle: CosmosClientBundle,
  options: RenderPosterOptions = {},
): SharePosterModel {
  const model = buildSharePosterModel(bundle, { shareUrl: options.shareUrl });
  canvas.width = model.width;
  canvas.height = model.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return model;

  const W = model.width;
  const H = model.height;
  const domRgb = WX_RGB[model.dominantElement];
  const secRgb = WX_RGB[model.secondaryElement];

  // 1. Deep Obsidian Base + Subtle Dual-Element Atmospheric Wash
  ctx.fillStyle = '#07090d';
  ctx.fillRect(0, 0, W, H);

  const topWash = ctx.createRadialGradient(W * 0.5, 620, 40, W * 0.5, 620, 760);
  topWash.addColorStop(0, `rgba(${domRgb[0]},${domRgb[1]},${domRgb[2]},0.16)`);
  topWash.addColorStop(0.55, `rgba(${secRgb[0]},${secRgb[1]},${secRgb[2]},0.06)`);
  topWash.addColorStop(1, 'rgba(7,9,13,0)');
  ctx.fillStyle = topWash;
  ctx.fillRect(0, 0, W, H);

  // Subtle starfield dust (deterministic golden-angle scatter)
  for (let i = 0; i < 84; i += 1) {
    const x = ((i * 397 + 113) % (W - 80)) + 40;
    const y = ((i * 613 + 79) % (H - 120)) + 60;
    const r = 0.7 + (i % 3) * 0.55;
    ctx.fillStyle = `rgba(244, 232, 204, ${(0.12 + (i % 5) * 0.05).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Editorial Observatory Print Frame (Double Hairline Bronze Border + Corner Vernier Marks)
  ctx.strokeStyle = 'rgba(210, 174, 112, 0.36)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 42, 42, W - 84, H - 84, 24);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(210, 174, 112, 0.14)';
  ctx.lineWidth = 1;
  drawRoundedRect(ctx, 56, 56, W - 112, H - 112, 18);
  ctx.stroke();

  // 3. Top Masthead Seal
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#d2ae70';
  ctx.font = '500 22px "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.fillText('✦  个人宇宙生命之火印记  ✦', W / 2, 112);

  ctx.fillStyle = '#f8f2e4';
  ctx.font = '700 62px "Noto Serif SC", "Songti SC", Georgia, serif';
  ctx.fillText('乾 坤 星 穹', W / 2, 182);

  ctx.strokeStyle = 'rgba(210, 174, 112, 0.3)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 210, 234);
  ctx.lineTo(W / 2 + 210, 234);
  ctx.stroke();

  // 4. Centerpiece 4D Life Fire Astrolabe Aperture
  const artCx = W / 2;
  const artCy = 576;
  const artR = 286;

  // Outer brass astrolabe rings
  ctx.strokeStyle = 'rgba(210, 174, 112, 0.34)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(artCx, artCy, artR + 18, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(210, 174, 112, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(artCx, artCy, artR + 30, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 48; i += 1) {
    const a = (i / 48) * Math.PI * 2;
    const major = i % 6 === 0;
    const r0 = artR + 18;
    const r1 = major ? artR + 32 : artR + 24;
    ctx.strokeStyle = major ? 'rgba(226, 194, 132, 0.5)' : 'rgba(210, 174, 112, 0.2)';
    ctx.lineWidth = major ? 1.8 : 1;
    ctx.beginPath();
    ctx.moveTo(artCx + Math.cos(a) * r0, artCy + Math.sin(a) * r0);
    ctx.lineTo(artCx + Math.cos(a) * r1, artCy + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Circular clip for live 4D LifeFire canvas (or deterministic aurora fallback)
  ctx.save();
  ctx.beginPath();
  ctx.arc(artCx, artCy, artR, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#090c12';
  ctx.fillRect(artCx - artR, artCy - artR, artR * 2, artR * 2);

  const srcCanvas = options.liveLifeFireCanvas;
  const isFreshLiveCanvas = Boolean(
    srcCanvas &&
      srcCanvas.width > 0 &&
      srcCanvas.height > 0 &&
      (!srcCanvas.dataset?.lifefireCanvas ||
        srcCanvas.dataset.lifefireRendered === bundle.lifeFireV3.fingerprintCode),
  );
  if (srcCanvas && isFreshLiveCanvas) {
    // Center-square crop from live 4D canvas into circular frame
    const side = Math.min(srcCanvas.width, srcCanvas.height);
    const sx = (srcCanvas.width - side) / 2;
    const sy = (srcCanvas.height - side) / 2;
    ctx.drawImage(
      srcCanvas,
      sx,
      sy,
      side,
      side,
      artCx - artR * 1.06,
      artCy - artR * 1.06,
      artR * 2.12,
      artR * 2.12,
    );
  } else {
    drawFallbackLifeFireArtwork(ctx, bundle.lifeFireV3, artCx, artCy, artR);
  }
  ctx.restore();

  // 5. Poetic Persona Title, 3 Plain Trait Tags & Plain-Language Quote (Zero technical codes/jargon)
  ctx.textAlign = 'center';
  ctx.fillStyle = '#faf3e4';
  ctx.font = '700 50px "Noto Serif SC", "Songti SC", Georgia, serif';
  ctx.fillText(model.title, W / 2, 944);

  // 3 Plain Trait Tag Pills
  const tags = model.traitTags ?? [model.temperamentTag];
  ctx.font = '600 22px "PingFang SC", sans-serif';
  const pillWidths = tags.map((t) => Math.min(280, ctx.measureText(t).width + 40));
  const pillGap = 16;
  const totalPillsW = pillWidths.reduce((a, b) => a + b, 0) + pillGap * Math.max(0, tags.length - 1);
  let pillX = W / 2 - totalPillsW / 2;
  tags.forEach((tag, idx) => {
    const pw = pillWidths[idx]!;
    ctx.fillStyle = idx === 0 ? 'rgba(212, 175, 112, 0.16)' : 'rgba(104, 191, 168, 0.14)';
    ctx.strokeStyle = idx === 0 ? 'rgba(212, 175, 112, 0.48)' : 'rgba(104, 191, 168, 0.42)';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, pillX, 988, pw, 44, 22);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = idx === 0 ? '#f3ddb1' : '#8ee3cb';
    ctx.fillText(tag, pillX + pw / 2, 1011);
    pillX += pw + pillGap;
  });

  // Plain-language 2-line quote
  ctx.fillStyle = '#ddd5c4';
  ctx.font = '400 26px "PingFang SC", sans-serif';
  const descLines = wrapChineseLines(ctx, model.poeticSummary, 880, 2);
  descLines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, 1076 + idx * 38);
  });

  // Clean decorative mineral spectrum bar (pure visual energy aura, zero numeric code clutter)
  const wxStripX = 148;
  const wxStripW = W - 296;
  const wxY = 1164;
  let wxCurX = wxStripX;
  for (const el of WUXING_ORDER) {
    const pct = Math.max(0, model.weights[el] ?? 0);
    const segW = Math.max(20, (pct / 100) * wxStripW);
    ctx.fillStyle = WUXING_META[el].color;
    drawRoundedRect(ctx, wxCurX, wxY, Math.max(8, segW - 6), 8, 4);
    ctx.fill();
    wxCurX += segW;
  }

  // 6. Top-2 Natal Core Strengths Side-by-Side Plaques
  const cardPadX = 88;
  const cardGap = 24;
  const cardW = (W - cardPadX * 2 - cardGap) / 2;
  const cardY = 1214;
  const cardH = 200;

  model.topStrengths.forEach((st, idx) => {
    const cx0 = cardPadX + idx * (cardW + cardGap);
    ctx.fillStyle = 'rgba(18, 23, 34, 0.92)';
    ctx.strokeStyle = 'rgba(210, 174, 112, 0.44)';
    ctx.lineWidth = 1.6;
    drawRoundedRect(ctx, cx0, cardY, cardW, cardH, 18);
    ctx.fill();
    ctx.stroke();

    // Accent top bar
    ctx.fillStyle = st.accentHex || '#d2ae70';
    drawRoundedRect(ctx, cx0 + 22, cardY + 2, cardW - 44, 4, 2);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#d2ae70';
    ctx.font = '600 20px "PingFang SC", sans-serif';
    ctx.fillText(idx === 0 ? '★ 王牌天赋 ①' : '★ 王牌天赋 ②', cx0 + 26, cardY + 42);

    ctx.fillStyle = '#faf3e4';
    ctx.font = '700 32px "Noto Serif SC", "PingFang SC", serif';
    ctx.fillText(st.titleCn, cx0 + 26, cardY + 98);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#c8c0ae';
    ctx.font = '400 23px "PingFang SC", sans-serif';
    const archLines = wrapChineseLines(ctx, st.styleArchetype, cardW - 52, 1);
    ctx.fillText(archLines[0] ?? st.styleArchetype, cx0 + 26, cardY + 154);
  });

  // 7. Annual Key Period Card (Clear Semantic Opportunity/Caution Badge — Zero Misleading 98/100!)
  const winY = 1442;
  const winH = 182;
  const isCautionPoster = Boolean(
    model.peakWindowStatusLabel?.includes('🟠') ||
      model.peakWindowStatusLabel?.includes('避坑') ||
      model.peakWindowStatusLabel?.includes('休息') ||
      model.peakWindowStatusLabel?.includes('减负'),
  );
  const isBreakthroughPoster = Boolean(
    model.peakWindowStatusLabel?.includes('🟡') ||
      model.peakWindowStatusLabel?.includes('破局') ||
      model.peakWindowStatusLabel?.includes('过渡') ||
      model.peakWindowStatusLabel?.includes('磨合'),
  );
  ctx.fillStyle = 'rgba(16, 22, 31, 0.92)';
  ctx.strokeStyle = isCautionPoster
    ? 'rgba(222, 150, 82, 0.45)'
    : isBreakthroughPoster
      ? 'rgba(232, 194, 102, 0.48)'
      : 'rgba(104, 191, 168, 0.42)';
  ctx.lineWidth = 1.6;
  drawRoundedRect(ctx, cardPadX, winY, W - cardPadX * 2, winH, 18);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = isCautionPoster ? '#ebb072' : isBreakthroughPoster ? '#ebd088' : '#7ad4bc';
  ctx.font = '600 22px "PingFang SC", sans-serif';
  ctx.fillText(`✦ ${model.peakWindowLabel}`, cardPadX + 28, winY + 44);

  if (model.peakWindowStatusLabel) {
    ctx.textAlign = 'right';
    ctx.fillStyle = isCautionPoster ? '#f1b97c' : isBreakthroughPoster ? '#f6de9c' : '#89e4ca';
    ctx.font = '600 23px "PingFang SC", sans-serif';
    ctx.fillText(model.peakWindowStatusLabel, W - cardPadX - 28, winY + 44);
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#faf3e4';
  ctx.font = '700 30px "Noto Serif SC", "PingFang SC", serif';
  const hookLines = wrapChineseLines(ctx, model.peakWindowHeadline, W - cardPadX * 2 - 56, 1);
  ctx.fillText(hookLines[0] ?? model.peakWindowHeadline, cardPadX + 28, winY + 98);

  ctx.fillStyle = '#c9c1af';
  ctx.font = '400 22px "PingFang SC", sans-serif';
  const spanLine = model.peakFocusText
    ? `${model.peakWindowSpan}  ｜  ${model.peakFocusText}`
    : model.peakWindowSpan;
  const spanWrapped = wrapChineseLines(ctx, spanLine, W - cardPadX * 2 - 56, 1);
  ctx.fillText(spanWrapped[0] ?? spanLine, cardPadX + 28, winY + 144);

  // 8. Footer Colophon + Scannable QR Code Tile
  const footY = 1662;
  const qrTileSize = 176;
  const qrTileX = W - cardPadX - qrTileSize;
  const qrTileY = footY;

  ctx.fillStyle = '#f7f3ea';
  drawRoundedRect(ctx, qrTileX, qrTileY, qrTileSize, qrTileSize, 14);
  ctx.fill();

  const qrMatrix = generateQrMatrix(model.qrUrl);
  const quietModules = 3;
  const totalModules = qrMatrix.length + quietModules * 2;
  const modPx = qrTileSize / totalModules;
  ctx.fillStyle = '#11151e';
  for (let r = 0; r < qrMatrix.length; r += 1) {
    for (let c = 0; c < qrMatrix.length; c += 1) {
      if (qrMatrix[r]![c]) {
        ctx.fillRect(
          qrTileX + (c + quietModules) * modPx,
          qrTileY + (r + quietModules) * modPx,
          Math.ceil(modPx),
          Math.ceil(modPx),
        );
      }
    }
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#e7c88a';
  ctx.font = '600 28px "Noto Serif SC", "PingFang SC", serif';
  ctx.fillText('扫码生成你的专属生命之火', cardPadX, footY + 46);

  ctx.fillStyle = '#ece5d5';
  ctx.font = '500 24px "SFMono-Regular", Menlo, monospace';
  ctx.fillText(model.displayHost, cardPadX, footY + 94);

  ctx.fillStyle = '#999284';
  ctx.font = '400 20px "PingFang SC", sans-serif';
  ctx.fillText(model.footerNote, cardPadX, footY + 140);
  ctx.fillText('海报已自动隐去出生日期与时刻 · 保护个人隐私', cardPadX, footY + 170);

  return model;
}
