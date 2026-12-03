import React, { useMemo } from 'react';
import { DateTime } from 'luxon';
import type { CosmosSnapshot, SourceTag, TimelineProbeResult } from '../../../types/cosmos.schema';
import { evaluateTimelineProbe } from '../../engine/timelineProbe';
import { BODY_DISPLAY_META, formatUtcDateOnly } from '../../ui/cosmosClient';
import { GlossaryTerm } from './GlossaryTerm';

interface SingleAxisTimelineProps {
  snapshot: CosmosSnapshot;
  probeUtcIso: string;
  probeResult?: TimelineProbeResult;
  onChangeProbeUtcIso: (nextUtcIso: string) => void;
}

const DAY_MS = 86_400_000;

function clampPct(v: number): number {
  return Math.max(0, Math.min(100, v));
}

function getTagClass(tag: SourceTag): string {
  switch (tag) {
    case '[物理观测]':
      return 'source-tag-pill source-tag-physical';
    case '[符号隐喻]':
      return 'source-tag-pill source-tag-symbolic';
    case '[行动参考]':
      return 'source-tag-pill source-tag-action';
  }
}

export const SingleAxisTimeline: React.FC<SingleAxisTimelineProps> = ({
  snapshot,
  probeUtcIso,
  probeResult: externalProbeResult,
  onChangeProbeUtcIso,
}) => {
  const { transits } = snapshot.layer1;
  const rangeStartMs = Date.parse(transits.range.startUtc);
  const rangeEndMs = Date.parse(transits.range.endUtc);
  const rangeSpanMs = Math.max(DAY_MS, rangeEndMs - rangeStartMs);
  const totalDays = Math.max(1, Math.round(rangeSpanMs / DAY_MS));

  const clampedProbeMs = useMemo(() => {
    const raw = Date.parse(probeUtcIso);
    if (!Number.isFinite(raw)) return rangeStartMs;
    return Math.max(rangeStartMs, Math.min(rangeEndMs, raw));
  }, [probeUtcIso, rangeStartMs, rangeEndMs]);

  const effectiveProbeIso = useMemo(
    () => new Date(clampedProbeMs).toISOString(),
    [clampedProbeMs],
  );

  const probeDayOffset = Math.round((clampedProbeMs - rangeStartMs) / DAY_MS);
  const probePct = clampPct(((clampedProbeMs - rangeStartMs) / rangeSpanMs) * 100);

  const toPct = (iso: string): number => {
    const ms = Date.parse(iso);
    if (!Number.isFinite(ms)) return 0;
    return clampPct(((ms - rangeStartMs) / rangeSpanMs) * 100);
  };

  // Reuse lifted probe result from DualTrackTimeline when provided so all views stay 100% locked
  const probeResult = useMemo(
    () => externalProbeResult ?? evaluateTimelineProbe(snapshot, effectiveProbeIso),
    [externalProbeResult, snapshot, effectiveProbeIso],
  );

  const monthTicks = useMemo(() => {
    const startDt = DateTime.fromMillis(rangeStartMs, { zone: 'utc' });
    const ticks: Array<{ label: string; leftPct: number }> = [];
    for (let i = 0; i <= 12; i += 2) {
      const dt = startDt.plus({ months: i });
      const ms = dt.toMillis();
      if (ms <= rangeEndMs + DAY_MS * 3) {
        ticks.push({
          label: dt.toFormat('yy/MM'),
          leftPct: clampPct(((ms - rangeStartMs) / rangeSpanMs) * 100),
        });
      }
    }
    return ticks;
  }, [rangeStartMs, rangeEndMs, rangeSpanMs]);

  // Curated key clickable resonance milestones (keep uncluttered: up to 10 spaced points)
  const keyMilestones = useMemo(() => {
    const candidates: Array<{ iso: string; label: string; color: string; priority: number }> = [];

    for (const rx of transits.retrogrades) {
      const meta = BODY_DISPLAY_META[rx.planet];
      candidates.push({
        iso: rx.stationRetrogradeUtc,
        label: `${meta.westernCn}转逆`,
        color: '#d49a4a',
        priority: 3,
      });
      candidates.push({
        iso: rx.stationDirectUtc,
        label: `${meta.westernCn}转顺`,
        color: '#d49a4a',
        priority: 2,
      });
    }

    for (const asp of transits.aspects) {
      if (asp.natalTarget === 'Sun' || asp.natalTarget === 'Moon' || asp.natalTarget === 'ASC') {
        const meta = BODY_DISPLAY_META[asp.transitPlanet];
        candidates.push({
          iso: asp.exactUtcIso,
          label: `${meta.westernCn}相位`,
          color: meta.color,
          priority: 2,
        });
      }
    }

    const sorted = candidates
      .filter((c) => {
        const ms = Date.parse(c.iso);
        return ms >= rangeStartMs && ms <= rangeEndMs;
      })
      .sort((a, b) => b.priority - a.priority || Date.parse(a.iso) - Date.parse(b.iso));

    const picked: typeof sorted = [];
    for (const cand of sorted) {
      const ms = Date.parse(cand.iso);
      const tooClose = picked.some((p) => Math.abs(Date.parse(p.iso) - ms) < DAY_MS * 18);
      if (!tooClose) {
        picked.push(cand);
        if (picked.length >= 10) break;
      }
    }
    return picked.sort((a, b) => Date.parse(a.iso) - Date.parse(b.iso));
  }, [transits.retrogrades, transits.aspects, rangeStartMs, rangeEndMs]);

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const targetMs = rangeStartMs + Math.round(ratio * totalDays) * DAY_MS;
    onChangeProbeUtcIso(new Date(targetMs).toISOString());
  };

  const handleDaySliderChange = (dayIndex: number) => {
    const clamped = Math.max(0, Math.min(totalDays, dayIndex));
    const targetMs = rangeStartMs + clamped * DAY_MS;
    onChangeProbeUtcIso(new Date(targetMs).toISOString());
  };

  const { eastern, western, overlaySummary, impactOnLife } = probeResult;

  return (
    <div className="single-axis-shell">
      {/* Interactive Single-Axis Space-Time Scrubber */}
      <div className="single-axis-box">
        <div className="single-axis-header">
          <div className="single-axis-title-group">
            <strong className="serif" style={{ fontSize: 15, color: 'var(--text-primary)' }}>
              单轴时空探针
            </strong>
            <span className="pill-tag pill-bronze">{probeResult.probeDateLabel}</span>
            <span className="single-axis-subnote">
              点击轨道或拖动游标，查看这一年任意一天的中西节律叠加
            </span>
          </div>

          <div className="single-axis-legend">
            <span className="legend-pill-item">
              <span className="legend-swatch-amber" />
              <GlossaryTerm termKey="station">逆行停滞带（±3天）</GlossaryTerm>
            </span>
            <span className="legend-pill-item">
              <span className="legend-swatch-dot" />
              关键共振节点
            </span>
          </div>
        </div>

        {/* Month Labels */}
        <div className="swimlane-axis-months single-axis-months">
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

        {/* Unified Clickable Track */}
        <div
          className="single-axis-track"
          onClick={handleTrackClick}
          role="presentation"
          title="点击任意位置切换探测日期"
        >
          {/* Retrograde runs & ±3d Station Volatility Bands */}
          {transits.retrogrades.map((rx, idx) => {
            const left = toPct(rx.stationRetrogradeUtc);
            const right = toPct(rx.stationDirectUtc);
            const width = Math.max(1.2, right - left);
            const st1Left = toPct(rx.retrogradeStationWindowStartUtc);
            const st1Width = Math.max(1.2, toPct(rx.retrogradeStationWindowEndUtc) - st1Left);
            const st2Left = toPct(rx.directStationWindowStartUtc);
            const st2Width = Math.max(1.2, toPct(rx.directStationWindowEndUtc) - st2Left);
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
                  title={`${meta.westernCn}转逆停滞窗口：${formatUtcDateOnly(rx.retrogradeStationWindowStartUtc)} ~ ${formatUtcDateOnly(rx.retrogradeStationWindowEndUtc)}`}
                />
                <div
                  className="swimlane-station-band"
                  style={{ left: `${st2Left}%`, width: `${st2Width}%` }}
                  title={`${meta.westernCn}转顺停滞窗口：${formatUtcDateOnly(rx.directStationWindowStartUtc)} ~ ${formatUtcDateOnly(rx.directStationWindowEndUtc)}`}
                />
              </React.Fragment>
            );
          })}

          {/* Spaced Clickable Resonance Milestones */}
          {keyMilestones.map((m, idx) => (
            <button
              key={`mile-${idx}`}
              type="button"
              className="axis-milestone-dot"
              style={{ left: `${toPct(m.iso)}%`, background: m.color }}
              title={`${m.label} · ${formatUtcDateOnly(m.iso)}`}
              aria-label={`跳转至${m.label} ${formatUtcDateOnly(m.iso)}`}
              onClick={(ev) => {
                ev.stopPropagation();
                onChangeProbeUtcIso(m.iso);
              }}
            />
          ))}

          {/* Active Probe Cursor Needle */}
          <div className="axis-probe-needle" style={{ left: `${probePct}%` }} aria-hidden="true" />
        </div>

        {/* Accessible Range Scrubber */}
        <div className="single-axis-range-row">
          <span className="mono">{formatUtcDateOnly(transits.range.startUtc)}</span>
          <input
            type="range"
            className="obs-range"
            aria-label="单轴时空探针日期滑块"
            min={0}
            max={totalDays}
            step={1}
            value={probeDayOffset}
            onChange={(e) => handleDaySliderChange(Number(e.target.value))}
          />
          <span className="mono">{formatUtcDateOnly(transits.range.endUtc)}</span>
        </div>

        {/* Quick Jump Pills for Active Milestones */}
        {keyMilestones.length > 0 && (
          <div className="milestone-quick-strip">
            <span className="milestone-quick-label">快速跳转节点：</span>
            {keyMilestones.slice(0, 6).map((m, idx) => (
              <button
                key={`jump-${idx}`}
                type="button"
                className={`milestone-jump-pill ${formatUtcDateOnly(m.iso) === formatUtcDateOnly(effectiveProbeIso) ? 'active' : ''}`}
                onClick={() => onChangeProbeUtcIso(m.iso)}
              >
                <span>{m.label}</span>
                <span className="mono">{formatUtcDateOnly(m.iso).slice(5)}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Live Space-Time Intersection Slice Card */}
      <article className="probe-slice-card" aria-label="当下时空交汇切片">
        <div className="probe-slice-top">
          <div className="probe-slice-heading">
            <span className="probe-slice-eyebrow">当下时空交汇切片</span>
            <h4 className="probe-slice-date serif">{probeResult.probeDateLabel}</h4>
          </div>

          {/* Eastern Pillars At-a-Glance */}
          <div className="probe-pillars-row">
            <div className="probe-pillar-chip bronze">
              <span className="probe-pillar-label">
                <GlossaryTerm termKey="dayun">当前十年大运</GlossaryTerm>
              </span>
              <strong className="serif">
                {eastern.activeDayun
                  ? `${eastern.activeDayun.ganZhi}（${eastern.activeDayun.startYear}–${eastern.activeDayun.endYear}）`
                  : '起运前阶段'}
              </strong>
              {eastern.activeDayun && (
                <span className="probe-pillar-sub mono">
                  已行 {Math.round(eastern.activeDayunProgress * 100)}%
                </span>
              )}
            </div>

            <div className="probe-pillar-chip">
              <span className="probe-pillar-label">
                <GlossaryTerm termKey="liunian">流年太岁</GlossaryTerm>
              </span>
              <strong className="serif">
                {eastern.liunian.ganZhi}年 · {eastern.liunian.year}
              </strong>
              <span className="probe-pillar-sub">立春换年</span>
            </div>

            <div className="probe-pillar-chip">
              <span className="probe-pillar-label">
                <GlossaryTerm termKey="jiaojie">当令流月</GlossaryTerm>
              </span>
              <strong className="serif">{eastern.liuyue.ganZhi}月</strong>
              <span className="probe-pillar-sub">{eastern.liuyue.solarTermName}节气段</span>
            </div>
          </div>
        </div>

        {/* Active Western Signals for Probed Date */}
        <div className="probe-western-bar">
          <span className="probe-western-label">当日及前后七日西方行运信号：</span>
          <div className="probe-western-pills">
            {western.activeRetrogrades.map((rx, idx) => (
              <span key={`rx-${idx}`} className="pill-tag pill-amber">
                {rx.planetCn}（{rx.easternName}）· {rx.phaseLabel}
              </span>
            ))}
            {western.nearbyIngresses.slice(0, 3).map((ing, idx) => (
              <span key={`ing-${idx}`} className="pill-tag pill-bronze">
                {ing.planetCn}入{ing.toZodiacCn} ·{' '}
                <GlossaryTerm termKey="dignity">{ing.dignityCn}</GlossaryTerm>
              </span>
            ))}
            {western.nearbyAspects.slice(0, 3).map((asp, idx) => (
              <span key={`asp-${idx}`} className="pill-tag pill-cobalt">
                {asp.planetCn}与本命{asp.targetLabel}
                {asp.aspectNameCn}
              </span>
            ))}
            {western.activeRetrogrades.length === 0 &&
              western.nearbyIngresses.length === 0 &&
              western.nearbyAspects.length === 0 && (
                <span className="pill-tag">当日天象运行平稳，无密集逆行停滞或精确本命相位</span>
              )}
          </div>
        </div>

        {/* Three-Layer Tagged Overlay Summary */}
        <div className="probe-summary-list">
          {overlaySummary.map((stmt, idx) => (
            <div key={`ov-${idx}`} className="statement-row">
              <span className={getTagClass(stmt.tag)}>{stmt.tag}</span>
              <span>{stmt.text}</span>
            </div>
          ))}
        </div>

        {/* People / Work / Resources 3-Column Impact Matrix */}
        <div className="impact-matrix-grid">
          <div className="impact-card">
            <div className="impact-card-head">
              <strong className="serif">人 · 心态与关系</strong>
              <span className={getTagClass(impactOnLife.people.tag)}>
                {impactOnLife.people.tag}
              </span>
            </div>
            <p>{impactOnLife.people.text}</p>
          </div>

          <div className="impact-card">
            <div className="impact-card-head">
              <strong className="serif">事 · 推进与决策</strong>
              <span className={getTagClass(impactOnLife.work.tag)}>{impactOnLife.work.tag}</span>
            </div>
            <p>{impactOnLife.work.text}</p>
          </div>

          <div className="impact-card">
            <div className="impact-card-head">
              <strong className="serif">物 · 环境与资源</strong>
              <span className={getTagClass(impactOnLife.resources.tag)}>
                {impactOnLife.resources.tag}
              </span>
            </div>
            <p>{impactOnLife.resources.text}</p>
          </div>
        </div>

        {/* Two Reflection Questions */}
        {impactOnLife.reflectionQuestions.length > 0 && (
          <div className="probe-reflection-box">
            <span className="probe-reflection-label">留给此刻的两个自省问题</span>
            <ol className="probe-reflection-list">
              {impactOnLife.reflectionQuestions.map((q, idx) => (
                <li key={`rq-${idx}`}>{q}</li>
              ))}
            </ol>
          </div>
        )}
      </article>
    </div>
  );
};
