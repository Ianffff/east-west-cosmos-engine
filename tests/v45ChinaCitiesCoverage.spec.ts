import { describe, expect, it } from 'vitest';
import { formatCityDisplayName } from '../src/components/BirthInputForm/cityLookup';
import { CITY_CATALOG, resolveCityByName } from '../src/data/cities';

describe('V4.5 Complete China 333+ Prefecture-Level City Coverage & Disambiguation', () => {
  it('1. covers all 333+ Chinese prefecture-level cities, leagues, autonomous prefectures, and key county-level cities', () => {
    const chinaCities = CITY_CATALOG.filter((c) => c.countryCn === '中国');
    expect(chinaCities.length).toBeGreaterThanOrEqual(355);

    // Every single province/autonomous region/municipality/SAR must have complete prefecture coverage
    const expectedMinByProvince: Record<string, number> = {
      内蒙古自治区: 12, // 9地级市 + 3盟 (+ 满洲里)
      辽宁省: 14,
      吉林省: 9,
      黑龙江省: 13,
      河北省: 11,
      山西省: 11,
      江苏省: 13,
      浙江省: 11,
      安徽省: 16,
      福建省: 9,
      江西省: 11,
      山东省: 16,
      河南省: 18, // 17地级市 + 济源
      湖北省: 17, // 12地级市 + 恩施 + 仙桃/潜江/天门/神农架
      湖南省: 14,
      广东省: 21,
      广西壮族自治区: 14,
      海南省: 8,
      四川省: 21,
      贵州省: 9,
      云南省: 16,
      西藏自治区: 7,
      陕西省: 10,
      甘肃省: 14,
      青海省: 8,
      宁夏回族自治区: 5,
      新疆维吾尔自治区: 15,
      台湾省: 10,
    };

    for (const [prov, minCount] of Object.entries(expectedMinByProvince)) {
      const count = chinaCities.filter((c) => c.provinceCn === prov).length;
      expect(count, `${prov} must have at least ${minCount} cities`).toBeGreaterThanOrEqual(
        minCount,
      );
    }
  });

  it('2. resolves Inner Mongolia Tongliao (通辽) and all leagues/prefectures with colloquial 内蒙 and district suffixes', () => {
    const tongliaoQueries = [
      '通辽',
      '通辽市',
      '内蒙 通辽市',
      '内蒙通辽',
      '内蒙古通辽市',
      '内蒙古自治区 · 通辽市',
      '内蒙古自治区通辽市科尔沁区',
      'Tongliao',
    ];
    for (const q of tongliaoQueries) {
      const hit = resolveCityByName(q);
      expect(hit?.id, `query "${q}"`).toBe('cn-tongliao');
      expect(hit?.provinceCn).toBe('内蒙古自治区');
      expect(hit?.latitude).toBeCloseTo(43.65, 1);
      expect(hit?.longitude).toBeCloseTo(122.24, 1);
    }

    // All previously missing Inner Mongolia prefectures & leagues
    expect(resolveCityByName('乌海市')?.id).toBe('cn-wuhai');
    expect(resolveCityByName('巴彦淖尔')?.id).toBe('cn-bayannur');
    expect(resolveCityByName('乌兰察布')?.id).toBe('cn-ulanqab');
    expect(resolveCityByName('兴安盟')?.id).toBe('cn-hinggan');
    expect(resolveCityByName('乌兰浩特')?.id).toBe('cn-hinggan');
    expect(resolveCityByName('锡林郭勒盟')?.id).toBe('cn-xilingol');
    expect(resolveCityByName('锡林浩特')?.id).toBe('cn-xilingol');
    expect(resolveCityByName('阿拉善盟')?.id).toBe('cn-alxa');
    expect(resolveCityByName('巴彦浩特')?.id).toBe('cn-alxa');
  });

  it('3. cleanly disambiguates same-pronunciation / same-name cities and Beijing districts across provinces', () => {
    expect(resolveCityByName('江苏泰州')?.id).toBe('cn-taizhou-js');
    expect(resolveCityByName('浙江台州')?.id).toBe('cn-taizhou-zj');
    expect(resolveCityByName('陕西榆林')?.id).toBe('cn-yulin-sn');
    expect(resolveCityByName('广西玉林')?.id).toBe('cn-yulin-gx');
    expect(resolveCityByName('黑龙江伊春')?.id).toBe('cn-yichun-hlj');
    expect(resolveCityByName('江西宜春')?.id).toBe('cn-yichun-jx');
    expect(resolveCityByName('安徽宿州')?.id).toBe('cn-suzhou-ah');
    expect(resolveCityByName('江苏苏州')?.id).toBe('cn-suzhou');
    expect(resolveCityByName('江西抚州')?.id).toBe('cn-fuzhou-jx');
    expect(resolveCityByName('福建福州')?.id).toBe('cn-fuzhou');
    expect(resolveCityByName('辽宁朝阳')?.id).toBe('cn-chaoyang-ln');
    expect(resolveCityByName('北京市朝阳区')?.id).toBe('cn-beijing');
    expect(resolveCityByName('青海海南州')?.id).toBe('cn-hainan-qh');
    expect(resolveCityByName('海南海口')?.id).toBe('cn-haikou');
  });

  it('4. passes 100% lossless roundtrip, unique IDs, valid coordinates, and natural admin suffixes across EVERY catalog entry', () => {
    const seenIds = new Set<string>();
    const failures: string[] = [];

    for (const city of CITY_CATALOG) {
      expect(seenIds.has(city.id), `duplicate id ${city.id}`).toBe(false);
      seenIds.add(city.id);

      expect(city.latitude).toBeGreaterThanOrEqual(-90);
      expect(city.latitude).toBeLessThanOrEqual(90);
      expect(city.longitude).toBeGreaterThanOrEqual(-180);
      expect(city.longitude).toBeLessThanOrEqual(180);

      const display = formatCityDisplayName(city);
      expect(display, `awkward suffix in "${display}"`).not.toMatch(
        /(?:盟|自治州|地区|林区|市|县)市$/,
      );
      expect(display, `awkward state suffix in "${display}"`).not.toMatch(
        /[\u4e00-\u9fa5]{2,}州市$/,
      );

      const resolved = resolveCityByName(display);
      if (resolved?.id !== city.id) {
        failures.push(`${city.id} ("${display}" -> ${resolved?.id ?? 'null'})`);
      }
    }

    expect(failures).toEqual([]);
  });
});
