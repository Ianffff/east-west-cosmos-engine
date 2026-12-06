<h1 align="center">East-West Cosmos Engine · 乾坤星穹</h1>

<p align="center">
  <a href="./README.md">简体中文</a> · <strong>English</strong>
</p>

<p align="center">
  <a href="https://qkxq.famli.cn/"><strong>Live Demo: https://qkxq.famli.cn/</strong></a> · 100% Client-Side Offline Engine · Mobile PWA Ready
</p>

> **One-Line Summary**: A **100% client-side, offline-capable** spatiotemporal self-reflection and rhythm engine built on high-precision modern astronomical ephemerides, cross-referencing classical Eastern calendar traditions with Western Hellenistic astrology. All calculations and saved birth profiles stay strictly on the user's device and are **never uploaded to any server**.

---

## 1. What Is This Project For? (Core Purpose & Use Cases)

Most consumer astrology or fortune-telling apps blur distinct traditions together (such as falsely equating Western four elements with Eastern Five Phases / WuXing, or blindly prescribing "missing elements"), rely on fatalistic fear-mongering, and collect sensitive birth data in the cloud. **East-West Cosmos Engine** takes an engineering-first, culturally faithful approach to build a calm, rational tool for personal rhythm and self-awareness:

1. **8-Dimension Personal Natal Portrait (Self-Awareness)**: Enter a birth date, time, and city to generate a unique 4D "Life Fire" visual signature alongside an **8-dimension personal energy profile** (Wealth, Vitality, Emotion, Logic, Core Talent, Career, Social & Allies, Resilience), highlighting natural strengths, leverage strategies, and practical blindspots.
2. **Annual High-Resonance Window Planning (Time Rhythm)**: Scans 365 days of real planetary transits (next 12 months or birth year) and cross-validates five independent symbolic traditions—**BaZi Ten Gods, Zi Wei Dou Shu Four Transformations, Western Whole-Sign Transits, Dynamic Sanyuan XuanKong Flying Stars, and I Ching Bagua / 12 Sovereign Hexagrams**—to surface genuine multi-discipline highlight windows with clear **Do / Watch / Summary** guidance.
3. **Cross-Cultural Astronomy & Calendar Visualization (Literacy & Verification)**: Includes an interactive 3D Heliocentric Solar System stage, historical Daylight Saving Time & True Solar Time telemetry, an interactive 3×3 LuoShu Nine-Palace Flying Star map, and collapsible classical proof panels so curious users can inspect the physical and textual basis behind every conclusion.
4. **Local Multi-Profile Management & Easy Sharing**: Saves up to 20 profiles (self, partner, family, friends) locally in browser `localStorage` for 1-tap switching, and copies clean, share-ready text summaries for WeChat and social posts.

---

## 2. Three-Act Product Experience

### Act 1 · Life Initialization (Spacetime Calibration × 3D Solar System)
- **432 Offline Cities Worldwide**: Covers all 34 Chinese provincial-level divisions and **333+ prefecture-level cities, autonomous prefectures, leagues, and regions** (366 Chinese cities) plus 66 global hubs, with cascading Region → City pickers, colloquial search aliases, and automatic same-name city disambiguation.
- **Physical Time Calibration**: Automatically detects and reverses historical Daylight Saving Time (including China's 1986–1991 DST rules), computes True Solar Time strictly isolated for BaZi hour/day pillars, supports early/late Zi-hour sects, and uses Whole-Sign houses for full mathematical stability in the Southern Hemisphere and Polar Circles.
- **3D Heliocentric Solar System**: Lazy-loaded Three.js stage rendering exact planetary heliocentric positions at birth inside a celestial bronze armillary frame.
- **Local Saved Profiles**: 1-tap switching across locally saved profiles with quick tags and custom nicknames.

### Act 2 · Life Fire (4D Aurora Field × 8-Dimension Natal Profile)
- **Unique 4D Aurora Fingerprint**: Real-time procedural energy field shaped by birth planetary geometry and 4-layer WuXing quantification.
- **8-Dimension Personal Energy Grid**: Synthesizes the 10 Day Masters, BaZi structural patterns, 14 Zi Wei Major Stars by palace, Western Sun/Moon/Ascendant, and Lichun-authoritative Personal Kua across **Wealth, Vitality, Emotion, Logic, Core Talent, Career, Social & Allies, and Resilience** with collapsible leverage and blindspot advice.

### Act 3 · Spacetime Rhythm (Annual Windows × 5-Discipline Convergence × LuoShu Grid)
- **Result-First Unified Fortune Card**: Consolidates the 5-discipline core overlap ("Shared Core Conclusion") and a 1-line XuanKong directional glance directly above `✓ Do` / `⚠ Watch` / `✦ Summary`, paired with a sticky mobile window switcher and bottom Previous/Next window pager.
- **Anti-Collinearity Convergence Arbitration**: Prevents shared public-calendar double-counting by requiring at least 2 personalized natal channels and ≥ 3 independent channels before triggering core consensus; distinguishes **Catalytic Flow**, **Tension Calibration**, and **Dialectic Turning**, capped strictly at **99/100** to preserve human agency.
- **Collapsed-by-Default Original Charts & 3×3 LuoShu Grid**: Five discipline proof capsules (`BaZi` · `Zi Wei` · `Astrology` · `XuanKong` · `Bagua`) stay neatly collapsed by default so everyday reading remains calm and concise, while expanding on demand to reveal raw charts and the interactive 3×3 LuoShu Nine-Palace grid.

---

## 3. Architecture Principles & Tech Stack

- **Strict 3-Layer Isolation**:
  - `[物理观测]` (**Physical Observation**) — Pure modern astronomy and time physics (`astronomy-engine` + historical IANA timezones + True Solar Time), zero symbolic mixing.
  - `[符号隐喻]` (**Symbolic Metaphor**) — Culturally distinct Eastern & Western frameworks (4-layer BaZi quantification with seasonal climate balance, Sanhe Zi Wei star placement, Whole-Sign 12 houses, dynamic Sanyuan XuanKong Flying Stars, 12 Sovereign Hexagrams); strictly prohibits equating Western elements with WuXing or naive "low % = supplement" logic.
  - `[行动参考]` (**Action Reference**) — Calm, practical, non-fatalistic rhythm reflections with zero medical or financial investment claims.
- **Tech Stack**: React 18 · TypeScript · Vite 7 · Three.js (lazy-split chunk) · `astronomy-engine` · `lunar-javascript` · Luxon · Vitest
- **Canonical Engineering Docs**:
  - [PROJECT_SPEC.md](./PROJECT_SPEC.md) — Global 3-layer architecture and frozen module contracts
  - [CONSTRAINTS.md](./CONSTRAINTS.md) — Quality bar, redlines, and diff-scoped floor guard
  - [types/cosmos.schema.ts](./types/cosmos.schema.ts) — Unified TypeScript schema
  - [docs/DEPLOY_TENCENT_CLOUD.md](./docs/DEPLOY_TENCENT_CLOUD.md) — Static deployment guide (Tencent Cloud EdgeOne Pages / COS + CDN)

---

## 4. Local Development & Verification

Requires Node.js 18+:

```bash
# Install dependencies
npm ci

# Start local dev server (default http://127.0.0.1:5173)
npm run dev

# Run full verification gate (TypeScript + floor guard + 611 tests + production build)
npm run check:task
```

Production build output lands in `dist/` (including PWA icons, `manifest.webmanifest`, network-first `sw.js`, and content-hashed static chunks totaling ~584 KB gzipped), ready to deploy to any static host with zero backend infrastructure.

---

## 5. Privacy & Disclaimer

1. **Zero Data Upload**: This application runs 100% client-side with no backend server, database, or tracking account. Birth inputs and saved profiles remain exclusively in your browser's `localStorage`.
2. **Rational Boundaries**: Provided solely for cross-cultural astronomy/calendar exploration, self-reflection, and personal time-rhythm awareness. It does not offer fatalistic predictions, medical diagnosis, mental-health treatment, or financial/investment advice.
