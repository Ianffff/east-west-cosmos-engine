import React, { useEffect, useMemo, useState } from 'react';
import type {
  AspectPhase,
  CosmosSnapshot,
  ExactAspectDeg,
  FivePlanetId,
} from '../../../types/cosmos.schema';
import { evaluateTimelineProbe } from '../../engine/timelineProbe';
import {
  BODY_DISPLAY_META,
  FIVE_PLANETS_ORDER,
  KNOWLEDGE_DICT,
  formatUtcDateOnly,
  formatUtcShort,
  lookupClassicalDignity,
  type TransitWindowMode,
} from '../../ui/cosmosClient';
import { GlossaryTerm } from './GlossaryTerm';
import { HistoricalEpochPanel } from './HistoricalEpochPanel';
import { SingleAxisTimeline } from './SingleAxisTimeline';
import './Timeline.css';

interface DualTrackTimelineProps {
  snapshot: CosmosSnapshot;
  referenceUtcIso: string;
  transitMode: TransitWindowMode;
  defaultShowFullDetails?: boolean;
  onChangeReferenceDate: (nextUtcIso: string) => void;
  onChangeTransitMode: (mode: TransitWindowMode) => void;
}

type WesternSubTab = 'retrogrades' | 'ingresses' | 'aspects';

const ASPECT_LABELS: Record<ExactAspectDeg, string> = {
  0: '0° 合相',
  90: '90° 刑相',
  120: '120° 拱相',
  180: '180° 冲相',
};

const PHASE_LABELS: Record<AspectPhase, { cn: string; badgeClass: string }> = {
  applying: { cn: '入相位（渐近）', badgeClass: 'pill-celadon' },
  exact: { cn: '精准重合', badgeClass: 'pill-bronze' },
  separating: { cn: '出相位（渐远）', badgeClass: '' },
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

function clampPct(v: number): number {
  return Math.max(0, Math.min(100, v));
}

export const DualTrackTimeline: React.FC<DualTrackTimelineProps> = ({
  snapshot,
  referenceUtcIso,
  transitMode,
  defaultShowFullDetails = false,
  onChangeReferenceDate,
  onChangeTransitMode,
}) => {
  const [probeUtcIso, setProbeUtcIso] = useState<string>(referenceUtcIso);
  const [showFullDetails, setShowFullDetails] = useState<boolean>(defaultShowFullDetails);
  const [westernTab, setWesternTab] = useState<WesternSubTab>('retrogrades');
  const [planetFilter, setPlanetFilter] = useState<FivePlanetId | 'ALL'>('ALL');
  const [aspectFilter, setAspectFilter] = useState<ExactAspectDeg | 'ALL'>('ALL');

  const { transits } = snapshot.layer1;
  const { bazi } = snapshot.layer2;
  const { dayun } = bazi;

  // Keep probe instant aligned when anchor date or transit range shifts
  useEffect(() => {
    const startMs = Date.parse(transits.range.startUtc);
    const endMs = Date.parse(transits.range.endUtc);
    const refMs = Date.parse(referenceUtcIso);
    if (Number.isFinite(refMs) && refMs >= startMs && refMs <= endMs) {
      setProbeUtcIso(referenceUtcIso);
    } else {
      setProbeUtcIso(transits.range.startUtc);
    }
  }, [referenceUtcIso, transits.range.startUtc, transits.range.endUtc]);

  const effectiveProbeIso = useMemo(() => {
    const startMs = Date.parse(transits.range.startUtc);
    const endMs = Date.parse(transits.range.endUtc);
    const rawMs = Date.parse(probeUtcIso);
    const clampedMs = Number.isFinite(rawMs)
      ? Math.max(startMs, Math.min(endMs, rawMs))
      : startMs;
    return new Date(clampedMs).toISOString();
  }, [probeUtcIso, transits.range.startUtc, transits.range.endUtc]);

  // Single source of truth for SingleAxisTimeline, expanded DaYun hero, and cycle highlight (V2-03)
  const probeResult = useMemo(
    () => evaluateTimelineProbe(snapshot, effectiveProbeIso),
    [snapshot, effectiveProbeIso],
  );

  const activeDayun = probeResult.eastern.activeDayun;
  const activeDayunProgress = probeResult.eastern.activeDayunProgress;
  const activeLiunian = probeResult.eastern.liunian;
  const activeLiuyue = probeResult.eastern.liuyue;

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
      transits.aspects.filter(
        (a) =>
          (planetFilter === 'ALL' || a.transitPlanet === planetFilter) &&
          (aspectFilter === 'ALL' || a.aspectDeg === aspectFilter),
      ),
    [transits.aspects, planetFilter, aspectFilter],
  );

  const refDateValue = formatUtcDateOnly(referenceUtcIso);

  return (
    <div className="timeline-stack">
      <div className="obs-panel obs-panel-bronze">
        <div className="obs-panel-header">
          <h3 className="obs-panel-title">
            <span>时空流转推演</span>
            <span className="layer-badge layer-badge-1">[物理观测]</span>
            <span className="layer-badge layer-badge-2">[符号隐喻]</span>
          </h3>

          <div className="timeline-controls-bar">
            <div className="seg-group" aria-label="推演窗口模式">
              <button
                type="button"
                className={`seg-btn ${transitMode === 'reference_year' ? 'active' : ''}`}
                onClick={() => onChangeTransitMode('reference_year')}
              >
                观测日起未来一年
              </button>
              <button
                type="button"
                className={`seg-btn ${transitMode === 'birth_year' ? 'active' : ''}`}
                onClick={() => onChangeTransitMode('birth_year')}
              >
                出生后第一年
              </button>
            </div>

            <label className="timeline-date-picker">
              <span>观测起点</span>
              <input
                type="date"
                className="obs-input"
                style={{ width: 142, height: 32, fontSize: 12 }}
                value={refDateValue}
                onChange={(e) => {
                  if (!e.target.value) return;
                  onChangeReferenceDate(`${e.target.value}T00:00:00.000Z`);
                }}
              />
            </label>
          </div>
        </div>

        <div className="obs-panel-body timeline-body-stack">
          {/* 1. Primary V2 Unified Single-Axis Space-Time Probe */}
          <SingleAxisTimeline
            snapshot={snapshot}
            probeUtcIso={effectiveProbeIso}
            probeResult={probeResult}
            onChangeProbeUtcIso={setProbeUtcIso}
          />

          {/* 2. Three-Culture Historical & Classical Comparison */}
          <HistoricalEpochPanel layer1={snapshot.layer1} layer2={snapshot.layer2} />

          {/* 3. Progressive Disclosure Drawer: Full DaYun Cycles & Western Ephemeris Tables */}
          <div className="timeline-details-drawer">
            <button
              type="button"
              className="details-drawer-toggle"
              aria-expanded={showFullDetails}
              onClick={() => setShowFullDetails((v) => !v)}
            >
              <span>
                {showFullDetails
                  ? '▾ 收起完整年历与天文明细'
                  : `▸ 展开完整年历与天文明细（全部十年大运 · ${transits.retrogrades.length} 段逆行 · ${transits.ingresses.length} 次换座 · ${transits.aspects.length} 次本命相位）`}
              </span>
            </button>

            {showFullDetails && (
              <div className="dual-tracks-grid">
                {/* LEFT COLUMN: Complete Eastern DaYun & Annual Pillars (Synced 1:1 with probeResult) */}
                <div className="obs-panel">
                  <div className="obs-panel-header">
                    <h4 className="obs-panel-title">
                      <span>东方历法 · 十年大运与岁运明细</span>
                    </h4>
                    <span className="pill-tag pill-bronze">{probeResult.probeDateLabel}</span>
                  </div>

                  <div className="obs-panel-body">
                    <div className="dayun-hero-box">
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                          flexWrap: 'wrap',
                        }}
                      >
                        <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          排运方向：<strong>{dayun.isForward ? '顺排' : '逆排'}</strong>
                        </span>
                        <span className="mono" style={{ fontSize: 11.5, color: 'var(--accent-bronze)' }}>
                          <GlossaryTerm termKey="qiyun">精确起运</GlossaryTerm>：
                          {dayun.startAgeYears}岁 {dayun.startAgeMonths}月 {dayun.startAgeDays}天
                        </span>
                      </div>

                      <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        交运日期：{formatUtcDateOnly(dayun.startDateIso)}
                      </div>

                      {activeDayun ? (
                        <>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'baseline',
                              marginTop: 4,
                              gap: 8,
                              flexWrap: 'wrap',
                            }}
                          >
                            <span
                              className="serif"
                              style={{ fontSize: 17, fontWeight: 600, color: 'var(--text-primary)' }}
                            >
                              当前十年大运：{activeDayun.ganZhi}
                            </span>
                            <span className="mono" style={{ fontSize: 12, color: 'var(--accent-bronze)' }}>
                              {activeDayun.startYear}–{activeDayun.endYear}（已行{' '}
                              {(activeDayunProgress * 100).toFixed(1)}%）
                            </span>
                          </div>
                          <div className="dayun-progress-track">
                            <div
                              className="dayun-progress-fill"
                              style={{ width: `${clampPct(activeDayunProgress * 100)}%` }}
                            />
                          </div>
                        </>
                      ) : (
                        <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4 }}>
                          当前探测时刻早于起运日期，尚处于童限阶段。
                        </div>
                      )}
                    </div>

                    {/* All DaYun 10-Year Cycles (Never truncated so final-cycle highlight stays visible) */}
                    <div className="dayun-cycles-grid">
                      {dayun.cycles.map((cycle) => {
                        const isActive = activeDayun !== null && activeDayun.index === cycle.index;
                        return (
                          <div
                            key={cycle.index}
                            className={`dayun-cycle-card ${isActive ? 'active' : ''}`}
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

                    {/* Liunian & Liuyue synced with active probe */}
                    <div className="liunian-grid">
                      <div className="liunian-card">
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          流年太岁（按立春切换）
                        </span>
                        <span
                          className="serif"
                          style={{ fontSize: 19, fontWeight: 600, color: 'var(--accent-bronze)' }}
                        >
                          {activeLiunian.ganZhi} 年 · {activeLiunian.year}
                        </span>
                      </div>

                      <div className="liunian-card">
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          当令流月（按十二节切换）
                        </span>
                        <span className="serif" style={{ fontSize: 19, fontWeight: 600, color: '#74b5a4' }}>
                          {activeLiuyue.ganZhi} 月
                        </span>
                        <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                          {activeLiuyue.solarTermName}节气段
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN: Complete Western Transit Tables */}
                <div className="obs-panel">
                  <div className="obs-panel-header">
                    <h4 className="obs-panel-title">
                      <span>西方天文 · 行星逆行、换座与精确本命相位表</span>
                    </h4>
                  </div>

                  <div className="obs-panel-body">
                    <div className="western-filter-row">
                      <div className="seg-group" role="tablist" aria-label="西方行运明细分类">
                        <button
                          type="button"
                          className={`seg-btn ${westernTab === 'retrogrades' ? 'active' : ''}`}
                          onClick={() => setWesternTab('retrogrades')}
                        >
                          逆行与停滞带 ({filteredRetrogrades.length})
                        </button>
                        <button
                          type="button"
                          className={`seg-btn ${westernTab === 'ingresses' ? 'active' : ''}`}
                          onClick={() => setWesternTab('ingresses')}
                        >
                          行星换座 ({filteredIngresses.length})
                        </button>
                        <button
                          type="button"
                          className={`seg-btn ${westernTab === 'aspects' ? 'active' : ''}`}
                          onClick={() => setWesternTab('aspects')}
                        >
                          本命精确相位 ({filteredAspects.length})
                        </button>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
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
                    </div>

                    {westernTab === 'aspects' && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                        {(['ALL', 0, 90, 120, 180] as const).map((deg) => (
                          <button
                            key={String(deg)}
                            type="button"
                            className={`compass-toggle-btn ${aspectFilter === deg ? 'active' : ''}`}
                            onClick={() => setAspectFilter(deg)}
                          >
                            {deg === 'ALL' ? '全部相位' : ASPECT_LABELS[deg]}
                          </button>
                        ))}
                      </div>
                    )}

                    {westernTab === 'retrogrades' && (
                      <div className="event-scroll-list">
                        {filteredRetrogrades.length === 0 ? (
                          <div className="event-card" style={{ color: 'var(--text-muted)' }}>
                            当前筛选条件下该一年窗口内无行星逆行事件。
                          </div>
                        ) : (
                          filteredRetrogrades.map((rx, idx) => {
                            const meta = BODY_DISPLAY_META[rx.planet];
                            return (
                              <div key={`${rx.planet}-${idx}`} className="event-card station-highlight">
                                <div className="event-card-top">
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                    <span style={{ color: meta.color, fontSize: 15 }}>{meta.glyph}</span>
                                    <strong>
                                      {meta.westernCn} · {meta.easternName} 视逆行周期
                                    </strong>
                                    <span className="rx-badge">Rx</span>
                                  </span>
                                  <span className="mono" style={{ fontSize: 11.5, color: 'var(--accent-bronze)' }}>
                                    {rx.stationRetrogradeLonDeg.toFixed(2)}° →{' '}
                                    {rx.stationDirectLonDeg.toFixed(2)}°
                                  </span>
                                </div>

                                <div className="event-card-meta">
                                  <span>开始逆行：{formatUtcShort(rx.stationRetrogradeUtc)}</span>
                                  <span>恢复顺行：{formatUtcShort(rx.stationDirectUtc)}</span>
                                </div>

                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                                  <span className="station-band-pill">
                                    ◈ 转逆停滞带 (±3天)：{formatUtcDateOnly(rx.retrogradeStationWindowStartUtc)} ~{' '}
                                    {formatUtcDateOnly(rx.retrogradeStationWindowEndUtc)}
                                  </span>
                                  <span className="station-band-pill">
                                    ◈ 转顺停滞带 (±3天)：{formatUtcDateOnly(rx.directStationWindowStartUtc)} ~{' '}
                                    {formatUtcDateOnly(rx.directStationWindowEndUtc)}
                                  </span>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}

                    {westernTab === 'ingresses' && (
                      <div className="event-scroll-list">
                        {filteredIngresses.length === 0 ? (
                          <div className="event-card" style={{ color: 'var(--text-muted)' }}>
                            当前筛选条件下该窗口内无换座事件。
                          </div>
                        ) : (
                          filteredIngresses.map((ing, idx) => {
                            const meta = BODY_DISPLAY_META[ing.planet];
                            const fromSec = KNOWLEDGE_DICT.zodiacSectors[ing.fromSectorIndex];
                            const toSec = KNOWLEDGE_DICT.zodiacSectors[ing.toSectorIndex];
                            const dignity = lookupClassicalDignity(ing.planet, ing.toSectorIndex);

                            return (
                              <div key={`${ing.planet}-${ing.utcIso}-${idx}`} className="event-card">
                                <div className="event-card-top">
                                  <span
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 6,
                                      flexWrap: 'wrap',
                                    }}
                                  >
                                    <span style={{ color: meta.color, fontSize: 15 }}>{meta.glyph}</span>
                                    <strong>
                                      {meta.westernCn} · {meta.easternName}
                                    </strong>
                                    <span>
                                      {fromSec?.zodiacCn} →{' '}
                                      <strong style={{ color: 'var(--accent-bronze)' }}>
                                        {toSec?.zodiacCn}
                                      </strong>
                                    </span>
                                    {ing.isReentry && <span className="pill-tag pill-amber">二次重入</span>}
                                  </span>

                                  <span className="pill-tag pill-bronze">
                                    <GlossaryTerm termKey="dignity">古典状态</GlossaryTerm>：{dignity.labelCn}
                                  </span>
                                </div>

                                <div className="event-card-meta">
                                  <span>时刻：{formatUtcShort(ing.utcIso)}</span>
                                  <span>交界黄经：{ing.boundaryLonDeg}°</span>
                                  <span>
                                    方向：{ing.direction === 'retrograde' ? '逆行退入' : '顺行进入'}
                                  </span>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}

                    {westernTab === 'aspects' && (
                      <div className="event-scroll-list">
                        {filteredAspects.length === 0 ? (
                          <div className="event-card" style={{ color: 'var(--text-muted)' }}>
                            当前筛选条件下该窗口内无精确本命相位触发。
                          </div>
                        ) : (
                          filteredAspects.map((asp, idx) => {
                            const meta = BODY_DISPLAY_META[asp.transitPlanet];
                            const phaseInfo = PHASE_LABELS[asp.phaseAtRangeStart];
                            return (
                              <div
                                key={`${asp.transitPlanet}-${asp.natalTarget}-${asp.exactUtcIso}-${idx}`}
                                className="event-card"
                              >
                                <div className="event-card-top">
                                  <span
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 6,
                                      flexWrap: 'wrap',
                                    }}
                                  >
                                    <span style={{ color: meta.color, fontSize: 15 }}>{meta.glyph}</span>
                                    <strong>
                                      行运{meta.westernCn} {ASPECT_LABELS[asp.aspectDeg]}{' '}
                                      {NATAL_TARGET_CN[asp.natalTarget] ?? asp.natalTarget}
                                    </strong>
                                    {asp.isTransitRetrograde && <span className="rx-badge">Rx</span>}
                                  </span>
                                  <span className={`pill-tag ${phaseInfo.badgeClass}`}>
                                    <GlossaryTerm termKey="aspect_phase">{phaseInfo.cn}</GlossaryTerm>
                                  </span>
                                </div>

                                <div className="event-card-meta">
                                  <span>精确时刻：{formatUtcShort(asp.exactUtcIso)}</span>
                                  <span>行运黄经：{asp.transitLonDeg.toFixed(2)}°</span>
                                  <span>本命黄经：{asp.natalLonDeg.toFixed(2)}°</span>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
