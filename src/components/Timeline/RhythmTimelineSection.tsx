import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DateTime } from 'luxon';
import type {
  ConvergenceStateV4,
  CosmosSnapshot,
  DisciplineChannelId,
  ExactAspectDeg,
  FivePlanetId,
  MultiDisciplineSynthesisV35,
  PersonalRhythmV3,
  WindowArchetype,
  XuanKongOverlayV4,
  XuanKongStarNumber,
  ZiWeiChartV35,
} from '../../../types/cosmos.schema';
import {
  BODY_DISPLAY_META,
  FIVE_PLANETS_ORDER,
  KNOWLEDGE_DICT,
  evaluateRhythmDayV3,
  formatUtcDateOnly,
  lookupClassicalDignity,
  type TransitWindowMode,
} from '../../ui/cosmosClient';
import './RhythmTimeline.css';

interface RhythmTimelineSectionProps {
  snapshot: CosmosSnapshot;
  rhythm: PersonalRhythmV3;
  referenceUtcIso: string;
  transitMode: TransitWindowMode;
  defaultShowFullDetails?: boolean;
  onChangeReferenceDate: (nextUtcIso: string) => void;
  onChangeTransitMode: (mode: TransitWindowMode) => void;
}

type WesternSubTab = 'retrogrades' | 'ingresses' | 'aspects';
type DisciplineTab = 'consensus' | DisciplineChannelId;

const SIHUA_BADGE_CLASS: Record<string, string> = {
  化禄: 'sihua-lu',
  化权: 'sihua-quan',
  化科: 'sihua-ke',
  化忌: 'sihua-ji',
};

const CONVERGENCE_STATE_CLASS: Record<ConvergenceStateV4, string> = {
  catalytic_flow: 'conv-flow',
  tension_calibration: 'conv-tension',
  dialectic_turning: 'conv-dialectic',
};

const XuanKongNinePalacePanel: React.FC<{ xuankong: XuanKongOverlayV4 }> = ({ xuankong }) => {
  const [viewLayer, setViewLayer] = useState<'transit' | 'period'>('transit');
  const [selectedPalaceNum, setSelectedPalaceNum] = useState<XuanKongStarNumber>(() => {
    const firstPref = xuankong.palaces.find((p) => p.state === 'favorable_active' && p.palaceNumber !== 5);
    return firstPref?.palaceNumber ?? 5;
  });

  useEffect(() => {
    const firstPref = xuankong.palaces.find((p) => p.state === 'favorable_active' && p.palaceNumber !== 5);
    setSelectedPalaceNum(firstPref?.palaceNumber ?? 5);
  }, [xuankong.liunianGanZhi, xuankong.liuyueGanZhi, xuankong.personalKuaNumber]);

  const activeCell =
    xuankong.palaces.find((p) => p.palaceNumber === selectedPalaceNum) ?? xuankong.palaces[4]!;

  return (
    <div className="rhythm-disc-panel rhythm-xk-panel" role="tabpanel">
      <div className="rhythm-disc-panel-head">
        <strong>
          玄空飞星 · {xuankong.periodLabel}
          {xuankong.specialComboBadge ? ` · ${xuankong.specialComboBadge}` : ''}
        </strong>
        <span className="mono">
          流年 {xuankong.annualCenterStarName}入中 · 流月 {xuankong.monthlyCenterStarName}入中 ·{' '}
          {xuankong.personalKuaLabel}
        </span>
      </div>

      <div className="rhythm-xk-toolbar">
        <span className="rhythm-xk-orient">传统洛书方位：上南下北 · 左东右西（点选任意宫位查看解读）</span>
        <div className="seg-group" role="group" aria-label="洛书九宫图层切换">
          <button
            type="button"
            className={`seg-btn ${viewLayer === 'transit' ? 'active' : ''}`}
            onClick={() => setViewLayer('transit')}
          >
            年 × 月飞星
          </button>
          <button
            type="button"
            className={`seg-btn ${viewLayer === 'period' ? 'active' : ''}`}
            onClick={() => setViewLayer('period')}
          >
            九运底盘
          </button>
        </div>
      </div>

      {/* Pure HTML + CSS Grid 3x3 Interactive LuoShu Nine-Palace Mini-Map (Zero SVG text overlap) */}
      <div className="rhythm-luoshu-grid" role="grid" aria-label="玄空洛书九宫飞星微图">
        {xuankong.palaces.map((cell) => {
          const isSelected = cell.palaceNumber === activeCell.palaceNumber;
          return (
            <button
              key={cell.palaceNumber}
              type="button"
              role="gridcell"
              aria-selected={isSelected}
              className={`rhythm-luoshu-cell state-${cell.state} ${isSelected ? 'selected' : ''}`}
              onClick={() => setSelectedPalaceNum(cell.palaceNumber)}
            >
              <div className="rhythm-ls-top">
                <span className="rhythm-ls-dir">
                  {cell.directionCn}·{cell.trigramCn}
                </span>
                <span className={`rhythm-ls-state state-${cell.state}`}>{cell.stateTag}</span>
              </div>
              <div className="rhythm-ls-stars mono">
                {viewLayer === 'transit' ? (
                  <>
                    <span>年{cell.annualStar}</span>
                    <span className="rhythm-ls-sep">·</span>
                    <span>月{cell.monthlyStar}</span>
                  </>
                ) : (
                  <span>九运 {cell.periodStar}星</span>
                )}
              </div>
              <div className="rhythm-ls-flags">
                {cell.isTaiSui && <span className="rhythm-ls-flag">太岁</span>}
                {cell.isSuiPo && <span className="rhythm-ls-flag">岁破</span>}
                {cell.isPersonalKuaMatch && <span className="rhythm-ls-flag flag-kua">命卦</span>}
                {!cell.isTaiSui && !cell.isSuiPo && !cell.isPersonalKuaMatch && cell.comboLabel && (
                  <span className="rhythm-ls-flag flag-combo">{cell.comboLabel.split(' · ')[0]}</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Palace Reading Card */}
      <div className="rhythm-xk-detail-card">
        <div className="rhythm-xk-detail-head">
          <strong>
            {activeCell.directionCn}（{activeCell.trigramCn}宫）· {activeCell.annualStarName} ×{' '}
            {activeCell.monthlyStarName}
          </strong>
          <span className={`rhythm-ls-state state-${activeCell.state}`}>{activeCell.stateTag}</span>
        </div>
        <div className="rhythm-ev-row">
          <span className="source-tag-pill source-tag-symbolic">[符号隐喻]</span>
          <span>{activeCell.symbolicNote}</span>
        </div>
        <div className="rhythm-ev-row">
          <span className="source-tag-pill source-tag-action">[行动参考]</span>
          <span>{activeCell.actionNote}</span>
        </div>
      </div>

      <div className="rhythm-disc-ref">
        {xuankong.hemisphereNote} ｜ {xuankong.classicalRef}
      </div>
    </div>
  );
};

const PanoramaConvergenceBlock: React.FC<{
  synthesis: MultiDisciplineSynthesisV35;
  isQuietDay?: boolean;
  onJumpToDiscipline: (tab: DisciplineTab) => void;
}> = ({ synthesis, isQuietDay = false, onJumpToDiscipline }) => {
  const { convergence, xuankongOverlay } = synthesis;
  const primary = convergence?.primaryFocus ?? null;
  const secondary = convergence?.secondaryFocus ?? null;

  return (
    <div className="rhythm-panorama-card">
      {/* V4.0 Multi-Discipline Convergence Focus Spotlight */}
      {primary ? (
        <div className={`rhythm-conv-spotlight ${CONVERGENCE_STATE_CLASS[primary.state]}`}>
          <div className="rhythm-conv-top">
            <div className="rhythm-conv-badges">
              <span className="rhythm-conv-eyebrow">重点关注 · 多脉同频焦点</span>
              <span className={`rhythm-conv-state-pill ${CONVERGENCE_STATE_CLASS[primary.state]}`}>
                {primary.stateLabel}
              </span>
            </div>
            <span className="rhythm-conv-score mono">收敛 {primary.score}/99</span>
          </div>
          <div className="rhythm-conv-headline">★ {primary.headline}</div>
          <p className="rhythm-conv-takeaway">{primary.oneLineTakeaway}</p>
          <div className="rhythm-conv-votes-mobile-summary">
            同频脉络：{primary.votes.map((v) => v.channelCn).join(' · ')}
          </div>
          <div className="rhythm-conv-votes" aria-label="同频印证学科列表">
            {primary.votes.map((v) => (
              <button
                key={`${v.channel}-${v.domain}`}
                type="button"
                className={`rhythm-conv-vote-chip pol-${v.polarity}`}
                onClick={() => onJumpToDiscipline(v.channel)}
                title={`${v.evidenceBrief}（点击展开原始依据）`}
              >
                <span>{v.badgeText}</span>
                <span aria-hidden="true">↗</span>
              </button>
            ))}
          </div>
          {secondary && (
            <div className="rhythm-conv-secondary">
              ▸ 次级同频 · {secondary.channelCount}/5 脉「{secondary.domainCn}」（{secondary.stateLabel} ·{' '}
              {secondary.score}/99）
            </div>
          )}
        </div>
      ) : (
        convergence && (
          <div className="rhythm-conv-dispersed">
            <span>○ {convergence.dispersedNote}</span>
          </div>
        )
      )}

      {/* Refined Running Panorama + Day Master Energy Baseline */}
      <div className="rhythm-panorama-top">
        <span className="rhythm-panorama-title">
          {isQuietDay ? '这一天你的八字与星象如何运转' : '此时空你的八字与星象如何运转'}
        </span>
        {convergence && (
          <span className="rhythm-panorama-tagline">底盘：{convergence.dayMasterBaselineLabel}</span>
        )}
      </div>
      <p className="rhythm-panorama-body">{synthesis.runningPanorama}</p>

      {/* 1-Line XuanKong Space-Time Quick Glance (Full 9-Palace Grid Stays Cleanly Inside 玄空飞星 Capsule) */}
      {xuankongOverlay && (
        <div className="rhythm-xk-glance-bar">
          <div className="rhythm-xk-glance-copy">
            <span className="rhythm-xk-glance-badge">🧭 玄空方位</span>
            <span>{xuankongOverlay.quickGlanceLine}</span>
          </div>
          <button
            type="button"
            className="rhythm-xk-glance-btn"
            onClick={() => onJumpToDiscipline('xuankong')}
          >
            九宫微图 ▸
          </button>
        </div>
      )}
    </div>
  );
};

const DisciplineProofStrip: React.FC<{
  synthesis: MultiDisciplineSynthesisV35;
  ziweiChart?: ZiWeiChartV35;
  activeTab: DisciplineTab;
  onSelectTab: (tab: DisciplineTab) => void;
}> = ({ synthesis, ziweiChart, activeTab, onSelectTab }) => {
  const [showExtraClusters, setShowExtraClusters] = useState<boolean>(false);
  const { baziDynamics, ziweiOverlay, westernOverlay, baguaSummary, xuankongOverlay, convergence } =
    synthesis;
  const annLu = ziweiOverlay.annualSiHua[0];
  const resonantChannels = new Set<DisciplineChannelId>(
    convergence?.primaryFocus?.activeChannels ?? [],
  );
  const topPref = xuankongOverlay?.preferredPalaces[0];
  const hex = baguaSummary.sovereignHexagram;
  const clusters = convergence?.overlapClusters ?? [];
  const coreClusterCount = clusters.length;
  const visibleClusters = showExtraClusters ? clusters : clusters.slice(0, 1);
  const extraClusters = clusters.slice(1);

  useEffect(() => {
    setShowExtraClusters(false);
  }, [baziDynamics.periodTenGods.liuyueLabel, westernOverlay.natalHouseNumber, coreClusterCount]);

  const pills: Array<{ id: DisciplineTab; title: string; sub: string; isConsensus?: boolean }> = [
    {
      id: 'consensus',
      title: '✦ 核心共识',
      sub: coreClusterCount > 0 ? `汇总 ${coreClusterCount} 处跨派重叠` : '五脉总览 · 节奏平和',
      isConsensus: true,
    },
    {
      id: 'bazi',
      title: '八字十神',
      sub: `${baziDynamics.periodTenGods.liuyueStemGod}当令 · ${baziDynamics.periodTenGods.liuyueLifeStage}`,
    },
    {
      id: 'ziwei',
      title: '紫微四化',
      sub: annLu ? `${annLu.star}禄入${annLu.natalPalace}` : ziweiOverlay.liunianMingNatalPalace,
    },
    {
      id: 'astro',
      title: '星盘落宫',
      sub: `第 ${westernOverlay.natalHouseNumber} 宫 · ${westernOverlay.transitPlanetCn}`,
    },
    {
      id: 'xuankong',
      title: '玄空飞星',
      sub: topPref ? `九运 · ${topPref.directionCn}宜专注` : '下元九运 · 洛书九宫',
    },
    {
      id: 'bagua',
      title: '五行八卦',
      sub: hex ? `${baguaSummary.trigram}卦 · ${hex.nameCn}` : `${baguaSummary.trigram}卦`,
    },
  ];

  return (
    <div className="rhythm-discipline-wrap" aria-label="五脉典籍合参印证">
      <div className="rhythm-discipline-head">
        <span className="rhythm-discipline-caption">
          五脉典籍合参 · 核心相同之处总览（默认汇总各派共识；点右侧单科可核验原盘与洛书九宫）：
        </span>
        <span className="source-tag-pill source-tag-symbolic">[符号隐喻]</span>
      </div>
      <div className="rhythm-discipline-pills" role="tablist" aria-label="五门学科共识与原盘印证标签">
        {pills.map((p) => {
          const isOpen = activeTab === p.id;
          const isResonant = !p.isConsensus && resonantChannels.has(p.id as DisciplineChannelId);
          return (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={isOpen}
              className={`rhythm-disc-pill ${p.isConsensus ? 'is-consensus-tab' : ''} ${isOpen ? 'active' : ''} ${isResonant ? 'is-resonant' : ''}`}
              onClick={() => onSelectTab(p.id)}
            >
              <div className="rhythm-disc-title-row">
                <span className="rhythm-disc-title">{p.title}</span>
                {p.isConsensus && <span className="rhythm-disc-summary-badge">总览</span>}
                {isResonant && <span className="rhythm-disc-sync-dot">● 同频</span>}
              </div>
              <span className="rhythm-disc-sub">{p.sub}</span>
            </button>
          );
        })}
      </div>

      {/* DEFAULT-OPEN UNIFIED CONSENSUS PANEL: Synthesizes all core overlaps across the 5 disciplines at a glance */}
      {activeTab === 'consensus' && (
        <div className="rhythm-disc-panel rhythm-consensus-panel" role="tabpanel">
          <div className="rhythm-consensus-verdict">
            <div className="rhythm-consensus-verdict-head">
              <strong>✦ 五脉合参核心结论</strong>
              <span className="rhythm-consensus-count-pill">
                {coreClusterCount > 0 ? `提炼出 ${coreClusterCount} 处核心交集` : '五脉分散平稳运行'}
              </span>
            </div>
            <p className="rhythm-consensus-verdict-text">
              {convergence?.unifiedConsensusSummary ??
                '此时空五门典籍各自独立运行，未形成高压叠加焦点，按你的日常节律稳步推进即可。'}
            </p>
          </div>

          {clusters.length > 0 ? (
            <div className="rhythm-overlap-clusters">
              {visibleClusters.map((cluster) => (
                <div
                  key={cluster.domain}
                  className={`rhythm-overlap-card tier-${cluster.tier} ${CONVERGENCE_STATE_CLASS[cluster.state]}`}
                >
                  <div className="rhythm-overlap-head">
                    <div className="rhythm-overlap-title-group">
                      <span className="rhythm-overlap-rank">重叠点 {cluster.rank}</span>
                      <strong className="rhythm-overlap-domain">{cluster.domainCn}</strong>
                    </div>
                    <div className="rhythm-overlap-badges">
                      <span className={`rhythm-overlap-tier tier-${cluster.tier}`}>
                        {cluster.tierLabel}
                      </span>
                      <span
                        className={`rhythm-conv-state-pill ${CONVERGENCE_STATE_CLASS[cluster.state]}`}
                      >
                        {cluster.stateLabel}
                      </span>
                    </div>
                  </div>

                  <div className="rhythm-overlap-common">
                    <span className="rhythm-overlap-common-label">核心相同之处</span>
                    <p>{cluster.sharedCoreSummary}</p>
                  </div>

                  <div className="rhythm-overlap-proofs" aria-label={`${cluster.domainCn}各派互证对照`}>
                    {cluster.proofLines.map((line) => (
                      <div key={`${cluster.domain}-${line.channel}`} className="rhythm-proof-row">
                        <span
                          className={`rhythm-proof-dot pol-${line.polarity}`}
                          aria-hidden="true"
                        />
                        <span className="rhythm-proof-channel">{line.channelCn}</span>
                        <span className="rhythm-proof-badge">{line.badgeText}</span>
                        <span className="rhythm-proof-desc">{line.plainTakeaway}</span>
                        <button
                          type="button"
                          className="rhythm-proof-drill"
                          onClick={() => onSelectTab(line.channel)}
                        >
                          原盘 ▸
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {extraClusters.length > 0 && (
                <button
                  type="button"
                  className="rhythm-extra-clusters-btn"
                  aria-expanded={showExtraClusters}
                  onClick={() => setShowExtraClusters((v) => !v)}
                >
                  {showExtraClusters
                    ? '▾ 收起其余跨派呼应'
                    : `▸ 查看另外 ${extraClusters.length} 处跨派重叠（${extraClusters.map((c) => c.domainCn).join(' · ')}）`}
                </button>
              )}
            </div>
          ) : (
            <div className="rhythm-dispersed-grid">
              <div className="rhythm-dispersed-item">
                <strong>八字十神</strong>
                <span>
                  {baziDynamics.periodTenGods.liuyueLabel}（{baziDynamics.periodTenGods.liuyueStemGod} ·{' '}
                  {baziDynamics.periodTenGods.liuyueLifeStage}）
                </span>
              </div>
              <div className="rhythm-dispersed-item">
                <strong>紫微四化</strong>
                <span>
                  流年入{ziweiOverlay.liunianMingNatalPalace}宫
                  {annLu ? ` · ${annLu.star}禄入${annLu.natalPalace}` : ''}
                </span>
              </div>
              <div className="rhythm-dispersed-item">
                <strong>星盘落宫</strong>
                <span>
                  {westernOverlay.transitPlanetCn}入第 {westernOverlay.natalHouseNumber} 宫（
                  {westernOverlay.natalHouseArena}）
                </span>
              </div>
              <div className="rhythm-dispersed-item">
                <strong>玄空飞星</strong>
                <span>{topPref ? `九运 · ${topPref.directionCn}宜专注` : '下元九运平和'}</span>
              </div>
              <div className="rhythm-dispersed-item">
                <strong>易学八卦</strong>
                <span>
                  {baguaSummary.postureLabel}
                  {hex ? ` · ${hex.nameCn}` : ''}
                </span>
              </div>
            </div>
          )}

          {/* Shared Space-Time & Day-Master Baseline Strip */}
          <div className="rhythm-consensus-footer">
            <div className="rhythm-consensus-baseline">
              <span>
                <strong>共通底盘：</strong>
                {convergence?.dayMasterBaselineLabel ?? baziDynamics.natalPatternLabel}
                {hex ? ` ｜ 消息卦：${hex.nameCn}（${hex.phaseLabel}）` : ''}
                {topPref ? ` ｜ 空间抓手：${topPref.directionCn}宜专注` : ''}
              </span>
            </div>
            {xuankongOverlay && (
              <button
                type="button"
                className="rhythm-consensus-xk-link"
                onClick={() => onSelectTab('xuankong')}
              >
                打开洛书九宫 ▸
              </button>
            )}
          </div>
        </div>
      )}

      {activeTab !== 'consensus' && (
        <div className="rhythm-back-consensus-bar">
          <button
            type="button"
            className="rhythm-back-consensus-btn"
            onClick={() => onSelectTab('consensus')}
          >
            ← 返回五脉核心共识总览
          </button>
        </div>
      )}

      {activeTab === 'bazi' && (
        <div className="rhythm-disc-panel" role="tabpanel">
          <div className="rhythm-disc-panel-head">
            <strong>{baziDynamics.natalPatternLabel}</strong>
            <span className="mono">
              {baziDynamics.periodTenGods.dayunLabel} · {baziDynamics.periodTenGods.liunianLabel}（
              {baziDynamics.periodTenGods.liunianStemGod}） · {baziDynamics.periodTenGods.liuyueLabel}（
              {baziDynamics.periodTenGods.liuyueStemGod}／{baziDynamics.periodTenGods.liuyueLifeStage}）
            </span>
          </div>
          <div className="rhythm-bazi-pillars-row">
            {baziDynamics.natalPillars.map((p) => (
              <div key={p.pillarKey} className="rhythm-bazi-pillar-chip">
                <span className="rhythm-bp-top">
                  {p.pillarCn} · <strong className="mono">{p.ganZhi}</strong>
                </span>
                <span className="rhythm-bp-god">
                  天干{p.stemTenGod} / 地支{p.branchMainTenGod}（{p.lifeStage}）
                </span>
                <span className="rhythm-bp-dom">{p.domainLabel}</span>
              </div>
            ))}
          </div>
          {baziDynamics.interactions.length > 0 && (
            <div className="rhythm-interactions-list">
              {baziDynamics.interactions.map((hit, idx) => (
                <div key={`${hit.label}-${idx}`} className={`rhythm-hit-row tone-${hit.tone}`}>
                  <span className="rhythm-hit-badge">{hit.label}</span>
                  <span>
                    <strong>{hit.affectedDomain}：</strong>
                    {hit.plainMeaning}
                  </span>
                </div>
              ))}
            </div>
          )}
          <p className="rhythm-disc-prose">{baziDynamics.flowNarrative}</p>
          <div className="rhythm-disc-ref">{baziDynamics.classicalRef}</div>
        </div>
      )}

      {activeTab === 'ziwei' && (
        <div className="rhythm-disc-panel" role="tabpanel">
          <div className="rhythm-disc-panel-head">
            <strong>
              {ziweiChart
                ? `紫微命盘 · ${ziweiChart.bureauName} · ${ziweiChart.mingMajorStars.join('·')}守命（${ziweiChart.mingGanZhi}）`
                : '紫微斗数流年四化'}
            </strong>
            <span className="mono">
              {ziweiChart ? `${ziweiChart.lunarDateLabel} · 身宫在${ziweiChart.shenPalaceName}` : ''}
            </span>
          </div>
          <div className="rhythm-ziwei-annual-bar">
            <span>
              流年命宫走入本命 <strong>「{ziweiOverlay.liunianMingNatalPalace}宫」</strong>（
              {ziweiOverlay.liunianMingBranch}宫 · 主星 {ziweiOverlay.liunianMingStars.join('·')}）
            </span>
          </div>
          <div className="rhythm-sihua-section">
            <div className="rhythm-sihua-label">流年四化（{ziweiOverlay.liunianGanZhi}）</div>
            <div className="rhythm-sihua-grid">
              {ziweiOverlay.annualSiHua.map((h) => (
                <div key={`ann-${h.type}`} className="rhythm-sihua-card">
                  <div className="rhythm-sihua-top">
                    <span className={`rhythm-sihua-tag ${SIHUA_BADGE_CLASS[h.type] ?? ''}`}>
                      {h.star}
                      {h.type}
                    </span>
                    <span className="rhythm-sihua-palace">
                      入本命{h.natalPalace}宫
                      {h.annualPalace && h.annualPalace !== h.natalPalace
                        ? ` / 流年${h.annualPalace}`
                        : ''}
                    </span>
                  </div>
                  <p className="rhythm-sihua-desc">{h.plainMeaning}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="rhythm-sihua-section">
            <div className="rhythm-sihua-label">流月四化催化（{ziweiOverlay.liuyueGanZhi}）</div>
            <div className="rhythm-sihua-mini-row">
              {ziweiOverlay.monthlySiHua.map((h) => (
                <span key={`mon-${h.type}`} className="rhythm-sihua-mini">
                  <em className={`rhythm-sihua-tag ${SIHUA_BADGE_CLASS[h.type] ?? ''}`}>
                    {h.star}
                    {h.type}
                  </em>
                  <span>入{h.natalPalace}宫</span>
                </span>
              ))}
            </div>
          </div>
          {ziweiOverlay.oppositeJiClashes && ziweiOverlay.oppositeJiClashes.length > 0 && (
            <div className="rhythm-interactions-list">
              {ziweiOverlay.oppositeJiClashes.map((opp, idx) => (
                <div key={`opp-${idx}`} className="rhythm-hit-row tone-tension">
                  <span className="rhythm-hit-badge">
                    {opp.sourceLabel}·{opp.star}忌冲{opp.impactedPalace}
                  </span>
                  <span>{opp.plainMeaning}</span>
                </div>
              ))}
            </div>
          )}
          <p className="rhythm-disc-prose">{ziweiOverlay.summaryNarrative}</p>
          <div className="rhythm-disc-ref">{ziweiOverlay.classicalRef}</div>
        </div>
      )}

      {activeTab === 'astro' && (
        <div className="rhythm-disc-panel" role="tabpanel">
          <div className="rhythm-disc-panel-head">
            <strong>
              流运{westernOverlay.transitPlanetCn} · {westernOverlay.transitZodiacCn} → 本命
              {westernOverlay.natalHouseTitle}
            </strong>
            <span className="mono">古典尊贵度：{westernOverlay.dignityCn}</span>
          </div>
          <div className="rhythm-astro-meta">
            <span>激活领域：{westernOverlay.natalHouseArena}</span>
            <span>核心相位：{westernOverlay.aspectSummary}</span>
          </div>
          <p className="rhythm-disc-prose">{westernOverlay.narrative}</p>
          <div className="rhythm-disc-ref">{westernOverlay.classicalRef}</div>
        </div>
      )}

      {activeTab === 'xuankong' && xuankongOverlay && (
        <XuanKongNinePalacePanel xuankong={xuankongOverlay} />
      )}

      {activeTab === 'bagua' && (
        <div className="rhythm-disc-panel" role="tabpanel">
          <div className="rhythm-disc-panel-head">
            <strong>{baguaSummary.postureLabel}</strong>
            <span>{baguaSummary.seasonalNote}</span>
          </div>
          {hex && (
            <div className="rhythm-hexagram-bar">
              <span className="rhythm-hex-glyph" aria-hidden="true">
                {hex.unicode}
              </span>
              <div>
                <strong>
                  十二消息卦 · {hex.nameCn}（{hex.phaseLabel} · {hex.yangLines} 阳爻）
                </strong>
                <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
                  {hex.turningNote}
                </p>
              </div>
            </div>
          )}
          <p className="rhythm-disc-prose">{baguaSummary.classicalImage}</p>
          <div className="rhythm-disc-ref">依《周易·说卦传》《京氏易传》后天八卦与十二消息卦合参</div>
        </div>
      )}
    </div>
  );
};

const DAY_MS = 86_400_000;

const ARCHETYPE_THEME: Record<
  WindowArchetype,
  { accent: string; soft: string; border: string; label: string }
> = {
  expansion: {
    accent: '#64bfa8',
    soft: 'rgba(100, 191, 168, 0.16)',
    border: 'rgba(100, 191, 168, 0.42)',
    label: '顺势拓展',
  },
  breakthrough: {
    accent: '#e29d4e',
    soft: 'rgba(226, 157, 78, 0.16)',
    border: 'rgba(226, 157, 78, 0.42)',
    label: '破局转折',
  },
  calibration_recharge: {
    accent: '#6fa7d6',
    soft: 'rgba(111, 167, 214, 0.16)',
    border: 'rgba(111, 167, 214, 0.42)',
    label: '校准慢行',
  },
  consolidation_review: {
    accent: '#d2ae70',
    soft: 'rgba(210, 174, 112, 0.16)',
    border: 'rgba(210, 174, 112, 0.42)',
    label: '沉淀复盘',
  },
};

const ASPECT_LABELS: Record<ExactAspectDeg, string> = {
  0: '0° 合相',
  90: '90° 刑相',
  120: '120° 拱相',
  180: '180° 冲相',
};

const NATAL_TARGET_CN: Record<string, string> = {
  Sun: '本命太阳',
  Moon: '本命月亮',
  Mercury: '本命水星',
  Venus: '本命金星',
  Mars: '本命火星',
  Jupiter: '本命木星',
  Saturn: '本命土星',
  ASC: '本命上升点',
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function formatHumanDate(iso: string): string {
  const dt = DateTime.fromISO(iso, { zone: 'utc' });
  return dt.isValid ? `${dt.year}年${dt.month}月${dt.day}日` : formatUtcDateOnly(iso);
}

export const RhythmTimelineSection: React.FC<RhythmTimelineSectionProps> = ({
  snapshot,
  rhythm,
  referenceUtcIso,
  transitMode,
  defaultShowFullDetails = false,
  onChangeReferenceDate,
  onChangeTransitMode,
}) => {
  const [activeDayIndex, setActiveDayIndex] = useState<number>(rhythm.defaultFocusDayIndex);
  const [evidenceOpen, setEvidenceOpen] = useState<boolean>(false);
  const [activeDisciplineTab, setActiveDisciplineTab] = useState<DisciplineTab>('consensus');
  const [showFullDetails, setShowFullDetails] = useState<boolean>(defaultShowFullDetails);
  const [westernTab, setWesternTab] = useState<WesternSubTab>('retrogrades');
  const [planetFilter, setPlanetFilter] = useState<FivePlanetId | 'ALL'>('ALL');
  const waveSvgRef = useRef<SVGSVGElement | null>(null);
  const peakButtonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const stickyPillRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const heroCardRef = useRef<HTMLElement | null>(null);
  const disciplineWrapRef = useRef<HTMLDivElement | null>(null);

  const selectDisciplineTab = (tab: DisciplineTab) => {
    setActiveDisciplineTab((prev) => {
      if (tab === 'consensus') return 'consensus';
      return prev === tab ? 'consensus' : tab;
    });
  };

  const jumpToDiscipline = (tab: DisciplineTab) => {
    setActiveDisciplineTab(tab);
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        disciplineWrapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
  };

  // Re-focus annual peak whenever birth input, range, or transit mode changes
  useEffect(() => {
    setActiveDayIndex(rhythm.defaultFocusDayIndex);
    setEvidenceOpen(false);
    setActiveDisciplineTab('consensus');
  }, [
    snapshot.layer1.time.utcIso,
    rhythm.rangeStartUtc,
    rhythm.rangeEndUtc,
    rhythm.defaultFocusDayIndex,
  ]);

  const totalDays = Math.max(1, rhythm.totalDays);
  const safeDayIndex = clamp(activeDayIndex, 0, totalDays);
  const rangeStartMs = Date.parse(rhythm.rangeStartUtc);
  const rangeEndMs = Date.parse(rhythm.rangeEndUtc);

  const probeUtcIso = useMemo(() => {
    const pt = rhythm.dailyIntensityCurve[safeDayIndex];
    if (pt) return pt.utcIso;
    return new Date(rangeStartMs + safeDayIndex * DAY_MS).toISOString();
  }, [rhythm.dailyIntensityCurve, safeDayIndex, rangeStartMs]);

  const dayProbe = useMemo(
    () => evaluateRhythmDayV3(snapshot, rhythm, probeUtcIso),
    [snapshot, rhythm, probeUtcIso],
  );

  const activeWin = dayProbe.matchedWindow;
  const activeTheme = activeWin
    ? ARCHETYPE_THEME[activeWin.archetype]
    : {
        accent: '#9da9b8',
        soft: 'rgba(157, 169, 184, 0.14)',
        border: 'rgba(157, 169, 184, 0.34)',
        label: '平稳蓄能日',
      };

  const activeWinIndex = activeWin
    ? rhythm.windows.findIndex((w) => w.id === activeWin.id)
    : -1;
  const prevWin =
    rhythm.windows.length > 1
      ? rhythm.windows[
          activeWinIndex > 0 ? activeWinIndex - 1 : rhythm.windows.length - 1
        ] ?? null
      : null;
  const nextWin =
    rhythm.windows.length > 1
      ? rhythm.windows[
          activeWinIndex >= 0 && activeWinIndex < rhythm.windows.length - 1
            ? activeWinIndex + 1
            : 0
        ] ?? null
      : null;

  const selectWindow = (winId: string, scrollToHero = false) => {
    const target = rhythm.windows.find((w) => w.id === winId);
    if (!target) return;
    const peakIdx = clamp(
      Math.round((Date.parse(target.peakUtcIso) - rangeStartMs) / DAY_MS),
      0,
      totalDays,
    );
    setActiveDayIndex(peakIdx);
    setEvidenceOpen(false);
    setActiveDisciplineTab('consensus');
    const btn = peakButtonRefs.current.get(winId);
    if (btn && typeof btn.scrollIntoView === 'function') {
      btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
    const stickyBtn = stickyPillRefs.current.get(winId);
    if (stickyBtn && typeof stickyBtn.scrollIntoView === 'function') {
      stickyBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
    if (scrollToHero && typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        heroCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  // Waveform geometry (880 x 154 viewBox, zero overlapping SVG labels)
  const W = 880;
  const H = 154;
  const padL = 22;
  const padR = 22;
  const topY = 20;
  const baseY = 122;
  const xOfDay = (day: number): number =>
    padL + (clamp(day, 0, totalDays) / totalDays) * (W - padL - padR);
  const yOfIntensity = (val: number): number =>
    baseY - (clamp(val, 0, 100) / 100) * (baseY - topY);

  const { linePath, areaPath, monthTicks, refMarkerDay } = useMemo(() => {
    const curve = rhythm.dailyIntensityCurve;
    const coords: string[] = [];
    for (let i = 0; i < curve.length; i += 1) {
      const pt = curve[i]!;
      coords.push(`${xOfDay(pt.dayIndex).toFixed(1)},${yOfIntensity(pt.intensity).toFixed(1)}`);
    }
    const lineD = coords.length > 0 ? `M ${coords.join(' L ')}` : `M ${padL},${baseY} L ${W - padR},${baseY}`;
    const areaD = `${lineD} L ${xOfDay(totalDays).toFixed(1)},${baseY} L ${xOfDay(0).toFixed(1)},${baseY} Z`;

    const startDt = DateTime.fromMillis(rangeStartMs, { zone: 'utc' });
    const ticks: Array<{ label: string; x: number }> = [];
    for (let m = 0; m <= 12; m += 2) {
      const dt = startDt.plus({ months: m });
      const day = Math.round((dt.toMillis() - rangeStartMs) / DAY_MS);
      if (day >= 0 && day <= totalDays + 3) {
        ticks.push({
          label: `${dt.month}月`,
          x: xOfDay(clamp(day, 0, totalDays)),
        });
      }
    }

    const refMs = Date.parse(referenceUtcIso);
    const refDay =
      Number.isFinite(refMs) && refMs >= rangeStartMs && refMs <= rangeEndMs
        ? Math.round((refMs - rangeStartMs) / DAY_MS)
        : null;

    return { linePath: lineD, areaPath: areaD, monthTicks: ticks, refMarkerDay: refDay };
  }, [rhythm.dailyIntensityCurve, rangeStartMs, rangeEndMs, referenceUtcIso, totalDays]);

  const handleWaveClick = (ev: React.MouseEvent<SVGSVGElement>) => {
    const svg = waveSvgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return;
    const svgX = ((ev.clientX - rect.left) / rect.width) * W;
    const ratio = clamp((svgX - padL) / (W - padL - padR), 0, 1);
    setActiveDayIndex(Math.round(ratio * totalDays));
  };

  const curX = xOfDay(safeDayIndex);
  const curY = yOfIntensity(dayProbe.intensity);

  const { transits } = snapshot.layer1;
  const { dayun } = snapshot.layer2.bazi;
  const { activeDayun, activeDayunProgress, liunian, liuyue } = dayProbe.eastern;

  const filteredRetrogrades = useMemo(
    () =>
      planetFilter === 'ALL'
        ? transits.retrogrades
        : transits.retrogrades.filter((r) => r.planet === planetFilter),
    [transits.retrogrades, planetFilter],
  );
  const filteredIngresses = useMemo(
    () =>
      planetFilter === 'ALL'
        ? transits.ingresses
        : transits.ingresses.filter((i) => i.planet === planetFilter),
    [transits.ingresses, planetFilter],
  );
  const filteredAspects = useMemo(
    () =>
      planetFilter === 'ALL'
        ? transits.aspects
        : transits.aspects.filter((a) => a.transitPlanet === planetFilter),
    [transits.aspects, planetFilter],
  );

  const refDateValue = formatUtcDateOnly(referenceUtcIso);
  const rangeSpanTitle =
    transitMode === 'birth_year'
      ? `出生后首年（${formatUtcDateOnly(rhythm.rangeStartUtc).slice(0, 7)} — ${formatUtcDateOnly(rhythm.rangeEndUtc).slice(0, 7)}）`
      : `未来一年（${formatUtcDateOnly(rhythm.rangeStartUtc).slice(0, 7)} — ${formatUtcDateOnly(rhythm.rangeEndUtc).slice(0, 7)}）`;

  return (
    <div className="obs-panel obs-panel-bronze rhythm-v3-root">
      <div className="obs-panel-header rhythm-v3-header">
        <div className="rhythm-v3-heading">
          <h3 className="obs-panel-title">
            <span>年度节律星轨与关键窗口</span>
            <span className="source-tag-pill source-tag-action">[行动参考]</span>
          </h3>
          <span className="rhythm-v3-sub">
            波峰越高代表越值得关注 · 点选高光窗口直接查看行动清单
          </span>
        </div>

        <div className="rhythm-controls-bar">
          <div className="seg-group" aria-label="推演窗口模式">
            <button
              type="button"
              className={`seg-btn ${transitMode === 'reference_year' ? 'active' : ''}`}
              onClick={() => onChangeTransitMode('reference_year')}
            >
              未来一年
            </button>
            <button
              type="button"
              className={`seg-btn ${transitMode === 'birth_year' ? 'active' : ''}`}
              onClick={() => onChangeTransitMode('birth_year')}
            >
              出生首年
            </button>
          </div>

          <label className="rhythm-date-picker">
            <span>{transitMode === 'birth_year' ? '起止由出生日锁定' : '观测起点'}</span>
            <input
              type="date"
              className="obs-input rhythm-date-input"
              min="1900-01-01"
              max="2100-12-31"
              disabled={transitMode === 'birth_year'}
              value={refDateValue}
              onChange={(e) => {
                const raw = e.target.value;
                if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return;
                const iso = `${raw}T00:00:00.000Z`;
                if (!DateTime.fromISO(iso, { zone: 'utc' }).isValid) return;
                onChangeReferenceDate(iso);
              }}
            />
          </label>
        </div>
      </div>

      <div className="obs-panel-body rhythm-v3-body">
        {/* 1. Interactive Waveform & Curiosity Peak Cards Stage */}
        <div className="rhythm-wave-stage">
          <div className="rhythm-wave-top">
            <span className="rhythm-wave-count">
              {rangeSpanTitle}共筛出 <strong>{rhythm.windows.length} 个核心共振窗口期</strong>
            </span>
            <div className="rhythm-legend">
              {(['expansion', 'breakthrough', 'calibration_recharge', 'consolidation_review'] as const).map(
                (key) => (
                  <span key={key} className="rhythm-leg-item">
                    <span className="rhythm-dot" style={{ background: ARCHETYPE_THEME[key].accent }} />
                    {ARCHETYPE_THEME[key].label}
                  </span>
                ),
              )}
            </div>
          </div>

          {/* Curiosity Peak Chips (Horizontal Snap-Scroll on Mobile, 3-5 Cols on Desktop) */}
          {rhythm.windows.length > 0 && (
            <div
              className="rhythm-peaks-rail"
              style={
                {
                  '--peak-cols': String(Math.min(5, Math.max(3, rhythm.windows.length))),
                } as React.CSSProperties
              }
              role="tablist"
              aria-label="年度高光共振窗口"
            >
              {rhythm.windows.map((win) => {
                const theme = ARCHETYPE_THEME[win.archetype];
                const isAct = activeWin?.id === win.id;
                return (
                  <button
                    key={win.id}
                    ref={(el) => {
                      if (el) peakButtonRefs.current.set(win.id, el);
                      else peakButtonRefs.current.delete(win.id);
                    }}
                    type="button"
                    role="tab"
                    aria-selected={isAct}
                    className={`rhythm-peak-chip ${isAct ? 'active' : ''}`}
                    style={{ '--chip-accent': theme.accent } as React.CSSProperties}
                    onClick={() => selectWindow(win.id)}
                  >
                    {win.isAnnualPeak && <span className="rhythm-peak-crown">全年最强</span>}
                    <div className="rhythm-peak-top">
                      <span className="rhythm-peak-date mono">{win.shortSpanLabel}</span>
                      <span className="rhythm-peak-score mono">★ {win.personalRelevanceScore}</span>
                    </div>
                    <div className="rhythm-peak-hook">{win.hookTitle}</div>
                    {win.synthesisV35?.convergence?.primaryFocus && (
                      <div
                        className={`rhythm-peak-conv ${CONVERGENCE_STATE_CLASS[win.synthesisV35.convergence.primaryFocus.state]}`}
                      >
                        ✦ {win.synthesisV35.convergence.primaryFocus.channelCount}脉同频 ·{' '}
                        {win.synthesisV35.convergence.primaryFocus.domainCn}
                      </div>
                    )}
                    <div className="rhythm-peak-kind">
                      ● {win.kindLabel} · {win.baguaPrimary}卦
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Glowing Annual Resonance Spline SVG */}
          <div className="rhythm-svg-wrap">
            <svg
              ref={waveSvgRef}
              className="rhythm-wave-svg"
              viewBox={`0 0 ${W} ${H}`}
              role="img"
              aria-label="年度个人节律共振波形轴"
              onClick={handleWaveClick}
            >
              <defs>
                <linearGradient id="rhythmAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#d2ae70" stopOpacity="0.34" />
                  <stop offset="65%" stopColor="#64bfa8" stopOpacity="0.1" />
                  <stop offset="100%" stopColor="#0b0d10" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="rhythmStrokeGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#6fa7d6" />
                  <stop offset="32%" stopColor="#64bfa8" />
                  <stop offset="62%" stopColor="#d2ae70" />
                  <stop offset="100%" stopColor="#e29d4e" />
                </linearGradient>
              </defs>

              {/* Subtle Guide Lines */}
              <line
                x1={padL}
                y1={yOfIntensity(75)}
                x2={W - padR}
                y2={yOfIntensity(75)}
                stroke="rgba(236,229,213,0.07)"
                strokeDasharray="4 4"
              />
              <line
                x1={padL}
                y1={yOfIntensity(45)}
                x2={W - padR}
                y2={yOfIntensity(45)}
                stroke="rgba(236,229,213,0.05)"
                strokeDasharray="4 4"
              />

              {/* Highlight Window Bands */}
              {rhythm.windows.map((win) => {
                const sDay = clamp(
                  Math.round((Date.parse(win.startUtcIso) - rangeStartMs) / DAY_MS),
                  0,
                  totalDays,
                );
                const eDay = clamp(
                  Math.round((Date.parse(win.endUtcIso) - rangeStartMs) / DAY_MS),
                  0,
                  totalDays,
                );
                const pDay = clamp(
                  Math.round((Date.parse(win.peakUtcIso) - rangeStartMs) / DAY_MS),
                  0,
                  totalDays,
                );
                const x1 = xOfDay(sDay);
                const x2 = xOfDay(eDay);
                const xp = xOfDay(pDay);
                const yp = yOfIntensity(win.personalRelevanceScore);
                const theme = ARCHETYPE_THEME[win.archetype];
                const isAct = activeWin?.id === win.id;

                return (
                  <g
                    key={win.id}
                    className="rhythm-win-band"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      selectWindow(win.id);
                    }}
                  >
                    <rect
                      x={x1.toFixed(1)}
                      y={topY}
                      width={Math.max(10, x2 - x1).toFixed(1)}
                      height={baseY - topY}
                      rx="4"
                      fill={theme.accent}
                      fillOpacity={isAct ? 0.25 : 0.11}
                    />
                    <line
                      x1={xp.toFixed(1)}
                      y1={yp.toFixed(1)}
                      x2={xp.toFixed(1)}
                      y2={baseY}
                      stroke={theme.accent}
                      strokeOpacity={isAct ? 0.85 : 0.36}
                      strokeWidth={isAct ? 1.8 : 1}
                      strokeDasharray="3 3"
                    />
                    <circle
                      cx={xp.toFixed(1)}
                      cy={yp.toFixed(1)}
                      r={isAct ? 11 : 7}
                      fill={theme.accent}
                      fillOpacity={isAct ? 0.26 : 0.14}
                    />
                    <circle
                      cx={xp.toFixed(1)}
                      cy={yp.toFixed(1)}
                      r={isAct ? 5.2 : 3.8}
                      fill={theme.accent}
                      stroke="#0b0d10"
                      strokeWidth="1.6"
                    />
                  </g>
                );
              })}

              {/* Luminous Spline Area & Curve */}
              <path d={areaPath} fill="url(#rhythmAreaGrad)" />
              <path
                d={linePath}
                fill="none"
                stroke="url(#rhythmStrokeGrad)"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />

              {/* Distinct Subtle Reference-Date ("起点") Marker */}
              {refMarkerDay !== null && (
                <g aria-label="观测起点刻度">
                  <line
                    x1={xOfDay(refMarkerDay).toFixed(1)}
                    y1={baseY - 12}
                    x2={xOfDay(refMarkerDay).toFixed(1)}
                    y2={baseY + 4}
                    stroke="#ece5d5"
                    strokeOpacity="0.65"
                    strokeWidth="1.4"
                  />
                  <text
                    x={Math.max(padL + 16, Math.min(W - padR - 16, xOfDay(refMarkerDay))).toFixed(1)}
                    y={baseY - 16}
                    fill="rgba(236,229,213,0.7)"
                    fontSize="9.5"
                    textAnchor="middle"
                  >
                    起点
                  </text>
                </g>
              )}

              {/* Base Axis & Evenly Spaced Month Ticks (Zero Overlap on 375px Mobile) */}
              <line
                x1={padL}
                y1={baseY}
                x2={W - padR}
                y2={baseY}
                stroke="rgba(236,229,213,0.18)"
              />
              {monthTicks.map((t, idx) => (
                <g key={`${t.label}-${idx}`}>
                  <line
                    x1={t.x.toFixed(1)}
                    y1={baseY}
                    x2={t.x.toFixed(1)}
                    y2={baseY + 5}
                    stroke="rgba(236,229,213,0.24)"
                  />
                  <text
                    x={t.x.toFixed(1)}
                    y={baseY + 20}
                    fill="#958f82"
                    fontSize="11"
                    textAnchor="middle"
                  >
                    {t.label}
                  </text>
                </g>
              ))}

              {/* Active Probe Needle */}
              <line
                x1={curX.toFixed(1)}
                y1={topY - 4}
                x2={curX.toFixed(1)}
                y2={baseY}
                stroke={activeTheme.accent}
                strokeWidth="1.7"
              />
              <circle
                cx={curX.toFixed(1)}
                cy={curY.toFixed(1)}
                r="6"
                fill="#0b0d10"
                stroke={activeTheme.accent}
                strokeWidth="2.4"
              />
            </svg>
          </div>

          {/* Free-Day Scrubber */}
          <div className="rhythm-scrubber-row">
            <span className="rhythm-scrubber-label">自由探测任意一天：</span>
            <input
              type="range"
              className="obs-range rhythm-scrubber-range"
              aria-label="年度时空流转日期滑块"
              min={0}
              max={totalDays}
              step={1}
              value={safeDayIndex}
              onChange={(e) => setActiveDayIndex(Number(e.target.value))}
            />
            <span className="rhythm-day-badge mono">{formatUtcDateOnly(probeUtcIso)}</span>
          </div>
        </div>

        {/* 1.5 Sticky Compact Month-Window Quick Switcher (Zero Back-Scrolling on Mobile!) */}
        {rhythm.windows.length > 1 && (
          <nav
            className="rhythm-sticky-window-bar"
            aria-label="快捷切换核心共振窗口"
          >
            <span className="rhythm-sticky-label">快切窗口</span>
            <div className="rhythm-sticky-pills">
              {rhythm.windows.map((win) => {
                const isAct = activeWin?.id === win.id;
                const theme = ARCHETYPE_THEME[win.archetype];
                return (
                  <button
                    key={`sticky-${win.id}`}
                    ref={(el) => {
                      if (el) stickyPillRefs.current.set(win.id, el);
                      else stickyPillRefs.current.delete(win.id);
                    }}
                    type="button"
                    aria-pressed={isAct}
                    className={`rhythm-sticky-pill ${isAct ? 'active' : ''}`}
                    style={{ '--pill-accent': theme.accent } as React.CSSProperties}
                    onClick={() => selectWindow(win.id, true)}
                  >
                    <span className="rhythm-sticky-dot" aria-hidden="true" />
                    <span className="mono">{win.shortSpanLabel}</span>
                    {win.isAnnualPeak && <span className="rhythm-sticky-star">★</span>}
                  </button>
                );
              })}
            </div>
          </nav>
        )}

        {/* 2. RESULT-FIRST STYLE A ACTION HERO CARD (80% Visual Weight on Results & Actions) */}
        <article
          ref={heroCardRef}
          className="rhythm-action-hero"
          style={
            {
              '--card-accent': activeTheme.accent,
              '--card-accent-soft': activeTheme.soft,
              '--card-accent-border': activeTheme.border,
            } as React.CSSProperties
          }
          aria-label="核心窗口行动建议卡"
        >
          {activeWin ? (
            <>
              <div className="rhythm-card-head">
                <div className="rhythm-card-title-col">
                  <div className="rhythm-card-badges">
                    <span className="rhythm-span-pill mono">{activeWin.fullSpanLabel}</span>
                    <span className="rhythm-kind-pill">{activeWin.kindLabel}</span>
                    <span className="rhythm-bagua-pill">{activeWin.baguaPostureLabel}</span>
                  </div>
                  <h4 className="serif rhythm-card-title">{activeWin.headline}</h4>
                </div>
                <div className="rhythm-score-box">
                  <div className="rhythm-score-num mono">
                    {activeWin.personalRelevanceScore}
                    <span>/100</span>
                  </div>
                  <div className="rhythm-score-cap">个人共振强度</div>
                </div>
              </div>

              {/* V4.0 Multi-Discipline Convergence Focus Spotlight + Running Panorama + 1-Line XuanKong Glance */}
              {activeWin.synthesisV35 ? (
                <PanoramaConvergenceBlock
                  synthesis={activeWin.synthesisV35}
                  onJumpToDiscipline={jumpToDiscipline}
                />
              ) : (
                <div className="rhythm-verdict-banner">{activeWin.oneLineVerdict}</div>
              )}

              {/* Style A: Dominant 3 Concrete Action Columns (适宜 / 注意 / 总结) */}
              <div className="rhythm-action-grid">
                <div className="rhythm-act-block do-block">
                  <div className="rhythm-act-head">
                    <strong className="rhythm-act-title">✓ 适宜</strong>
                    <span className="source-tag-pill source-tag-action">[行动参考]</span>
                  </div>
                  <ul className="rhythm-act-list">
                    {activeWin.doList.map((item, idx) => (
                      <li key={`do-${idx}`}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rhythm-act-block avoid-block">
                  <div className="rhythm-act-head">
                    <strong className="rhythm-act-title">⚠ 注意</strong>
                    <span className="source-tag-pill source-tag-action">[行动参考]</span>
                  </div>
                  <ul className="rhythm-act-list">
                    {activeWin.avoidList.map((item, idx) => (
                      <li key={`avoid-${idx}`}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rhythm-act-block energy-block">
                  <div className="rhythm-act-head">
                    <strong className="rhythm-act-title">✦ 总结</strong>
                    <span className="source-tag-pill source-tag-action">[行动参考]</span>
                  </div>
                  <ul className="rhythm-act-list">
                    {activeWin.energyList.map((item, idx) => (
                      <li key={`en-${idx}`}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* 5 Classical Discipline Proof Pills (八字十神 / 紫微四化 / 星盘落宫 / 玄空飞星 / 五行八卦) */}
              {activeWin.synthesisV35 && (
                <div ref={disciplineWrapRef}>
                  <DisciplineProofStrip
                    synthesis={activeWin.synthesisV35}
                    ziweiChart={rhythm.ziweiChart}
                    activeTab={activeDisciplineTab}
                    onSelectTab={selectDisciplineTab}
                  />
                </div>
              )}

              {/* Subtle Collapsible Evidence Footer (Process Quietly Behind Results) */}
              <div className="rhythm-evidence-drawer">
                <button
                  type="button"
                  className="rhythm-evidence-toggle"
                  aria-expanded={evidenceOpen}
                  onClick={() => setEvidenceOpen((v) => !v)}
                >
                  <span className="rhythm-evidence-trigger">
                    {evidenceOpen
                      ? '▾ 收起判断依据'
                      : '▸ 为什么是这几天？查看天象实测与命理依据'}
                  </span>
                  <span className="rhythm-evidence-inline">{activeWin.evidenceSummary}</span>
                </button>

                {evidenceOpen && (
                  <div className="rhythm-evidence-body">
                    <div className="rhythm-ev-row">
                      <span className="source-tag-pill source-tag-physical">
                        {activeWin.physicalEvidence.tag}
                      </span>
                      <span>{activeWin.physicalEvidence.text}</span>
                    </div>
                    <div className="rhythm-ev-row">
                      <span className="source-tag-pill source-tag-symbolic">
                        {activeWin.symbolicEvidence.tag}
                      </span>
                      <span>{activeWin.symbolicEvidence.text}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Prev / Next Window Pager (Instant Thumb Switch After Reading!) */}
              {rhythm.windows.length > 1 && prevWin && nextWin && (
                <div className="rhythm-window-pager" aria-label="上下窗口快捷切换">
                  <button
                    type="button"
                    className="rhythm-pager-btn"
                    onClick={() => selectWindow(prevWin.id, true)}
                  >
                    <span className="rhythm-pager-dir">← 上一窗口</span>
                    <span className="rhythm-pager-span mono">{prevWin.shortSpanLabel}</span>
                  </button>
                  <span className="rhythm-pager-pos mono">
                    {activeWinIndex + 1} / {rhythm.windows.length}
                  </span>
                  <button
                    type="button"
                    className="rhythm-pager-btn align-right"
                    onClick={() => selectWindow(nextWin.id, true)}
                  >
                    <span className="rhythm-pager-dir">下一窗口 →</span>
                    <span className="rhythm-pager-span mono">{nextWin.shortSpanLabel}</span>
                  </button>
                </div>
              )}
            </>
          ) : (
            /* Quiet-Day Card with Direct Jump to Next Peak */
            <>
              <div className="rhythm-card-head">
                <div className="rhythm-card-title-col">
                  <div className="rhythm-card-badges">
                    <span className="rhythm-span-pill mono">{dayProbe.probeDateLabel}</span>
                    <span className="rhythm-kind-pill">平稳蓄能日</span>
                    <span className="rhythm-bagua-pill">{dayProbe.baguaPostureLabel}</span>
                  </div>
                  <h4 className="serif rhythm-card-title">{dayProbe.quietHeadline}</h4>
                </div>
                <div className="rhythm-score-box">
                  <div className="rhythm-score-num mono">
                    {Math.round(dayProbe.intensity)}
                    <span>/100</span>
                  </div>
                  <div className="rhythm-score-cap">平稳节律值</div>
                </div>
              </div>

              {dayProbe.synthesisV35 ? (
                <>
                  <PanoramaConvergenceBlock
                    synthesis={dayProbe.synthesisV35}
                    isQuietDay
                    onJumpToDiscipline={jumpToDiscipline}
                  />
                  {dayProbe.nextWindow && (
                    <button
                      type="button"
                      className="rhythm-jump-next-btn"
                      onClick={() => selectWindow(dayProbe.nextWindow!.id)}
                    >
                      距离下一个重要窗口「{dayProbe.nextWindow.hookTitle}」还有{' '}
                      {dayProbe.nextWindow.daysUntil} 天 → 点击直达
                    </button>
                  )}
                </>
              ) : (
                <div className="rhythm-verdict-banner">
                  <p style={{ margin: 0 }}>{dayProbe.quietVerdict}</p>
                  {dayProbe.nextWindow && (
                    <button
                      type="button"
                      className="rhythm-jump-next-btn"
                      onClick={() => selectWindow(dayProbe.nextWindow!.id)}
                    >
                      距离下一个重要窗口「{dayProbe.nextWindow.hookTitle}」还有{' '}
                      {dayProbe.nextWindow.daysUntil} 天 → 点击直达
                    </button>
                  )}
                </div>
              )}

              <div className="rhythm-action-grid">
                <div className="rhythm-act-block do-block">
                  <div className="rhythm-act-head">
                    <strong className="rhythm-act-title">✓ 适宜</strong>
                    <span className="source-tag-pill source-tag-action">[行动参考]</span>
                  </div>
                  <ul className="rhythm-act-list">
                    {dayProbe.quietDoList.map((item, idx) => (
                      <li key={`qdo-${idx}`}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rhythm-act-block avoid-block">
                  <div className="rhythm-act-head">
                    <strong className="rhythm-act-title">⚠ 注意</strong>
                    <span className="source-tag-pill source-tag-action">[行动参考]</span>
                  </div>
                  <ul className="rhythm-act-list">
                    {dayProbe.quietAvoidList.map((item, idx) => (
                      <li key={`qav-${idx}`}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rhythm-act-block energy-block">
                  <div className="rhythm-act-head">
                    <strong className="rhythm-act-title">✦ 总结</strong>
                    <span className="source-tag-pill source-tag-action">[行动参考]</span>
                  </div>
                  <ul className="rhythm-act-list">
                    {dayProbe.quietEnergyList.map((item, idx) => (
                      <li key={`qen-${idx}`}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {dayProbe.synthesisV35 && (
                <div ref={disciplineWrapRef}>
                  <DisciplineProofStrip
                    synthesis={dayProbe.synthesisV35}
                    ziweiChart={rhythm.ziweiChart}
                    activeTab={activeDisciplineTab}
                    onSelectTab={selectDisciplineTab}
                  />
                </div>
              )}

              <div className="rhythm-evidence-drawer">
                <button
                  type="button"
                  className="rhythm-evidence-toggle"
                  aria-expanded={evidenceOpen}
                  onClick={() => setEvidenceOpen((v) => !v)}
                >
                  <span className="rhythm-evidence-trigger">
                    {evidenceOpen ? '▾ 收起当日依据' : '▸ 查看当日天象实测与岁运依据'}
                  </span>
                  <span className="rhythm-evidence-inline">
                    {activeDayun ? `${activeDayun.ganZhi}大运` : '起运前阶段'} · {liunian.ganZhi}流年 ·{' '}
                    {liuyue.ganZhi}流月 × {dayProbe.baguaPostureLabel}
                  </span>
                </button>

                {evidenceOpen && (
                  <div className="rhythm-evidence-body">
                    <div className="rhythm-ev-row">
                      <span className="source-tag-pill source-tag-physical">
                        {dayProbe.quietPhysicalEvidence.tag}
                      </span>
                      <span>{dayProbe.quietPhysicalEvidence.text}</span>
                    </div>
                    <div className="rhythm-ev-row">
                      <span className="source-tag-pill source-tag-symbolic">
                        {dayProbe.quietSymbolicEvidence.tag}
                      </span>
                      <span>{dayProbe.quietSymbolicEvidence.text}</span>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </article>

        {/* 3. Bottom Collapsible Complete 10-Year DaYun & Raw Western Transit Drawer */}
        <div className="rhythm-details-drawer">
          <button
            type="button"
            className="details-drawer-toggle"
            aria-expanded={showFullDetails}
            onClick={() => setShowFullDetails((v) => !v)}
          >
            {showFullDetails
              ? '▾ 收起完整十年大运与原始天文明细'
              : `▸ 展开完整十年大运与原始天文明细（全部十年大运 · ${transits.retrogrades.length} 段逆行 · ${transits.ingresses.length} 次换座 · ${transits.aspects.length} 次相位）`}
          </button>

          {showFullDetails && (
            <div className="rhythm-details-grid">
              {/* Eastern 10-Year DaYun Cycles 1:1 Synced to Probed Date */}
              <div className="rhythm-detail-panel">
                <div className="rhythm-detail-head">
                  <strong>东方历法 · 十年大运与岁运</strong>
                  <span className="pill-tag pill-bronze">
                    当前探测日期：{dayProbe.probeDateLabel}
                  </span>
                </div>

                <div className="rhythm-dayun-hero">
                  <div className="rhythm-dayun-meta">
                    <span>排运方向：{dayun.isForward ? '顺排' : '逆排'}</span>
                    <span className="mono">
                      起运：{dayun.startAgeYears}岁 {dayun.startAgeMonths}月 {dayun.startAgeDays}天
                    </span>
                  </div>
                  {activeDayun ? (
                    <>
                      <div className="rhythm-dayun-current">
                        <strong className="serif">当前十年大运：{activeDayun.ganZhi}</strong>
                        <span className="mono">
                          {activeDayun.startYear}–{activeDayun.endYear}（已行{' '}
                          {(activeDayunProgress * 100).toFixed(1)}%）
                        </span>
                      </div>
                      <div className="dayun-progress-track">
                        <div
                          className="dayun-progress-fill"
                          style={{ width: `${clamp(activeDayunProgress * 100, 0, 100)}%` }}
                        />
                      </div>
                    </>
                  ) : (
                    <div className="rhythm-dayun-pre">
                      当前探测日期早于交运日期，处于起运前阶段。
                    </div>
                  )}
                  <div className="rhythm-dayun-pillars">
                    <span>流年：{liunian.ganZhi}年（{liunian.year}）</span>
                    <span>流月：{liuyue.ganZhi}月（{liuyue.solarTermName}）</span>
                    <span>当令卦势：{dayProbe.baguaPostureLabel}</span>
                  </div>
                </div>

                <div className="dayun-cycles-grid">
                  {dayun.cycles.map((cycle) => {
                    const isAct = activeDayun !== null && activeDayun.index === cycle.index;
                    return (
                      <div
                        key={cycle.index}
                        className={`dayun-cycle-card ${isAct ? 'active' : ''}`}
                      >
                        <span className="dayun-cycle-gz">{cycle.ganZhi}</span>
                        <span className="dayun-cycle-age">
                          {cycle.startAge}–{cycle.endAge}岁
                        </span>
                        <span className="dayun-cycle-age">
                          {cycle.startYear}–{cycle.endYear}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Western Raw Transit Lists */}
              <div className="rhythm-detail-panel">
                <div className="rhythm-detail-head">
                  <strong>西方天文 · 完整行运记录</strong>
                  <div className="seg-group" role="tablist" aria-label="西方明细切换">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={westernTab === 'retrogrades'}
                      className={`seg-btn ${westernTab === 'retrogrades' ? 'active' : ''}`}
                      onClick={() => setWesternTab('retrogrades')}
                    >
                      逆行 ({filteredRetrogrades.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={westernTab === 'ingresses'}
                      className={`seg-btn ${westernTab === 'ingresses' ? 'active' : ''}`}
                      onClick={() => setWesternTab('ingresses')}
                    >
                      换座 ({filteredIngresses.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={westernTab === 'aspects'}
                      className={`seg-btn ${westernTab === 'aspects' ? 'active' : ''}`}
                      onClick={() => setWesternTab('aspects')}
                    >
                      相位 ({filteredAspects.length})
                    </button>
                  </div>
                </div>

                <div className="rhythm-planet-filter">
                  <button
                    type="button"
                    className={`compass-toggle-btn ${planetFilter === 'ALL' ? 'active' : ''}`}
                    onClick={() => setPlanetFilter('ALL')}
                  >
                    全五星
                  </button>
                  {FIVE_PLANETS_ORDER.map((p) => (
                    <button
                      key={p}
                      type="button"
                      className={`compass-toggle-btn ${planetFilter === p ? 'active' : ''}`}
                      onClick={() => setPlanetFilter(p)}
                    >
                      {BODY_DISPLAY_META[p].glyph} {BODY_DISPLAY_META[p].westernCn}
                    </button>
                  ))}
                </div>

                <div className="rhythm-raw-list">
                  {westernTab === 'retrogrades' &&
                    (filteredRetrogrades.length === 0 ? (
                      <div className="rhythm-raw-empty">当前筛选条件下该年度无逆行周期。</div>
                    ) : (
                      filteredRetrogrades.map((rx, idx) => {
                        const meta = BODY_DISPLAY_META[rx.planet];
                        return (
                          <div key={`rx-${rx.planet}-${idx}`} className="rhythm-raw-item">
                            <strong>
                              <span style={{ color: meta.color }}>{meta.glyph}</span>{' '}
                              {meta.westernCn}视逆行周期
                            </strong>
                            <span className="mono">
                              {formatHumanDate(rx.stationRetrogradeUtc)} —{' '}
                              {formatHumanDate(rx.stationDirectUtc)}
                            </span>
                          </div>
                        );
                      })
                    ))}

                  {westernTab === 'ingresses' &&
                    (filteredIngresses.length === 0 ? (
                      <div className="rhythm-raw-empty">当前筛选条件下该年度无换座记录。</div>
                    ) : (
                      filteredIngresses.map((ing, idx) => {
                        const meta = BODY_DISPLAY_META[ing.planet];
                        const toSec = KNOWLEDGE_DICT.zodiacSectors[ing.toSectorIndex];
                        const dig = lookupClassicalDignity(ing.planet, ing.toSectorIndex);
                        return (
                          <div key={`ing-${ing.planet}-${idx}`} className="rhythm-raw-item">
                            <strong>
                              <span style={{ color: meta.color }}>{meta.glyph}</span>{' '}
                              {meta.westernCn}入{toSec?.zodiacCn}（{dig.labelCn}）
                            </strong>
                            <span className="mono">{formatHumanDate(ing.utcIso)}</span>
                          </div>
                        );
                      })
                    ))}

                  {westernTab === 'aspects' &&
                    (filteredAspects.length === 0 ? (
                      <div className="rhythm-raw-empty">当前筛选条件下该年度无精确本命相位。</div>
                    ) : (
                      filteredAspects.slice(0, 30).map((asp, idx) => {
                        const meta = BODY_DISPLAY_META[asp.transitPlanet];
                        return (
                          <div key={`asp-${asp.transitPlanet}-${idx}`} className="rhythm-raw-item">
                            <strong>
                              <span style={{ color: meta.color }}>{meta.glyph}</span>{' '}
                              {meta.westernCn} {ASPECT_LABELS[asp.aspectDeg]}{' '}
                              {NATAL_TARGET_CN[asp.natalTarget] ?? asp.natalTarget}
                            </strong>
                            <span className="mono">{formatHumanDate(asp.exactUtcIso)}</span>
                          </div>
                        );
                      })
                    ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
