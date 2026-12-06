import React, { useEffect, useState } from 'react';
import type { NatalDimensionId, PersonalNatalProfileV4 } from '../../../types/cosmos.schema';

interface NatalBasicProfilePanelProps {
  profile: PersonalNatalProfileV4;
}

export const NatalBasicProfilePanel: React.FC<NatalBasicProfilePanelProps> = ({ profile }) => {
  const [expandedIds, setExpandedIds] = useState<Set<NatalDimensionId>>(() => new Set());
  const topSet = new Set<NatalDimensionId>(profile.topStrengthIds);
  // P2-2: Dynamically surface the user's two ★ 核心长板 cards into Row 1 while keeping remaining cards stable
  const orderedDimensions = [
    ...profile.topStrengthIds
      .map((id) => profile.dimensions.find((d) => d.id === id))
      .filter((d): d is NonNullable<typeof d> => Boolean(d)),
    ...profile.dimensions.filter((d) => !topSet.has(d.id)),
  ];
  const allExpanded =
    orderedDimensions.length > 0 && expandedIds.size === orderedDimensions.length;

  useEffect(() => {
    setExpandedIds(new Set());
  }, [
    profile.identity.dayMasterLabel,
    profile.identity.ziweiCoreLabel,
    profile.identity.westernBigThreeLabel,
    profile.identity.personalKuaLabel,
  ]);

  const toggleCard = (id: NatalDimensionId) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (allExpanded) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(profile.dimensions.map((d) => d.id)));
    }
  };

  const { identity } = profile;

  return (
    <section className="natal-profile-root" aria-label="本命基本盘与八维个人能量画像">
      {/* Header Row */}
      <div className="natal-profile-header">
        <div className="natal-profile-title-group">
          <h4 className="serif natal-profile-title">本命基本盘 · 个人基础能量画像</h4>
          <div className="natal-profile-tags">
            <span className="source-tag-pill source-tag-symbolic">{profile.tag}</span>
            <span className="source-tag-pill source-tag-action">[行动参考]</span>
          </div>
        </div>
        <button
          type="button"
          className="natal-expand-all-btn"
          aria-expanded={allExpanded}
          onClick={toggleAll}
        >
          {allExpanded ? '▾ 收起全部发挥建议' : '▸ 展开全部发挥与盲区建议'}
        </button>
      </div>

      {/* Compact Identity Strip (1-Glance Natal Profile Card) */}
      <div className="natal-identity-card">
        <div className="natal-identity-chips">
          <div className="natal-id-chip">
            <span className="natal-id-k">八字格局</span>
            <strong className="natal-id-v">{identity.dayMasterLabel}</strong>
          </div>
          <div className="natal-id-chip">
            <span className="natal-id-k">寒暖旺衰</span>
            <strong className="natal-id-v">{identity.strengthAndClimateLabel}</strong>
          </div>
          <div className="natal-id-chip">
            <span className="natal-id-k">紫微本命</span>
            <strong className="natal-id-v">{identity.ziweiCoreLabel}</strong>
          </div>
          <div className="natal-id-chip">
            <span className="natal-id-k">星盘三巨头</span>
            <strong className="natal-id-v">{identity.westernBigThreeLabel}</strong>
          </div>
          <div className="natal-id-chip">
            <span className="natal-id-k">命卦 · 出生节气</span>
            <strong className="natal-id-v">
              {identity.personalKuaLabel} · {identity.birthTrigramLabel}
            </strong>
          </div>
        </div>
        <p className="natal-identity-essence">{identity.oneLineEssence}</p>
      </div>

      {/* 8-Dimension Panoramic Energy Card Grid (Top-2 Core Strengths Pinned to Row 1) */}
      <div className="natal-dim-grid">
        {orderedDimensions.map((dim) => {
          const isTop = topSet.has(dim.id);
          const isOpen = expandedIds.has(dim.id);
          return (
            <article
              key={dim.id}
              className={`natal-dim-card ${isTop ? 'is-top-strength' : ''} ${isOpen ? 'is-expanded' : ''}`}
              style={{ '--dim-accent': dim.accentHex } as React.CSSProperties}
            >
              <div className="natal-dim-top">
                <div className="natal-dim-name-col">
                  <span className="natal-dim-icon" aria-hidden="true">
                    {dim.icon}
                  </span>
                  <strong className="natal-dim-title">{dim.titleCn}</strong>
                  {isTop && <span className="natal-top-badge">★ 核心长板</span>}
                </div>
                <div className="natal-dim-score-col">
                  <span className="natal-dim-score mono">
                    {dim.score}
                    <small>/100</small>
                  </span>
                  <span className="natal-dim-tier">{dim.tierLabel}</span>
                </div>
              </div>

              <div className="natal-dim-bar-track" aria-hidden="true">
                <div
                  className="natal-dim-bar-fill"
                  style={{ width: `${Math.min(100, Math.max(12, dim.score))}%` }}
                />
              </div>

              <div className="natal-dim-archetype">{dim.styleArchetype}</div>
              <p className="natal-dim-readout">{dim.oneLineReadout}</p>

              <div className="natal-dim-anchors">
                {dim.classicalAnchors.map((anchor, idx) => (
                  <span key={`${dim.id}-anc-${idx}`} className="natal-anchor-pill">
                    {anchor}
                  </span>
                ))}
              </div>

              <button
                type="button"
                className="natal-dim-toggle"
                aria-expanded={isOpen}
                onClick={() => toggleCard(dim.id)}
              >
                {isOpen ? '▾ 收起发挥方式与盲区提醒' : '▸ 查看怎么发挥与注意盲区'}
              </button>

              {isOpen && (
                <div className="natal-dim-advice-box">
                  <div className="natal-advice-row advice-leverage">
                    <span className="natal-advice-label">✓ 怎么发挥</span>
                    <p>{dim.leverageAdvice}</p>
                  </div>
                  <div className="natal-advice-row advice-watch">
                    <span className="natal-advice-label">⚠ 注意盲区</span>
                    <p>{dim.blindspotWatch}</p>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <div className="natal-profile-ref">{profile.classicalRef}</div>
    </section>
  );
};
