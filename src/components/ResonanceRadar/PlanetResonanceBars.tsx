import React from 'react';
import type {
  FivePlanetId,
  PlanetResonanceProfile,
} from '../../../types/cosmos.schema';
import {
  BODY_DISPLAY_META,
  FIVE_PLANETS_ORDER,
  WUXING_META,
} from '../../ui/cosmosClient';

interface PlanetResonanceBarsProps {
  resonanceProfiles: Record<FivePlanetId, PlanetResonanceProfile>;
}

const MAX_WEIGHT_DISPLAY = 2.0;

export const PlanetResonanceBars: React.FC<PlanetResonanceBarsProps> = ({
  resonanceProfiles,
}) => {
  const baselineLeftPct = (1.0 / MAX_WEIGHT_DISPLAY) * 100; // 50% marks 1.00x

  return (
    <div className="obs-panel">
      <div className="obs-panel-header">
        <h3 className="obs-panel-title">
          <span>五大行星共振权重</span>
          <span className="layer-badge layer-badge-2">维度一 · 敏感度</span>
        </h3>
        <span className="pill-tag pill-bronze">20% 占比 = 1.00× 基准线</span>
      </div>

      <div className="obs-panel-body">
        <p className="dimension-subtitle">
          表征本命盘对木/火/土/金/水五颗肉眼行星行运信号的<strong>放大与敏感倍率</strong>（由四层五行占比叠加出生时顺逆行与地平可见度微调），
          <strong>与右侧“调候喜忌”严格拆离，绝不等同于吉凶。</strong>
        </p>

        <div className="resonance-list">
          {FIVE_PLANETS_ORDER.map((planetId) => {
            const prof = resonanceProfiles[planetId];
            const meta = BODY_DISPLAY_META[planetId];
            const wx = WUXING_META[prof.element];
            const fillPct = Math.min(100, Math.max(4, (prof.resonanceWeight / MAX_WEIGHT_DISPLAY) * 100));

            return (
              <div key={planetId} className="resonance-item">
                <div className="resonance-item-head">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ color: meta.color, fontSize: 15 }}>{meta.glyph}</span>
                    <strong>
                      {meta.westernCn} · {prof.easternName}
                    </strong>
                    <span className="pill-tag" style={{ color: wx.color, borderColor: `${wx.color}55` }}>
                      {wx.cn} · {prof.elementPercentage.toFixed(1)}%
                    </span>
                  </span>
                  <span className="mono" style={{ color: 'var(--accent-bronze)', fontWeight: 600 }}>
                    {prof.resonanceWeight.toFixed(2)}×
                  </span>
                </div>

                <div className="resonance-bar-track" aria-label={`${meta.westernCn}共振权重 ${prof.resonanceWeight.toFixed(2)}倍`}>
                  <div
                    className="resonance-bar-fill"
                    style={{
                      width: `${fillPct}%`,
                      background: `linear-gradient(90deg, ${wx.color}88 0%, ${wx.color} 100%)`,
                    }}
                  />
                  <div
                    className="resonance-baseline-marker"
                    style={{ left: `${baselineLeftPct}%` }}
                    title="1.00× 基准线（对应 20% 五行占比）"
                  />
                </div>

                <div className="resonance-item-sub">
                  <span>基础倍率 {prof.baseMultiplier.toFixed(2)}×</span>
                  <span>
                    顺逆微调 {prof.motionModifier >= 0 ? '+' : ''}
                    {prof.motionModifier.toFixed(2)} · 地平微调 {prof.horizonModifier >= 0 ? '+' : ''}
                    {prof.horizonModifier.toFixed(2)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div
          className="mono"
          style={{
            marginTop: 14,
            paddingTop: 10,
            borderTop: '1px solid var(--border-ink)',
            fontSize: 11,
            color: 'var(--text-muted)',
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <span>0.00×</span>
          <span>1.00×（20% 基准）</span>
          <span>2.00×+</span>
        </div>
      </div>
    </div>
  );
};
