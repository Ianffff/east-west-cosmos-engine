import React, { useState } from 'react';
import type {
  CosmosSnapshot,
  LifeFireSignatureV3,
  PersonalNatalProfileV4,
  WuXing,
} from '../../../types/cosmos.schema';
import { WUXING_META, WUXING_ORDER } from '../../ui/cosmosClient';
import {
  buildPlainLifeFirePortrait,
  isInfantOrChildAtReference,
  isInfantUnderOneYear,
  type ViewMode,
} from '../../ui/plainLanguage';
import { BaZiPillarsCard } from '../ResonanceRadar/BaZiPillarsCard';
import { BalanceNeedPanel } from '../ResonanceRadar/BalanceNeedPanel';
import { PlanetResonanceBars } from '../ResonanceRadar/PlanetResonanceBars';
import '../ResonanceRadar/ResonanceRadar.css';
import { LifeFire4DCanvas } from './LifeFire4DCanvas';
import { NatalBasicProfilePanel } from './NatalBasicProfilePanel';
import './LifeFire.css';

interface LifeFireSectionProps {
  snapshot: CosmosSnapshot;
  lifeFire: LifeFireSignatureV3;
  natalProfile?: PersonalNatalProfileV4;
  currentFieldPercentages: Record<WuXing, number> | null;
  referenceUtcIso?: string;
  onOpenPoster?: () => void;
  /** V5.1 global view mode ('simple' Screen 1+2 plain-language flow vs 'pro' full observatory) */
  viewMode?: ViewMode;
}

export const LifeFireSection: React.FC<LifeFireSectionProps> = ({
  snapshot,
  lifeFire,
  natalProfile,
  currentFieldPercentages,
  referenceUtcIso,
  onOpenPoster,
  viewMode = 'pro',
}) => {
  const isSimple = viewMode === 'simple';
  const [showDetails, setShowDetails] = useState<boolean>(false);
  const { bazi, quantification, resonanceProfiles, balanceNeed, wheelAlignment } = snapshot.layer2;
  const { layerBreakdown } = quantification;

  if (isSimple && natalProfile) {
    const isNurturing = isInfantOrChildAtReference(snapshot.layer1.time.utcIso, referenceUtcIso);
    const isUnderOne = isInfantUnderOneYear(snapshot.layer1.time.utcIso, referenceUtcIso);
    const plain = buildPlainLifeFirePortrait(snapshot, lifeFire, natalProfile, { isNurturing });
    return (
      <div className="simple-identity-flow">
        {/* Screen 1: 我是谁 — Pure 4D Life Fire + Persona Title + 3 Plain Tags + <=60-char Portrait + Share Poster CTA */}
        <div className="simple-hero-card">
          <div className="simple-hero-canvas-col">
            <LifeFire4DCanvas signature={lifeFire} minimal />
          </div>
          <div className="simple-hero-copy-col">
            <span className="simple-hero-kicker">
              {isNurturing ? '宝宝的专属能量图腾' : '你的专属能量图腾'}
            </span>
            <h3 className="serif simple-hero-title">{lifeFire.title}</h3>
            <div className="simple-hero-tags" aria-label="核心性格标签">
              {plain.traitTags.map((tag, idx) => (
                <span
                  key={`tag-${idx}`}
                  className={`simple-hero-tag ${idx === 0 ? 'is-primary' : ''}`}
                >
                  {tag}
                </span>
              ))}
            </div>
            <p className="simple-hero-portrait">{plain.shortPortrait}</p>
            {onOpenPoster && (
              <div className="simple-hero-actions">
                <button
                  type="button"
                  className="obs-btn simple-poster-primary-btn"
                  onClick={onOpenPoster}
                >
                  ✦ 生成我的专属分享海报
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Screen 2: 我的核心特点 — 2 Core Strengths + 1 Blindspot Front-Facing */}
        <NatalBasicProfilePanel
          key={`simple-${lifeFire.fingerprintCode}`}
          profile={natalProfile}
          balanceNeed={balanceNeed}
          viewMode="simple"
          isNurturing={isNurturing}
          isUnderOne={isUnderOne}
        />
      </div>
    );
  }

  return (
    <div className="obs-panel obs-panel-bronze lifefire-root">
      <div className="obs-panel-header lifefire-header">
        <h3 className="obs-panel-title">
          <span>生命之火 · 四维星体与五行能量场</span>
          <span className="source-tag-pill source-tag-symbolic">{lifeFire.tag}</span>
        </h3>
        <span className="lifefire-bazi-strip mono">{lifeFire.baziPillarsLabel}</span>
      </div>

      <div className="obs-panel-body lifefire-body">
        {/* Hero Pure 4D Fine Aurora Silk Canvas */}
        <LifeFire4DCanvas signature={lifeFire} />

        {/* Poetic Temperament Readout + 5-Element Mineral Strip */}
        <div className="lifefire-summary-grid">
          <div className="lifefire-narrative">
            <div className="lifefire-title-row">
              <h4 className="serif lifefire-name">{lifeFire.title}</h4>
              <span className="pill-tag pill-celadon">{lifeFire.temperamentTag}</span>
              {onOpenPoster && (
                <button
                  type="button"
                  className="obs-btn lifefire-poster-cta"
                  onClick={onOpenPoster}
                >
                  ✦ 生成 9:16 生命之火海报
                </button>
              )}
            </div>
            <p className="lifefire-desc">{lifeFire.poeticDescription}</p>
          </div>

          <div className="lifefire-wx-bars" aria-label="本命五行占比">
            {WUXING_ORDER.map((el) => {
              const meta = WUXING_META[el];
              const pct = lifeFire.weights[el];
              return (
                <div key={el} className="lifefire-wx-row">
                  <span className="lifefire-wx-cn serif" style={{ color: meta.color }}>
                    {meta.cn}
                  </span>
                  <div className="lifefire-wx-track">
                    <div
                      className="lifefire-wx-fill"
                      style={{
                        width: `${Math.min(100, pct * 2.4)}%`,
                        background: meta.color,
                      }}
                    />
                  </div>
                  <span className="lifefire-wx-pct mono">{pct.toFixed(1)}%</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* V4.2 Personal Natal Basic Profile (Identity Card + 8-Dimension Energy Grid) */}
        {natalProfile && (
          <NatalBasicProfilePanel
            key={lifeFire.fingerprintCode}
            profile={natalProfile}
            balanceNeed={balanceNeed}
            viewMode="pro"
          />
        )}

        {/* Collapsible Expert Details Drawer (BaZi Pillars, 4-Layer Quantification, Resonance & Balance) */}
        <div className="lifefire-details-drawer">
          <button
            type="button"
            className="details-drawer-toggle"
            aria-expanded={showDetails}
            onClick={() => setShowDetails((v) => !v)}
          >
            {showDetails
              ? '▾ 收起四柱八字、五行量化与星体共振明细'
              : '▸ 查看四柱八字、五行量化与星体共振明细'}
          </button>

          {showDetails && (
            <div className="lifefire-details-stack">
              <BaZiPillarsCard bazi={bazi} wheelAlignment={wheelAlignment} />

              <div className="dual-dimension-grid">
                <PlanetResonanceBars resonanceProfiles={resonanceProfiles} />
                <BalanceNeedPanel balanceNeed={balanceNeed} quantification={quantification} />
              </div>

              <div className="lifefire-breakdown-card">
                <div className="lifefire-breakdown-head">
                  <strong>四层五行量化明细</strong>
                  <span className="pill-tag">
                    {layerBreakdown.isSeasonalEarthMonth
                      ? '四季土月余气平滑 1.25×'
                      : '标准月令旺衰'}
                  </span>
                </div>
                <div className="table-scroll-wrap">
                  <table className="breakdown-table">
                    <thead>
                      <tr>
                        <th>五行</th>
                        <th>藏干后</th>
                        <th>月令旺衰后</th>
                        <th>通根合冲后</th>
                        <th>本命占比</th>
                        {currentFieldPercentages && <th>当前岁运场</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {WUXING_ORDER.map((el) => {
                        const meta = WUXING_META[el];
                        return (
                          <tr key={el}>
                            <td>
                              <strong style={{ color: meta.color }}>{meta.cn}</strong>
                            </td>
                            <td className="mono">{layerBreakdown.afterHiddenStems[el].toFixed(2)}</td>
                            <td className="mono">
                              {layerBreakdown.afterSeasonalStrength[el].toFixed(2)}
                            </td>
                            <td className="mono">
                              {layerBreakdown.afterRootAndBranchRelations[el].toFixed(2)}
                            </td>
                            <td className="mono" style={{ color: 'var(--accent-bronze)' }}>
                              {quantification.normalizedPercentages[el].toFixed(1)}%
                            </td>
                            {currentFieldPercentages && (
                              <td className="mono" style={{ color: '#74b5a4' }}>
                                {currentFieldPercentages[el].toFixed(1)}%
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
