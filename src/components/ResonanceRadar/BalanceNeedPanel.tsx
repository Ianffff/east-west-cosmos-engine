import React from 'react';
import type {
  BalanceNeedProfile,
  DayMasterStrength,
  FiveElementQuantification,
  SeasonalClimate,
} from '../../../types/cosmos.schema';
import { WUXING_META, WUXING_ORDER } from '../../ui/cosmosClient';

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
  // Identify lowest-percentage element purely for transparent diagnostic explanation
  const lowestElement = [...WUXING_ORDER].sort(
    (a, b) => quantification.normalizedPercentages[a] - quantification.normalizedPercentages[b],
  )[0]!;
  const lowestMeta = WUXING_META[lowestElement];
  const lowestPct = quantification.normalizedPercentages[lowestElement];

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
            <span className="climate-metric-label">日主强弱判定 (dayMasterStrength)</span>
            <span className="climate-metric-val">
              {STRENGTH_LABELS[balanceNeed.dayMasterStrength]}
            </span>
            <span className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
              生扶占比 (印+比): {(balanceNeed.dayMasterSupportRatio * 100).toFixed(1)}%
            </span>
          </div>

          <div className="climate-metric-box">
            <span className="climate-metric-label">月令季节气候 (seasonalClimate)</span>
            <span className="climate-metric-val">
              {CLIMATE_LABELS[balanceNeed.seasonalClimate]}
            </span>
            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
              {balanceNeed.climateNote}
            </span>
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

        {/* Anti-Naive-Deficiency Guardrail Explanation (Redline 4) */}
        {balanceNeed.antiNaiveDeficiencyTriggered && (
          <div className="anti-naive-callout" role="note">
            <div className="anti-naive-title">
              <span className="layer-badge layer-badge-2">逻辑护栏</span>
              <span>为何占比最低的「{lowestMeta.cn}（{lowestPct.toFixed(1)}%）」不等于需要补足？</span>
            </div>
            <p className="anti-naive-text">
              机械的“缺啥补啥”会忽略季节气候与生克传导。当前命局中「{lowestMeta.cn}」虽量化占比最低（{lowestPct.toFixed(1)}%），但在综合日主强弱（{STRENGTH_LABELS[balanceNeed.dayMasterStrength]}）与气候状态（{balanceNeed.climateNote}）后，盲目补足「{lowestMeta.cn}」反而会加剧失衡（例如盛夏午月火炎土燥之局，木旺生火将火上浇油）。因此系统严格拒绝将其列入喜用五行，转而优先推荐「
              {balanceNeed.favorableElements.map((e) => WUXING_META[e].cn).join('、')}」进行调候平衡。
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
