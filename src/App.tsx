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
      {/* Top Observatory Instrument Header */}
      <header className="cosmos-header">
        <div className="cosmos-brand">
          <span className="cosmos-kicker">EAST-WEST COSMOS ENGINE · SSOT v1.0.2 · SCHEMA v1.0.0</span>
          <h1 className="cosmos-title">乾坤星穹 · 个人宇宙全息时空引擎</h1>
          <p className="cosmos-subtitle">
            现代天文馆精密实证仪器 × 东方浑天八卦青铜刻度 · 严格三层隔离 · 零宿命论
          </p>
        </div>

        <nav className="act-nav" aria-label="三幕剧体验导航">
          <a href="#act-1" className="act-nav-link">
            <span className="act-nav-num">ACT 01</span>
            <span>回到出生现场</span>
          </a>
          <a href="#act-2" className="act-nav-link">
            <span className="act-nav-num">ACT 02</span>
            <span>本命星体共振场</span>
          </a>
          <a href="#act-3" className="act-nav-link">
            <span className="act-nav-num">ACT 03</span>
            <span>动态双轨与个人宇宙观</span>
          </a>
        </nav>
      </header>

      {/* Strict 3-Layer Visual Isolation Legend */}
      <section className="layer-legend-strip" aria-label="三层严格视觉隔离说明">
        <div className="layer-legend-card l1">
          <span className="layer-badge layer-badge-1">Layer 1</span>
          <div className="layer-legend-text">
            <strong>物理实证层 · PhysicalAstroPayload</strong>
            100% 现代天文与历法实测（VSOP87、UTC、历史 DST、真太阳时仅隔离用于八字、地平角与亚分钟行运求根）。
          </div>
        </div>
        <div className="layer-legend-card l2">
          <span className="layer-badge layer-badge-2">Layer 2</span>
          <div className="layer-legend-text">
            <strong>双语符号层 · MetaphysicsFusionPayload</strong>
            东西方同源刻度与维度互补（四柱八字、四层五行量化、共振与调候拆离、整宫制、七政四余、三王星归时代层）。
          </div>
        </div>
        <div className="layer-legend-card l3">
          <span className="layer-badge layer-badge-3">Layer 3</span>
          <div className="layer-legend-text">
            <strong>个人宇宙观层 · PersonalCosmologyPayload</strong>
            克制温和的启发式节奏提示，强制渲染 <code className="mono">[物理观测]</code> /{' '}
            <code className="mono">[符号隐喻]</code> / <code className="mono">[行动参考]</code> 独立来源标签。
          </div>
        </div>
      </section>

      {/* ===================================================================
          ACT 1: Return to the Birth Moment (Input Form + 5-Layer Armillary & Orrery)
         =================================================================== */}
      <section id="act-1" className="cosmos-act" aria-labelledby="act-1-title">
        <div className="act-header">
          <div className="act-title-group">
            <span className="act-index">第一幕 · ACT I</span>
            <h2 id="act-1-title" className="act-title">
              回到出生现场
            </h2>
            <p className="act-desc">历史时区与真太阳时实证 · 太阳系上帝视角 × 五层同心浑天八卦罗盘</p>
          </div>
          <div className="act-badges">
            <span className="layer-badge layer-badge-1">Layer 1 · 物理实证</span>
            <span className="layer-badge layer-badge-2">Layer 2 · 同心刻度</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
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

      {/* ===================================================================
          ACT 2: Decode Natal Planetary Resonance Field
         =================================================================== */}
      {activeBundle && (
        <section id="act-2" className="cosmos-act" aria-labelledby="act-2-title">
          <div className="act-header">
            <div className="act-title-group">
              <span className="act-index">第二幕 · ACT II</span>
              <h2 id="act-2-title" className="act-title">
                解码本命星体共振场
              </h2>
              <p className="act-desc">四柱藏干 · 五芒星相生相克双层雷达 · 五星共振倍率与调候喜忌严格拆离</p>
            </div>
            <div className="act-badges">
              <span className="layer-badge layer-badge-2">Layer 2 · 双语符号层</span>
            </div>
          </div>

          <ResonanceRadarSection
            snapshot={activeBundle.snapshot}
            currentFieldPercentages={activeBundle.currentFieldPercentages}
          />
        </section>
      )}

      {/* ===================================================================
          ACT 3: Dynamic Dual-Track Timeline & Personal Cosmology Advice
         =================================================================== */}
      {activeBundle && (
        <section id="act-3" className="cosmos-act" aria-labelledby="act-3-title">
          <div className="act-header">
            <div className="act-title-group">
              <span className="act-index">第三幕 · ACT III</span>
              <h2 id="act-3-title" className="act-title">
                动态时空双轨推演与个人宇宙观
              </h2>
              <p className="act-desc">东方大运流年流月 × 西方换座、逆行 ±3 天停滞带与本命触发相位 · 个人宇宙观节奏建议</p>
            </div>
            <div className="act-badges">
              <span className="layer-badge layer-badge-1">Layer 1 · 行运求根</span>
              <span className="layer-badge layer-badge-2">Layer 2 · 大运时代</span>
              <span className="layer-badge layer-badge-3">Layer 3 · 宇宙观建议</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <DualTrackTimeline
              snapshot={activeBundle.snapshot}
              referenceUtcIso={activeBundle.referenceUtcIso}
              transitMode={transitMode}
              onChangeReferenceDate={(iso) => setReferenceUtcIso(iso)}
              onChangeTransitMode={(mode) => setTransitMode(mode)}
            />

            <CosmologyPanel layer3={activeBundle.snapshot.layer3} />
          </div>
        </section>
      )}

      <footer className="cosmos-footer">
        <span>
          乾坤星穹 · East-West Cosmos Engine — 前端零自编天文与干支公式，100% 消费 Gate 1 认证双核引擎与 SSOT v1.0.0 Schema
        </span>
        <span className="mono">
          {activeBundle
            ? `Snapshot v${activeBundle.snapshot.schemaVersion} · Generated ${activeBundle.snapshot.generatedAtUtc}`
            : 'Standby'}
        </span>
      </footer>
    </div>
  );
};
