import React from 'react';
import type { CosmosSnapshot, WuXing } from '../../../types/cosmos.schema';
import { BaZiPillarsCard } from './BaZiPillarsCard';
import { BalanceNeedPanel } from './BalanceNeedPanel';
import { PlanetResonanceBars } from './PlanetResonanceBars';
import { WuXingPentagramRadar } from './WuXingPentagramRadar';
import './ResonanceRadar.css';

interface ResonanceRadarSectionProps {
  snapshot: CosmosSnapshot;
  currentFieldPercentages: Record<WuXing, number> | null;
}

export const ResonanceRadarSection: React.FC<ResonanceRadarSectionProps> = ({
  snapshot,
  currentFieldPercentages,
}) => {
  const { bazi, quantification, resonanceProfiles, balanceNeed, wheelAlignment } = snapshot.layer2;

  return (
    <div className="act2-stack">
      {/* Four Pillars + Hidden Stems + QiZheng / Whole Sign */}
      <BaZiPillarsCard bazi={bazi} wheelAlignment={wheelAlignment} />

      {/* Pentagram Generation/Control Dual-Layer Radar + 4-Layer Breakdown */}
      <WuXingPentagramRadar
        quantification={quantification}
        currentFieldPercentages={currentFieldPercentages}
        currentTimeline={bazi.currentTimeline}
      />

      {/* Strictly Separated Dual Dimension Panels (Redline 4) */}
      <div className="dual-dimension-grid">
        <PlanetResonanceBars resonanceProfiles={resonanceProfiles} />
        <BalanceNeedPanel balanceNeed={balanceNeed} quantification={quantification} />
      </div>
    </div>
  );
};
