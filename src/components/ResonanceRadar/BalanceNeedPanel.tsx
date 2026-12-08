import React from 'react';
import type {
  BalanceNeedProfile,
  DayMasterStrength,
  FiveElementQuantification,
  SeasonalClimate,
} from '../../../types/cosmos.schema';
import { WUXING_META, WUXING_ORDER } from '../../ui/cosmosClient';
import { formatSpecialPatternClimateLabel } from '../../ui/plainLanguage';

interface BalanceNeedPanelProps {
  balanceNeed: BalanceNeedProfile;
  quantification: FiveElementQuantification;
}

const STRENGTH_LABELS: Record<DayMasterStrength, string> = {
  very_weak: '极弱（需审势调衡）',
  weak: '偏弱（宜生扶稳固）',
  balanced: '中和（气候微调为主）',
  strong: '偏强（宜泄耗疏导）',
  very_strong: '极旺（忌再助长过亢）',
};

const CLIMATE_LABELS: Record<SeasonalClimate, string> = {
  cold_wet: '寒湿（冬令水旺 · 宜温润照拂）',
  cold_dry: '寒燥（冷肃偏燥 · 宜温润调候）',
  warm_damp: '温润（春木湿土 · 气候和畅）',
  hot_dry: '炎燥（盛夏火炎土燥 · 宜润泽降温）',
  mild_balanced: '平和（寒暖适中）',
};

export const BalanceNeedPanel: React.FC<BalanceNeedPanelProps> = ({
  balanceNeed,
  quantification,
}) => {
  // P0-2: Only cite elements explicitly rejected by balanceNeed (never an element in favorableElements)
  const rejectedElements = (
    balanceNeed.rejectedScarceElements && balanceNeed.rejectedScarceElements.length > 0
      ? balanceNeed.rejectedScarceElements
      : [...WUXING_ORDER]
          .sort((a, b) => quantification.normalizedPercentages[a] - quantification.normalizedPercentages[b])
          .filter((el) => !balanceNeed.favorableElements.includes(el) && balanceNeed.scores[el] <= 0)
  ).filter((el) => !balanceNeed.favorableElements.includes(el));

  const rejectedPrimary = rejectedElements[0] ?? null;
  const rejectedMeta = rejectedPrimary ? WUXING_META[rejectedPrimary] : null;
  const rejectedPct = rejectedPrimary ? quantification.normalizedPercentages[rejectedPrimary] : 0;
  const specialPattern = balanceNeed.specialPattern;
  const isSpecialChart = Boolean(specialPattern && specialPattern.type !== 'regular');

  const strengthDisplayLabel =
    specialPattern?.type === 'dominant_one'
      ? '极旺成势（顺旺泄秀为主）'
      : balanceNeed.isExcessiveResource
        ? '印重埋身（宜泄耗疏通）'
        : STRENGTH_LABELS[balanceNeed.dayMasterStrength];

  const guardrailReason = (() => {
    if (!rejectedMeta) return '';
    if (isSpecialChart && specialPattern) {
      return `当前命局进入「${specialPattern.labelCn}」特殊格局，须顺旺势取喜，若强行补足占比偏低的「${rejectedMeta.cn}」反而逆势破格`;
    }
    if (balanceNeed.seasonalClimate === 'hot_dry') {
      return `当前盛夏炎燥格局下，盲目补足「${rejectedMeta.cn}」易加剧燥热失衡（如火炎土燥之局木旺生火将火上浇油）`;
    }
    if (balanceNeed.seasonalClimate === 'cold_wet') {
      return `当前寒湿水旺格局下，盲目补足「${rejectedMeta.cn}」易加重阴寒滞重（如水冷金寒之局寒金再生冻水）`;
    }
    return `结合日主强弱（${strengthDisplayLabel}）与气候状态后，补足「${rejectedMeta.cn}」会打破原局扶抑与调候平衡`;
  })();

  return (
    <div className="obs-panel obs-panel-bronze">
      <div className="obs-panel-header">
        <h3 className="obs-panel-title">
          <span>调候与平衡需求面板</span>
          <span className="layer-badge layer-badge-2">维度二 · 扶抑调候</span>
        </h3>
        {balanceNeed.antiNaiveDeficiencyTriggered ? (
          <span className="pill-tag pill-celadon">反「缺啥补啥」已触发</span>
        ) : (
          <span className="pill-tag">日主强弱 + 寒暖燥湿综合判定</span>
        )}
      </div>

      <div className="obs-panel-body">
        <p className="dimension-subtitle">
          独立于五行占比与行星共振倍率，由<strong>日主强弱（扶抑）</strong>与<strong>月令寒暖燥湿（调候）</strong>综合导出能量平衡偏好（-1.0 忌用 ~ +1.0 喜用）。
        </p>

        {/* Strength & Climate Metrics */}
        <div className="climate-summary-row">
          <div className="climate-metric-box">
            <span className="climate-metric-label">日主强弱判定</span>
            <span className="climate-metric-val">
              {strengthDisplayLabel}
            </span>
            <span className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
              生扶占比 (印+比，不含日干): {(balanceNeed.dayMasterSupportRatio * 100).toFixed(1)}%
            </span>
            {isSpecialChart && specialPattern && (
              <span style={{ fontSize: 11, color: '#d4b16a', marginTop: 2 }}>
                格局分流：{specialPattern.labelCn}
                {specialPattern.isQuasiFollow ? '（临界假从 · 双轨提示）' : ''}
              </span>
            )}
          </div>

          <div className="climate-metric-box">
            <span className="climate-metric-label">
              {isSpecialChart ? '特殊格局取喜原则' : '月令季节气候'}
            </span>
            <span className="climate-metric-val">
              {formatSpecialPatternClimateLabel(balanceNeed) ??
                CLIMATE_LABELS[balanceNeed.seasonalClimate]}
            </span>
            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
              {balanceNeed.climateNote}
            </span>
            {balanceNeed.tiaoHouReference && !isSpecialChart && (
              <span style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                {balanceNeed.tiaoHouReference.noteCn}
              </span>
            )}
          </div>
        </div>

        {/* Signed Diverging Preference Bars (-1 to +1) */}
        <div className="balance-diverging-list">
          {WUXING_ORDER.map((el) => {
            const score = balanceNeed.scores[el];
            const meta = WUXING_META[el];
            const clamped = Math.max(-1, Math.min(1, score));
            const halfWidthPct = Math.abs(clamped) * 50;
            const isPositive = clamped >= 0;
            const isFav = balanceNeed.favorableElements.includes(el);
            const isUnfav = balanceNeed.unfavorableElements.includes(el);

            return (
              <div key={el} className="balance-row">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <strong style={{ color: meta.color }}>{meta.cn}</strong>
                  <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                    {isFav ? '喜' : isUnfav ? '忌' : '平'}
                  </span>
                </span>

                <div className="diverging-track" aria-label={`${meta.cn}调候平衡分 ${score.toFixed(2)}`}>
                  <div className="diverging-zero-line" />
                  <div
                    className="diverging-bar"
                    style={{
                      left: isPositive ? '50%' : `${50 - halfWidthPct}%`,
                      width: `${Math.max(1.5, halfWidthPct)}%`,
                      background: isPositive ? '#64b39f' : '#c58a58',
                    }}
                  />
                </div>

                <span
                  className="mono"
                  style={{
                    textAlign: 'right',
                    color: isPositive ? '#74b5a4' : '#d49a4a',
                    fontWeight: 500,
                  }}
                >
                  {score >= 0 ? '+' : ''}
                  {score.toFixed(2)}
                </span>
              </div>
            );
          })}
        </div>

        {/* Grouped Favorable / Neutral / Unfavorable Pills */}
        <div className="balance-groups-row">
          <span className="pill-tag pill-celadon">
            喜用调候：
            {balanceNeed.favorableElements.length > 0
              ? balanceNeed.favorableElements.map((e) => WUXING_META[e].cn).join('、')
              : '无偏执'}
          </span>
          <span className="pill-tag">
            中性平和：
            {balanceNeed.neutralElements.length > 0
              ? balanceNeed.neutralElements.map((e) => WUXING_META[e].cn).join('、')
              : '无'}
          </span>
          <span className="pill-tag pill-amber">
            忌用过亢：
            {balanceNeed.unfavorableElements.length > 0
              ? balanceNeed.unfavorableElements.map((e) => WUXING_META[e].cn).join('、')
              : '无'}
          </span>
        </div>

        {/* Anti-Naive-Deficiency Guardrail Explanation (Redline 4 & P0-2 Safe) */}
        {balanceNeed.antiNaiveDeficiencyTriggered && rejectedMeta && (
          <div className="anti-naive-callout" role="note">
            <div className="anti-naive-title">
              <span className="layer-badge layer-badge-2">逻辑护栏</span>
              <span>为何占比偏低的「{rejectedMeta.cn}（{rejectedPct.toFixed(1)}%）」不等于需要补足？</span>
            </div>
            <p className="anti-naive-text">
              机械的“缺啥补啥”会忽略格局顺逆、季节气候与生克传导。当前命局中「{rejectedMeta.cn}」虽量化占比偏低（{rejectedPct.toFixed(1)}%），但{guardrailReason}。因此系统明确不将其列入喜用五行，转而优先推荐「
              {balanceNeed.favorableElements.map((e) => WUXING_META[e].cn).join('、')}」进行调候平衡。
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
