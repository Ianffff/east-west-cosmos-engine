import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  BirthInput,
  LifelongCurvePayloadV52,
  SourceTag,
} from '../types/cosmos.schema';
import { BirthInputForm } from './components/BirthInputForm/BirthInputForm';
import {
  SolarSystem3DStage,
  type ProSolarStageMemory,
} from './components/Compass/SolarSystem3DStage';
import { LifeFireSection } from './components/LifeFire/LifeFireSection';
import { SharePosterModal } from './components/Share/SharePosterModal';
import { LifelongCurvePanel } from './components/Timeline/LifelongCurvePanel';
import { RhythmTimelineSection } from './components/Timeline/RhythmTimelineSection';
import { reconcileMacroYearWithMicroWindows } from './engine/lifelongCurveEngine';
import {
  BIRTH_PRESETS,
  computeCosmosClientBundle,
  formatCosmosErrorMessageCn,
  type CosmosClientBundle,
  type TransitWindowMode,
} from './ui/cosmosClient';
import {
  deleteBirthProfile,
  getBrowserLocalStorage,
  loadSavedProfiles,
  saveBirthProfile,
  type SavedBirthProfile,
} from './ui/savedProfiles';
import {
  loadStoredViewMode,
  saveStoredViewMode,
  type ViewMode,
} from './ui/plainLanguage';
import { buildShareableCosmosSummary, copyTextToClipboard } from './ui/shareSummary';

const DEFAULT_PRESET = BIRTH_PRESETS[0]!;

export interface AppProps {
  /** V5.1 global view mode default ('simple' minimalist plain-language vs 'pro' full observatory) */
  initialViewMode?: ViewMode;
}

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

export const App: React.FC<AppProps> = ({ initialViewMode }) => {
  const [viewMode, setViewMode] = useState<ViewMode>(initialViewMode ?? 'simple');
  const isSimple = viewMode === 'simple';
  const [birthInput, setBirthInput] = useState<BirthInput>(DEFAULT_PRESET.input);
  const [activePresetId, setActivePresetId] = useState<string | null>(DEFAULT_PRESET.id);
  const [referenceUtcIso, setReferenceUtcIso] = useState<string>(() => new Date().toISOString());
  const [todayRefIso] = useState<string>(() => new Date().toISOString());
  const [transitMode, setTransitMode] = useState<TransitWindowMode>('reference_year');
  const [focusedCalendarYear, setFocusedCalendarYear] = useState<number | null>(null);
  const lastValidBundleRef = useRef<CosmosClientBundle | null>(null);
  const lifelongCacheRef = useRef<{ key: string; curve: LifelongCurvePayloadV52 } | null>(null);
  const [showFootnotes, setShowFootnotes] = useState<boolean>(false);
  const [generationNonce, setGenerationNonce] = useState<number>(0);
  const [pendingGenerateCount, setPendingGenerateCount] = useState<number>(0);
  const [savedProfiles, setSavedProfiles] = useState<SavedBirthProfile[]>([]);
  const [activeSavedProfileId, setActiveSavedProfileId] = useState<string | null>(null);
  const [shareCopyStatus, setShareCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [posterOpen, setPosterOpen] = useState<boolean>(false);
  const [proSolarMemory, setProSolarMemory] = useState<ProSolarStageMemory | null>(null);
  const shareTimerRef = useRef<number | null>(null);
  const act2Ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setSavedProfiles(loadSavedProfiles(getBrowserLocalStorage()));
    if (!initialViewMode) {
      const stored = loadStoredViewMode();
      if (stored) setViewMode(stored);
    }
    return () => {
      if (shareTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(shareTimerRef.current);
      }
    };
  }, [initialViewMode]);

  const handleToggleViewMode = (nextMode: ViewMode) => {
    setViewMode(nextMode);
    saveStoredViewMode(nextMode);
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const birthCacheKey = `${birthInput.year}-${birthInput.month}-${birthInput.day}-${birthInput.hour}-${birthInput.minute}-${birthInput.second ?? 0}|${birthInput.latitude}|${birthInput.longitude}|${birthInput.gender}|${birthInput.ziHourSect ?? 2}|${birthInput.ianaTimezoneOverride ?? ''}`;

  const computation = useMemo<{ bundle: CosmosClientBundle | null; error: string | null }>(() => {
    try {
      const cachedCurve =
        lifelongCacheRef.current && lifelongCacheRef.current.key === birthCacheKey
          ? lifelongCacheRef.current.curve
          : null;
      const bundle = computeCosmosClientBundle(birthInput, {
        referenceUtcIso,
        transitMode,
        focusedCalendarYear,
        lifelongReferenceUtcIso: todayRefIso,
        existingLifelongCurve: cachedCurve,
      });
      lifelongCacheRef.current = { key: birthCacheKey, curve: bundle.lifelongCurveV52 };
      return { bundle, error: null };
    } catch (err) {
      const message = formatCosmosErrorMessageCn(err, birthInput);
      return { bundle: null, error: message };
    }
  }, [birthInput, birthCacheKey, referenceUtcIso, transitMode, focusedCalendarYear, todayRefIso]);

  if (computation.bundle) {
    lastValidBundleRef.current = computation.bundle;
  }

  const isShowingStaleBundle = Boolean(computation.error && !computation.bundle && lastValidBundleRef.current);

  // On explicit submit: Simple Mode scrolls straight to Screen 1 ("我是谁" / #act-2); Pro Mode pulses & scrolls 3D Stage
  useEffect(() => {
    if (pendingGenerateCount <= 0) return;
    if (!computation.error && computation.bundle) {
      setGenerationNonce((n) => n + 1);
      if (isSimple && typeof window !== 'undefined') {
        window.setTimeout(() => {
          const el = act2Ref.current;
          if (!el) return;
          const topOffset = window.innerWidth <= 768 ? 58 : 16;
          const targetTop = Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY - topOffset));
          if (typeof window.scrollTo === 'function') {
            window.scrollTo({ top: targetTop, behavior: 'smooth' });
          } else if (typeof el.scrollIntoView === 'function') {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 50);
      }
    }
    setPendingGenerateCount(0);
  }, [pendingGenerateCount, computation.bundle, computation.error, isSimple]);

  const activeBundle = computation.bundle ?? lastValidBundleRef.current;
  const culturalFootnotes = activeBundle?.snapshot.layer3?.culturalFootnotes ?? [];
  const generatedSummary = activeBundle
    ? isSimple
      ? `「${activeBundle.lifeFireV3.title}」`
      : `八字 ${activeBundle.lifeFireV3.baziPillarsLabel}`
    : undefined;
  const staleBundleStamp = activeBundle
    ? (() => {
        const inp = activeBundle.snapshot.layer1.input;
        const pad2 = (n: number) => String(Math.max(0, Math.floor(n))).padStart(2, '0');
        return `${inp.year}-${pad2(inp.month)}-${pad2(inp.day)} ${pad2(inp.hour)}:${pad2(inp.minute)} · ${inp.locationName?.trim() || '上次位置'}`;
      })()
    : '';

  const handleApplyInput = (nextInput: BirthInput, presetId: string | null) => {
    setBirthInput(nextInput);
    setActivePresetId(presetId);
    setActiveSavedProfileId(null);
    setFocusedCalendarYear(null);
  };

  const handleSelectSavedProfile = (profile: SavedBirthProfile) => {
    setBirthInput({ ...profile.input });
    setActivePresetId(null);
    setActiveSavedProfileId(profile.id);
    setFocusedCalendarYear(null);
    setPendingGenerateCount((c) => c + 1);
  };

  const handleResetFocusedYear = () => {
    setFocusedCalendarYear(null);
    setTransitMode('reference_year');
    setReferenceUtcIso(new Date().toISOString());
  };

  const handleSaveCurrentProfile = (label: string, inputToSave: BirthInput) => {
    const next = saveBirthProfile(savedProfiles, label, inputToSave, getBrowserLocalStorage());
    setSavedProfiles(next);
    setActiveSavedProfileId(next[0]?.id ?? null);
  };

  const handleDeleteSavedProfile = (id: string) => {
    const next = deleteBirthProfile(savedProfiles, id, getBrowserLocalStorage());
    setSavedProfiles(next);
    if (activeSavedProfileId === id) {
      setActiveSavedProfileId(null);
    }
  };

  const handleCopyShareSummary = async () => {
    if (!activeBundle) return;
    const currentUrl =
      typeof window !== 'undefined' && window.location?.origin
        ? `${window.location.origin}${window.location.pathname}`
        : undefined;
    const summary = buildShareableCosmosSummary(activeBundle, { shareUrl: currentUrl });
    const ok = await copyTextToClipboard(summary);
    setShareCopyStatus(ok ? 'copied' : 'failed');
    if (typeof window !== 'undefined') {
      if (shareTimerRef.current !== null) window.clearTimeout(shareTimerRef.current);
      shareTimerRef.current = window.setTimeout(() => {
        setShareCopyStatus('idle');
      }, 2800);
    }
  };

  const handleExplicitGenerate = () => {
    setPendingGenerateCount((c) => c + 1);
  };

  return (
    <div className={`cosmos-app ${isSimple ? 'mode-simple' : 'mode-pro'}`}>
      {/* Calm Mobile-First Header with Prominent Mode Switch */}
      <header className="cosmos-header">
        <div className="cosmos-brand">
          <h1 className="cosmos-title">
            {isSimple ? '乾坤星穹 · 你的出生星空与年度指南' : '乾坤星穹'}
          </h1>
          <p className="cosmos-subtitle">
            {isSimple
              ? '输入出生时间地点，30 秒看懂你的专属天赋、性格底色与今年关键期'
              : '以真实天象为尺，映照独一无二的生命之火与年度关键节律'}
          </p>
        </div>
        {activeBundle && (
          <div className="cosmos-header-actions">
            <button
              type="button"
              className={`cosmos-mode-switch-pill ${isSimple ? 'to-pro' : 'to-simple'}`}
              onClick={() => handleToggleViewMode(isSimple ? 'pro' : 'simple')}
              aria-label={isSimple ? '切换到专业模式' : '切回极简版'}
            >
              <span className="share-label-desktop">
                {isSimple ? '🔬 专业模式' : '✦ 切回极简版'}
              </span>
              <span className="share-label-mobile">
                {isSimple ? '🔬 专业' : '✦ 极简'}
              </span>
            </button>
            <button
              type="button"
              className="cosmos-share-btn cosmos-poster-btn"
              onClick={() => setPosterOpen(true)}
              aria-label="生成 9:16 专属分享海报"
            >
              <span className="share-label-desktop">✦ 生成分享海报</span>
              <span className="share-label-mobile">✦ 海报</span>
            </button>
            <button
              type="button"
              className={`cosmos-share-btn cosmos-header-share-btn ${shareCopyStatus === 'copied' ? 'is-copied' : ''}`}
              onClick={handleCopyShareSummary}
              aria-label="复制图谱摘要"
            >
              {shareCopyStatus === 'copied' ? (
                <>
                  <span className="share-label-desktop">✓ 已复制摘要</span>
                  <span className="share-label-mobile">✓ 已复制</span>
                </>
              ) : shareCopyStatus === 'failed' ? (
                <>
                  <span className="share-label-desktop">复制失败请重试</span>
                  <span className="share-label-mobile">重试</span>
                </>
              ) : (
                <>
                  <span className="share-label-desktop">复制图谱摘要</span>
                  <span className="share-label-mobile">摘要</span>
                </>
              )}
            </button>
          </div>
        )}
      </header>

      {/* Sticky 3-Act Navigation Bar */}
      <nav className="act-nav" aria-label="三幕导航">
        <a href="#act-1" className="act-nav-link">
          <span className="act-nav-num">一</span>
          <span>{isSimple ? '填生日' : '生命初始化'}</span>
        </a>
        <a href="#act-2" className="act-nav-link">
          <span className="act-nav-num">二</span>
          <span>{isSimple ? '我是谁' : '生命之火'}</span>
        </a>
        <a href="#act-3" className="act-nav-link">
          <span className="act-nav-num">三</span>
          <span>
            {isSimple ? (transitMode === 'birth_year' ? '出生首年' : '今年关键期') : '时空流转'}
          </span>
        </a>
      </nav>

      {/* Pro Mode Only: Reading Guide Bar (Removed in Simple Mode per A.1) */}
      {!isSimple && (
        <div className="reading-guide-bar" aria-label="阅读层次说明">
          <span className="reading-guide-item">
            <span className="source-tag-pill source-tag-physical">[物理观测]</span>
            <span>现代天文星历与历法实测</span>
          </span>
          <span className="reading-guide-item">
            <span className="source-tag-pill source-tag-symbolic">[符号隐喻]</span>
            <span>东西方传统时空文化刻度</span>
          </span>
          <span className="reading-guide-item">
            <span className="source-tag-pill source-tag-action">[行动参考]</span>
            <span>理性自我觉察与具体节奏建议</span>
          </span>
        </div>
      )}

      {/* ACT 1: 填生日 / 生命初始化 */}
      <section id="act-1" className="cosmos-act" aria-labelledby="act-1-title">
        {!isSimple && (
          <div className="act-header">
            <div className="act-title-group">
              <span className="act-index">一</span>
              <h2 id="act-1-title" className="act-title">
                生命初始化
              </h2>
              <p className="act-desc">输入出生时刻与城市，在 3D 太阳系日心全景中重现属于你的宇宙起点</p>
            </div>
          </div>
        )}
        {isSimple && (
          <h2 id="act-1-title" className="sr-only">
            一 填生日
          </h2>
        )}

        <div className="act-stack">
          <BirthInputForm
            value={birthInput}
            activePresetId={activePresetId}
            layer1={activeBundle?.snapshot.layer1 ?? null}
            errorMessage={computation.error}
            onApply={handleApplyInput}
            onExplicitGenerate={handleExplicitGenerate}
            generatedSummary={generatedSummary}
            savedProfiles={savedProfiles}
            activeSavedProfileId={activeSavedProfileId}
            onSelectSavedProfile={handleSelectSavedProfile}
            onSaveCurrentProfile={handleSaveCurrentProfile}
            onDeleteSavedProfile={handleDeleteSavedProfile}
            viewMode={viewMode}
          />

          {isShowingStaleBundle && (
            <div className="obs-notice obs-notice-amber stale-chart-banner" role="status">
              <span className="pill-tag pill-amber">上次成功生成</span>
              <span>
                上方新输入时刻校验未通过，下方当前保留「上次成功生成」的旧结果（{staleBundleStamp}），修正参数后将自动重算。
              </span>
            </div>
          )}

          {/* Pro Mode keeps full 3D Observatory Stage right under Act 1; Simple Mode moves Light 3D Easter Egg below Act 3 */}
          {!isSimple && activeBundle && (
            <SolarSystem3DStage
              snapshot={activeBundle.snapshot}
              generationNonce={generationNonce}
              viewMode="pro"
              proMemory={proSolarMemory}
              onProMemoryChange={setProSolarMemory}
            />
          )}
        </div>
      </section>

      {/* ACT 2: 我是谁 & 我的核心特点 / 生命之火 */}
      {activeBundle && (
        <section id="act-2" ref={act2Ref} className="cosmos-act" aria-labelledby="act-2-title">
          <div className="act-header">
            <div className="act-title-group">
              <span className="act-index">二</span>
              <h2 id="act-2-title" className="act-title">
                {isSimple ? '我是谁' : '生命之火'}
              </h2>
              {!isSimple && (
                <p className="act-desc">
                  当刻太阳系星阵 × 五行八卦四维极光流形 — 无论舒展或锋芒，每一团生命之火皆为唯一
                </p>
              )}
            </div>
          </div>

          <LifeFireSection
            snapshot={activeBundle.snapshot}
            lifeFire={activeBundle.lifeFireV3}
            natalProfile={activeBundle.natalProfileV4}
            currentFieldPercentages={activeBundle.currentFieldPercentages}
            referenceUtcIso={activeBundle.referenceUtcIso}
            onOpenPoster={() => setPosterOpen(true)}
            viewMode={viewMode}
          />
        </section>
      )}

      {/* ACT 3: 一生波段全景 + 未来一年重点看哪几天 / 时空流转 */}
      {activeBundle && (() => {
        const lifelong = activeBundle.lifelongCurveV52;
        const activeLifelongNode =
          focusedCalendarYear !== null
            ? lifelong.nodes.find((n) => n.calendarYear === focusedCalendarYear) ??
              lifelong.nodes[lifelong.defaultFocusAgeIndex]
            : lifelong.nodes[lifelong.defaultFocusAgeIndex];
        const lifelongReconciliation = activeLifelongNode
          ? reconcileMacroYearWithMicroWindows(activeLifelongNode, activeBundle.rhythmV3.windows)
          : null;
        return (
          <section id="act-3" className="cosmos-act" aria-labelledby="act-3-title">
            <div className="act-header">
              <div className="act-title-group">
                <span className="act-index">三</span>
                <h2 id="act-3-title" className="act-title">
                  {isSimple
                    ? focusedCalendarYear !== null
                      ? `${focusedCalendarYear}年关键期`
                      : transitMode === 'birth_year'
                        ? '出生首年关键期'
                        : '今年关键期'
                    : '时空流转'}
                </h2>
                {!isSimple && (
                  <p className="act-desc">
                    0–85 岁一生波段宏观大势 × 全年关键共振窗口 · 八字十神 × 紫微斗数 × 玄空飞星 × 星盘落宫 × 易学八卦全维合参
                  </p>
                )}
              </div>
            </div>

            <LifelongCurvePanel
              curve={lifelong}
              focusedCalendarYear={focusedCalendarYear}
              reconciliation={lifelongReconciliation}
              viewMode={viewMode}
              onSelectYear={(year) => setFocusedCalendarYear(year)}
              onResetToToday={handleResetFocusedYear}
            />

            <RhythmTimelineSection
              snapshot={activeBundle.snapshot}
              rhythm={activeBundle.rhythmV3}
              referenceUtcIso={activeBundle.referenceUtcIso}
              transitMode={activeBundle.transitMode}
              focusedCalendarYear={focusedCalendarYear}
              focusedAge={
                focusedCalendarYear !== null ? (activeLifelongNode?.age ?? null) : null
              }
              onClearFocusedYear={handleResetFocusedYear}
              onChangeReferenceDate={(iso) => {
                setFocusedCalendarYear(null);
                setReferenceUtcIso(iso);
              }}
              onChangeTransitMode={(mode) => {
                setFocusedCalendarYear(null);
                setTransitMode(mode);
              }}
              viewMode={viewMode}
            />
          </section>
        );
      })()}

      {/* Simple Mode: Light 3D Solar System Visual Easter Egg Below Screen 3 */}
      {isSimple && activeBundle && (
        <div className="cosmos-act simple-easter-act">
          <SolarSystem3DStage
            snapshot={activeBundle.snapshot}
            generationNonce={generationNonce}
            viewMode="simple"
          />
        </div>
      )}

      {/* Pro Mode Only: Compact Collapsed Appendix (Cross-Cultural Footnotes) */}
      {!isSimple && culturalFootnotes.length > 0 && (
        <section className="appendix-footnotes-wrap" aria-label="跨文化历法科普注脚">
          <button
            type="button"
            className="details-drawer-toggle"
            aria-expanded={showFootnotes}
            onClick={() => setShowFootnotes((v) => !v)}
          >
            {showFootnotes
              ? '▾ 收起深度参考：跨文化历法科普注脚'
              : `▸ 深度参考：跨文化历法科普注脚（${culturalFootnotes.length} 篇）`}
          </button>

          {showFootnotes && (
            <div className="footnotes-drawer-grid">
              {culturalFootnotes.map((fn) => (
                <article key={fn.key} className="footnote-drawer-card">
                  <div className="footnote-drawer-head">
                    <strong>{fn.title}</strong>
                    <span className={getSourceTagClass(fn.tag)}>{fn.tag}</span>
                  </div>
                  <p>{fn.explanation}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Prominent Bottom Dual-Mode Switch Card */}
      <section className="cosmos-mode-banner-wrap" aria-label="界面阅读模式切换">
        <div className={`cosmos-mode-banner ${isSimple ? 'is-simple' : 'is-pro'}`}>
          <div className="cosmos-mode-banner-copy">
            <strong>
              {isSimple
                ? '🔬 想看更硬核的天文星历与五脉原盘？'
                : '✦ 想回到 30 秒一眼看懂的清爽白话版？'}
            </strong>
            <p>
              {isSimple
                ? '一键切换到专业模式，查看 3D 太阳系演进滑块、真太阳时校准、八字/紫微/星盘/飞星原盘与十年大运。'
                : '切回极简版，聚焦「我是谁、核心天赋、今年重点几天」三屏高信噪比解读与分享海报。'}
            </p>
          </div>
          <button
            type="button"
            className="obs-btn cosmos-mode-banner-btn"
            onClick={() => handleToggleViewMode(isSimple ? 'pro' : 'simple')}
          >
            {isSimple ? '🔬 切换到专业模式' : '✦ 切回极简版'}
          </button>
        </div>
      </section>

      <footer className="cosmos-footer">
        <div className="cosmos-footer-trust-card">
          <div className="cosmos-footer-trust-rows">
            <div className="cosmos-trust-item">
              <span className="cosmos-trust-badge">纯本地离线计算</span>
              <span>你的生辰与城市档案仅存于当前设备浏览器本地，绝不上传至任何服务器。</span>
            </div>
            <div className="cosmos-trust-item">
              <span className="cosmos-trust-badge">添加到主屏幕</span>
              <span>手机浏览器点「分享 → 添加到主屏幕」或「添加到桌面」，即可全屏免地址栏使用。</span>
            </div>
          </div>
          {activeBundle && (
            <div className="cosmos-footer-share-actions">
              <button
                type="button"
                className="cosmos-share-btn cosmos-poster-btn"
                onClick={() => setPosterOpen(true)}
              >
                ✦ 生成 9:16 专属分享海报
              </button>
              <button
                type="button"
                className={`cosmos-share-btn ${shareCopyStatus === 'copied' ? 'is-copied' : ''}`}
                onClick={handleCopyShareSummary}
              >
                {shareCopyStatus === 'copied'
                  ? '✓ 已复制，可粘贴发微信 / 小红书'
                  : '复制纯文本摘要'}
              </button>
            </div>
          )}
        </div>
        <span>
          {isSimple
            ? '乾坤星穹 · 观测天象、关照内心，一切选择始终归于你自己的理性与行动（不提供宿命论断、医疗或投资建议）。'
            : '乾坤星穹 · 观测天象、对照历法、关照内心，一切选择始终归于你自己的理性与行动。'}
        </span>
        {!isSimple && <span>物理观测与文化隐喻严格分层 · 不提供宿命论断、医疗或投资建议</span>}
      </footer>

      {activeBundle && (
        <SharePosterModal
          open={posterOpen}
          bundle={activeBundle}
          onClose={() => setPosterOpen(false)}
        />
      )}
    </div>
  );
};
