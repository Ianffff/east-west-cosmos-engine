import React, { useState } from 'react';
import type {
  PersonalCosmologyPayload,
  SourceTag,
  WindowArchetype,
} from '../../../types/cosmos.schema';
import { BODY_DISPLAY_META, formatUtcDateOnly } from '../../ui/cosmosClient';
import './CosmologyPanel.css';

interface CosmologyPanelProps {
  layer3?: PersonalCosmologyPayload;
}

const ARCHETYPE_LABELS: Record<WindowArchetype, { cn: string; pillClass: string }> = {
  expansion: { cn: '顺势拓展期', pillClass: 'pill-celadon' },
  consolidation_review: { cn: '沉淀复盘期', pillClass: 'pill-bronze' },
  breakthrough: { cn: '破局校准期', pillClass: 'pill-amber' },
  calibration_recharge: { cn: '调频蓄能期', pillClass: 'pill-cobalt' },
};

function getSourceTagClass(tag: SourceTag): string {
  switch (tag) {
    case '[物理观测]':
      return 'source-tag-pill source-tag-physical';
    case '[符号隐喻]':
      return 'source-tag-pill source-tag-symbolic';
    case '[行动参考]':
      return 'source-tag-pill source-tag-action';
  }
}

export const CosmologyPanel: React.FC<CosmologyPanelProps> = ({ layer3 }) => {
  const [showRawAppendix, setShowRawAppendix] = useState<boolean>(false);

  const sortedWindows = layer3
    ? [...layer3.windows].sort((a, b) => b.personalRelevanceScore - a.personalRelevanceScore)
    : [];

  const synthesis = layer3?.synthesisV2;

  return (
    <div className="obs-panel cosmology-panel-root">
      <div className="obs-panel-header">
        <h3 className="obs-panel-title">
          <span>个人宇宙观节奏建议面板</span>
          <span className="layer-badge layer-badge-3">中西合参 · 个人宇宙观</span>
        </h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <span className="source-tag-pill source-tag-physical">[物理观测]</span>
          <span className="source-tag-pill source-tag-symbolic">[符号隐喻]</span>
          <span className="source-tag-pill source-tag-action">[行动参考]</span>
        </div>
      </div>

      <div className="obs-panel-body cosmology-body">
        {!layer3 ? (
          <div className="layer3-standby-box" role="status">
            <h4 className="layer3-standby-title">个人宇宙观解读引擎准备中</h4>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
              当前已完成出生天文坐标与东西方历法解析，待个人宇宙观综合模块就绪后将自动生成本命底色、核心共振窗口与时空自省指南。
            </p>
          </div>
        ) : synthesis ? (
          <>
            {/* PART 1: Natal East-West Essence */}
            <section className="cosmo-chapter" aria-label="本命时空底色">
              <div className="cosmo-chapter-head">
                <span className="cosmo-chapter-num">一 · 本命时空底色</span>
                <h4 className="cosmo-chapter-title serif">
                  {synthesis.natalEastWestEssence.headline}
                </h4>
              </div>

              <div className="essence-split-grid">
                <div className="essence-pillar-box bronze">
                  <span className="essence-pillar-kicker">东方八字 · 气候与调候</span>
                  <p>{synthesis.natalEastWestEssence.baziCore}</p>
                </div>
                <div className="essence-pillar-box cobalt">
                  <span className="essence-pillar-kicker">西方五星 · 本命敏感度</span>
                  <p>{synthesis.natalEastWestEssence.planetaryResonanceCore}</p>
                </div>
              </div>

              <p className="essence-harmony-line">{synthesis.natalEastWestEssence.harmonyPrinciple}</p>

              <div className="statement-list">
                {synthesis.natalEastWestEssence.statements.map((stmt, idx) => (
                  <div key={`ess-${idx}`} className="statement-row">
                    <span className={getSourceTagClass(stmt.tag)}>{stmt.tag}</span>
                    <span>{stmt.text}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* PART 2: Curated 3–5 East-West Synthesis Windows */}
            {synthesis.featuredWindows.length > 0 && (
              <section className="cosmo-chapter" aria-label="未来一年核心共振窗口">
                <div className="cosmo-chapter-head">
                  <span className="cosmo-chapter-num">
                    二 · 未来一年精选合参窗口（共 {synthesis.featuredWindows.length} 个高共振节点）
                  </span>
                  <h4 className="cosmo-chapter-title serif">
                    东西方节律交汇之处，见微知著
                  </h4>
                </div>

                <div className="featured-windows-stack">
                  {synthesis.featuredWindows.map((win) => {
                    const arch = ARCHETYPE_LABELS[win.archetype];
                    return (
                      <article key={win.id} className="featured-window-card">
                        <div className="window-card-header">
                          <div className="featured-title-block">
                            <h5 className="window-card-title">{win.title}</h5>
                            <div className="window-meta-bar">
                              <span>
                                {formatUtcDateOnly(win.startUtcIso)} 至{' '}
                                {formatUtcDateOnly(win.endUtcIso)}
                              </span>
                              <span style={{ color: 'var(--layer3-color)' }}>
                                个人相关度 {Math.round(win.personalRelevanceScore)} / 100
                              </span>
                              <span style={{ display: 'inline-flex', gap: 5 }}>
                                {win.triggerPlanets.map((p) => (
                                  <span key={p} style={{ color: BODY_DISPLAY_META[p].color }}>
                                    {BODY_DISPLAY_META[p].glyph} {BODY_DISPLAY_META[p].westernCn}
                                  </span>
                                ))}
                              </span>
                            </div>
                          </div>
                          <span className={`pill-tag ${arch.pillClass}`}>{arch.cn}</span>
                        </div>

                        {/* East-West Parallel Context */}
                        <div className="featured-context-grid">
                          <div className="featured-context-item">
                            <span className="featured-context-label">东方岁运脉络</span>
                            <p>{win.easternContext}</p>
                          </div>
                          <div className="featured-context-item">
                            <span className="featured-context-label">西方行运脉络</span>
                            <p>{win.westernContext}</p>
                          </div>
                        </div>

                        {/* Source-Tagged Core Triad */}
                        <div className="statement-list">
                          <div className="statement-row">
                            <span className={getSourceTagClass(win.physicalAnchor.tag)}>
                              {win.physicalAnchor.tag}
                            </span>
                            <span>{win.physicalAnchor.text}</span>
                          </div>
                          <div className="statement-row">
                            <span className={getSourceTagClass(win.eastWestSynergy.tag)}>
                              {win.eastWestSynergy.tag}
                            </span>
                            <span>{win.eastWestSynergy.text}</span>
                          </div>
                          <div className="statement-row">
                            <span className={getSourceTagClass(win.actionGuidance.tag)}>
                              {win.actionGuidance.tag}
                            </span>
                            <span>{win.actionGuidance.text}</span>
                          </div>
                        </div>

                        {/* People / Work / Resources Actionable Lenses */}
                        <div className="featured-impact-row">
                          <div className="featured-impact-cell">
                            <span>人 · 关系沟通</span>
                            <p>{win.impactOnPeople}</p>
                          </div>
                          <div className="featured-impact-cell">
                            <span>事 · 节奏推进</span>
                            <p>{win.impactOnWork}</p>
                          </div>
                          <div className="featured-impact-cell">
                            <span>物 · 精力与资源</span>
                            <p>{win.impactOnResources}</p>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* PART 3: Closing Philosophical Reflection — Editorial Centerpiece */}
            <section className="closing-reflection-stage" aria-label="时空流转与自我调频">
              <div className="closing-reflection-inner">
                <span className="cosmo-chapter-num">三 · 时空流转与自我调频</span>
                <h4 className="closing-reflection-headline serif">
                  {synthesis.closingReflection.headline}
                </h4>
                <p className="closing-reflection-prose">
                  {synthesis.closingReflection.cosmicPerspective}
                </p>

                <div className="closing-prompts-grid">
                  {synthesis.closingReflection.reflectionPrompts.map((prompt, idx) => (
                    <div key={`prompt-${idx}`} className="closing-prompt-card">
                      <span className="closing-prompt-index serif">0{idx + 1}</span>
                      <p>{prompt}</p>
                    </div>
                  ))}
                </div>

                <div className="statement-list">
                  {synthesis.closingReflection.actionPrinciples.map((principle, idx) => (
                    <div key={`prin-${idx}`} className="statement-row closing-principle-row">
                      <span className={getSourceTagClass(principle.tag)}>{principle.tag}</span>
                      <span>{principle.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Progressive Disclosure: Full V1 Windows & Cultural Footnotes */}
            <div className="cosmology-appendix-drawer">
              <button
                type="button"
                className="details-drawer-toggle"
                aria-expanded={showRawAppendix}
                onClick={() => setShowRawAppendix((v) => !v)}
              >
                {showRawAppendix
                  ? '▾ 收起全部原始窗口与跨文化科普注脚'
                  : `▸ 展开全部原始窗口与科普注脚（${sortedWindows.length} 条行运记录 · ${layer3.culturalFootnotes.length} 篇历法科普）`}
              </button>

              {showRawAppendix && (
                <div className="cosmology-appendix-body">
                  {layer3.summaryStatements.length > 0 && (
                    <div className="statement-list">
                      {layer3.summaryStatements.map((stmt, idx) => (
                        <div key={`raw-sum-${idx}`} className="statement-row">
                          <span className={getSourceTagClass(stmt.tag)}>{stmt.tag}</span>
                          <span>{stmt.text}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {sortedWindows.length > 0 && (
                    <div className="windows-grid">
                      {sortedWindows.slice(0, 12).map((win) => {
                        const arch = ARCHETYPE_LABELS[win.archetype];
                        return (
                          <article key={win.id} className="window-card">
                            <div className="window-card-header">
                              <h5 className="window-card-title">{win.title}</h5>
                              <span className={`pill-tag ${arch.pillClass}`}>{arch.cn}</span>
                            </div>
                            <div className="window-meta-bar">
                              <span>
                                {formatUtcDateOnly(win.startUtcIso)} 至{' '}
                                {formatUtcDateOnly(win.endUtcIso)}
                              </span>
                              <span style={{ color: 'var(--layer3-color)' }}>
                                相关度 {Math.round(win.personalRelevanceScore)}
                              </span>
                            </div>
                            <div className="statement-list">
                              {win.statements.map((st, idx) => (
                                <div key={`${win.id}-st-${idx}`} className="statement-row">
                                  <span className={getSourceTagClass(st.tag)}>{st.tag}</span>
                                  <span>{st.text}</span>
                                </div>
                              ))}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}

                  {layer3.culturalFootnotes.length > 0 && (
                    <div className="footnotes-grid">
                      {layer3.culturalFootnotes.map((fn) => (
                        <div key={fn.key} className="footnote-card">
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 8,
                            }}
                          >
                            <strong style={{ fontSize: 12.5, color: 'var(--text-primary)' }}>
                              {fn.title}
                            </strong>
                            <span className={getSourceTagClass(fn.tag)}>{fn.tag}</span>
                          </div>
                          <p
                            style={{
                              margin: 0,
                              fontSize: 12,
                              color: 'var(--text-secondary)',
                              lineHeight: 1.58,
                            }}
                          >
                            {fn.explanation}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          /* Fallback when a custom Layer 3 provider omits synthesisV2 */
          <>
            {layer3.summaryStatements.length > 0 && (
              <div className="statement-list">
                {layer3.summaryStatements.map((stmt, idx) => (
                  <div key={`summary-${idx}`} className="statement-row">
                    <span className={getSourceTagClass(stmt.tag)}>{stmt.tag}</span>
                    <span>{stmt.text}</span>
                  </div>
                ))}
              </div>
            )}
            {sortedWindows.length > 0 && (
              <div className="windows-grid">
                {sortedWindows.slice(0, 6).map((win) => {
                  const arch = ARCHETYPE_LABELS[win.archetype];
                  return (
                    <article key={win.id} className="window-card">
                      <div className="window-card-header">
                        <h4 className="window-card-title">{win.title}</h4>
                        <span className={`pill-tag ${arch.pillClass}`}>{arch.cn}</span>
                      </div>
                      <div className="statement-list">
                        {win.statements.map((st, idx) => (
                          <div key={`${win.id}-st-${idx}`} className="statement-row">
                            <span className={getSourceTagClass(st.tag)}>{st.tag}</span>
                            <span>{st.text}</span>
                          </div>
                        ))}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
