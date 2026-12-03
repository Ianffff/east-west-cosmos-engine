import React, { useMemo, useState } from 'react';
import type { BirthInput } from '../types/cosmos.schema';
import { BirthInputForm } from './components/BirthInputForm/BirthInputForm';
import { CosmosCompass } from './components/Compass/CosmosCompass';
import { CosmologyPanel } from './components/CosmologyPanel/CosmologyPanel';
import { ResonanceRadarSection } from './components/ResonanceRadar/ResonanceRadarSection';
import { DualTrackTimeline } from './components/Timeline/DualTrackTimeline';
import {
  BIRTH_PRESETS,
  computeCosmosClientBundle,
  type CosmosClientBundle,
  type TransitWindowMode,
} from './ui/cosmosClient';

const DEFAULT_PRESET = BIRTH_PRESETS[0]!;

export const App: React.FC = () => {
  const [birthInput, setBirthInput] = useState<BirthInput>(DEFAULT_PRESET.input);
  const [activePresetId, setActivePresetId] = useState<string | null>(DEFAULT_PRESET.id);
  const [referenceUtcIso, setReferenceUtcIso] = useState<string>(() => new Date().toISOString());
  const [transitMode, setTransitMode] = useState<TransitWindowMode>('reference_year');
  const [lastValidBundle, setLastValidBundle] = useState<CosmosClientBundle | null>(null);

  const computation = useMemo<{ bundle: CosmosClientBundle | null; error: string | null }>(() => {
    try {
      const bundle = computeCosmosClientBundle(birthInput, {
        referenceUtcIso,
        transitMode,
      });
      return { bundle, error: null };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : '时空坐标计算失败，请检查输入日期、夏令时跳时或经纬度范围。';
      return { bundle: null, error: message };
    }
  }, [birthInput, referenceUtcIso, transitMode]);

  const activeBundle = computation.bundle ?? lastValidBundle;

  const handleApplyInput = (nextInput: BirthInput, presetId: string | null) => {
    if (computation.bundle) {
      setLastValidBundle(computation.bundle);
    }
    setBirthInput(nextInput);
    setActivePresetId(presetId);
  };

  return (
    <div className="cosmos-app">
      {/* Calm Observatory Header — Zero ALL-CAPS Kicker or Engineering Banners */}
      <header className="cosmos-header">
        <div className="cosmos-brand">
          <h1 className="cosmos-title">乾坤星穹</h1>
          <p className="cosmos-subtitle">
            以精密天文观测为尺，映照东西方时空节律，在变化中看见自己的步伐
          </p>
        </div>

        <nav className="act-nav" aria-label="探索导航">
          <a href="#act-1" className="act-nav-link">
            <span className="act-nav-num">一</span>
            <span>回到出生现场</span>
          </a>
          <a href="#act-2" className="act-nav-link">
            <span className="act-nav-num">二</span>
            <span>本命共振场</span>
          </a>
          <a href="#act-3" className="act-nav-link">
            <span className="act-nav-num">三</span>
            <span>时空推演与宇宙观</span>
          </a>
        </nav>
      </header>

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
          <span>理性自我觉察与节奏建议（非宿命预言）</span>
        </span>
      </div>

      {/* ACT 1: Birth Input + 2D/3D Armillary & Heliocentric Orrery */}
      <section id="act-1" className="cosmos-act" aria-labelledby="act-1-title">
        <div className="act-header">
          <div className="act-title-group">
            <span className="act-index">一</span>
            <h2 id="act-1-title" className="act-title">
              回到出生现场
            </h2>
            <p className="act-desc">输入出生时刻与城市，在 2D 精密浑天盘与 3D 立体浑天仪间自由观测</p>
          </div>
        </div>

        <div className="act-stack">
          <BirthInputForm
            value={birthInput}
            activePresetId={activePresetId}
            layer1={activeBundle?.snapshot.layer1 ?? null}
            errorMessage={computation.error}
            onApply={handleApplyInput}
          />

          {activeBundle && <CosmosCompass snapshot={activeBundle.snapshot} />}
        </div>
      </section>

      {/* ACT 2: Natal Resonance Field */}
      {activeBundle && (
        <section id="act-2" className="cosmos-act" aria-labelledby="act-2-title">
          <div className="act-header">
            <div className="act-title-group">
              <span className="act-index">二</span>
              <h2 id="act-2-title" className="act-title">
                本命星体共振场
              </h2>
              <p className="act-desc">四柱节气基底 · 五行相生相克雷达 · 星体敏感度与调候平衡严格拆离</p>
            </div>
          </div>

          <ResonanceRadarSection
            snapshot={activeBundle.snapshot}
            currentFieldPercentages={activeBundle.currentFieldPercentages}
          />
        </section>
      )}

      {/* ACT 3: Single-Axis Timeline Probe, Historical Comparison & Closing Cosmology */}
      {activeBundle && (
        <section id="act-3" className="cosmos-act" aria-labelledby="act-3-title">
          <div className="act-header">
            <div className="act-title-group">
              <span className="act-index">三</span>
              <h2 id="act-3-title" className="act-title">
                时空流转与个人宇宙观
              </h2>
              <p className="act-desc">单轴拖动探测任意一日中西交汇 · 三文明历史对照 · 个人宇宙观压轴收束</p>
            </div>
          </div>

          <div className="act-stack">
            <DualTrackTimeline
              snapshot={activeBundle.snapshot}
              referenceUtcIso={activeBundle.referenceUtcIso}
              transitMode={transitMode}
              onChangeReferenceDate={(iso) => setReferenceUtcIso(iso)}
              onChangeTransitMode={(mode) => setTransitMode(mode)}
            />

            <CosmologyPanel
              layer3={activeBundle.snapshot.layer3}
              transitMode={transitMode}
            />
          </div>
        </section>
      )}

      <footer className="cosmos-footer">
        <span>乾坤星穹 · 观测天象、对照历法、关照内心，一切选择始终归于你自己的理性与行动。</span>
        <span>物理观测与文化隐喻严格分层 · 不提供宿命论断、医疗或投资建议</span>
      </footer>
    </div>
  );
};
