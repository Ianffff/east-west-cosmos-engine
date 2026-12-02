import React, { useMemo, useState } from 'react';
import { DateTime } from 'luxon';
import type {
  AspectPhase,
  CosmosSnapshot,
  ExactAspectDeg,
  FivePlanetId,
} from '../../../types/cosmos.schema';
import {
  BODY_DISPLAY_META,
  FIVE_PLANETS_ORDER,
  KNOWLEDGE_DICT,
  formatUtcDateOnly,
  formatUtcShort,
  lookupClassicalDignity,
  type TransitWindowMode,
} from '../../ui/cosmosClient';
import './Timeline.css';

interface DualTrackTimelineProps {
  snapshot: CosmosSnapshot;
  referenceUtcIso: string;
  transitMode: TransitWindowMode;
  onChangeReferenceDate: (nextUtcIso: string) => void;
  onChangeTransitMode: (mode: TransitWindowMode) => void;
}

type WesternSubTab = 'retrogrades' | 'ingresses' | 'aspects';

const ASPECT_LABELS: Record<ExactAspectDeg, string> = {
  0: '0° 合相 (Conjunction)',
  90: '90° 刑相 (Square)',
  120: '120° 拱相 (Trine)',
  180: '180° 冲相 (Opposition)',
};

const PHASE_LABELS: Record<AspectPhase, { cn: string; badgeClass: string }> = {
  applying: { cn: '入相位 Applying', badgeClass: 'pill-celadon' },
  exact: { cn: '精准 Exact', badgeClass: 'pill-bronze' },
  separating: { cn: '出相位 Separating', badgeClass: '' },
};

const NATAL_TARGET_CN: Record<string, string> = {
  Sun: '本命太阳',
  Moon: '本命月亮',
  Mercury: '本命水星',
  Venus: '本命金星',
  Mars: '本命火星',
  Jupiter: '本命木星',
  Saturn: '本命土星',
  ASC: '本命上升点 ASC',
};

function clampPct(v: number): number {
  return Math.max(0, Math.min(100, v));
}

export const DualTrackTimeline: React.FC<DualTrackTimelineProps> = ({
  snapshot,
  referenceUtcIso,
  transitMode,
  onChangeReferenceDate,
  onChangeTransitMode,
}) => {
  const [westernTab, setWesternTab] = useState<WesternSubTab>('retrogrades');
  const [planetFilter, setPlanetFilter] = useState<FivePlanetId | 'ALL'>('ALL');
  const [aspectFilter, setAspectFilter] = useState<ExactAspectDeg | 'ALL'>('ALL');

  const { transits } = snapshot.layer1;
  const { bazi, wheelAlignment } = snapshot.layer2;
  const { currentTimeline, dayun } = bazi;
  const { macroEraContext } = wheelAlignment;

  const activeDayun =
    currentTimeline.currentDayunIndex !== null
      ? dayun.cycles[currentTimeline.currentDayunIndex] ?? null
      : null;

  const rangeStartMs = Date.parse(transits.range.startUtc);
  const rangeEndMs = Date.parse(transits.range.endUtc);
  const rangeSpanMs = Math.max(1, rangeEndMs - rangeStartMs);

  const toPct = (iso: string): number => {
    const ms = Date.parse(iso);
    if (!Number.isFinite(ms)) return 0;
    return clampPct(((ms - rangeStartMs) / rangeSpanMs) * 100);
  };

  // Month tick marks along the 365-day visual axis
  const monthTicks = useMemo(() => {
    const startDt = DateTime.fromMillis(rangeStartMs, { zone: 'utc' });
    const ticks: Array<{ label: string; leftPct: number }> = [];
    for (let i = 0; i <= 12; i += 2) {
      const dt = startDt.plus({ months: i });
      const ms = dt.toMillis();
      if (ms <= rangeEndMs + 86_400_000 * 3) {
        ticks.push({
          label: dt.toFormat('yy-MM'),
          leftPct: clampPct(((ms - rangeStartMs) / rangeSpanMs) * 100),
        });
      }
    }
    return ticks;
  }, [rangeStartMs, rangeEndMs, rangeSpanMs]);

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
      {/* Unified Dual-Track Synchronized Header + Swimlane Visual */}
      <div className="obs-panel obs-panel-bronze">
        <div className="obs-panel-header">
          <h3 className="obs-panel-title">
            <span>动态时空双轨同步时间轴</span>
            <span className="layer-badge layer-badge-1">Layer 1 · 行运实测</span>
            <span className="layer-badge layer-badge-2">Layer 2 · 大运流年与庙旺</span>
          </h3>

          <div className="timeline-controls-bar">
            <div className="seg-group" aria-label="推演窗口模式">
              <button
                type="button"
                className={`seg-btn ${transitMode === 'reference_year' ? 'active' : ''}`}
                onClick={() => onChangeTransitMode('reference_year')}
              >
                锚定日起未来一年
              </button>
              <button
                type="button"
                className={`seg-btn ${transitMode === 'birth_year' ? 'active' : ''}`}
                onClick={() => onChangeTransitMode('birth_year')}
              >
                出生起第一年
              </button>
            </div>

            <label className="timeline-date-picker">
              <span>观测锚定日 (UTC):</span>
              <input
                type="date"
                className="obs-input"
                style={{ width: 142, height: 30, fontSize: 12 }}
                value={refDateValue}
                onChange={(e) => {
                  if (!e.target.value) return;
                  onChangeReferenceDate(`${e.target.value}T00:00:00.000Z`);
                }}
              />
            </label>
          </div>
        </div>

        <div className="obs-panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Shared 365-Day Synchronized Swimlane */}
          <div className="swimlane-box">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, fontSize: 11.5 }}>
              <span className="mono" style={{ color: 'var(--text-secondary)' }}>
                窗口区间：{formatUtcDateOnly(transits.range.startUtc)} → {formatUtcDateOnly(transits.range.endUtc)}（365 天 · 亚分钟级求根）
              </span>
              <span style={{ color: 'var(--text-muted)' }}>
                琥珀斜纹带 = 逆行前后 ±3 天停滞高波动期 (Station) · 克制仪表刻度，非负面恐吓
              </span>
            </div>

            <div className="swimlane-row">
              <div className="swimlane-label">
                <span>UTC 历元轴</span>
              </div>
              <div className="swimlane-axis-months">
                {monthTicks.map((t, idx) => (
                  <span
                    key={`${t.label}-${idx}`}
                    className="swimlane-month-tick"
                    style={{ left: `${t.leftPct}%` }}
                  >
                    {t.label}
                  </span>
                ))}
              </div>
            </div>

            {/* Swimlane 1: Eastern Track */}
            <div className="swimlane-row">
              <div className="swimlane-label">
                <span style={{ color: 'var(--accent-bronze)' }}>东方轨道</span>
                <small>大运 / 流年 / 流月</small>
              </div>
              <div className="swimlane-track">
                <div className="swimlane-eastern-band">
                  <span>
                    大运：{activeDayun ? `${activeDayun.ganZhi}（${activeDayun.startYear}–${activeDayun.endYear}）` : '起运前'}
                  </span>
                  <span>
                    流年太岁：{currentTimeline.liunian.ganZhi} · 流月：{currentTimeline.liuyue.ganZhi}（{currentTimeline.liuyue.solarTermName}）
                  </span>
                </div>
              </div>
            </div>

            {/* Swimlane 2: Western Retrogrades & ±3d Station Windows */}
            <div className="swimlane-row">
              <div className="swimlane-label">
                <span style={{ color: 'var(--accent-amber)' }}>逆行与停滞带</span>
                <small>{transits.retrogrades.length} 段逆行 · ±3d 停滞</small>
              </div>
              <div className="swimlane-track">
                {transits.retrogrades.map((rx, idx) => {
                  const left = toPct(rx.stationRetrogradeUtc);
                  const right = toPct(rx.stationDirectUtc);
                  const width = Math.max(1.2, right - left);
                  const st1Left = toPct(rx.retrogradeStationWindowStartUtc);
                  const st1Width = Math.max(1, toPct(rx.retrogradeStationWindowEndUtc) - st1Left);
                  const st2Left = toPct(rx.directStationWindowStartUtc);
                  const st2Width = Math.max(1, toPct(rx.directStationWindowEndUtc) - st2Left);
                  const meta = BODY_DISPLAY_META[rx.planet];

                  return (
                    <React.Fragment key={`${rx.planet}-${idx}`}>
                      <div
                        className="swimlane-rx-bar"
                        style={{ left: `${left}%`, width: `${width}%`, borderColor: meta.color }}
                        title={`${meta.westernCn}逆行：${formatUtcDateOnly(rx.stationRetrogradeUtc)} ~ ${formatUtcDateOnly(rx.stationDirectUtc)}`}
                      />
                      <div
                        className="swimlane-station-band"
                        style={{ left: `${st1Left}%`, width: `${st1Width}%` }}
                        title={`${meta.westernCn}转逆停滞窗口 (±3天)：${formatUtcDateOnly(rx.retrogradeStationWindowStartUtc)} ~ ${formatUtcDateOnly(rx.retrogradeStationWindowEndUtc)}`}
                      />
                      <div
                        className="swimlane-station-band"
                        style={{ left: `${st2Left}%`, width: `${st2Width}%` }}
                        title={`${meta.westernCn}转顺停滞窗口 (±3天)：${formatUtcDateOnly(rx.directStationWindowStartUtc)} ~ ${formatUtcDateOnly(rx.directStationWindowEndUtc)}`}
                      />
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* Swimlane 3: Western Ingresses & Exact Natal Aspects */}
            <div className="swimlane-row">
              <div className="swimlane-label">
                <span style={{ color: 'var(--layer1-color)' }}>换座与精确相位</span>
                <small>
                  {transits.ingresses.length} 次换座 · {transits.aspects.length} 次相位
                </small>
              </div>
              <div className="swimlane-track">
                {transits.ingresses.map((ing, idx) => {
                  const meta = BODY_DISPLAY_META[ing.planet];
                  const targetSec = KNOWLEDGE_DICT.zodiacSectors[ing.toSectorIndex];
                  return (
                    <span
                      key={`ing-${idx}`}
                      className="swimlane-marker-diamond"
                      style={{ left: `${toPct(ing.utcIso)}%`, background: meta.color }}
                      title={`${meta.westernCn}换入${targetSec?.zodiacCn ?? ''} (${formatUtcShort(ing.utcIso)})${ing.isReentry ? ' · 二次进出' : ''}`}
                    />
                  );
                })}
                {transits.aspects.map((asp, idx) => {
                  const meta = BODY_DISPLAY_META[asp.transitPlanet];
                  return (
                    <span
                      key={`asp-${idx}`}
                      className="swimlane-marker-dot"
                      style={{
                        left: `${toPct(asp.exactUtcIso)}%`,
                        background: asp.aspectDeg === 120 ? '#68a484' : meta.color,
                        top: '70%',
                      }}
                      title={`${meta.westernCn} ${asp.aspectDeg}° ${NATAL_TARGET_CN[asp.natalTarget] ?? asp.natalTarget} (${formatUtcShort(asp.exactUtcIso)})`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Parallel Eastern & Western Detailed Track Columns */}
          <div className="dual-tracks-grid">
            {/* LEFT COLUMN: Eastern Track (DaYun / Liunian / Liuyue / Sanyuan Jiuyun) */}
            <div className="obs-panel">
              <div className="obs-panel-header">
                <h4 className="obs-panel-title">
                  <span>东方轨道 · 大运流年流月</span>
                  <span className="layer-badge layer-badge-2">节气交节基准</span>
                </h4>
                <span className="pill-tag pill-bronze">{macroEraContext.sanyuanJiuyun.currentLabel}</span>
              </div>

              <div className="obs-panel-body">
                {/* Active DaYun & Precise Start Info */}
                <div className="dayun-hero-box">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      起运方向：<strong>{dayun.isForward ? '阳男阴女 · 顺排' : '阴男阳女 · 逆排'}</strong>
                    </span>
                    <span className="mono" style={{ fontSize: 11.5, color: 'var(--accent-bronze)' }}>
                      精确起运：{dayun.startAgeYears}岁 {dayun.startAgeMonths}月 {dayun.startAgeDays}天
                    </span>
                  </div>

                  <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    精确交运日期：{formatUtcDateOnly(dayun.startDateIso)}
                  </div>

                  {activeDayun ? (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 4 }}>
                        <span className="serif" style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-primary)' }}>
                          当前十年大运：{activeDayun.ganZhi}
                        </span>
                        <span className="mono" style={{ fontSize: 12, color: 'var(--accent-bronze)' }}>
                          {activeDayun.startYear}–{activeDayun.endYear}（已行 {(currentTimeline.currentDayunProgress * 100).toFixed(1)}%）
                        </span>
                      </div>
                      <div className="dayun-progress-track">
                        <div
                          className="dayun-progress-fill"
                          style={{ width: `${clampPct(currentTimeline.currentDayunProgress * 100)}%` }}
                        />
                      </div>
                    </>
                  ) : (
                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4 }}>
                      当前观测锚定日早于起运日期，尚处于童限（未入首步十年大运）。
                    </div>
                  )}
                </div>

                {/* All DaYun 10-Year Cycles */}
                <div className="dayun-cycles-grid">
                  {dayun.cycles.slice(0, 8).map((cycle) => {
                    const isActive = currentTimeline.currentDayunIndex === cycle.index;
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

                {/* Liunian (Lichun) & Liuyue (12 Jie) */}
                <div className="liunian-grid">
                  <div className="liunian-card">
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>流年太岁（按立春切换）</span>
                    <span className="serif" style={{ fontSize: 20, fontWeight: 600, color: 'var(--accent-bronze)' }}>
                      {currentTimeline.liunian.ganZhi} 年 · {currentTimeline.liunian.year}
                    </span>
                    <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                      {currentTimeline.liunian.note}
                    </span>
                  </div>

                  <div className="liunian-card">
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>当令流月（按十二节切换）</span>
                    <span className="serif" style={{ fontSize: 20, fontWeight: 600, color: '#74b5a4' }}>
                      {currentTimeline.liuyue.ganZhi} 月
                    </span>
                    <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                      当令节气段：{currentTimeline.liuyue.solarTermName}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Western Track (Retrogrades+Station, Ingresses+Dignity, Exact Natal Aspects) */}
            <div className="obs-panel">
              <div className="obs-panel-header">
                <h4 className="obs-panel-title">
                  <span>西方轨道 · 行星换座、逆行停滞与本命相位</span>
                  <span className="layer-badge layer-badge-1">Layer 1 精确时刻</span>
                </h4>
              </div>

              <div className="obs-panel-body">
                {/* Sub-tabs + Planet Filter */}
                <div className="western-filter-row">
                  <div className="seg-group" role="tablist" aria-label="西方轨道分类">
                    <button
                      type="button"
                      className={`seg-btn ${westernTab === 'retrogrades' ? 'active' : ''}`}
                      onClick={() => setWesternTab('retrogrades')}
                    >
                      逆行与 ±3d 停滞 ({filteredRetrogrades.length})
                    </button>
                    <button
                      type="button"
                      className={`seg-btn ${westernTab === 'ingresses' ? 'active' : ''}`}
                      onClick={() => setWesternTab('ingresses')}
                    >
                      五大行星换座 ({filteredIngresses.length})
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

                {/* Aspect Degree Sub-filter */}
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

                {/* TAB 1: Retrogrades & ±3d Station Windows */}
                {westernTab === 'retrogrades' && (
                  <div className="event-scroll-list">
                    {filteredRetrogrades.length === 0 ? (
                      <div className="event-card" style={{ color: 'var(--text-muted)' }}>
                        当前筛选条件下该 365 天窗口内无行星逆行事件。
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
                                {rx.stationRetrogradeLonDeg.toFixed(2)}° → {rx.stationDirectLonDeg.toFixed(2)}°
                              </span>
                            </div>

                            <div className="event-card-meta">
                              <span>转逆停滞 (SR): {formatUtcShort(rx.stationRetrogradeUtc)}</span>
                              <span>转顺停滞 (SD): {formatUtcShort(rx.stationDirectUtc)}</span>
                            </div>

                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                              <span className="station-band-pill">
                                ◈ 转逆高波动停滞带 (±3天)：{formatUtcDateOnly(rx.retrogradeStationWindowStartUtc)} ~{' '}
                                {formatUtcDateOnly(rx.retrogradeStationWindowEndUtc)}
                              </span>
                              <span className="station-band-pill">
                                ◈ 转顺高波动停滞带 (±3天)：{formatUtcDateOnly(rx.directStationWindowStartUtc)} ~{' '}
                                {formatUtcDateOnly(rx.directStationWindowEndUtc)}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {/* TAB 2: Five-Planet Zodiac Ingresses + Classical Dignity */}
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
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <span style={{ color: meta.color, fontSize: 15 }}>{meta.glyph}</span>
                                <strong>
                                  {meta.westernCn} · {meta.easternName}
                                </strong>
                                <span>
                                  {fromSec?.zodiacCn} → <strong style={{ color: 'var(--accent-bronze)' }}>{toSec?.zodiacCn}</strong>
                                </span>
                                {ing.isReentry && (
                                  <span className="pill-tag pill-amber">二次进出 Reentry</span>
                                )}
                              </span>

                              <span className="pill-tag pill-bronze">
                                古典尊贵：{dignity.labelCn}
                              </span>
                            </div>

                            <div className="event-card-meta">
                              <span>UTC: {formatUtcShort(ing.utcIso)}</span>
                              <span>交界黄经: {ing.boundaryLonDeg}°</span>
                              <span>
                                方向：{ing.direction === 'retrograde' ? '逆行退入 (Rx)' : '顺行进入'}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {/* TAB 3: Exact Natal Trigger Aspects (0/90/120/180, Applying vs Separating) */}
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
                          <div key={`${asp.transitPlanet}-${asp.natalTarget}-${asp.exactUtcIso}-${idx}`} className="event-card">
                            <div className="event-card-top">
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <span style={{ color: meta.color, fontSize: 15 }}>{meta.glyph}</span>
                                <strong>
                                  行运{meta.westernCn} {ASPECT_LABELS[asp.aspectDeg]} {NATAL_TARGET_CN[asp.natalTarget] ?? asp.natalTarget}
                                </strong>
                                {asp.isTransitRetrograde && <span className="rx-badge">Rx</span>}
                              </span>
                              <span className={`pill-tag ${phaseInfo.badgeClass}`}>
                                {phaseInfo.cn}
                              </span>
                            </div>

                            <div className="event-card-meta">
                              <span>精准 UTC: {formatUtcShort(asp.exactUtcIso)}</span>
                              <span>行运黄经: {asp.transitLonDeg.toFixed(2)}°</span>
                              <span>本命黄经: {asp.natalLonDeg.toFixed(2)}°</span>
                              <span>残差容许度: {asp.orbDegAtExact.toFixed(4)}°</span>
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

          {/* Macro Era Context Strip: Sanyuan Jiuyun + Jupiter-Saturn Era + Outer Planets (Non-WuXing) */}
          <div className="macro-era-grid">
            <div className="macro-era-card bronze">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 13 }}>东方时代 · 三元九运</strong>
                <span className="layer-badge layer-badge-2">20 年大周期</span>
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--accent-bronze)' }}>
                当前：{macroEraContext.sanyuanJiuyun.currentLabel}（{macroEraContext.sanyuanJiuyun.currentRangeYears[0]}–{macroEraContext.sanyuanJiuyun.currentRangeYears[1]}）
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                出生时代背景：{macroEraContext.sanyuanJiuyun.birthLabel}
              </div>
            </div>

            <div className="macro-era-card bronze">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 13 }}>西方时代 · 木土大合周期</strong>
                <span className="layer-badge layer-badge-2">200 年元素时代</span>
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--accent-bronze)' }}>
                {macroEraContext.jupiterSaturnEra.label}
              </div>
              <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                区间：{macroEraContext.jupiterSaturnEra.rangeYears[0]}–{macroEraContext.jupiterSaturnEra.rangeYears[1]}（地心视黄经 0° 合相锚点）
              </div>
            </div>

            <div className="macro-era-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 13 }}>三王星 · 宏观世代背景</strong>
                <span className="pill-tag pill-cobalt">无五行归属</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {macroEraContext.outerPlanetsEraLayer.map((op) => {
                  const meta = BODY_DISPLAY_META[op.body];
                  return (
                    <div key={op.body} style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                      <strong style={{ color: meta.color }}>
                        {meta.glyph} {meta.westernCn}
                      </strong>{' '}
                      落 {op.zodiacCn} <span className="mono">({op.apparentLongitudeDeg.toFixed(1)}°)</span> ·{' '}
                      <span style={{ color: 'var(--text-muted)' }}>wuXingAssigned: false</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
