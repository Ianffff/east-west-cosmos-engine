import React, { useEffect, useState } from 'react';
import type {
  BalanceNeedProfile,
  NatalDimensionId,
  PersonalNatalProfileV4,
} from '../../../types/cosmos.schema';
import { WUXING_META } from '../../ui/cosmosClient';
import { toPlainNatalCardCopy, type ViewMode } from '../../ui/plainLanguage';

interface NatalBasicProfilePanelProps {
  profile: PersonalNatalProfileV4;
  balanceNeed?: BalanceNeedProfile;
  /** V5.1 global view mode ('simple' minimalist 3-card front-facing vs 'pro' full 8-dim observatory) */
  viewMode?: ViewMode;
  /** P1-3: true when user is newborn/infant/child (<12 yrs) so Simple Mode uses nurturing growth copy */
  isNurturing?: boolean;
  /** Bonus micro-polish: true when user is an infant (<1 yr) for 0-12m sensory/soothing cues */
  isUnderOne?: boolean;
}

export const NatalBasicProfilePanel: React.FC<NatalBasicProfilePanelProps> = ({
  profile,
  balanceNeed,
  viewMode = 'pro',
  isNurturing = false,
  isUnderOne = false,
}) => {
  const isSimple = viewMode === 'simple';
  const [expandedIds, setExpandedIds] = useState<Set<NatalDimensionId>>(() => new Set());
  const [showAllSimpleDims, setShowAllSimpleDims] = useState<boolean>(false);
  const topSet = new Set<NatalDimensionId>(profile.topStrengthIds);

  // P1-2: Hoist Expert Round-2 Special-Pattern Guard so BOTH Simple Mode (Spotlight 3 + Expand 8) and Pro Mode stay consistent
  const sp = balanceNeed?.specialPattern;
  const isSpecialChart = Boolean(sp && sp.type !== 'regular');
  const guardedDimensions = profile.dimensions.map((dim) => {
    if (!isSpecialChart || !sp || dim.id !== 'vitality') return dim;
    return {
      ...dim,
      styleArchetype: /忌燥|重润/.test(dim.styleArchetype)
        ? '顺势高燃 · 稳控节奏'
        : dim.styleArchetype,
      oneLineReadout: dim.oneLineReadout.replace(
        /生于「(?:盛夏炎燥|寒湿|凉燥|温润|寒暖平和)」之令/,
        `入「${sp.labelCn}」顺势格局`,
      ),
      classicalAnchors: dim.classicalAnchors.map((a) =>
        a.replace(/\/(?:盛夏炎燥|寒湿|凉燥|温润|寒暖平和)\//, `/${sp.labelCn}/`),
      ),
    };
  });

  // P2-2: Dynamically surface the user's two ★ 核心长板 cards into Row 1 while keeping remaining cards stable
  const orderedDimensions = [
    ...profile.topStrengthIds
      .map((id) => guardedDimensions.find((d) => d.id === id))
      .filter((d): d is NonNullable<typeof d> => Boolean(d)),
    ...guardedDimensions.filter((d) => !topSet.has(d.id)),
  ];
  const allExpanded =
    orderedDimensions.length > 0 && expandedIds.size === orderedDimensions.length;

  useEffect(() => {
    setExpandedIds(new Set());
    setShowAllSimpleDims(false);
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

  // V5.1 Simple Mode (Screen 2 · 我的核心特点):
  // Invert card structure: show 2 Core Strengths + 1 Growth Blindspot front-facing with direct leverage & watch advice!
  if (isSimple) {
    const top1 = guardedDimensions.find((d) => d.id === profile.topStrengthIds[0]);
    const top2 = guardedDimensions.find((d) => d.id === profile.topStrengthIds[1]);
    const blindspot =
      guardedDimensions.find((d) => d.id === profile.growthFocusId && !topSet.has(d.id)) ??
      orderedDimensions[orderedDimensions.length - 1];

    const spotlightList = [
      top1
        ? { dim: top1, role: 'strength1' as const, badge: isNurturing ? '★ 成长潜质 ①' : '★ 王牌天赋 ①' }
        : null,
      top2
        ? { dim: top2, role: 'strength2' as const, badge: isNurturing ? '★ 成长潜质 ②' : '★ 王牌天赋 ②' }
        : null,
      blindspot
        ? { dim: blindspot, role: 'blindspot' as const, badge: isNurturing ? '⚑ 照护留意点' : '⚑ 最需留意的盲区' }
        : null,
    ].filter((item): item is NonNullable<typeof item> => Boolean(item));

    const spotlightIds = new Set<NatalDimensionId>(spotlightList.map((item) => item.dim.id));
    const remainingDims = orderedDimensions.filter((d) => !spotlightIds.has(d.id));

    return (
      <section className="simple-traits-section" aria-label={isNurturing ? '宝宝成长特点' : '我的核心特点'}>
        <div className="simple-section-head">
          <h3 className="serif simple-section-title">{isNurturing ? '宝宝成长特点' : '我的核心特点'}</h3>
          <p className="simple-section-sub">
            {isNurturing
              ? '先抓住宝宝最鲜明的 2 项成长潜质和 1 个最需留意的照护细节，日常陪伴更省心'
              : '先抓住你最突出的 2 项王牌天赋和 1 个最容易踩的盲区，直接照着用就行'}
          </p>
        </div>

        <div className="simple-traits-grid">
          {spotlightList.map(({ dim, role, badge }) => {
            const plain = toPlainNatalCardCopy(dim, profile, { isNurturing, isUnderOne });
            const isBlindspot = role === 'blindspot';
            return (
              <article
                key={dim.id}
                className={`simple-trait-card ${isBlindspot ? 'is-blindspot' : 'is-strength'}`}
                style={{ '--dim-accent': isBlindspot ? '#de9652' : dim.accentHex } as React.CSSProperties}
              >
                <div className="simple-trait-top">
                  <span className={`simple-trait-badge ${isBlindspot ? 'badge-blindspot' : 'badge-strength'}`}>
                    {badge}
                  </span>
                  <span className="simple-trait-arch">{plain.archetype}</span>
                </div>

                <h4 className="serif simple-trait-name">
                  <span aria-hidden="true">{dim.icon}</span> {plain.titleCn}
                </h4>

                <p className="simple-trait-summary">{plain.summary}</p>

                <div className="simple-trait-advice-list">
                  <div className="simple-trait-advice is-do">
                    <span className="simple-advice-k">{isNurturing ? '✓ 陪伴引导' : '✓ 怎么发挥'}</span>
                    <p>{plain.leverage}</p>
                  </div>
                  <div className="simple-trait-advice is-watch">
                    <span className="simple-advice-k">{isNurturing ? '⚠ 照护提醒' : '⚠ 注意盲区'}</span>
                    <p>{plain.watch}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {remainingDims.length > 0 && (
          <div className="simple-more-traits-wrap">
            <button
              type="button"
              className="details-drawer-toggle simple-more-btn"
              aria-expanded={showAllSimpleDims}
              onClick={() => setShowAllSimpleDims((v) => !v)}
            >
              {showAllSimpleDims
                ? '▾ 收起其余 5 项特质画像'
                : '▸ 展开查看全部 8 项特质画像'}
            </button>

            {showAllSimpleDims && (
              <div className="simple-traits-grid simple-traits-more-grid">
                {remainingDims.map((dim) => {
                  const plain = toPlainNatalCardCopy(dim, profile, { isNurturing, isUnderOne });
                  return (
                    <article
                      key={`more-${dim.id}`}
                      className="simple-trait-card simple-trait-card-more"
                      style={{ '--dim-accent': dim.accentHex } as React.CSSProperties}
                    >
                      <div className="simple-trait-top">
                        <span className="simple-trait-badge badge-neutral">更多特质</span>
                        <span className="simple-trait-arch">{plain.archetype}</span>
                      </div>
                      <h4 className="serif simple-trait-name">
                        <span aria-hidden="true">{dim.icon}</span> {plain.titleCn}
                      </h4>
                      <p className="simple-trait-summary">{plain.summary}</p>
                      <div className="simple-trait-advice-list">
                        <div className="simple-trait-advice is-do">
                          <span className="simple-advice-k">{isNurturing ? '✓ 陪伴引导' : '✓ 怎么发挥'}</span>
                          <p>{plain.leverage}</p>
                        </div>
                        <div className="simple-trait-advice is-watch">
                          <span className="simple-advice-k">{isNurturing ? '⚠ 照护提醒' : '⚠ 注意盲区'}</span>
                          <p>{plain.watch}</p>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>
    );
  }

  const strengthClimateDisplay =
    isSpecialChart && sp && balanceNeed
      ? `${sp.labelCn}（顺势取喜 · 喜${balanceNeed.favorableElements.map((e) => WUXING_META[e].cn).join('、')}）`
      : identity.strengthAndClimateLabel;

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
            <span className="natal-id-k">{isSpecialChart ? '格局顺势' : '寒暖旺衰'}</span>
            <strong className="natal-id-v">{strengthClimateDisplay}</strong>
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
