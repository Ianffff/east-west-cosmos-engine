import React, { useEffect, useState } from 'react';
import type { CosmosClientBundle } from '../../ui/cosmosClient';
import {
  renderCosmosPosterToCanvas,
  sanitizePosterFilename,
  type SharePosterModel,
} from '../../ui/sharePoster';
import { buildShareableCosmosSummary, copyTextToClipboard } from '../../ui/shareSummary';
import './SharePosterModal.css';

interface SharePosterModalProps {
  open: boolean;
  bundle: CosmosClientBundle;
  onClose: () => void;
}

export const SharePosterModal: React.FC<SharePosterModalProps> = ({ open, bundle, onClose }) => {
  const [posterDataUrl, setPosterDataUrl] = useState<string | null>(null);
  const [posterModel, setPosterModel] = useState<SharePosterModel | null>(null);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [saveState, setSaveState] = useState<'idle' | 'saved'>('idle');

  useEffect(() => {
    if (!open || typeof document === 'undefined') return undefined;

    const currentUrl =
      typeof window !== 'undefined' && window.location?.origin
        ? `${window.location.origin}${window.location.pathname}`
        : undefined;
    const liveCanvas = document.querySelector<HTMLCanvasElement>('canvas[data-lifefire-canvas="true"]');

    const offscreen = document.createElement('canvas');
    const model = renderCosmosPosterToCanvas(offscreen, bundle, {
      shareUrl: currentUrl,
      liveLifeFireCanvas: liveCanvas,
    });
    setPosterModel(model);
    try {
      setPosterDataUrl(offscreen.toDataURL('image/png'));
    } catch {
      setPosterDataUrl(null);
    }
    setCopyState('idle');
    setSaveState('idle');

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, bundle, onClose]);

  if (!open) return null;

  const realCurrentYear =
    bundle.lifelongCurveV52?.currentAgeIndex !== null &&
    bundle.lifelongCurveV52?.currentAgeIndex !== undefined
      ? bundle.lifelongCurveV52.birthBaziYear + bundle.lifelongCurveV52.currentAgeIndex
      : new Date().getUTCFullYear();
  const birthYear = bundle.snapshot.layer1.input.year;
  const drilledNonBirthYear =
    bundle.focusedCalendarYear !== null &&
    bundle.focusedCalendarYear !== birthYear &&
    bundle.focusedCalendarYear !== realCurrentYear
      ? bundle.focusedCalendarYear
      : null;
  const modalPeriodLabel =
    bundle.rhythmV3.observationGuard?.lifeStage === 'pre_birth'
      ? '天象背景参考'
      : bundle.transitMode === 'birth_year'
        ? '出生首年关键期'
        : drilledNonBirthYear !== null
          ? `${drilledNonBirthYear}年关键期`
          : '今年关键期';

  const handleDownloadPoster = () => {
    if (!posterDataUrl || typeof document === 'undefined') return;
    const a = document.createElement('a');
    a.href = posterDataUrl;
    a.download = sanitizePosterFilename(posterModel?.fingerprintCode ?? 'share');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setSaveState('saved');
    window.setTimeout(() => setSaveState('idle'), 2600);
  };

  const handleCopyText = async () => {
    const currentUrl =
      typeof window !== 'undefined' && window.location?.origin
        ? `${window.location.origin}${window.location.pathname}`
        : undefined;
    const text = buildShareableCosmosSummary(bundle, { shareUrl: currentUrl });
    const ok = await copyTextToClipboard(text);
    setCopyState(ok ? 'copied' : 'failed');
    window.setTimeout(() => setCopyState('idle'), 2600);
  };

  return (
    <div
      className="poster-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-poster-modal-title"
      onClick={onClose}
    >
      <div className="poster-modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="poster-modal-head">
          <div>
            <h3 id="share-poster-modal-title" className="serif poster-modal-title">
              专属 9:16 星穹分享海报
            </h3>
            <p className="poster-modal-sub">
              已隐去具体出生日期与时刻 · 仅保留你的专属图腾、王牌天赋与{modalPeriodLabel}
            </p>
          </div>
          <button
            type="button"
            className="poster-modal-close"
            aria-label="关闭分享海报弹窗"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="poster-preview-stage">
          {posterDataUrl ? (
            <img
              src={posterDataUrl}
              alt={`乾坤星穹 9:16 专属分享海报：${posterModel?.title ?? ''}`}
              className="poster-preview-img"
            />
          ) : (
            <div className="poster-preview-loading">正在绘制 9:16 高清星穹海报…</div>
          )}
        </div>

        <p className="poster-mobile-tip">
          手机端可长按海报保存到相册，或点击下方按钮一键下载分享
        </p>

        <div className="poster-modal-actions">
          <button
            type="button"
            className="obs-btn poster-download-btn"
            disabled={!posterDataUrl}
            onClick={handleDownloadPoster}
          >
            {saveState === 'saved' ? '✓ 海报已保存 (PNG)' : '↓ 保存 9:16 专属海报 (PNG)'}
          </button>
          <button
            type="button"
            className="obs-btn obs-btn-ghost poster-copy-btn"
            onClick={handleCopyText}
          >
            {copyState === 'copied'
              ? '✓ 已复制纯文本摘要'
              : copyState === 'failed'
                ? '复制失败请重试'
                : '✦ 复制纯文本摘要'}
          </button>
        </div>
      </div>
    </div>
  );
};
