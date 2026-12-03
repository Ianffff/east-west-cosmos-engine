import React, { useState } from 'react';
import type {
  BaZiChart,
  BaZiPillar,
  EastWestWheelAlignment,
} from '../../../types/cosmos.schema';
import {
  BODY_DISPLAY_META,
  WESTERN_ELEMENT_META,
  WUXING_META,
  formatUtcShort,
} from '../../ui/cosmosClient';

interface BaZiPillarsCardProps {
  bazi: BaZiChart;
  wheelAlignment: EastWestWheelAlignment;
}

const ROLE_LABELS = {
  main: '本气',
  middle: '中气',
  residual: '余气',
} as const;

export const BaZiPillarsCard: React.FC<BaZiPillarsCardProps> = ({
  bazi,
  wheelAlignment,
}) => {
  const [detailTab, setDetailTab] = useState<'none' | 'qizheng' | 'houses'>('none');

  const pillarList: Array<{ key: string; title: string; pillar: BaZiPillar; isDay?: boolean }> = [
    { key: 'year', title: '年柱 · 根基', pillar: bazi.pillars.year },
    { key: 'month', title: '月柱 · 提纲月令', pillar: bazi.pillars.month },
    { key: 'day', title: '日柱 · 日主本元', pillar: bazi.pillars.day, isDay: true },
    { key: 'hour', title: '时柱 · 归宿（真太阳时）', pillar: bazi.pillars.hour },
  ];

  const { qizheng, siyu } = wheelAlignment.sevenGovernorsAndFourRemainders;

  return (
    <div className="obs-panel">
      <div className="obs-panel-header">
        <h3 className="obs-panel-title">
          <span>四柱八字排盘与双语星宫基底</span>
          <span className="layer-badge layer-badge-2">Layer 2 · 双语符号层</span>
        </h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <span className="pill-tag pill-bronze">
            {bazi.ziHourSect === 1 ? '晚子时 · 23点换日柱' : '晚子时 · 日柱不换日'}
          </span>
          <span className="pill-tag">
            日主：{bazi.dayMaster.stem}（{bazi.dayMaster.yinYang === 'yang' ? '阳' : '阴'}
            {WUXING_META[bazi.dayMaster.element].cn}）
          </span>
        </div>
      </div>

      <div className="obs-panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Southern Hemisphere Advisory Banner when active */}
        {bazi.hemisphereWarning?.active && (
          <div className="obs-notice obs-notice-amber" role="status">
            <span className="pill-tag pill-amber">南半球节律说明</span>
            <span>{bazi.hemisphereWarning.message}</span>
          </div>
        )}

        {/* Four Pillars Columns */}
        <div className="pillars-grid">
          {pillarList.map(({ key, title, pillar, isDay }) => {
            const stemMeta = WUXING_META[pillar.stemElement];
            const branchMeta = WUXING_META[pillar.branchElement];
            return (
              <div key={key} className={`pillar-card ${isDay ? 'day-master' : ''}`}>
                <div className="pillar-head">
                  <span>{title}</span>
                  <span className="mono" style={{ color: isDay ? 'var(--accent-bronze)' : undefined }}>
                    {pillar.ganZhi}
                  </span>
                </div>

                <div className="pillar-ganzhi-row">
                  <div className="pillar-glyph-box">
                    <span className="pillar-char" style={{ color: stemMeta.color }}>
                      {pillar.stem}
                    </span>
                    <span className="pillar-meta">
                      天干 · {pillar.stemYinYang === 'yang' ? '阳' : '阴'}
                      {stemMeta.cn}
                    </span>
                  </div>
                  <div className="pillar-glyph-box">
                    <span className="pillar-char" style={{ color: branchMeta.color }}>
                      {pillar.branch}
                    </span>
                    <span className="pillar-meta">地支 · {branchMeta.cn}</span>
                  </div>
                </div>

                <div className="hidden-stems-box">
                  <span className="hidden-stems-label">地支藏干拆解</span>
                  <div className="hidden-stem-pills">
                    {pillar.hiddenStems.map((hs, idx) => {
                      const hsMeta = WUXING_META[hs.element];
                      return (
                        <span key={`${hs.stem}-${idx}`} className="hidden-stem-pill">
                          <strong style={{ color: hsMeta.color }}>{hs.stem}</strong>
                          <span>
                            {hsMeta.cn}·{ROLE_LABELS[hs.role]}
                          </span>
                          <span className="mono">{Math.round(hs.weightRatio * 100)}%</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Solar Term Context & Optional Classical Tabs */}
        <div className="bazi-meta-strip">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 16px', alignItems: 'center' }}>
            <span>
              当前节气：<strong style={{ color: 'var(--text-primary)' }}>{bazi.solarTermContext.currentSolarTerm}</strong>
              {bazi.solarTermContext.currentSolarTermUtcIso && (
                <span className="mono" style={{ marginLeft: 6, color: 'var(--text-muted)' }}>
                  ({formatUtcShort(bazi.solarTermContext.currentSolarTermUtcIso)})
                </span>
              )}
            </span>
            <span>
              下一节气：<strong style={{ color: 'var(--text-primary)' }}>{bazi.solarTermContext.nextSolarTerm}</strong>
              {bazi.solarTermContext.nextSolarTermUtcIso && (
                <span className="mono" style={{ marginLeft: 6, color: 'var(--text-muted)' }}>
                  ({formatUtcShort(bazi.solarTermContext.nextSolarTermUtcIso)})
                </span>
              )}
            </span>
          </div>

          <div className="seg-group" role="tablist" aria-label="七政四余与整宫制参考">
            <button
              type="button"
              className={`seg-btn ${detailTab === 'none' ? 'active' : ''}`}
              onClick={() => setDetailTab('none')}
            >
              收起星宫表
            </button>
            <button
              type="button"
              className={`seg-btn ${detailTab === 'qizheng' ? 'active' : ''}`}
              onClick={() => setDetailTab('qizheng')}
            >
              七政四余 · 庙旺落陷
            </button>
            <button
              type="button"
              className={`seg-btn ${detailTab === 'houses' ? 'active' : ''}`}
              onClick={() => setDetailTab('houses')}
            >
              整宫制十二宫 ({wheelAlignment.wholeSignHouses[0]?.zodiacCn}起命宫)
            </button>
          </div>
        </div>

        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
          {bazi.solarTermContext.monthBranchSourceNote}
        </div>

        {/* Optional QiZheng & SiYu Table */}
        {detailTab === 'qizheng' && (
          <div>
            <div className="qizheng-grid">
              {qizheng.map((item) => {
                const meta = BODY_DISPLAY_META[item.body];
                return (
                  <div key={item.body} className="qizheng-chip">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ color: meta.color }}>
                        {meta.glyph} {meta.westernCn} · {item.easternName}
                      </strong>
                      <span className="pill-tag pill-bronze">{item.dignityCn}</span>
                    </div>
                    <div className="mono" style={{ color: 'var(--text-secondary)', fontSize: 11 }}>
                      {item.zodiacCn} · 第 {item.houseNumber} 宫 · {item.apparentLongitudeDeg.toFixed(2)}°
                      {item.isRetrograde ? ' · Rx' : ''}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="qizheng-grid" style={{ marginTop: 8 }}>
              <div className="qizheng-chip">
                <strong>◇ {siyu.luohou.name}（白道升交点）</strong>
                <span className="mono" style={{ color: 'var(--text-secondary)' }}>
                  {siyu.luohou.longitudeDeg.toFixed(2)}° · {siyu.luohou.zodiacId}
                </span>
              </div>
              <div className="qizheng-chip">
                <strong>◇ {siyu.jidu.name}（白道降交点）</strong>
                <span className="mono" style={{ color: 'var(--text-secondary)' }}>
                  {siyu.jidu.longitudeDeg.toFixed(2)}° · {siyu.jidu.zodiacId}
                </span>
              </div>
              <div className="qizheng-chip">
                <strong>◇ {siyu.yuebei.name}（月球平远地点）</strong>
                <span className="mono" style={{ color: 'var(--text-secondary)' }}>
                  {siyu.yuebei.longitudeDeg.toFixed(2)}° · {siyu.yuebei.zodiacId}
                </span>
              </div>
              <div className="qizheng-chip">
                <strong>◇ {siyu.ziqi.name}（虚星文化注记）</strong>
                <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                  古典 28 年虚星，无现代实体物理坐标
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Optional Whole Sign 12 Houses Grid */}
        {detailTab === 'houses' && (
          <div className="houses-grid">
            {wheelAlignment.wholeSignHouses.map((h) => {
              const we = WESTERN_ELEMENT_META[h.westernElement];
              return (
                <div key={h.houseNumber} className="house-chip">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ color: 'var(--accent-bronze)' }}>
                      第 {h.houseNumber} 宫 · {h.easternPalaceName}
                    </strong>
                    <span style={{ color: we.color, fontSize: 10.5 }}>{we.cn}</span>
                  </div>
                  <div style={{ color: 'var(--text-secondary)' }}>
                    {h.zodiacCn}（锚点支 {h.earthlyBranch} · {h.startLonDeg}°–{h.endLonDeg}°）
                  </div>
                  <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                    落入天体：
                    {h.bodiesInHouse.length > 0
                      ? h.bodiesInHouse.map((b) => BODY_DISPLAY_META[b].glyph + BODY_DISPLAY_META[b].westernCn).join(' ')
                      : '空宫'}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
