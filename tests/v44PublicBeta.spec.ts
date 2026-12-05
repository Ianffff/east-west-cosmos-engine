import fs from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { BIRTH_PRESETS, computeCosmosClientBundle } from '../src/ui/cosmosClient';
import {
  MAX_SAVED_PROFILES,
  SAVED_PROFILES_STORAGE_KEY,
  deleteBirthProfile,
  formatProfileChipMeta,
  loadSavedProfiles,
  saveBirthProfile,
  type StorageLike,
} from '../src/ui/savedProfiles';
import { buildShareableCosmosSummary } from '../src/ui/shareSummary';
import type { BirthInput } from '../types/cosmos.schema';

const ROOT = path.resolve(__dirname, '..');
const FORBIDDEN_SHARE_RE =
  /必破财|注定大富|注定失败|克亲|克夫|克妻|必离婚|必生重病|血光|灾厄|大凶|绝症|定投|五帝钱|化太岁符|PhysicalAstroPayload|setSect/;

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

describe('V4.4 Public Beta Readiness (Local Multi-Profiles, Share Summary, PWA & Privacy)', () => {
  it('1. persists, auto-labels, deduplicates, caps, deletes, and safely recovers saved profiles in localStorage', () => {
    const store = createMemoryStorage();
    const bj = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!.input;
    const hz = BIRTH_PRESETS.find((p) => p.id === 'hangzhou-1978-fire-dry')!.input;

    expect(loadSavedProfiles(null)).toEqual([]);
    expect(loadSavedProfiles(store)).toEqual([]);

    // Corrupt JSON must never throw
    store.setItem(SAVED_PROFILES_STORAGE_KEY, '{corrupt-json');
    expect(loadSavedProfiles(store)).toEqual([]);

    // Save with explicit nickname
    let list = saveBirthProfile([], '我自己', bj, store);
    expect(list).toHaveLength(1);
    expect(list[0]!.label).toBe('我自己');
    expect(formatProfileChipMeta(bj)).toContain('1988.07.15');

    // Save with blank label -> auto-generates readable label
    list = saveBirthProfile(list, '   ', hz, store);
    expect(list).toHaveLength(2);
    expect(list[0]!.label).toContain('1978');
    expect(list[0]!.label).toContain('杭州');

    // Reload from storage matches exact saved list
    expect(loadSavedProfiles(store)).toHaveLength(2);

    // Updating same exact birth input with a new nickname updates in place (no duplicate clutter)
    list = saveBirthProfile(list, '爸爸', hz, store);
    expect(list).toHaveLength(2);
    expect(list[0]!.label).toBe('爸爸');

    // Delete removes target cleanly
    const deleted = deleteBirthProfile(list, list[1]!.id, store);
    expect(deleted).toHaveLength(1);
    expect(loadSavedProfiles(store)).toHaveLength(1);

    // Cap at MAX_SAVED_PROFILES (20)
    let many = deleted;
    for (let i = 0; i < MAX_SAVED_PROFILES + 5; i += 1) {
      const sample: BirthInput = { ...bj, year: 1970 + i };
      many = saveBirthProfile(many, `测试档案${i}`, sample, store);
    }
    expect(many).toHaveLength(MAX_SAVED_PROFILES);
  });

  it('2. builds a concise, WeChat/Xiaohongshu-ready shareable summary with zero forbidden claims or jargon', () => {
    const bj = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!.input;
    const bundle = computeCosmosClientBundle(bj, {
      referenceUtcIso: '2026-12-03T00:00:00.000Z',
      transitMode: 'reference_year',
    });

    const text = buildShareableCosmosSummary(bundle, {
      shareUrl: 'https://cosmos.example.cn/',
    });

    expect(text).toContain('乾坤星穹');
    expect(text).toContain(bundle.lifeFireV3.title);
    expect(text).toContain(bundle.natalProfileV4.identity.dayMasterLabel);
    expect(text).toContain(bundle.natalProfileV4.identity.personalKuaLabel);
    expect(text).toContain('核心长板');
    expect(text).toContain('年度最强');
    expect(text).toContain('纯本地');
    expect(text).toContain('https://cosmos.example.cn/');
    expect(text).not.toMatch(FORBIDDEN_SHARE_RE);
  });

  it('3. renders saved-profiles toggle, share-summary button, local privacy notice, and PWA home-screen hint in App SSR', () => {
    const markup = renderToStaticMarkup(createElement(App));
    const visibleText = markup.replace(/<[^>]*>/g, ' ');

    expect(visibleText).toContain('我的档案');
    expect(visibleText).toContain('复制图谱摘要');
    expect(visibleText).toContain('纯本地');
    expect(visibleText).toContain('不上传');
    expect(visibleText).toContain('主屏幕');
    expect(visibleText).not.toMatch(FORBIDDEN_SHARE_RE);
  });

  it('4. ships complete PWA assets (manifest, SVG/PNG icons, offline SW) and WeChat/iOS meta tags in index.html', () => {
    const manifestPath = path.join(ROOT, 'public/manifest.webmanifest');
    const swPath = path.join(ROOT, 'public/sw.js');
    const iconSvg = path.join(ROOT, 'public/icons/favicon.svg');
    const icon192 = path.join(ROOT, 'public/icons/icon-192.png');
    const icon512 = path.join(ROOT, 'public/icons/icon-512.png');
    const appleTouch = path.join(ROOT, 'public/icons/apple-touch-icon.png');
    const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

    expect(fs.existsSync(manifestPath)).toBe(true);
    expect(fs.existsSync(swPath)).toBe(true);
    expect(fs.existsSync(iconSvg)).toBe(true);
    expect(fs.existsSync(icon192)).toBe(true);
    expect(fs.existsSync(icon512)).toBe(true);
    expect(fs.existsSync(appleTouch)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
      name: string;
      short_name: string;
      display: string;
      icons: Array<{ src: string; sizes: string }>;
    };
    expect(manifest.short_name).toBe('乾坤星穹');
    expect(manifest.display).toBe('standalone');
    expect(manifest.icons.some((i) => i.sizes === '192x192')).toBe(true);
    expect(manifest.icons.some((i) => i.sizes === '512x512')).toBe(true);

    // Verify PNG magic bytes (\x89PNG) so icons are real binary PNGs, not fake empty files
    for (const pngPath of [icon192, icon512, appleTouch]) {
      const buf = fs.readFileSync(pngPath);
      expect(buf.length).toBeGreaterThan(1000);
      expect(buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))).toBe(true);
    }

    expect(indexHtml).toContain('manifest.webmanifest');
    expect(indexHtml).toContain('apple-touch-icon');
    expect(indexHtml).toContain('apple-mobile-web-app-capable');
    expect(indexHtml).toContain('theme-color');
    expect(indexHtml).toContain('og:title');
    expect(indexHtml).toContain('og:description');
  });
});
