import React, { useMemo } from 'react';
import type {
  MetaphysicsFusionPayload,
  PhysicalAstroPayload,
} from '../../../types/cosmos.schema';
import { buildHistoricalThreeCultureComparison } from '../../engine/historicalContext';
import { BODY_DISPLAY_META } from '../../ui/cosmosClient';
import { GlossaryTerm } from './GlossaryTerm';

interface HistoricalEpochPanelProps {
  layer1: PhysicalAstroPayload;
  layer2: MetaphysicsFusionPayload;
}

export const HistoricalEpochPanel: React.FC<HistoricalEpochPanelProps> = ({
  layer1,
  layer2,
}) => {
  const comparison = useMemo(
    () => buildHistoricalThreeCultureComparison(layer1, layer2),
    [layer1, layer2],
  );

  const { easternSanyuan, westernJupiterSaturn, modernOuterPlanets, crossCultureSynthesis, tag } =
    comparison;

  return (
    <section className="historical-epoch-section" aria-label="三文明宏观时代与历史典籍对照">
      <div className="section-subhead">
        <div className="section-subhead-title">
          <h4>三文明时代背景 · 历史与典籍对照</h4>
          <span className="layer-badge layer-badge-2">{tag}</span>
        </div>
        <span className="section-subhead-note">
          以二十年、两百年与百年世代三套不同尺度的望远镜，看见自己所处的历史坐标
        </span>
      </div>

      <div className="historical-columns-grid">
        {/* Column 1: Eastern Sanyuan Jiuyun */}
        <article className="historical-card bronze">
          <div className="historical-card-head">
            <div>
              <span className="historical-kicker">
                东方 · <GlossaryTerm termKey="sanyuan">三元九运</GlossaryTerm>
              </span>
              <h5 className="historical-card-title">{easternSanyuan.eraTitle}</h5>
            </div>
            <span className="pill-tag pill-bronze">{easternSanyuan.periodLabel}</span>
          </div>

          <blockquote className="historical-citation">{easternSanyuan.classicalCitation}</blockquote>

          <ul className="historical-benchmark-list">
            {easternSanyuan.historicalBenchmarks.map((item, idx) => (
              <li key={`east-${idx}`} className="historical-benchmark-item">
                <span className="historical-benchmark-years mono">{item.rangeYears}</span>
                <div className="historical-benchmark-copy">
                  <strong>{item.civilizationEvent}</strong>
                  <span>{item.structuralTheme}</span>
                </div>
              </li>
            ))}
          </ul>

          <p className="historical-observation">{easternSanyuan.contemporaryObservation}</p>
        </article>

        {/* Column 2: Western Jupiter-Saturn Elemental Era */}
        <article className="historical-card bronze">
          <div className="historical-card-head">
            <div>
              <span className="historical-kicker">
                西方 · <GlossaryTerm termKey="great_conjunction">木土大合时代</GlossaryTerm>
              </span>
              <h5 className="historical-card-title">{westernJupiterSaturn.eraTitle}</h5>
            </div>
            <span className="pill-tag pill-bronze">{westernJupiterSaturn.periodLabel}</span>
          </div>

          <blockquote className="historical-citation">
            {westernJupiterSaturn.classicalCitation}
          </blockquote>

          <ul className="historical-benchmark-list">
            {westernJupiterSaturn.historicalBenchmarks.map((item, idx) => (
              <li key={`west-${idx}`} className="historical-benchmark-item">
                <span className="historical-benchmark-years mono">{item.rangeYears}</span>
                <div className="historical-benchmark-copy">
                  <strong>{item.civilizationEvent}</strong>
                  <span>{item.structuralTheme}</span>
                </div>
              </li>
            ))}
          </ul>

          <p className="historical-observation">{westernJupiterSaturn.contemporaryObservation}</p>
        </article>

        {/* Column 3: Modern Outer Planets Generational Layer */}
        <article className="historical-card">
          <div className="historical-card-head">
            <div>
              <span className="historical-kicker">现代 · 远行星世代背景</span>
              <h5 className="historical-card-title">{modernOuterPlanets.title}</h5>
            </div>
            <span className="pill-tag pill-cobalt">不入传统五行</span>
          </div>

          <p className="historical-observation">{modernOuterPlanets.summary}</p>

          <div className="outer-planet-list">
            {modernOuterPlanets.placements.map((item) => {
              const meta = BODY_DISPLAY_META[item.body];
              return (
                <div key={item.body} className="outer-planet-row">
                  <div className="outer-planet-row-head">
                    <strong style={{ color: meta.color }}>
                      {meta.glyph} {item.bodyCn}落{item.zodiacCn}
                    </strong>
                    <span className="mono">{item.apparentLongitudeDeg.toFixed(1)}°</span>
                  </div>
                  <p className="outer-planet-parallel">{item.historicalParallel}</p>
                  <span className="outer-planet-note">{item.nonWuXingNote}</span>
                </div>
              );
            })}
          </div>
        </article>
      </div>

      {/* Cross-Culture Synthesis Footer */}
      <div className="historical-synthesis-bar">
        <span className="source-tag-pill source-tag-symbolic">{tag}</span>
        <p>{crossCultureSynthesis}</p>
      </div>
    </section>
  );
};
