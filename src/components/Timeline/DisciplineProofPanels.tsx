import React, { useEffect, useState } from 'react';
import type {
  ConvergenceStateV4,
  DisciplineChannelId,
  MultiDisciplineSynthesisV35,
  XuanKongOverlayV4,
  XuanKongStarNumber,
  ZiWeiChartV35,
} from '../../../types/cosmos.schema';

export type DisciplineTab = DisciplineChannelId;

const SIHUA_BADGE_CLASS: Record<string, string> = {
  化禄: 'sihua-lu',
  化权: 'sihua-quan',
  化科: 'sihua-ke',
  化忌: 'sihua-ji',
};

export const CONVERGENCE_STATE_CLASS: Record<ConvergenceStateV4, string> = {
  catalytic_flow: 'conv-flow',
  tension_calibration: 'conv-tension',
  dialectic_turning: 'conv-dialectic',
};

const PERIOD_CN_MAP: Record<XuanKongStarNumber, string> = {
  1: '一',
  2: '二',
  3: '三',
  4: '四',
  5: '五',
  6: '六',
  7: '七',
  8: '八',
  9: '九',
};

const formatPalaceName = (palace: string): string =>
  palace.endsWith('宫') ? palace : `${palace}宫`;

export const XuanKongNinePalacePanel: React.FC<{
  xuankong: XuanKongOverlayV4;
  panelId?: string;
  labelledBy?: string;
}> = ({ xuankong, panelId, labelledBy }) => {
  const [viewLayer, setViewLayer] = useState<'transit' | 'period'>('transit');
  const [selectedPalaceNum, setSelectedPalaceNum] = useState<XuanKongStarNumber>(() => {
    const firstPref = xuankong.palaces.find(
      (p) => p.state === 'favorable_active' && p.palaceNumber !== 5,
    );
    return firstPref?.palaceNumber ?? 5;
  });

  useEffect(() => {
    const firstPref = xuankong.palaces.find(
      (p) => p.state === 'favorable_active' && p.palaceNumber !== 5,
    );
    setSelectedPalaceNum(firstPref?.palaceNumber ?? 5);
  }, [xuankong.liunianGanZhi, xuankong.liuyueGanZhi, xuankong.personalKuaNumber]);

  const activeCell =
    xuankong.palaces.find((p) => p.palaceNumber === selectedPalaceNum) ?? xuankong.palaces[4]!;
  const periodCn = PERIOD_CN_MAP[xuankong.periodNumber] ?? '九';

  return (
    <div
      id={panelId}
      className="rhythm-disc-panel rhythm-xk-panel"
      role="region"
      aria-labelledby={labelledBy}
    >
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
        <span className="rhythm-xk-orient">
          传统洛书方位：上南下北 · 左东右西（点选任意宫位查看解读）
        </span>
        <div className="seg-group" role="group" aria-label="洛书九宫图层切换">
          <button
            type="button"
            aria-pressed={viewLayer === 'transit'}
            className={`seg-btn ${viewLayer === 'transit' ? 'active' : ''}`}
            onClick={() => setViewLayer('transit')}
          >
            年 × 月飞星
          </button>
          <button
            type="button"
            aria-pressed={viewLayer === 'period'}
            className={`seg-btn ${viewLayer === 'period' ? 'active' : ''}`}
            onClick={() => setViewLayer('period')}
          >
            {periodCn}运底盘
          </button>
        </div>
      </div>

      {/* Pure HTML + CSS Grid 3x3 Interactive LuoShu Nine-Palace Mini-Map (Zero SVG text overlap) */}
      <div className="rhythm-luoshu-grid" role="group" aria-label="玄空洛书九宫飞星微图">
        {xuankong.palaces.map((cell) => {
          const isSelected = cell.palaceNumber === activeCell.palaceNumber;
          return (
            <button
              key={cell.palaceNumber}
              type="button"
              aria-pressed={isSelected}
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
                  <span>
                    {periodCn}运 {cell.periodStar}星
                  </span>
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

/**
 * Option A Unified Fortune Focus Strip:
 * Consolidates the multi-discipline overlap consensus + compact clickable proof tags + 1-line XuanKong glance
 * right above the ✓ 适宜 / ⚠ 注意 / ✦ 总结 action grid — ZERO duplicate repetition below!
 */
export const UnifiedFocusStrip: React.FC<{
  synthesis: MultiDisciplineSynthesisV35;
  onJumpToDiscipline: (tab: DisciplineTab) => void;
}> = ({ synthesis, onJumpToDiscipline }) => {
  const { convergence, xuankongOverlay } = synthesis;
  const primary = convergence?.primaryFocus ?? null;
  const clusters = convergence?.overlapClusters ?? [];
  const leadCluster = clusters[0] ?? null;
  const extraEchoes = clusters.slice(1);

  return (
    <div className="rhythm-focus-strip">
      {primary ? (
        <div className={`rhythm-conv-spotlight ${CONVERGENCE_STATE_CLASS[primary.state]}`}>
          <div className="rhythm-conv-top">
            <div className="rhythm-conv-badges">
              <span className="rhythm-conv-eyebrow">五脉合参核心结论 · 核心共识</span>
              <span className={`rhythm-conv-state-pill ${CONVERGENCE_STATE_CLASS[primary.state]}`}>
                {primary.stateLabel}
              </span>
            </div>
            <span className="rhythm-conv-score mono">多脉共识度 {primary.score}%</span>
          </div>

          <div className="rhythm-conv-headline">★ {primary.headline}</div>
          <p className="rhythm-conv-takeaway">
            <strong className="rhythm-conv-same-tag">核心相同之处：</strong>
            {leadCluster?.sharedCoreSummary ?? primary.oneLineTakeaway}
          </p>

          <div className="rhythm-conv-votes" aria-label="同频印证学科列表">
            {primary.votes.map((v) => (
              <button
                key={`${v.channel}-${v.domain}`}
                type="button"
                className={`rhythm-conv-vote-chip pol-${v.polarity}`}
                onClick={() => onJumpToDiscipline(v.channel)}
                title={`${v.evidenceBrief}（点击展开原盘依据）`}
              >
                <span>{v.badgeText}</span>
                <span aria-hidden="true">↗</span>
              </button>
            ))}
          </div>

          {extraEchoes.length > 0 && (
            <div className="rhythm-conv-secondary">
              另呼应：
              {extraEchoes
                .map((c) => `${c.domainCn}（${c.channelCount}脉·${c.stateLabel.split(' · ')[0]}）`)
                .join(' · ')}
            </div>
          )}
        </div>
      ) : (
        convergence && (
          <div className="rhythm-conv-dispersed">
            <strong className="rhythm-conv-eyebrow">五脉合参核心结论 · 核心共识：</strong>
            <span>
              {leadCluster
                ? `核心相同之处：${leadCluster.sharedCoreSummary}`
                : convergence.dispersedNote}
            </span>
          </div>
        )
      )}

      {/* 1-Line XuanKong Space-Time Quick Glance (Full 3x3 LuoShu Grid Stays Collapsed Below) */}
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

/**
 * Option A Collapsed-by-Default Original Classical Proof Strip:
 * Quietly stays tucked at the bottom so everyday readers finish quickly, while curious readers tap
 * any of the 5 classical capsules to inspect the raw BaZi / ZiWei / Astro / LuoShu 9-Palace / Bagua charts.
 */
export const DisciplineProofStrip: React.FC<{
  synthesis: MultiDisciplineSynthesisV35;
  ziweiChart?: ZiWeiChartV35;
  activeTab: DisciplineTab | null;
  onToggleTab: (tab: DisciplineTab) => void;
}> = ({ synthesis, ziweiChart, activeTab, onToggleTab }) => {
  const { baziDynamics, ziweiOverlay, westernOverlay, baguaSummary, xuankongOverlay, convergence } =
    synthesis;
  const annLu = ziweiOverlay.annualSiHua[0];
  const resonantChannels = new Set<DisciplineChannelId>(
    convergence?.primaryFocus?.activeChannels ?? [],
  );
  const topPref = xuankongOverlay?.preferredPalaces[0];
  const topPrefStateTag =
    xuankongOverlay?.palaces.find(
      (p) => p.state === 'favorable_active' && p.directionCn === topPref?.directionCn,
    )?.stateTag ??
    xuankongOverlay?.palaces.find((p) => p.state === 'favorable_active')?.stateTag ??
    '宜专注';
  const hex = baguaSummary.sovereignHexagram;
  const xkPeriodCn = xuankongOverlay ? (PERIOD_CN_MAP[xuankongOverlay.periodNumber] ?? '九') : '九';

  const pills: Array<{ id: DisciplineTab; title: string; sub: string }> = [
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
    ...(xuankongOverlay
      ? [
          {
            id: 'xuankong' as const,
            title: '玄空飞星',
            sub: topPref
              ? `${xkPeriodCn}运 · ${topPref.directionCn}${topPrefStateTag}`
              : `${xkPeriodCn}运 · 洛书九宫`,
          },
        ]
      : []),
    {
      id: 'bagua',
      title: '五行八卦',
      sub: hex ? `${baguaSummary.trigram}卦 · ${hex.nameCn}` : `${baguaSummary.trigram}卦`,
    },
  ];

  return (
    <div className="rhythm-discipline-wrap" aria-label="五脉原盘与洛书九宫按需核验">
      <div className="rhythm-discipline-head">
        <span className="rhythm-discipline-caption">
          五脉典籍原盘与洛书九宫（点选展开原始排盘，再点收起）：
        </span>
        <span className="source-tag-pill source-tag-symbolic">[符号隐喻]</span>
      </div>
      <div className="rhythm-discipline-pills" role="group" aria-label="五门学科原盘印证开关">
        {pills.map((p) => {
          const isOpen = activeTab === p.id;
          const isResonant = resonantChannels.has(p.id);
          return (
            <button
              key={p.id}
              id={`disc-btn-${p.id}`}
              type="button"
              aria-expanded={isOpen}
              aria-controls={`disc-panel-${p.id}`}
              className={`rhythm-disc-pill ${isOpen ? 'active' : ''} ${isResonant ? 'is-resonant' : ''}`}
              onClick={() => onToggleTab(p.id)}
            >
              <div className="rhythm-disc-title-row">
                <span className="rhythm-disc-title">{p.title}</span>
                {isResonant && <span className="rhythm-disc-sync-dot">● 同频</span>}
              </div>
              <span className="rhythm-disc-sub">{p.sub}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'bazi' && (
        <div
          id="disc-panel-bazi"
          className="rhythm-disc-panel"
          role="region"
          aria-labelledby="disc-btn-bazi"
        >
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
              {baziDynamics.interactions.map((hit, idx) => {
                const cleanMeaning = hit.plainMeaning.startsWith(hit.affectedDomain)
                  ? hit.plainMeaning.slice(hit.affectedDomain.length).replace(/^[：:，,、\s]+/, '')
                  : hit.plainMeaning;
                return (
                  <div key={`${hit.label}-${idx}`} className={`rhythm-hit-row tone-${hit.tone}`}>
                    <span className="rhythm-hit-badge">{hit.label}</span>
                    <span>
                      <strong>{hit.affectedDomain}：</strong>
                      {cleanMeaning}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
          <p className="rhythm-disc-prose">{baziDynamics.flowNarrative}</p>
          <div className="rhythm-disc-ref">{baziDynamics.classicalRef}</div>
        </div>
      )}

      {activeTab === 'ziwei' && (
        <div
          id="disc-panel-ziwei"
          className="rhythm-disc-panel"
          role="region"
          aria-labelledby="disc-btn-ziwei"
        >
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
              流年命宫走入本命 <strong>「{formatPalaceName(ziweiOverlay.liunianMingNatalPalace)}」</strong>（
              {ziweiOverlay.liunianMingBranch}宫 · 主星 {ziweiOverlay.liunianMingStars.join('·')}）
              {ziweiOverlay.activeDaXian
                ? ` · 当前行 ${ziweiOverlay.activeDaXian.startAge}–${ziweiOverlay.activeDaXian.endAge}岁「${ziweiOverlay.activeDaXian.ganZhi}大限」落${formatPalaceName(ziweiOverlay.activeDaXian.natalPalaceName)}`
                : ''}
            </span>
          </div>
          {ziweiOverlay.daxianSiHua && ziweiOverlay.daxianSiHua.length > 0 && ziweiOverlay.activeDaXian && (
            <div className="rhythm-sihua-section">
              <div className="rhythm-sihua-label">
                十年大限四化（{ziweiOverlay.activeDaXian.ganZhi} · {ziweiOverlay.activeDaXian.startAge}–{ziweiOverlay.activeDaXian.endAge}岁）
              </div>
              <div className="rhythm-sihua-mini-row">
                {ziweiOverlay.daxianSiHua.map((h) => (
                  <span key={`dx-${h.type}`} className="rhythm-sihua-mini">
                    <em className={`rhythm-sihua-tag ${SIHUA_BADGE_CLASS[h.type] ?? ''}`}>
                      {h.star}
                      {h.type}
                    </em>
                    <span>入{formatPalaceName(h.natalPalace)}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
          <div className="rhythm-sihua-section">
            <div className="rhythm-sihua-label">
              流年四化（{ziweiOverlay.ziweiLunarYearGanZhi ?? ziweiOverlay.liunianGanZhi} · 正月初一换岁）
            </div>
            <div className="rhythm-sihua-grid">
              {ziweiOverlay.annualSiHua.map((h) => (
                <div key={`ann-${h.type}`} className="rhythm-sihua-card">
                  <div className="rhythm-sihua-top">
                    <span className={`rhythm-sihua-tag ${SIHUA_BADGE_CLASS[h.type] ?? ''}`}>
                      {h.star}
                      {h.type}
                    </span>
                    <span className="rhythm-sihua-palace">
                      入本命{formatPalaceName(h.natalPalace)}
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
                  <span>入{formatPalaceName(h.natalPalace)}</span>
                </span>
              ))}
            </div>
          </div>
          {ziweiOverlay.stackedResonances && ziweiOverlay.stackedResonances.length > 0 && (
            <div className="rhythm-interactions-list">
              {ziweiOverlay.stackedResonances.map((sr, idx) => (
                <div
                  key={`stack-${idx}`}
                  className={`rhythm-hit-row tone-${sr.polarity === 'tension' ? 'tension' : sr.polarity === 'flow' ? 'flow' : 'catalyst'}`}
                >
                  <span className="rhythm-hit-badge">
                    三层叠宫·{formatPalaceName(sr.palace)}
                  </span>
                  <span>{sr.summary}</span>
                </div>
              ))}
            </div>
          )}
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
        <div
          id="disc-panel-astro"
          className="rhythm-disc-panel"
          role="region"
          aria-labelledby="disc-btn-astro"
        >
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
        <XuanKongNinePalacePanel
          xuankong={xuankongOverlay}
          panelId="disc-panel-xuankong"
          labelledBy="disc-btn-xuankong"
        />
      )}

      {activeTab === 'bagua' && (
        <div
          id="disc-panel-bagua"
          className="rhythm-disc-panel"
          role="region"
          aria-labelledby="disc-btn-bagua"
        >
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
