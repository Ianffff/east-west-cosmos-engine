import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { BirthInput, SourceTag } from '../types/cosmos.schema';
import { BirthInputForm } from './components/BirthInputForm/BirthInputForm';
import { SolarSystem3DStage } from './components/Compass/SolarSystem3DStage';
import { LifeFireSection } from './components/LifeFire/LifeFireSection';
import { SharePosterModal } from './components/Share/SharePosterModal';
import { RhythmTimelineSection } from './components/Timeline/RhythmTimelineSection';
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
import { buildShareableCosmosSummary, copyTextToClipboard } from './ui/shareSummary';

const DEFAULT_PRESET = BIRTH_PRESETS[0]!;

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

export const App: React.FC = () => {
  const [birthInput, setBirthInput] = useState<BirthInput>(DEFAULT_PRESET.input);
  const [activePresetId, setActivePresetId] = useState<string | null>(DEFAULT_PRESET.id);
  const [referenceUtcIso, setReferenceUtcIso] = useState<string>(() => new Date().toISOString());
  const [transitMode, setTransitMode] = useState<TransitWindowMode>('reference_year');
  const lastValidBundleRef = useRef<CosmosClientBundle | null>(null);
  const [showFootnotes, setShowFootnotes] = useState<boolean>(false);
  const [generationNonce, setGenerationNonce] = useState<number>(0);
  const [pendingGenerateCount, setPendingGenerateCount] = useState<number>(0);
  const [savedProfiles, setSavedProfiles] = useState<SavedBirthProfile[]>([]);
  const [activeSavedProfileId, setActiveSavedProfileId] = useState<string | null>(null);
  const [shareCopyStatus, setShareCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [posterOpen, setPosterOpen] = useState<boolean>(false);
  const shareTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setSavedProfiles(loadSavedProfiles(getBrowserLocalStorage()));
    return () => {
      if (shareTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(shareTimerRef.current);
      }
    };
  }, []);

  const computation = useMemo<{ bundle: CosmosClientBundle | null; error: string | null }>(() => {
    try {
      const bundle = computeCosmosClientBundle(birthInput, {
        referenceUtcIso,
        transitMode,
      });
      return { bundle, error: null };
    } catch (err) {
      const message = formatCosmosErrorMessageCn(err, birthInput);
      return { bundle: null, error: message };
    }
  }, [birthInput, referenceUtcIso, transitMode]);

  if (computation.bundle) {
    lastValidBundleRef.current = computation.bundle;
  }

  const isShowingStaleBundle = Boolean(computation.error && !computation.bundle && lastValidBundleRef.current);

  // Only pulse & scroll the 3D stage when an explicit submit succeeds with zero errors (fixes C3)
  useEffect(() => {
    if (pendingGenerateCount <= 0) return;
    if (!computation.error && computation.bundle) {
      setGenerationNonce((n) => n + 1);
    }
    setPendingGenerateCount(0);
  }, [pendingGenerateCount, computation.bundle, computation.error]);

  const activeBundle = computation.bundle ?? lastValidBundleRef.current;
  const culturalFootnotes = activeBundle?.snapshot.layer3?.culturalFootnotes ?? [];
  const generatedSummary = activeBundle
    ? `八字 ${activeBundle.lifeFireV3.baziPillarsLabel}`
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
  };

  const handleSelectSavedProfile = (profile: SavedBirthProfile) => {
    setBirthInput({ ...profile.input });
    setActivePresetId(null);
    setActiveSavedProfileId(profile.id);
    setPendingGenerateCount((c) => c + 1);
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
    <div className="cosmos-app">
      {/* Calm Mobile-First Observatory Header */}
      <header className="cosmos-header">
        <div className="cosmos-brand">
          <h1 className="cosmos-title">乾坤星穹</h1>
          <p className="cosmos-subtitle">
            以真实天象为尺，映照独一无二的生命之火与年度关键节律
          </p>
        </div>
        {activeBundle && (
          <div className="cosmos-header-actions">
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

      {/* Sticky 3-Act Navigation Bar (Direct child of .cosmos-app so sticky works smoothly on mobile) */}
      <nav className="act-nav" aria-label="三幕导航">
        <a href="#act-1" className="act-nav-link">
          <span className="act-nav-num">一</span>
          <span>生命初始化</span>
        </a>
        <a href="#act-2" className="act-nav-link">
          <span className="act-nav-num">二</span>
          <span>生命之火</span>
        </a>
        <a href="#act-3" className="act-nav-link">
          <span className="act-nav-num">三</span>
          <span>时空流转</span>
        </a>
      </nav>

      {/* Lightweight Single-Line Reading Guide (Strict 3-Layer Visual Separation) */}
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

      {/* ACT 1: 生命初始化 (Birth Input + 3D Heliocentric Solar System / 3D Earth Sky Toggle) */}
      <section id="act-1" className="cosmos-act" aria-labelledby="act-1-title">
        <div className="act-header">
          <div className="act-title-group">
            <span className="act-index">一</span>
            <h2 id="act-1-title" className="act-title">
              生命初始化
            </h2>
            <p className="act-desc">输入出生时刻与城市，在 3D 太阳系日心全景中重现属于你的宇宙起点</p>
          </div>
        </div>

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
          />

          {isShowingStaleBundle && (
            <div className="obs-notice obs-notice-amber stale-chart-banner" role="status">
              <span className="pill-tag pill-amber">上次成功生成</span>
              <span>
                上方新输入时刻校验未通过，下方当前保留「上次成功生成」的旧图谱（{staleBundleStamp}），修正参数后将自动重算。
              </span>
            </div>
          )}

          {activeBundle && (
            <SolarSystem3DStage
              snapshot={activeBundle.snapshot}
              generationNonce={generationNonce}
            />
          )}
        </div>
      </section>

      {/* ACT 2: 生命之火 (Pure 4D Fine Aurora Silk Energy Field — Unique Per Person) */}
      {activeBundle && (
        <section id="act-2" className="cosmos-act" aria-labelledby="act-2-title">
          <div className="act-header">
            <div className="act-title-group">
              <span className="act-index">二</span>
              <h2 id="act-2-title" className="act-title">
                生命之火
              </h2>
              <p className="act-desc">
                当刻太阳系星阵 × 五行八卦四维极光流形 — 无论舒展或锋芒，每一团生命之火皆为唯一
              </p>
            </div>
          </div>

          <LifeFireSection
            snapshot={activeBundle.snapshot}
            lifeFire={activeBundle.lifeFireV3}
            natalProfile={activeBundle.natalProfileV4}
            currentFieldPercentages={activeBundle.currentFieldPercentages}
            onOpenPoster={() => setPosterOpen(true)}
          />
        </section>
      )}

      {/* ACT 3: 时空流转 (Annual Highlight Waveform + Result-First Style A Action Card) */}
      {activeBundle && (
        <section id="act-3" className="cosmos-act" aria-labelledby="act-3-title">
          <div className="act-header">
            <div className="act-title-group">
              <span className="act-index">三</span>
              <h2 id="act-3-title" className="act-title">
                时空流转
              </h2>
              <p className="act-desc">
                一眼看懂全年关键共振窗口 · 八字十神 × 紫微斗数 × 玄空飞星 × 星盘落宫 × 易学八卦全维合参 · 多脉同频重点关注
              </p>
            </div>
          </div>

          <RhythmTimelineSection
            snapshot={activeBundle.snapshot}
            rhythm={activeBundle.rhythmV3}
            referenceUtcIso={activeBundle.referenceUtcIso}
            transitMode={transitMode}
            onChangeReferenceDate={(iso) => setReferenceUtcIso(iso)}
            onChangeTransitMode={(mode) => setTransitMode(mode)}
          />
        </section>
      )}

      {/* Compact Collapsed Appendix: Cross-Cultural Footnotes Only */}
      {culturalFootnotes.length > 0 && (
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
        <span>乾坤星穹 · 观测天象、对照历法、关照内心，一切选择始终归于你自己的理性与行动。</span>
        <span>物理观测与文化隐喻严格分层 · 不提供宿命论断、医疗或投资建议</span>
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
