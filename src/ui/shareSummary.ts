import type { CosmosClientBundle } from './cosmosClient';

export interface ShareSummaryOptions {
  shareUrl?: string;
}

const NURTURING_DIM_SUMMARY_TITLE: Readonly<Record<string, string>> = {
  career: '成长潜质',
  wealth: '日常滋养',
  vitality: '体能底气',
  emotion: '情绪敏感度',
  logic: '感知思考',
  talent: '原生禀赋',
  social: '亲友缘分',
  resilience: '身心恢复力',
};

/**
 * Formats a concise, calm, WeChat & Xiaohongshu-ready text summary of the user's cosmos portrait.
 * Strictly upholds non-fatalistic, non-medical, non-investment, zero-code-jargon boundaries.
 */
export function buildShareableCosmosSummary(
  bundle: CosmosClientBundle,
  options: ShareSummaryOptions = {},
): string {
  const { lifeFireV3, natalProfileV4, rhythmV3 } = bundle;
  const { identity, dimensions, topStrengthIds } = natalProfileV4;
  const lifeStage = rhythmV3.observationGuard?.lifeStage ?? 'adult';
  const isNurturing = lifeStage === 'infant_child';

  const topDims = topStrengthIds
    .map((id) => dimensions.find((d) => d.id === id))
    .filter((d): d is NonNullable<typeof d> => Boolean(d));
  const topStrengthLine =
    topDims.length > 0
      ? topDims
          .map((d, idx) => {
            const prefix = idx === 0 ? '①' : '②';
            if (isNurturing) {
              const safeTitle = NURTURING_DIM_SUMMARY_TITLE[d.id] ?? d.titleCn;
              return `${prefix} ${safeTitle} ${d.score}分`;
            }
            return `${prefix} ${d.titleCn} ${d.score}分（${d.styleArchetype}）`;
          })
          .join(' · ')
      : '';

  const peakWindow =
    rhythmV3.windows.find((w) => w.isAnnualPeak) ?? rhythmV3.windows[0] ?? null;
  const peakFocus = peakWindow?.synthesisV35?.convergence?.primaryFocus ?? null;

  const lines: string[] = [
    '✦ 乾坤星穹 · 个人时空图谱摘要',
    `【生命之火】${lifeFireV3.title}（${lifeFireV3.temperamentTag}）`,
    `【本命基本盘】${identity.dayMasterLabel} ｜ ${identity.ziweiCoreLabel} ｜ ${identity.westernBigThreeLabel} ｜ ${identity.personalKuaLabel}`,
  ];

  if (topStrengthLine) {
    lines.push(`${isNurturing ? '【原生禀赋亮点】' : '【核心长板】'}${topStrengthLine}`);
  }

  if (lifeStage === 'pre_birth') {
    lines.push(
      `【观测区间提示】${rhythmV3.observationGuard?.noticeTitle ?? '所选观测区间早于出生日期（尚未出生）'}`,
    );
  } else if (peakWindow) {
    lines.push(
      `${isNurturing ? '【成长照护窗口】' : '【年度最强窗口】'}${peakWindow.fullSpanLabel} · ${peakWindow.hookTitle}（共振 ${peakWindow.personalRelevanceScore}/100）`,
    );
    if (peakFocus) {
      lines.push(`【多脉同频聚焦】${peakFocus.headline}（${peakFocus.stateLabel}）`);
    }
  }

  lines.push('— 纯本地天文星历推演，生辰绝不上传服务器；仅供理性自我觉察与节律参考');

  const url = options.shareUrl?.trim();
  if (url && !/^https?:\/\/(?:127\.0\.0\.1|localhost|192\.168\.|10\.)/.test(url)) {
    lines.push(`体验入口：${url}`);
  }

  return lines.join('\n');
}

/**
 * Copies text to clipboard with a reliable fallback for WeChat iOS/Android in-app WebView.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback for restricted WebViews (e.g. WeChat)
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
