import React, { useCallback, useEffect, useRef, useState } from 'react';

export type GlossaryKey =
  | 'dayun'
  | 'qiyun'
  | 'jiaojie'
  | 'station'
  | 'dignity'
  | 'aspect_phase'
  | 'liunian'
  | 'sanyuan'
  | 'great_conjunction';

const GLOSSARY_ENTRIES: Record<GlossaryKey, { title: string; plainText: string }> = {
  dayun: {
    title: '十年大运',
    plainText: '东方历法中每十年轮换一次的阶段底色，用来观察人生不同十年的大环境节律，而非定死的命运标签。',
  },
  qiyun: {
    title: '精确起运',
    plainText: '依据出生时刻距相邻节气的天数按比例换算，标定人生第一步十年大运正式开启的日期与年龄。',
  },
  jiaojie: {
    title: '节气交节',
    plainText: '太阳黄经每行进 15° 切换一个节气；东方八字的干支月份以「十二节」（如立春、清明、芒种）精确换月。',
  },
  station: {
    title: '逆行与停滞带',
    plainText: '地球与行星公转速度差造成的视觉倒行现象；转向顺逆前后各 3 天视速度趋近于零，常用来提醒放慢脚步、反复核对。',
  },
  dignity: {
    title: '古典庙旺落陷',
    plainText: '古典星象对行星落在不同黄道扇区时表达顺畅度的传统形容：入庙/入旺代表表达直接，落陷/失势代表需要绕行磨合。',
  },
  aspect_phase: {
    title: '入相位与出相位',
    plainText: '入相位指行运行星正在接近精确角度，主题逐步升温；出相位指已过精确点并逐渐拉开，重在消化与沉淀。',
  },
  liunian: {
    title: '流年与流月',
    plainText: '按立春切换的当年干支（流年）与按十二节切换的当月干支（流月），刻画当年与当月的时令节奏。',
  },
  sanyuan: {
    title: '三元九运',
    plainText: '传统历法将 180 年分为上中下三元、每 20 年为一运，借《周易》卦象观察代际思潮与社会气候的迁移。',
  },
  great_conjunction: {
    title: '木土大合时代',
    plainText: '木星与土星约每 20 年在天空会合一次，约 200 年集中在同一组元素星座，是西方古典观察百年历史转向的宏观尺度。',
  },
};

interface GlossaryTermProps {
  termKey: GlossaryKey;
  children: React.ReactNode;
}

const VIEWPORT_MARGIN = 12;
const POPOVER_MAX_WIDTH = 260;

export const GlossaryTerm: React.FC<GlossaryTermProps> = ({ termKey, children }) => {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{
    left: number;
    width: number;
    top?: number;
    bottom?: number;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const entry = GLOSSARY_ENTRIES[termKey];

  const computeViewportPosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(POPOVER_MAX_WIDTH, Math.max(180, vw - VIEWPORT_MARGIN * 2));
    const idealLeft = rect.left + rect.width / 2 - width / 2;
    const clampedLeft = Math.max(
      VIEWPORT_MARGIN,
      Math.min(vw - width - VIEWPORT_MARGIN, idealLeft),
    );

    if (rect.top < 120) {
      setCoords({ left: clampedLeft, width, top: rect.bottom + 8 });
    } else {
      setCoords({ left: clampedLeft, width, bottom: vh - rect.top + 8 });
    }
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    computeViewportPosition();
    const handleReposition = () => computeViewportPosition();
    const handleScroll = () => setOpen(false);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [open, computeViewportPosition]);

  return (
    <span
      className="glossary-term-wrap"
      onMouseEnter={() => {
        computeViewportPosition();
        setOpen(true);
      }}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        ref={triggerRef}
        type="button"
        className="glossary-trigger"
        title={`${entry.title}：${entry.plainText}`}
        aria-expanded={open}
        onClick={() => {
          computeViewportPosition();
          setOpen((v) => !v);
        }}
        onBlur={() => setOpen(false)}
      >
        {children}
      </button>
      {open && (
        <span
          className="glossary-popover"
          role="tooltip"
          style={
            coords
              ? {
                  position: 'fixed',
                  left: `${coords.left}px`,
                  width: `${coords.width}px`,
                  ...(coords.top !== undefined ? { top: `${coords.top}px`, bottom: 'auto' } : {}),
                  ...(coords.bottom !== undefined
                    ? { bottom: `${coords.bottom}px`, top: 'auto' }
                    : {}),
                  transform: 'none',
                }
              : undefined
          }
        >
          <strong>{entry.title}</strong>
          <span>{entry.plainText}</span>
        </span>
      )}
    </span>
  );
};
