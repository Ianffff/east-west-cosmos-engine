<h1 align="center">East-West Cosmos Engine · 乾坤星穹</h1>

<p align="center">
  <a href="./README.md">简体中文</a> · <strong>English</strong>
</p>

<p align="center">
  <a href="./LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-blue.svg"></a>
</p>

<p align="center">
  <a href="https://qkxq.famli.cn/"><strong>Live demo: https://qkxq.famli.cn/</strong></a> · 100% client-side · works offline · add to your home screen
</p>

<p align="center">
  <img src="./docs/images/act1-3d-orrery.png" alt="3D heliocentric orrery: a 45-degree solar-system overview with planets on their real orbital inclinations" width="860">
</p>

<p align="center"><strong>3D heliocentric orrery.</strong> A 45° solar-system overview: the Sun at the origin, planets on their real orbital inclinations, and the zodiac on the outer ring. Captured from the built-in sample chart on the live site (15 July 1988, Beijing, daylight saving time).</p>

<p align="center">
  <img src="./docs/images/act2-natal-portrait.png" alt="Eight-dimension natal portrait: wealth, vitality, emotion, logic, talent, career, allies, and resilience" width="860">
</p>

<p align="center"><strong>Eight-dimension natal portrait.</strong> Wealth, vitality, emotion, logic, talent, career, allies, and resilience. The same built-in sample chart.</p>

<p align="center">
  <img src="./docs/images/act3-annual-windows.png" alt="Annual rhythm windows from December 2026 through December 2027" width="860">
</p>

<p align="center"><strong>Annual rhythm windows.</strong> Highlight windows from December 2026 through December 2027. The selected span is 11–31 May 2027, the “结构承压” (structural strain) window. The same built-in sample chart.</p>

---

East-West Cosmos Engine (乾坤星穹) is a **100% client-side, offline-capable** tool for personal rhythm and self-reflection. Precise modern astronomical ephemerides sit underneath, and five traditions are cross-checked beside each other — BaZi, Zi Wei Dou Shu, Western whole-sign astrology, Xuan Kong flying stars, and the Bagua — without being collapsed into one system. Enter a birth time and city to see, on your own device, a 3D heliocentric orrery, an eight-dimension natal portrait, and the highlight windows of the coming year. Birth data and saved profiles stay in the current browser and are never uploaded.

V4.8 also draws a 9:16 black-and-gold share poster that omits the exact birth time. The annual-window wording is shorter, and the 3D orrery and 4D Life Fire got a visual pass.

Live demo: [https://qkxq.famli.cn/](https://qkxq.famli.cn/) (you can also add it to your phone’s home screen)

> **This is not fortune-telling, medical advice, or investment advice.** It is for comparing astronomical calendars across cultures, for self-reflection, and for everyday time-rhythm awareness. It does not make fatalistic predictions, diagnose or treat health conditions, or recommend financial decisions.

## Why it is useful

Many astrology and fortune-telling apps blend distinct calendars together (sometimes equating the Western four elements with the Eastern five phases) and store birth data in the cloud. This project keeps the astronomy checkable and the traditions separate, then offers a calm personal-rhythm reference:

1. **Natal stock-take.** A birth time and city produce a 4D “Life Fire” visual fingerprint and an eight-dimension portrait — wealth, vitality, emotion, logic, talent, career, allies, and resilience — with strengths, easy-to-miss spots, and advice you can expand when you want it.
2. **The year’s key windows.** A scan of real planetary transits for the next twelve months (or the birth year) cross-checks BaZi Ten Gods, Zi Wei Four Transformations, Western whole-sign transits, dynamic Sanyuan Xuan Kong flying stars, and the Later Heaven Bagua / Twelve Sovereign Hexagrams. Windows where several traditions point the same way come with Do / Watch / Summary notes.
3. **Sky and calendar, side by side.** A real 3D heliocentric stage, historical daylight-saving and true-solar-time calibration, and an interactive 3×3 Luo Shu grid. Any conclusion can be opened to its physical calculation and classical source.
4. **Profiles and sharing, on the device.** Save up to 20 profiles and switch with one tap. Copy a short summary suited to WeChat or Xiaohongshu, or save a 9:16 black-and-gold poster. The poster does not include the exact birth time.

## Try it in 30 seconds

1. Open [https://qkxq.famli.cn/](https://qkxq.famli.cn/). The page loads the built-in sample chart, which is what the screenshots above show.
2. To see your own chart, change the birth date, time, and city, then generate.
3. Scroll the three acts: the 3D heliocentric orrery, the eight-dimension portrait, and the coming year’s highlight windows. On a phone, use “Add to Home Screen.”

Birth data and saved profiles are written only to this browser’s `localStorage`. There is no account and no backend.

## Local development

Requires Node.js 18+.

```bash
npm ci
npm run dev
```

The dev server defaults to <http://127.0.0.1:5173>.

```bash
npm run check:task
```

That runs the TypeScript check, the floor guard, 635 automated tests, and the production build.

The production build lands in `dist/` (PWA icons, `manifest.webmanifest`, `sw.js`, and content-hashed static assets, about 621 KB gzipped). There is no backend, so any static host can serve it. See [docs/DEPLOY_TENCENT_CLOUD.md](./docs/DEPLOY_TENCENT_CLOUD.md).

---

## Three-act product experience

### Act 1 · Life Initialization (Spacetime Calibration × 3D Solar System)

- **432 offline cities worldwide.** Covers all 34 Chinese provincial-level divisions and **333+ prefecture-level cities, autonomous prefectures, leagues, and regions** (366 Chinese cities) plus 66 global hubs, with cascading Region → City pickers, colloquial search aliases, and automatic same-name city disambiguation.
- **Physical time calibration.** Detects and reverses historical daylight saving time (including China’s 1986–1991 DST rules), computes true solar time strictly isolated for BaZi hour and day pillars, supports early/late Zi-hour sects, and uses whole-sign houses so the Southern Hemisphere and polar circles stay mathematically stable.
- **3D heliocentric solar system.** A lazy-loaded Three.js stage renders exact planetary heliocentric positions at birth inside a celestial bronze armillary frame.
- **Local saved profiles.** One-tap switching across locally saved profiles, with quick tags and custom nicknames.

### Act 2 · Life Fire (4D Aurora Field × 8-Dimension Natal Profile)

- **A personal 4D aurora fingerprint.** A procedural energy field shaped in real time by the birth planetary geometry and the four-layer Wu Xing quantification.
- **Eight-dimension energy grid.** Day Master, BaZi structural pattern, the 14 Zi Wei major stars by palace, Western Sun / Moon / Ascendant, and the Lichun personal kua, read across **wealth, vitality, emotion, logic, core talent, career, social allies, and resilience**, with strengths called out and advice that stays collapsed until you open it.

### Act 3 · Spacetime Rhythm (Annual Windows × 5-Discipline Convergence × Luo Shu Grid)

- **A result-first card.** The shared core across the five traditions, plus a one-line Xuan Kong direction, sits directly above `✓ Do` / `⚠ Watch` / `✦ Summary`, with a sticky mobile window switcher and previous/next controls.
- **Convergence that does not double-count a shared calendar.** Core consensus needs at least two personalized natal channels and three or more independent channels pointing at the same life topic. States are catalytic flow, tension calibration, or a turning between motion and stillness. The score still caps at 99 so the person using it decides, and the screen labels it “多脉共识度” (multi-tradition agreement).
- **Original charts and the 3×3 Luo Shu grid, collapsed by default.** Five proof capsules (`BaZi` · `Zi Wei` · `Astrology` · `Xuan Kong` · `Bagua`) stay folded so everyday reading stays short. Open one to see the raw chart and the interactive nine-palace grid.

## Architecture and stack

- **Strict three-layer isolation**:
  - `[物理观测]` (**Physical observation**) — modern astronomy and timekeeping only (`astronomy-engine` + historical IANA time zones + true solar time). No symbolic terms in this layer.
  - `[符号隐喻]` (**Symbolic metaphor**) — Eastern and Western frameworks kept distinct (four-layer BaZi with seasonal climate balance, Sanhe Zi Wei placement, whole-sign 12 houses, dynamic Sanyuan Xuan Kong flying stars, the 12 Sovereign Hexagrams). Western elements are not treated as Wu Xing, and a low percentage is not a prescription to “supplement” it.
  - `[行动参考]` (**Action reference**) — calm, practical rhythm notes. No fatalistic verdicts, and no medical or investment advice.
- **Current version:** 4.8.0 (product iteration V4.8)
- **Tech stack:** React 19.3 · TypeScript · Vite 7 · Three.js (lazy-split chunk) · `astronomy-engine` · `lunar-javascript` · Luxon · Vitest
- **Engineering docs:**
  - [PROJECT_SPEC.md](./PROJECT_SPEC.md) — global three-layer architecture and frozen module contracts
  - [CONSTRAINTS.md](./CONSTRAINTS.md) — quality bar, redlines, and the diff-scoped floor guard
  - [types/cosmos.schema.ts](./types/cosmos.schema.ts) — shared TypeScript schema
  - [docs/DEPLOY_TENCENT_CLOUD.md](./docs/DEPLOY_TENCENT_CLOUD.md) — static hosting on Tencent Cloud EdgeOne Pages or COS + CDN
  - [docs/internal/](./docs/internal/) — historical audits, agent briefs, and early plans; not part of the build
- **License:** [MIT](./LICENSE)

## Privacy and disclaimer

1. **Nothing is uploaded.** The app runs entirely in the browser. There is no backend, database, or account. Birth inputs and saved profiles remain in your browser’s `localStorage`.
2. **A rational boundary.** It is only for cross-cultural astronomy and calendar exploration, self-reflection, and personal time-rhythm awareness. It does not offer fatalistic predictions, medical diagnosis, mental-health treatment, or financial or investment advice.
