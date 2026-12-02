import React from 'react';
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
  expansion: { cn: '拓展生长窗口', pillClass: 'pill-celadon' },
  consolidation_review: { cn: '沉淀复盘窗口', pillClass: 'pill-bronze' },
  breakthrough: { cn: '突破校准窗口', pillClass: 'pill-amber' },
  calibration_recharge: { cn: '调频蓄能窗口', pillClass: 'pill-cobalt' },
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
  const sortedWindows = layer3
    ? [...layer3.windows].sort((a, b) => b.personalRelevanceScore - a.personalRelevanceScore)
    : [];

  return (
    <div className="obs-panel">
      <div className="obs-panel-header">
        <h3 className="obs-panel-title">
          <span>个人宇宙观节奏建议面板</span>
          <span className="layer-badge layer-badge-3">Layer 3 · 个人宇宙观层</span>
        </h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <span className="source-tag-pill source-tag-physical">[物理观测]</span>
          <span className="source-tag-pill source-tag-symbolic">[符号隐喻]</span>
          <span className="source-tag-pill source-tag-action">[行动参考]</span>
        </div>
      </div>

      <div className="obs-panel-body cosmology-body">
        {!layer3 ? (
          /* Clean Structured Standby Card prior to Agent 5 merge */
          <div className="layer3-standby-box" role="status">
            <div className="layer3-standby-header">
              <h4 className="layer3-standby-title">等待 Layer 3 交叉建议引擎接入（Agent 5 就绪即秒接）</h4>
              <span className="pill-tag pill-celadon">Schema v1.0.0 渲染槽位已完全就绪</span>
            </div>

            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              当前 Layer 1（物理天文实证）与 Layer 2（东西方双语符号与调候量化）均已实时驱动；待 Agent 5 交付{' '}
              <code className="mono" style={{ color: 'var(--accent-bronze)' }}>
                computePersonalCosmology / buildCosmosSnapshot
              </code>{' '}
              并在 <code className="mono" style={{ color: 'var(--accent-bronze)' }}>src/ui/cosmosClient.ts</code>{' '}
              单行接入口（<code className="mono">[AGENT-5-HOOK]</code>）启用后，本面板将自动渲染以下三大结构化区块：
            </p>

            <div className="layer3-contract-grid">
              <div className="layer3-contract-item">
                <strong style={{ color: 'var(--text-primary)' }}>1. 核心宇宙观摘要 (summaryStatements)</strong>
                <span>每条结论强制附带独立来源标签，杜绝物理事实与象征隐喻混为一谈。</span>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 2 }}>
                  <span className="source-tag-pill source-tag-physical">[物理观测]</span>
                  <span className="source-tag-pill source-tag-symbolic">[符号隐喻]</span>
                  <span className="source-tag-pill source-tag-action">[行动参考]</span>
                </div>
              </div>

              <div className="layer3-contract-item">
                <strong style={{ color: 'var(--text-primary)' }}>2. 个人共振窗口期卡片 (windows)</strong>
                <span>
                  按个人共振权重（<code className="mono">personalRelevanceScore</code>）降序排列，结合调候喜忌生成克制温和的拓展、复盘、突破或蓄能节奏提示，严禁宿命论与恐吓红警。
                </span>
              </div>

              <div className="layer3-contract-item">
                <strong style={{ color: 'var(--text-primary)' }}>3. 跨文化科普注脚 (culturalFootnotes)</strong>
                <span>
                  透明科普节气交节边界、三王星不入五行、岁差漂移及反“缺啥补啥”的历法与哲学根基；绝不提供医疗诊断或具体金融投资指令。
                </span>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Summary Statements */}
            {layer3.summaryStatements.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--text-secondary)' }}>
                  个人宇宙观核心摘要
                </div>
                <div className="statement-list">
                  {layer3.summaryStatements.map((stmt, idx) => (
                    <div key={`summary-${idx}`} className="statement-row">
                      <span className={getSourceTagClass(stmt.tag)}>{stmt.tag}</span>
                      <span>{stmt.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Resonance-Weighted Advice Windows */}
            {sortedWindows.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--text-secondary)' }}>
                  节奏建议窗口期（按个人共振权重降序排列）
                </div>
                <div className="windows-grid">
                  {sortedWindows.map((win) => {
                    const arch = ARCHETYPE_LABELS[win.archetype];
                    return (
                      <article key={win.id} className="window-card">
                        <div className="window-card-header">
                          <h4 className="window-card-title">{win.title}</h4>
                          <span className={`pill-tag ${arch.pillClass}`}>{arch.cn}</span>
                        </div>

                        <div className="window-meta-bar">
                          <span>
                            {formatUtcDateOnly(win.startUtcIso)} → {formatUtcDateOnly(win.endUtcIso)}
                          </span>
                          <span style={{ color: 'var(--layer3-color)' }}>
                            个人相关度: {(win.personalRelevanceScore * 100).toFixed(0)}
                          </span>
                          <span style={{ display: 'inline-flex', gap: 4 }}>
                            {win.triggerPlanets.map((p) => (
                              <span key={p} style={{ color: BODY_DISPLAY_META[p].color }}>
                                {BODY_DISPLAY_META[p].glyph}
                                {BODY_DISPLAY_META[p].westernCn}
                              </span>
                            ))}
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
              </div>
            )}

            {/* Cultural Footnotes */}
            {layer3.culturalFootnotes.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--text-secondary)' }}>
                  跨文化历法与天文学科普注脚
                </div>
                <div className="footnotes-grid">
                  {layer3.culturalFootnotes.map((fn) => (
                    <div key={fn.key} className="footnote-card">
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <strong style={{ fontSize: 12.5, color: 'var(--text-primary)' }}>{fn.title}</strong>
                        <span className={getSourceTagClass(fn.tag)}>{fn.tag}</span>
                      </div>
                      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                        {fn.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
