import { useState, useEffect } from 'react';

/**
 * NATEE Animated Logo - Cartoon-Blended & Continuous Domino Pop-Up Presets
 * ผสานสไตล์ภาพการ์ตูนอนิเมะ (Cel-Shaded Comic) เข้ากับตัวอักษรวงจรไซเบอร์ Natee
 * พร้อมแอนิเมชันตัวอักษรป๊อปอัปเรียงกันแบบโดมิโน่ตลอดเวลา (Continuous Domino Wave)
 */
export const LOGO_VARIANTS = [
  {
    id: 'cartoon-domino-pop',
    name: 'Cartoon Domino Pop (การ์ตูนโดมิโน่เด้งต่อเนื่อง)',
    tag: 'แนะนำ (กลมกลืนภาพการ์ตูน)',
    desc: 'ตัวอักษร N-a-t-e-e สไตล์การ์ตูนอนิเมะ 3D สีฟ้าไซอัน-มาเจนต้า ป๊อปอัปเรียงกันเหมือนโดมิโน่ตลอดเวลา',
    cyanGlow: 'rgba(56, 189, 248, 0.45)',
    magentaGlow: 'rgba(232, 121, 249, 0.42)',
    pulseSpeed: 3.6,
    flareIntensity: 0.9,
    streamSpeed: 3.0,
    dominoCycle: 2.1,
    dominoStagger: 0.17,
    popHeight: 13,
    popScale: 1.24,
    dominoTilt: 9,
  },
  {
    id: 'hyper-domino-rush',
    name: 'Hyper Domino Rush (โดมิโน่สปีดคอมมิค)',
    tag: 'จังหวะการ์ตูนคึกคัก',
    desc: 'คลื่นโดมิโน่ป๊อปอัปความเร็วสูง เด้งต่อเนื่องแบบอนิเมะแอ็กชัน พร้อมประกายดาวและเส้นสปีดไลน์',
    cyanGlow: 'rgba(0, 240, 255, 0.65)',
    magentaGlow: 'rgba(244, 63, 94, 0.6)',
    pulseSpeed: 2.4,
    flareIntensity: 1.15,
    streamSpeed: 2.0,
    dominoCycle: 1.55,
    dominoStagger: 0.13,
    popHeight: 16,
    popScale: 1.3,
    dominoTilt: 12,
  },
  {
    id: 'soothing-crystal',
    name: 'Soothing Domino (โดมิโน่ละมุนตา)',
    tag: 'นุ่มนวล สบายตา',
    desc: 'ตัวอักษรป๊อปอัปแบบโดมิโน่จังหวะนุ่มนวล ลื่นไหล สบายตา กลมกลืนกับพื้นหลังทุกโทน',
    cyanGlow: 'rgba(56, 189, 248, 0.28)',
    magentaGlow: 'rgba(192, 132, 252, 0.28)',
    pulseSpeed: 5.2,
    flareIntensity: 0.65,
    streamSpeed: 4.5,
    dominoCycle: 2.7,
    dominoStagger: 0.22,
    popHeight: 10,
    popScale: 1.16,
    dominoTilt: 6,
  },
  {
    id: 'cyber-pulse',
    name: 'Cyber Anime Pulse (ชีพจรไซเบอร์อนิเมะ)',
    tag: 'นีออนคลาสสิก',
    desc: 'แสงนีออนไซอัน-มาเจนต้า วิ่งตามลายวงจรในตัวอักษร พร้อมจังหวะเด้งโดมิโน่คมชัด',
    cyanGlow: 'rgba(0, 240, 255, 0.5)',
    magentaGlow: 'rgba(236, 72, 153, 0.45)',
    pulseSpeed: 3.8,
    flareIntensity: 0.85,
    streamSpeed: 3.2,
    dominoCycle: 2.0,
    dominoStagger: 0.16,
    popHeight: 12,
    popScale: 1.22,
    dominoTilt: 8,
  },
];

export const DISPLAY_MODES = [
  {
    id: 'cartoon-domino',
    name: 'Anime Cartoon 3D (การ์ตูนอนิเมะ ไร้กรอบดำ)',
    tag: 'แนะนำ (กลมกลืนภาพการ์ตูน)',
    desc: 'ตัวอักษร Natee สไตล์การ์ตูนอนิเมะ Cel-Shaded 3D ตัดขอบคมชัด ไร้หมอกดำสี่เหลี่ยม กลมกลืนกับภาพ WORK 1–9 และป๊อปอัปแบบโดมิโน่ตลอดเวลา',
  },
  {
    id: 'comic-sticker',
    name: 'Manga Sticker Pop (สติกเกอร์การ์ตูนมังงะ)',
    tag: 'ขอบขาวการ์ตูนเด่นชัด',
    desc: 'ตัวอักษร Natee พร้อมขอบสติกเกอร์การ์ตูนมังงะและจุด Halftone เด้งป๊อปอัปเรียงตัวแบบโดมิโน่',
  },
  {
    id: 'crystal-glass',
    name: 'Crystal Glass Domino (แก้วใสคริสตัลโดมิโน่)',
    tag: 'โปร่งใส แวววาว',
    desc: 'ตัวอักษร Natee ผิวสัมผัสแก้วใสคริสตัล หักเหแสงปริซึม เด้งป๊อปอัปแบบโดมิโน่ต่อเนื่อง',
  },
  {
    id: 'artwork-domino',
    name: 'Original Artwork Domino (ภาพต้นฉบับแยกตัวโดมิโน่)',
    tag: 'อาร์ตเวิร์กดั้งเดิม',
    desc: 'ใช้ภาพอาร์ตเวิร์กต้นฉบับแยกส่วนแต่ละตัวอักษร N-a-t-e-e ให้เด้งป๊อปอัปแบบโดมิโน่ตลอดเวลา',
  },
];

const STORAGE_KEY = 'natee_logo_lighting_mode_v3';
const DISPLAY_STORAGE_KEY = 'natee_logo_display_mode_v3';
const EVENT_NAME = 'natee-logo-lighting-updated';

function getStoredVariant() {
  if (typeof window === 'undefined') return 'cartoon-domino-pop';
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    if (val && LOGO_VARIANTS.some(v => v.id === val)) {
      return val;
    }
  } catch (e) {
    // Ignore localStorage access errors
  }
  return 'cartoon-domino-pop';
}

function getStoredDisplayMode() {
  if (typeof window === 'undefined') return 'cartoon-domino';
  try {
    const val = localStorage.getItem(DISPLAY_STORAGE_KEY);
    if (val && DISPLAY_MODES.some(m => m.id === val)) {
      return val;
    }
  } catch (e) {
    // Ignore localStorage access errors
  }
  return 'cartoon-domino';
}

export function setGlobalLogoVariant(variantId) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, variantId);
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: { variant: variantId } }));
  } catch (e) {
    console.error('Failed to set logo variant', e);
  }
}

export function setGlobalDisplayMode(modeId) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(DISPLAY_STORAGE_KEY, modeId);
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: { displayMode: modeId } }));
  } catch (e) {
    console.error('Failed to set logo display mode', e);
  }
}

export function cycleLogoVariant() {
  const current = getStoredVariant();
  const currentIndex = LOGO_VARIANTS.findIndex(v => v.id === current);
  const nextIndex = (currentIndex + 1) % LOGO_VARIANTS.length;
  const nextVariant = LOGO_VARIANTS[nextIndex].id;
  setGlobalLogoVariant(nextVariant);
  return nextVariant;
}

export function useLogoState() {
  const [variant, setVariant] = useState(getStoredVariant);
  const [displayMode, setDisplayMode] = useState(getStoredDisplayMode);

  useEffect(() => {
    const handleUpdate = (e) => {
      if (e?.detail?.variant) {
        setVariant(e.detail.variant);
      } else {
        setVariant(getStoredVariant());
      }
      if (e?.detail?.displayMode) {
        setDisplayMode(e.detail.displayMode);
      } else {
        setDisplayMode(getStoredDisplayMode());
      }
    };
    window.addEventListener(EVENT_NAME, handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener(EVENT_NAME, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  const changeVariant = (newVariantId) => {
    setGlobalLogoVariant(newVariantId);
  };

  const changeDisplayMode = (newModeId) => {
    setGlobalDisplayMode(newModeId);
  };

  const nextVariant = () => {
    return cycleLogoVariant();
  };

  const currentConfig = LOGO_VARIANTS.find(v => v.id === variant) || LOGO_VARIANTS[0];
  const currentDisplayModeConfig = DISPLAY_MODES.find(m => m.id === displayMode) || DISPLAY_MODES[0];

  return {
    variant,
    displayMode,
    currentConfig,
    currentDisplayModeConfig,
    variants: LOGO_VARIANTS,
    displayModes: DISPLAY_MODES,
    setVariant: changeVariant,
    setDisplayMode: changeDisplayMode,
    cycleVariant: nextVariant,
  };
}

