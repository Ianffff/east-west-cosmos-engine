import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DateTime } from 'luxon';
import type {
  CosmosSnapshot,
  ExactAspectDeg,
  FivePlanetId,
  PersonalRhythmV3,
  WindowArchetype,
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
import {
  CONVERGENCE_STATE_CLASS,
  DisciplineProofStrip,
  UnifiedFocusStrip,
  type DisciplineTab,
} from './DisciplineProofPanels';
import {
  buildPlainWindowClosings,
  buildPlainWindowFocusHint,
  buildPlainWindowVerdict,
  classifyPlainWindowStance,
  stripOccultActionText,
  toPlainWindowHook,
  type ViewMode,
} from '../../ui/plainLanguage';
import './RhythmTimeline.css';

interface RhythmTimelineSectionProps {
  snapshot: CosmosSnapshot;
  rhythm: PersonalRhythmV3;
  referenceUtcIso: string;
  transitMode: TransitWindowMode;
  defaultShowFullDetails?: boolean;
  viewMode?: ViewMode;
  /** V5.2 optional focused calendar year drilled down from the 0–85 year lifelong curve */
  focusedCalendarYear?: number | null;
  focusedAge?: number | null;
  onClearFocusedYear?: () => void;
  onChangeReferenceDate: (nextUtcIso: string) => void;
  onChangeTransitMode: (mode: TransitWindowMode) => void;
}

type WesternSubTab = 'retrogrades' | 'ingresses' | 'aspects';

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
  viewMode = 'pro',
  focusedCalendarYear = null,
  focusedAge = null,
  onClearFocusedYear,
  onChangeReferenceDate,
  onChangeTransitMode,
}) => {
  const [activeDayIndex, setActiveDayIndex] = useState<number>(rhythm.defaultFocusDayIndex);
  const [evidenceOpen, setEvidenceOpen] = useState<boolean>(false);
  const [activeDisciplineTab, setActiveDisciplineTab] = useState<DisciplineTab | null>(null);
  const [showFullDetails, setShowFullDetails] = useState<boolean>(defaultShowFullDetails);
  const [westernTab, setWesternTab] = useState<WesternSubTab>('retrogrades');
  const [planetFilter, setPlanetFilter] = useState<FivePlanetId | 'ALL'>('ALL');
  const waveSvgRef = useRef<SVGSVGElement | null>(null);
  const peakButtonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const peaksRailRef = useRef<HTMLDivElement | null>(null);
  const stickyPillsRef = useRef<HTMLDivElement | null>(null);
  const stickyPillRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const heroCardRef = useRef<HTMLElement | null>(null);
  const disciplineWrapRef = useRef<HTMLDivElement | null>(null);

  const scrollChildHorizontallyCenter = (
    container: HTMLElement | null,
    child: HTMLElement | undefined,
  ) => {
    if (!container || !child || typeof container.scrollTo !== 'function') return;
    const targetLeft = Math.max(
      0,
      child.offsetLeft - (container.clientWidth - child.clientWidth) / 2,
    );
    container.scrollTo({ left: targetLeft, behavior: 'smooth' });
  };

  const toggleDisciplineTab = (tab: DisciplineTab) => {
    setActiveDisciplineTab((prev) => (prev === tab ? null : tab));
  };

  const jumpToDiscipline = (tab: DisciplineTab) => {
    setActiveDisciplineTab(tab);
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        disciplineWrapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  // Re-focus annual peak whenever birth input (including gender/coords/ziHourSect), range, or transit mode changes
  useEffect(() => {
    setActiveDayIndex(rhythm.defaultFocusDayIndex);
    setEvidenceOpen(false);
    setActiveDisciplineTab(null);
  }, [
    snapshot.layer1.time.utcIso,
    snapshot.layer1.input.gender,
    snapshot.layer1.input.latitude,
    snapshot.layer1.input.longitude,
    snapshot.layer1.input.ziHourSect,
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
  const isPreBirth = dayProbe.lifeStage === 'pre_birth';

  useEffect(() => {
    if (isPreBirth && westernTab === 'aspects') {
      setWesternTab('retrogrades');
    }
  }, [isPreBirth, westernTab]);

  const activeWin = dayProbe.matchedWindow;
  const activeSynthesis = dayProbe.synthesisV35 ?? activeWin?.synthesisV35;
  const probeMs = Date.parse(probeUtcIso);
  const quietPrevWin = useMemo(() => {
    if (rhythm.windows.length === 0) return null;
    const before = rhythm.windows.filter((w) => Date.parse(w.endUtcIso) < probeMs);
    return before[before.length - 1] ?? rhythm.windows[rhythm.windows.length - 1] ?? null;
  }, [rhythm.windows, probeMs]);
  const quietNextWin = useMemo(() => {
    if (rhythm.windows.length === 0) return null;
    const after = rhythm.windows.find((w) => Date.parse(w.startUtcIso) > probeMs);
    return after ?? rhythm.windows[0] ?? null;
  }, [rhythm.windows, probeMs]);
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
    setActiveDisciplineTab(null);
    // Horizontal-only container scroll avoids competing smooth scrollIntoView jumps on mobile (fixes R2)
    scrollChildHorizontallyCenter(peaksRailRef.current, peakButtonRefs.current.get(winId));
    scrollChildHorizontallyCenter(stickyPillsRef.current, stickyPillRefs.current.get(winId));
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
  const displayedDateValue =
    transitMode === 'birth_year' || focusedCalendarYear !== null
      ? formatUtcDateOnly(rhythm.rangeStartUtc)
      : refDateValue;
  const rangeSpanTitle =
    transitMode === 'birth_year'
      ? `出生后首年（${formatUtcDateOnly(rhythm.rangeStartUtc).slice(0, 7)} — ${formatUtcDateOnly(rhythm.rangeEndUtc).slice(0, 7)}）`
      : focusedCalendarYear !== null
        ? `${focusedCalendarYear} 全年（${formatUtcDateOnly(rhythm.rangeStartUtc).slice(0, 7)} — ${formatUtcDateOnly(rhythm.rangeEndUtc).slice(0, 7)}）`
        : `未来一年（${formatUtcDateOnly(rhythm.rangeStartUtc).slice(0, 7)} — ${formatUtcDateOnly(rhythm.rangeEndUtc).slice(0, 7)}）`;

  if (viewMode === 'simple') {
    const simpleWindows = rhythm.windows.slice(0, 5);
    const simpleWin = activeWin ?? simpleWindows[0] ?? null;
    const simpleIdx = simpleWin ? simpleWindows.findIndex((w) => w.id === simpleWin.id) : -1;
    const simplePrev =
      simpleWindows.length > 1
        ? simpleWindows[simpleIdx > 0 ? simpleIdx - 1 : simpleWindows.length - 1] ?? null
        : null;
    const simpleNext =
      simpleWindows.length > 1
        ? simpleWindows[
            simpleIdx >= 0 && simpleIdx < simpleWindows.length - 1 ? simpleIdx + 1 : 0
          ] ?? null
        : null;

    const cleanList = (items: string[]): string[] => {
      const seen = new Set<string>();
      const out: string[] = [];
      for (const raw of items) {
        const cleaned = stripOccultActionText(raw);
        if (!cleaned || seen.has(cleaned)) continue;
        seen.add(cleaned);
        out.push(cleaned);
      }
      return out.slice(0, 3);
    };

    const simpleStance = simpleWin ? classifyPlainWindowStance(simpleWin) : null;
    const simpleVerdict =
      simpleWin && simpleStance ? buildPlainWindowVerdict(simpleWin, simpleStance) : '';
    const simpleFocusHint = simpleWin ? buildPlainWindowFocusHint(simpleWin) : null;
    const simpleDoList = simpleWin ? cleanList(simpleWin.doList) : [];
    const simpleAvoidList = simpleWin ? cleanList(simpleWin.avoidList) : [];
    const closingMap = buildPlainWindowClosings(simpleWindows);
    const rawClosing = simpleWin ? (closingMap.get(simpleWin.id) ?? '') : '';
    const simpleClosing = rawClosing && rawClosing !== simpleVerdict ? rawClosing : '';
    const isPreBirthRange = rhythm.observationGuard?.lifeStage === 'pre_birth';
    const isBirthYearSimple = transitMode === 'birth_year';
    const todayYear = DateTime.utc().year;
    const birthYear = snapshot.layer1.input.year;
    const canResetToCurrentYear = todayYear >= birthYear;

    const handleResetToCurrentYear = () => {
      onClearFocusedYear?.();
      onChangeTransitMode('reference_year');
      onChangeReferenceDate(new Date().toISOString());
    };

    const handleSwitchToBirthYear = () => {
      onClearFocusedYear?.();
      onChangeTransitMode('birth_year');
    };

    const hasFocusedYear = focusedCalendarYear !== null;
    const focusedAgeTag = focusedAge !== null ? `（${focusedAge}岁）` : '';

    return (
      <div id="rhythm-year-detail" className="obs-panel obs-panel-bronze simple-rhythm-root">
        <div className="simple-rhythm-head">
          <div className="simple-rhythm-head-row">
            <span className="simple-section-kicker">
              {hasFocusedYear
                ? `${focusedCalendarYear}年关键期${focusedAgeTag}`
                : isBirthYearSimple
                  ? '出生首年关键期'
                  : '今年关键期'}
            </span>
            {(hasFocusedYear || isBirthYearSimple) && (
              <button
                type="button"
                className="simple-rhythm-recover-pill"
                onClick={canResetToCurrentYear ? handleResetToCurrentYear : handleSwitchToBirthYear}
              >
                {canResetToCurrentYear ? '↺ 回到今年' : '↺ 回到出生首年'}
              </button>
            )}
          </div>
          <h3 className="serif simple-rhythm-title">
            {hasFocusedYear
              ? `${focusedCalendarYear}年重点看哪几天`
              : isBirthYearSimple
                ? '出生后第一年重点看哪几天'
                : '未来一年重点看哪几天'}
          </h3>
          <p className="simple-rhythm-sub">
            {isPreBirthRange
              ? canResetToCurrentYear
                ? '当前观测年份早于出生日期，点击下方按钮一键切回今年即可查看你的专属年度节奏。'
                : '当前出生年份晚于今年，可一键切换到出生首年查看初始成长节律。'
              : hasFocusedYear
                ? `已为你筛出 ${focusedCalendarYear} 年${focusedAgeTag}最值得留意的 ${simpleWindows.length} 个关键时段，点选即可查看该怎么安排。`
                : isBirthYearSimple
                  ? `已为你筛出出生首年最值得照护留意的 ${simpleWindows.length} 个关键时段，点选即可查看陪伴要点。`
                  : `已为你筛出未来一年最值得留意的 ${simpleWindows.length} 个关键时段，点选即可查看该怎么安排。`}
          </p>
          {isPreBirthRange && (
            <div className="simple-rhythm-recover-actions">
              {canResetToCurrentYear ? (
                <button
                  type="button"
                  className="obs-btn simple-rhythm-recover-btn"
                  onClick={handleResetToCurrentYear}
                >
                  ↺ 切回今年查看关键期
                </button>
              ) : (
                <button
                  type="button"
                  className="obs-btn simple-rhythm-recover-btn"
                  onClick={handleSwitchToBirthYear}
                >
                  ↺ 切换到出生首年查看
                </button>
              )}
            </div>
          )}
        </div>

        {simpleWindows.length > 0 && (
          <div
            ref={peaksRailRef}
            className="simple-period-rail"
            style={
              {
                '--simple-period-cols': String(Math.min(5, Math.max(2, simpleWindows.length))),
              } as React.CSSProperties
            }
            role="group"
            aria-label={isBirthYearSimple ? '出生首年关键时段' : '未来一年关键时段'}
          >
            {simpleWindows.map((win) => {
              const stance = classifyPlainWindowStance(win);
              const isAct = simpleWin?.id === win.id;
              return (
                <button
                  key={win.id}
                  ref={(el) => {
                    if (el) peakButtonRefs.current.set(win.id, el);
                    else peakButtonRefs.current.delete(win.id);
                  }}
                  type="button"
                  aria-pressed={isAct}
                  aria-controls="simple-period-hero-card"
                  className={`simple-period-chip ${stance.toneClass} ${isAct ? 'active' : ''}`}
                  onClick={() => selectWindow(win.id)}
                >
                  {win.isAnnualPeak && <span className="simple-period-crown">年度重点</span>}
                  <span className="simple-period-date mono">{win.shortSpanLabel}</span>
                  <span className={`simple-period-stance ${stance.toneClass}`}>
                    {stance.badge}
                  </span>
                  <span className="simple-period-hook">{toPlainWindowHook(win.hookTitle)}</span>
                </button>
              );
            })}
          </div>
        )}

        {simpleWin && simpleStance ? (
          <article
            id="simple-period-hero-card"
            ref={heroCardRef}
            className={`simple-period-hero ${simpleStance.toneClass}`}
          >
            <div className="simple-period-hero-top">
              <div className="simple-period-hero-meta">
                <span className="simple-period-hero-span mono">{simpleWin.fullSpanLabel}</span>
                <span className={`simple-period-stance-pill ${simpleStance.toneClass}`}>
                  {simpleStance.badge}
                </span>
                {simpleFocusHint && (
                  <span className="simple-period-focus-pill">{simpleFocusHint}</span>
                )}
              </div>
              <h4 className="serif simple-period-hero-title">
                {toPlainWindowHook(simpleWin.hookTitle)}
              </h4>
              <p className="simple-period-verdict">{simpleVerdict}</p>
            </div>

            <div className="simple-action-cols">
              <div className="simple-action-box is-do">
                <div className="simple-action-head">✓ 建议做</div>
                <ul>
                  {simpleDoList.map((item, i) => (
                    <li key={`sdo-${i}`}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="simple-action-box is-avoid">
                <div className="simple-action-head">⚠ 避坑提醒</div>
                <ul>
                  {simpleAvoidList.map((item, i) => (
                    <li key={`sav-${i}`}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            {simpleClosing && (
              <div className="simple-closing-note">
                <span className="simple-closing-label">✦ 总结</span>
                <span>{simpleClosing}</span>
              </div>
            )}

            {simpleWindows.length > 1 && simplePrev && simpleNext && (
              <div className="simple-period-pager">
                <button
                  type="button"
                  className="simple-period-pager-btn"
                  onClick={() => selectWindow(simplePrev.id)}
                >
                  ← 上一时段（{simplePrev.shortSpanLabel}）
                </button>
                <button
                  type="button"
                  className="simple-period-pager-btn"
                  onClick={() => selectWindow(simpleNext.id)}
                >
                  下一时段（{simpleNext.shortSpanLabel}）→
                </button>
              </div>
            )}
          </article>
        ) : (
          <div className="simple-period-empty">
            {isPreBirthRange
              ? '当前观测年份早于出生日期，暂不生成个人关键期；点击上方按钮即可一键切换。'
              : '当前观测范围内暂无特别波动时段，保持日常好节奏即可。'}
          </div>
        )}
      </div>
    );
  }

  const PRO_STANCE_BADGE = {
    opportunity: { label: '🟢 顺风机会', accent: '#58b99e', cls: 'is-opportunity' },
    breakthrough: { label: '🟡 破局攻坚', accent: '#e6c164', cls: 'is-breakthrough' },
    caution: { label: '🟠 蓄力校准', accent: '#de9652', cls: 'is-caution' },
  } as const;
  const activeWinProStance = activeWin
    ? PRO_STANCE_BADGE[classifyPlainWindowStance(activeWin).key]
    : null;

  return (
    <div id="rhythm-year-detail" className="obs-panel obs-panel-bronze rhythm-v3-root">
      <div className="obs-panel-header rhythm-v3-header">
        <div className="rhythm-v3-heading">
          <h3 className="obs-panel-title">
            <span>
              {focusedCalendarYear !== null
                ? `${focusedCalendarYear}年节律星轨与关键窗口${focusedAge !== null ? `（${focusedAge}岁）` : ''}`
                : '年度节律星轨与关键窗口'}
            </span>
            <span className="source-tag-pill source-tag-action">[行动参考]</span>
          </h3>
          <span className="rhythm-v3-sub">
            波峰越高代表越值得关注 · 点选高光窗口直接查看行动清单
          </span>
        </div>

        <div className="rhythm-controls-bar">
          {focusedCalendarYear !== null && onClearFocusedYear && (
            <button
              type="button"
              className="obs-btn"
              onClick={onClearFocusedYear}
            >
              ↺ 回到今年
            </button>
          )}
          <div className="seg-group" role="group" aria-label="推演窗口模式">
            <button
              type="button"
              aria-pressed={transitMode === 'reference_year' && focusedCalendarYear === null}
              className={`seg-btn ${transitMode === 'reference_year' && focusedCalendarYear === null ? 'active' : ''}`}
              onClick={() => {
                onClearFocusedYear?.();
                onChangeTransitMode('reference_year');
              }}
            >
              未来一年
            </button>
            <button
              type="button"
              aria-pressed={transitMode === 'birth_year'}
              className={`seg-btn ${transitMode === 'birth_year' ? 'active' : ''}`}
              onClick={() => {
                onClearFocusedYear?.();
                onChangeTransitMode('birth_year');
              }}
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
              max="2199-12-31"
              disabled={transitMode === 'birth_year'}
              value={displayedDateValue}
              onChange={(e) => {
                const raw = e.target.value;
                if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return;
                const iso = `${raw}T00:00:00.000Z`;
                if (!DateTime.fromISO(iso, { zone: 'utc' }).isValid) return;
                onClearFocusedYear?.();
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
              {rhythm.observationGuard?.lifeStage === 'pre_birth' ? (
                <>
                  {rangeSpanTitle}早于出生日期 · <strong>仅展示纯粹天象背景（不生成个人建议）</strong>
                </>
              ) : (
                <>
                  {rangeSpanTitle}共筛出 <strong>{rhythm.windows.length} 个核心共振窗口期</strong>
                </>
              )}
            </span>
            <div className="rhythm-legend">
              {(['opportunity', 'breakthrough', 'caution'] as const).map((key) => (
                <span key={key} className="rhythm-leg-item">
                  <span className="rhythm-dot" style={{ background: PRO_STANCE_BADGE[key].accent }} />
                  {PRO_STANCE_BADGE[key].label.replace(/^[^\s]+\s+/, '')}
                </span>
              ))}
            </div>
          </div>

          {/* Curiosity Peak Chips (Horizontal Snap-Scroll on Mobile, 3-5 Cols on Desktop) */}
          {rhythm.windows.length > 0 && (
            <div
              ref={peaksRailRef}
              className="rhythm-peaks-rail"
              style={
                {
                  '--peak-cols': String(Math.min(5, Math.max(3, rhythm.windows.length))),
                } as React.CSSProperties
              }
              role="group"
              aria-label="年度高光共振窗口"
            >
              {rhythm.windows.map((win) => {
                const proStance = PRO_STANCE_BADGE[classifyPlainWindowStance(win).key];
                const isAct = activeWin?.id === win.id;
                return (
                  <button
                    key={win.id}
                    ref={(el) => {
                      if (el) peakButtonRefs.current.set(win.id, el);
                      else peakButtonRefs.current.delete(win.id);
                    }}
                    type="button"
                    aria-pressed={isAct}
                    aria-controls="rhythm-action-hero-card"
                    className={`rhythm-peak-chip ${isAct ? 'active' : ''}`}
                    style={{ '--chip-accent': proStance.accent } as React.CSSProperties}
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
                      <span className={`rhythm-pro-stance-inline ${proStance.cls}`}>
                        {proStance.label}
                      </span>{' '}
                      · {win.baguaPrimary}卦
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
              style={
                {
                  '--range-pct': `${((safeDayIndex / Math.max(1, totalDays)) * 100).toFixed(1)}%`,
                } as React.CSSProperties
              }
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
            <a
              href="#act-1"
              className="rhythm-sticky-nav-jump"
              aria-label="返回顶部三幕导航"
            >
              ↑ 顶
            </a>
            <span className="rhythm-sticky-label">快切窗口</span>
            <div ref={stickyPillsRef} className="rhythm-sticky-pills">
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
          id="rhythm-action-hero-card"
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
          {dayProbe.lifeStage === 'pre_birth' ? (
            /* Pre-Birth Calendar Guard Card (Pure Astronomy Only — Zero Personal Action Advice) */
            <div className="rhythm-prebirth-card" role="status">
              <div className="rhythm-card-head">
                <div className="rhythm-card-title-col">
                  <div className="rhythm-card-badges">
                    <span className="rhythm-span-pill mono">{dayProbe.probeDateLabel}</span>
                    <span className="rhythm-kind-pill">未到出生日 · 纯天象模式</span>
                  </div>
                  <h4 className="serif rhythm-card-title">{dayProbe.quietHeadline}</h4>
                </div>
              </div>

              <p className="rhythm-prebirth-desc">
                {dayProbe.preBirthNotice ??
                  rhythm.observationGuard?.noticeText ??
                  dayProbe.quietVerdict}
              </p>

              <div className="rhythm-ev-row rhythm-prebirth-astro">
                <span className="source-tag-pill source-tag-physical">
                  {dayProbe.quietPhysicalEvidence.tag}
                </span>
                <span>{dayProbe.quietPhysicalEvidence.text}</span>
              </div>

              <div className="rhythm-prebirth-actions">
                <button
                  type="button"
                  className="obs-btn rhythm-prebirth-btn"
                  onClick={() => onChangeTransitMode('birth_year')}
                >
                  切换至「出生首年」查看
                </button>
                {dayProbe.nextWindow && (
                  <button
                    type="button"
                    className="obs-btn obs-btn-ghost"
                    onClick={() => selectWindow(dayProbe.nextWindow!.id, true)}
                  >
                    跳转至出生后首个窗口 →
                  </button>
                )}
              </div>
            </div>
          ) : activeWin ? (
            <>
              <div className="rhythm-card-head">
                <div className="rhythm-card-title-col">
                  <div className="rhythm-card-badges">
                    <span className="rhythm-span-pill mono">{activeWin.fullSpanLabel}</span>
                    {activeWinProStance && (
                      <span className={`rhythm-kind-pill rhythm-pro-stance-pill ${activeWinProStance.cls}`}>
                        {activeWinProStance.label}
                      </span>
                    )}
                    <span className="rhythm-bagua-pill">{activeWin.baguaPostureLabel}</span>
                    {(activeWin.lifeStage === 'infant_child' || activeWin.lifeStage === 'senior') && (
                      <span className="rhythm-care-pill">
                        {activeWin.minorSubStage === 'youth_study'
                          ? '青少年学业与成长节律'
                          : activeWin.lifeStage === 'senior'
                            ? '银发康养节律'
                            : '照护与成长节律'}
                      </span>
                    )}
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

              {/* Option A Unified Fortune Focus Strip + 1-Line XuanKong Glance */}
              {activeSynthesis ? (
                <UnifiedFocusStrip
                  synthesis={activeSynthesis}
                  onJumpToDiscipline={jumpToDiscipline}
                />
              ) : (
                <div className="rhythm-verdict-banner">{activeWin.oneLineVerdict}</div>
              )}

              {/* Style A: Dominant 3 Concrete Action Columns (适宜 / 注意 / 总结含运转定调) */}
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
                  {activeSynthesis && (
                    <details className="rhythm-panorama-details">
                      <summary className="rhythm-panorama-summary">
                        <span>▸ 查看五脉推演原文（此时空你的八字与星象如何运转）</span>
                        {activeSynthesis.convergence && (
                          <span className="rhythm-summary-baseline">
                            底盘：{activeSynthesis.convergence.dayMasterBaselineLabel}
                          </span>
                        )}
                      </summary>
                      <div className="rhythm-summary-panorama">
                        <p>{activeSynthesis.runningPanorama}</p>
                      </div>
                    </details>
                  )}
                </div>
              </div>

              {/* 5 Collapsed-by-Default Original Classical Proof Pills (八字十神 / 紫微四化 / 星盘落宫 / 玄空飞星 / 五行八卦) */}
              {activeSynthesis && (
                <div ref={disciplineWrapRef} className="rhythm-discipline-anchor">
                  <DisciplineProofStrip
                    synthesis={activeSynthesis}
                    ziweiChart={rhythm.ziweiChart}
                    activeTab={activeDisciplineTab}
                    onToggleTab={toggleDisciplineTab}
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
                    <span className="rhythm-kind-pill">
                      {dayProbe.minorSubStage === 'youth_study'
                        ? '学业蓄力日'
                        : dayProbe.lifeStage === 'infant_child'
                          ? '安稳养护日'
                          : dayProbe.lifeStage === 'senior'
                            ? '康养舒心日'
                            : '平稳蓄能日'}
                    </span>
                    <span className="rhythm-bagua-pill">{dayProbe.baguaPostureLabel}</span>
                    {(dayProbe.lifeStage === 'infant_child' || dayProbe.lifeStage === 'senior') && (
                      <span className="rhythm-care-pill">
                        {dayProbe.minorSubStage === 'youth_study'
                          ? '青少年学业与成长节律'
                          : dayProbe.lifeStage === 'senior'
                            ? '银发康养节律'
                            : '照护与成长节律'}
                      </span>
                    )}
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
                  <UnifiedFocusStrip
                    synthesis={dayProbe.synthesisV35}
                    onJumpToDiscipline={jumpToDiscipline}
                  />
                  {dayProbe.nextWindow && (
                    <button
                      type="button"
                      className="rhythm-jump-next-btn"
                      onClick={() => selectWindow(dayProbe.nextWindow!.id, true)}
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
                      onClick={() => selectWindow(dayProbe.nextWindow!.id, true)}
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
                  {dayProbe.synthesisV35 && (
                    <details className="rhythm-panorama-details">
                      <summary className="rhythm-panorama-summary">
                        <span>▸ 查看五脉推演原文（这一天你的八字与星象如何运转）</span>
                        {dayProbe.synthesisV35.convergence && (
                          <span className="rhythm-summary-baseline">
                            底盘：{dayProbe.synthesisV35.convergence.dayMasterBaselineLabel}
                          </span>
                        )}
                      </summary>
                      <div className="rhythm-summary-panorama">
                        <p>{dayProbe.synthesisV35.runningPanorama}</p>
                      </div>
                    </details>
                  )}
                </div>
              </div>

              {dayProbe.synthesisV35 && (
                <div ref={disciplineWrapRef} className="rhythm-discipline-anchor">
                  <DisciplineProofStrip
                    synthesis={dayProbe.synthesisV35}
                    ziweiChart={rhythm.ziweiChart}
                    activeTab={activeDisciplineTab}
                    onToggleTab={toggleDisciplineTab}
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

              {/* Bottom Window Pager on Quiet Days too so users never dead-end after the final window (fixes R10) */}
              {rhythm.windows.length > 0 && quietPrevWin && quietNextWin && (
                <div className="rhythm-window-pager" aria-label="平稳日直达核心窗口">
                  <button
                    type="button"
                    className="rhythm-pager-btn"
                    onClick={() => selectWindow(quietPrevWin.id, true)}
                  >
                    <span className="rhythm-pager-dir">← 附近窗口</span>
                    <span className="rhythm-pager-span mono">{quietPrevWin.shortSpanLabel}</span>
                  </button>
                  <span className="rhythm-pager-pos mono">平稳蓄能日</span>
                  <button
                    type="button"
                    className="rhythm-pager-btn align-right"
                    onClick={() => selectWindow(quietNextWin.id, true)}
                  >
                    <span className="rhythm-pager-dir">前往窗口 →</span>
                    <span className="rhythm-pager-span mono">{quietNextWin.shortSpanLabel}</span>
                  </button>
                </div>
              )}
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
            {isPreBirth
              ? showFullDetails
                ? '▾ 收起纯天文行运明细'
                : `▸ 展开纯天文行运明细（${transits.retrogrades.length} 段逆行 · ${transits.ingresses.length} 次换座 · 出生前不展示个人大运）`
              : showFullDetails
                ? '▾ 收起完整十年大运与原始天文明细'
                : `▸ 展开完整十年大运与原始天文明细（全部十年大运 · ${transits.retrogrades.length} 段逆行 · ${transits.ingresses.length} 次换座 · ${transits.aspects.length} 次相位）`}
          </button>

          {showFullDetails && (
            <div className="rhythm-details-grid">
              {/* Eastern 10-Year DaYun Cycles 1:1 Synced to Probed Date (Strictly blocked before birth!) */}
              <div className="rhythm-detail-panel">
                <div className="rhythm-detail-head">
                  <strong>{isPreBirth ? '东方历法 · 观测区间提示' : '东方历法 · 十年大运与岁运'}</strong>
                  <span className="pill-tag pill-bronze">
                    当前探测日期：{dayProbe.probeDateLabel}
                  </span>
                </div>

                {isPreBirth ? (
                  <div className="rhythm-dayun-hero">
                    <div className="rhythm-dayun-pre">
                      所选观测日期（{dayProbe.probeDateLabel}）早于出生日期，个人起运岁数、十年大运排盘与本命相位推演尚未开启；此处仅展示太阳系行星逆行与换座等纯粹天文记录。
                    </div>
                  </div>
                ) : (
                  <>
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
                  </>
                )}
              </div>

              {/* Western Raw Transit Lists */}
              <div className="rhythm-detail-panel">
                <div className="rhythm-detail-head">
                  <strong>{isPreBirth ? '西方天文 · 纯粹行运记录' : '西方天文 · 完整行运记录'}</strong>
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
                    {!isPreBirth && (
                      <button
                        type="button"
                        role="tab"
                        aria-selected={westernTab === 'aspects'}
                        className={`seg-btn ${westernTab === 'aspects' ? 'active' : ''}`}
                        onClick={() => setWesternTab('aspects')}
                      >
                        相位 ({filteredAspects.length})
                      </button>
                    )}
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

                  {!isPreBirth && westernTab === 'aspects' &&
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
