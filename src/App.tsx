import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import {
  Signal, Wifi, BatteryFull, ChevronLeft, Camera,
  MessageSquare, Mic, ChevronDown, Sofa, Armchair,
  Lamp, Image as ImageIcon, User, House, LayoutGrid, Settings,
  HelpCircle, Images, Send, Trash2, X, LampCeiling, LampFloor,
  Component, Plus, RefreshCw, Check, Sparkles, ScanSearch, SlidersHorizontal, BookmarkPlus
} from 'lucide-react';
import * as tf from '@tensorflow/tfjs';
import * as cocoSsd from '@tensorflow-models/coco-ssd';

/* ─── Icon registry ─── */
const Icons: Record<string, React.ElementType> = {
  Armchair, Sofa, Component, LampCeiling, LampFloor, Lamp, ImageIcon
};

/* ════════════════════════════════════════════════════════════
   ROOM TYPES
════════════════════════════════════════════════════════════ */
type RoomType = 'salon' | 'kouzina' | 'bito' | 'sdb' | 'bureau' | 'terrace' | 'unknown';

const ROOM_META: Record<RoomType, { label: string; emoji: string; color: string }> = {
  salon:   { label: 'صالون',   emoji: '🛋️', color: '#a88f7d' },
  kouzina: { label: 'كوزينة',  emoji: '🍳', color: '#7d9a8f' },
  bito:    { label: 'بيتو',    emoji: '🛏️', color: '#8f7da8' },
  sdb:     { label: 'حمام',    emoji: '🚿', color: '#7da8a3' },
  bureau:  { label: 'بيرو',    emoji: '💼', color: '#a8987d' },
  terrace: { label: 'تيراس',   emoji: '🌿', color: '#7da87e' },
  unknown: { label: 'غرفة',    emoji: '🏠', color: '#a88f7d' },
};

/* ════════════════════════════════════════════════════════════
   FEATURE OPTIONS
════════════════════════════════════════════════════════════ */
interface FeatureOption {
  id: string;
  label: string;
  sublabel?: string;
  type: 'color' | 'color-gradient' | 'icon' | 'image' | 'pattern' | 'swatch';
  value: string;
  accent?: string; // second color for gradient / multi-color
}

/* ── Shared palettes ── */
const MOROCCAN_COLOR_OPTIONS: FeatureOption[] = [
  { id: 'mc1', label: 'أبيض سكري', sublabel: 'الخيار الأكثر طلبا فالصباغة', type: 'color', value: '#F6F2EA' },
  { id: 'mc2', label: 'بيج رملي', sublabel: 'كيعطي دفء ومريح للعين', type: 'color', value: '#CCB69A' },
  { id: 'mc3', label: 'رمادي فاتح', sublabel: 'مودرن وساهل مع الأثاث', type: 'color', value: '#C4C9CC' },
  { id: 'mc4', label: 'أخضر زيتوني', sublabel: 'لمسة مغربية طبيعية', type: 'color', value: '#6A7E62' },
  { id: 'mc5', label: 'أزرق زليج', sublabel: 'كيخدم مزيان فالديتاي', type: 'color', value: '#3E6180' },
  { id: 'mc6', label: 'طوبي دافئ', sublabel: 'ستايل مغربي عصري', type: 'color', value: '#B97355' },
];

const LIGHTING_OPTIONS: FeatureOption[] = [
  { id: 'li1', label: 'سبوط LED', sublabel: 'اقتصادي وواضح', type: 'icon', value: 'LampCeiling' },
  { id: 'li2', label: 'ثريا خفيفة', sublabel: 'للصالون والاستقبال', type: 'icon', value: 'LampCeiling' },
  { id: 'li3', label: 'لامبادير جانبي', sublabel: 'جو مريح فالليل', type: 'icon', value: 'LampFloor' },
  { id: 'li4', label: 'ضو مرايا', sublabel: 'مهم بزاف فالدوش', type: 'icon', value: 'Lamp' },
];

const SALON_TYPE_OPTIONS: FeatureOption[] = [
  { id: 'st1', label: 'صالون مغربي تقليدي', sublabel: 'جلسة بلدية وتفاصيل خشب', type: 'icon', value: 'Sofa' },
  { id: 'st2', label: 'صالون مودرن مغربي', sublabel: 'ألوان هادئة وخطوط بسيطة', type: 'icon', value: 'Sofa' },
  { id: 'st3', label: 'صالون اقتصادي', sublabel: 'تنظيم عملي بميزانية أقل', type: 'icon', value: 'Armchair' },
  { id: 'st4', label: 'صالون استقبال رسمي', sublabel: 'مقاعد أكثر وتنظيم للضياف', type: 'icon', value: 'Component' },
];

const SALON_DETAIL_OPTIONS: FeatureOption[] = [
  { id: 'sd1', label: 'زربية كبيرة', sublabel: 'تعمر الوسط وتجمع الجلسة', type: 'icon', value: 'Component' },
  { id: 'sd2', label: 'ستائر ثقيلة', sublabel: 'تعزل الضو وتعطي فخامة', type: 'icon', value: 'Component' },
  { id: 'sd3', label: 'طابلة وسط عملية', sublabel: 'الاستعمال اليومي مع الضياف', type: 'icon', value: 'Armchair' },
  { id: 'sd4', label: 'مكتبة TV جداري', sublabel: 'استغلال المساحة مزيان', type: 'icon', value: 'Sofa' },
];

const BITO_TYPE_OPTIONS: FeatureOption[] = [
  { id: 'bt1', label: 'بيت رئيسي', sublabel: 'راحة أكثر وخزانة أكبر', type: 'icon', value: 'Sofa' },
  { id: 'bt2', label: 'بيت أطفال', sublabel: 'آمن وسهل التنظيف', type: 'icon', value: 'Component' },
  { id: 'bt3', label: 'بيت ضياف', sublabel: 'بسيط ومرتب', type: 'icon', value: 'Armchair' },
  { id: 'bt4', label: 'بيت صغير (استوديو)', sublabel: 'استغلال كل متر', type: 'icon', value: 'Component' },
];

const BITO_BED_OPTIONS: FeatureOption[] = [
  { id: 'bb1', label: 'سرير مع تخزين', sublabel: 'الحل الأكثر طلبا', type: 'icon', value: 'Component' },
  { id: 'bb2', label: 'سرير 160', sublabel: 'مناسب لغالبية البيوت', type: 'icon', value: 'Sofa' },
  { id: 'bb3', label: 'سرير مفردين', sublabel: 'مناسب لبيت الأطفال', type: 'icon', value: 'Armchair' },
  { id: 'bb4', label: 'ديفان نهاري', sublabel: 'كيخدم نهار وليل', type: 'icon', value: 'Sofa' },
];

const BITO_DETAIL_OPTIONS: FeatureOption[] = [
  { id: 'bd1', label: 'بلاكار جداري', sublabel: 'تنظيم اللباس بلا فوضى', type: 'icon', value: 'Component' },
  { id: 'bd2', label: 'طاولات ليلية', sublabel: 'تفصيل مهم للاستعمال', type: 'icon', value: 'Armchair' },
  { id: 'bd3', label: 'إضاءة دافئة', sublabel: 'راحة فالنوم', type: 'icon', value: 'Lamp' },
  { id: 'bd4', label: 'ستائر تعتيم', sublabel: 'تحكم فالضو والخصوصية', type: 'icon', value: 'Component' },
];

const SDB_TYPE_OPTIONS: FeatureOption[] = [
  { id: 'sbt1', label: 'دوش عصري', sublabel: 'الأكثر انتشارا حاليا', type: 'icon', value: 'Component' },
  { id: 'sbt2', label: 'دوش + WC مدمج', sublabel: 'للشقق الصغيرة', type: 'icon', value: 'Armchair' },
  { id: 'sbt3', label: 'حمام عائلي', sublabel: 'استعمال يومي مكثف', type: 'icon', value: 'Sofa' },
  { id: 'sbt4', label: 'دوش ضياف', sublabel: 'تصميم بسيط ونظيف', type: 'icon', value: 'Component' },
];

const SDB_TILE_OPTIONS: FeatureOption[] = [
  { id: 'sbtile1', label: 'زليج أبيض/أزرق', sublabel: 'ستايل مغربي معروف', type: 'color', value: '#4F7FA6' },
  { id: 'sbtile2', label: 'بيج رخامي', sublabel: 'ساهل مع أي لون', type: 'color', value: '#D8CCBC' },
  { id: 'sbtile3', label: 'رمادي مطفي', sublabel: 'عملي ومودرن', type: 'color', value: '#8C949A' },
  { id: 'sbtile4', label: 'أبيض كبير', sublabel: 'كيبان الحمام أوسع', type: 'color', value: '#F2F2EE' },
];

const SDB_DETAIL_OPTIONS: FeatureOption[] = [
  { id: 'sbd1', label: 'خزانة تحت المغسلة', sublabel: 'تخزين مواد التنظيف', type: 'icon', value: 'Component' },
  { id: 'sbd2', label: 'مراية بإضاءة', sublabel: 'رؤية أوضح كل صباح', type: 'icon', value: 'Lamp' },
  { id: 'sbd3', label: 'فاصل زجاجي', sublabel: 'يحافظ على جفاف الأرض', type: 'icon', value: 'Armchair' },
  { id: 'sbd4', label: 'تهوية قوية', sublabel: 'مهم للرطوبة فالدار', type: 'icon', value: 'LampFloor' },
];

const KOUZINA_TYPE_OPTIONS: FeatureOption[] = [
  { id: 'kt1', label: 'كوزينة L', sublabel: 'الأكثر طلبا فالشقق', type: 'icon', value: 'Component' },
  { id: 'kt2', label: 'كوزينة U', sublabel: 'استغلال جيد للمساحة', type: 'icon', value: 'Component' },
  { id: 'kt3', label: 'كوزينة خطية', sublabel: 'حل عملي للمساحات الضيقة', type: 'icon', value: 'Armchair' },
  { id: 'kt4', label: 'كوزينة مفتوحة', sublabel: 'رابطة مع الصالون', type: 'icon', value: 'Sofa' },
];

const KOUZINA_FACADE_OPTIONS: FeatureOption[] = [
  { id: 'kf1', label: 'أبيض لامع', sublabel: 'نظيف وساهل فالضو', type: 'color', value: '#F5F5F2' },
  { id: 'kf2', label: 'خشب طبيعي', sublabel: 'دافي ومحبوب بزاف', type: 'color', value: '#B7875E' },
  { id: 'kf3', label: 'رمادي مودرن', sublabel: 'شكل راقي واقتصادي', type: 'color', value: '#A3AAB1' },
  { id: 'kf4', label: 'كحلي بترولي', sublabel: 'ستايل قوي ومختلف', type: 'color', value: '#2F5D71' },
];

const KOUZINA_DETAIL_OPTIONS: FeatureOption[] = [
  { id: 'kd1', label: 'بلاكار للسقف', sublabel: 'تخزين أكثر للعائلة', type: 'icon', value: 'Component' },
  { id: 'kd2', label: 'سطح كوارز', sublabel: 'مقاوم وساهل التنظيف', type: 'icon', value: 'Armchair' },
  { id: 'kd3', label: 'إضاءة تحت الخزانة', sublabel: 'راحة فالطبخ', type: 'icon', value: 'Lamp' },
  { id: 'kd4', label: 'تنظيم الأجهزة', sublabel: 'فرن/شفاط/ثلاجة مدمجة', type: 'icon', value: 'Sofa' },
];

/* ════════════════════════════════════════════════════════════
   FEATURE CONFIGS PER ROOM TYPE
   Curated to the most requested interior choices in Morocco
════════════════════════════════════════════════════════════ */
interface FeatureConfig {
  key: string;
  title: string;
  options: FeatureOption[];
  defaultVisual: 'color-stack' | 'icon' | 'image-strip' | 'pattern';
  defaultIcon?: React.ElementType;
  defaultColors?: string[];
}

const ROOM_FEATURES: Record<RoomType, FeatureConfig[]> = {
  salon: [
    { key: 'salon_type', title: 'نوع الصالون', options: SALON_TYPE_OPTIONS, defaultVisual: 'icon', defaultIcon: Sofa },
    { key: 'salon_color', title: 'ألوان الصالون', options: MOROCCAN_COLOR_OPTIONS, defaultVisual: 'color-stack', defaultColors: ['#F6F2EA', '#CCB69A', '#6A7E62'] },
    { key: 'salon_details', title: 'تفاصيل الصالون', options: SALON_DETAIL_OPTIONS, defaultVisual: 'icon', defaultIcon: Component },
    { key: 'salon_light', title: 'إضاءة الصالون', options: LIGHTING_OPTIONS, defaultVisual: 'icon', defaultIcon: LampCeiling },
  ],
  kouzina: [
    { key: 'kouzina_type', title: 'نوع الكوزينة', options: KOUZINA_TYPE_OPTIONS, defaultVisual: 'icon', defaultIcon: Component },
    { key: 'kouzina_facade', title: 'واجهة الخزانات', options: KOUZINA_FACADE_OPTIONS, defaultVisual: 'color-stack', defaultColors: ['#F5F5F2', '#B7875E', '#A3AAB1'] },
    { key: 'kouzina_details', title: 'تفاصيل الكوزينة', options: KOUZINA_DETAIL_OPTIONS, defaultVisual: 'icon', defaultIcon: Armchair },
    { key: 'kouzina_light', title: 'إضاءة الكوزينة', options: LIGHTING_OPTIONS, defaultVisual: 'icon', defaultIcon: Lamp },
  ],
  bito: [
    { key: 'bito_type', title: 'نوع البيت', options: BITO_TYPE_OPTIONS, defaultVisual: 'icon', defaultIcon: Sofa },
    { key: 'bito_bed', title: 'نوع السرير', options: BITO_BED_OPTIONS, defaultVisual: 'icon', defaultIcon: Component },
    { key: 'bito_details', title: 'تفاصيل البيت', options: BITO_DETAIL_OPTIONS, defaultVisual: 'icon', defaultIcon: Armchair },
    { key: 'bito_color', title: 'ألوان البيت', options: MOROCCAN_COLOR_OPTIONS, defaultVisual: 'color-stack', defaultColors: ['#F6F2EA', '#C4C9CC', '#6A7E62'] },
  ],
  sdb: [
    { key: 'sdb_type', title: 'نوع الدوش', options: SDB_TYPE_OPTIONS, defaultVisual: 'icon', defaultIcon: Component },
    { key: 'sdb_tile', title: 'نوع الكاريلاج', options: SDB_TILE_OPTIONS, defaultVisual: 'color-stack', defaultColors: ['#4F7FA6', '#D8CCBC', '#8C949A'] },
    { key: 'sdb_details', title: 'تفاصيل الدوش', options: SDB_DETAIL_OPTIONS, defaultVisual: 'icon', defaultIcon: Armchair },
    { key: 'sdb_light', title: 'إضاءة الدوش', options: LIGHTING_OPTIONS, defaultVisual: 'icon', defaultIcon: LampCeiling },
  ],
  bureau: [
    { key: 'fallback_type', title: 'نوع الفضاء', options: SALON_TYPE_OPTIONS, defaultVisual: 'icon', defaultIcon: Sofa },
    { key: 'fallback_color', title: 'الألوان', options: MOROCCAN_COLOR_OPTIONS, defaultVisual: 'color-stack', defaultColors: ['#F6F2EA', '#CCB69A', '#C4C9CC'] },
    { key: 'fallback_details', title: 'تفاصيل مهمة', options: SALON_DETAIL_OPTIONS, defaultVisual: 'icon', defaultIcon: Component },
    { key: 'fallback_light', title: 'الإضاءة', options: LIGHTING_OPTIONS, defaultVisual: 'icon', defaultIcon: Lamp },
  ],
  terrace: [
    { key: 'fallback_type_2', title: 'نوع الفضاء', options: SALON_TYPE_OPTIONS, defaultVisual: 'icon', defaultIcon: Sofa },
    { key: 'fallback_color_2', title: 'الألوان', options: MOROCCAN_COLOR_OPTIONS, defaultVisual: 'color-stack', defaultColors: ['#F6F2EA', '#CCB69A', '#C4C9CC'] },
    { key: 'fallback_details_2', title: 'تفاصيل مهمة', options: SALON_DETAIL_OPTIONS, defaultVisual: 'icon', defaultIcon: Component },
    { key: 'fallback_light_2', title: 'الإضاءة', options: LIGHTING_OPTIONS, defaultVisual: 'icon', defaultIcon: Lamp },
  ],
  unknown: [
    { key: 'fallback_type_3', title: 'نوع الفضاء', options: SALON_TYPE_OPTIONS, defaultVisual: 'icon', defaultIcon: Sofa },
    { key: 'fallback_color_3', title: 'الألوان', options: MOROCCAN_COLOR_OPTIONS, defaultVisual: 'color-stack', defaultColors: ['#F6F2EA', '#CCB69A', '#C4C9CC'] },
    { key: 'fallback_details_3', title: 'تفاصيل مهمة', options: SALON_DETAIL_OPTIONS, defaultVisual: 'icon', defaultIcon: Component },
    { key: 'fallback_light_3', title: 'الإضاءة', options: LIGHTING_OPTIONS, defaultVisual: 'icon', defaultIcon: Lamp },
  ],
};

/* ════════════════════════════════════════════════════════════
   FAST ROOM DETECTOR
   1) filename keywords (fastest)
   2) lightweight pixel scan for salon vs bito when ambiguous
════════════════════════════════════════════════════════════ */
function detectRoomType(fileName: string): RoomType {
  const name = fileName.toLowerCase();
  if (/kchin|kitch|kitchen|kouzin|cuisine|cozina|cocina|pantry|مطبخ|كوزينة|مطبح/.test(name)) return 'kouzina';
  if (/bath|bathroom|sdb|hamam|حمام|دوش|douche|wc|toilet|restroom|lavatory|bagno|wudu/.test(name)) return 'sdb';
  if (/offic|office|bureau|desk|biro|workspace|مكتب|travail|work|study/.test(name)) return 'bureau';
  if (/terr|terrace|balcon|balcony|jard|jardin|garden|rooftop|patio|بلكونة|حديقة|سطح/.test(name)) return 'terrace';
  if (/salon|living|livingroom|lounge|majlis|reception|guestroom|صالون|جلوس|سيجور|sejour/.test(name)) return 'salon';
  if (/bedr|bedroom|chambre|master|kidsroom|sleep|lit|bed|bito|بيتو|غرفة.?نوم|نوم/.test(name)) return 'bito';
  return 'unknown';
}

interface ImageMetrics {
  aspect: number;
  edgeDensity: number;
  saturation: number;
  brightness: number;
  warmth: number;
}

async function getImageMetrics(imageUrl: string): Promise<ImageMetrics> {
  const img = new Image();
  img.src = imageUrl;
  await img.decode();

  const width = 64;
  const height = Math.max(40, Math.round((img.naturalHeight / img.naturalWidth) * width));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      aspect: img.naturalWidth / img.naturalHeight,
      edgeDensity: 0.2,
      saturation: 0.45,
      brightness: 0.56,
      warmth: 0.5,
    };
  }

  ctx.drawImage(img, 0, 0, width, height);
  const data = ctx.getImageData(0, 0, width, height).data;

  let satSum = 0;
  let edgeCount = 0;
  let brightnessSum = 0;
  let warmthSum = 0;
  let px = 0;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const r = data[idx] / 255;
      const g = data[idx + 1] / 255;
      const b = data[idx + 2] / 255;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      satSum += max === 0 ? 0 : (max - min) / max;
      brightnessSum += 0.299 * r + 0.587 * g + 0.114 * b;
      warmthSum += r / Math.max(r + b, 0.001);

      if (x < width - 1) {
        const nIdx = idx + 4;
        const diff = Math.abs(data[idx] - data[nIdx]) + Math.abs(data[idx + 1] - data[nIdx + 1]) + Math.abs(data[idx + 2] - data[nIdx + 2]);
        if (diff > 90) edgeCount += 1;
      }

      px += 1;
    }
  }

  return {
    aspect: img.naturalWidth / img.naturalHeight,
    edgeDensity: edgeCount / Math.max(px, 1),
    saturation: satSum / Math.max(px, 1),
    brightness: brightnessSum / Math.max(px, 1),
    warmth: warmthSum / Math.max(px, 1),
  };
}

function detectRoomByMetrics(metrics: ImageMetrics): RoomType {
  const clamp = (value: number) => Math.max(0, value);
  const landscape = clamp((metrics.aspect - 1) * 1.8);
  const portrait = clamp((1 - metrics.aspect) * 1.8);
  const highEdge = clamp((metrics.edgeDensity - 0.22) * 5.4);
  const lowEdge = clamp((0.2 - metrics.edgeDensity) * 5.2);
  const highSat = clamp((metrics.saturation - 0.35) * 2.4);
  const lowSat = clamp((0.3 - metrics.saturation) * 3);
  const bright = clamp((metrics.brightness - 0.6) * 2.8);
  const dim = clamp((0.54 - metrics.brightness) * 2.2);
  const warm = clamp((metrics.warmth - 0.52) * 3.4);
  const cool = clamp((0.48 - metrics.warmth) * 3.4);

  const scores: Array<{ room: RoomType; score: number }> = [
    { room: 'kouzina', score: 1.2 + highEdge * 1.2 + landscape * 0.7 + bright * 0.45 + warm * 0.2 },
    { room: 'sdb', score: 1.1 + bright * 1.05 + lowSat * 0.9 + cool * 0.75 + highEdge * 0.35 },
    { room: 'salon', score: 1.1 + landscape * 0.85 + warm * 0.8 + highSat * 0.5 + lowEdge * 0.25 },
    { room: 'bito', score: 1 + portrait * 0.95 + dim * 0.65 + lowEdge * 0.65 + lowSat * 0.35 },
  ];

  scores.sort((a, b) => b.score - a.score);
  const top = scores[0];
  const second = scores[1];
  if (!top || !second) return 'unknown';

  // Keep a safe fallback when confidence is too low.
  if (top.score - second.score < 0.18) {
    return metrics.aspect >= 1 ? 'salon' : 'bito';
  }

  return top.room;
}

let objectDetectorPromise: Promise<cocoSsd.ObjectDetection> | null = null;
async function getObjectDetector() {
  if (!objectDetectorPromise) {
    try {
      await tf.ready();
      objectDetectorPromise = cocoSsd.load();
    } catch (e) {
      console.error("Failed to load cocoSsd:", e);
      return null;
    }
  }
  return objectDetectorPromise;
}

const ROOM_OBJECTS: Record<string, RoomType> = {
  'bed': 'bito',
  'couch': 'salon',
  'tv': 'salon',
  'chair': 'salon',
  'potted plant': 'salon',
  'refrigerator': 'kouzina',
  'oven': 'kouzina',
  'microwave': 'kouzina',
  'sink': 'kouzina',
  'toaster': 'kouzina',
  'dining table': 'kouzina',
  'bottle': 'kouzina',
  'wine glass': 'kouzina',
  'cup': 'kouzina',
  'fork': 'kouzina',
  'knife': 'kouzina',
  'spoon': 'kouzina',
  'bowl': 'kouzina',
  'toilet': 'sdb',
  'laptop': 'bureau',
  'mouse': 'bureau',
  'keyboard': 'bureau',
};

async function detectRoomFromImage(fileName: string, imageUrl: string): Promise<RoomType> {
  const byName = detectRoomType(fileName);
  if (byName !== 'unknown') return byName;

  let metricsFallback: RoomType | null = null;
  
  try {
    // 1. Try advanced AI detection
    const img = new Image();
    img.crossOrigin = 'anonymous';
    
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = imageUrl;
    });

    // Run metrics immediately as a fallback and to pre-calculate
    const metrics = await getImageMetrics(imageUrl);
    metricsFallback = detectRoomByMetrics(metrics);

    const detector = await getObjectDetector();
    if (detector) {
      const predictions = await detector.detect(img);
      
      const roomScores: Record<RoomType, number> = {
        salon: 0,
        kouzina: 0,
        bito: 0,
        sdb: 0,
        bureau: 0,
        terrace: 0,
        unknown: 0
      };

      for (const pred of predictions) {
        const roomType = ROOM_OBJECTS[pred.class];
        if (roomType) {
          roomScores[roomType] += pred.score;
        }
      }

      let bestRoom: RoomType = 'unknown';
      let maxScore = 0;

      for (const [room, score] of Object.entries(roomScores)) {
        if (score > maxScore) {
          maxScore = score;
          bestRoom = room as RoomType;
        }
      }

      // If we are confident (> 0.4 total object score), return the detected room.
      if (maxScore > 0.4 && bestRoom !== 'unknown') {
        return bestRoom;
      }
    }
  } catch (err) {
    console.error("Advanced detection failed", err);
  }

  // 2. Fallback to basic metrics
  return metricsFallback || 'unknown';
}

/* ════════════════════════════════════════════════════════════
   UPLOADED IMAGE TYPE
════════════════════════════════════════════════════════════ */
interface UploadedImage {
  id: string;
  url: string;
  name: string;
  roomType: RoomType;
}

interface RecordedAudio {
  id: string;
  url: string;
  duration: number;
  mimeType: string;
}

const ROOM_PICKER_OPTIONS: RoomType[] = ['salon', 'bito', 'sdb', 'kouzina'];

const DEFAULT_AFTER_IMAGE = 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=800&q=80';

const QLEB_JSON_URL = 'https://raw.githubusercontent.com/elqaddaoui/sheeet-img/main/moroccan_home_spaces_items_only.json';

const ROOM_TO_QLEB_KEYWORD: Partial<Record<RoomType, string>> = {
  salon: 'صالون',
  bito: 'بيت',
  sdb: 'دوش',
  kouzina: 'كوزينة',
};

interface QlebCatalogItem {
  id: string;
  keyword: string;
  imageUrl: string;
  sourcePlatform: string;
  style: string;
  colors: string[];
  size: string;
}

interface QlebFilters {
  keyword: string;
  style: string;
  color: string;
  size: string;
}

const EMPTY_QLEB_FILTERS: QlebFilters = {
  keyword: '',
  style: '',
  color: '',
  size: '',
};

interface SavedInspiration {
  id: string;
  url: string;
  keyword: string;
  savedAt: number;
}

function toArabicLabel(value: string): string {
  const clean = value.trim().toLowerCase();
  if (!clean) return 'غير محدد';
  if (/[\u0600-\u06FF]/.test(value)) return value;

  const rules: Array<[RegExp, string]> = [
    [/salon|living|sejour|lounge/, 'صالون'],
    [/bed|bedroom|chambre|master|kids/, 'بيت'],
    [/bath|bathroom|toilet|wc|douche|sdb/, 'دوش'],
    [/kitchen|cuisine|kouzina/, 'كوزينة'],
    [/modern|moderne/, 'مودرن'],
    [/minimal|minimalist/, 'بسيط'],
    [/boho/, 'بوهو'],
    [/classic|traditional/, 'تقليدي'],
    [/contemporary/, 'عصري'],
    [/industrial/, 'صناعي'],
    [/white|blanc/, 'أبيض'],
    [/black|noir/, 'أسود'],
    [/beige/, 'بيج'],
    [/gray|grey|gris/, 'رمادي'],
    [/green|vert/, 'أخضر'],
    [/blue|bleu/, 'أزرق'],
    [/small|petit/, 'صغير'],
    [/medium|moyen/, 'متوسط'],
    [/large|big|grand/, 'كبير'],
  ];

  for (const [pattern, label] of rules) {
    if (pattern.test(clean)) return label;
  }

  return 'غير محدد';
}

function toCleanText(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.trim();
}

function toTextArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(toCleanText).filter(Boolean);
  }
  const single = toCleanText(value);
  return single ? [single] : [];
}

function normalizeQlebItem(entry: unknown, index: number): QlebCatalogItem | null {
  if (!entry || typeof entry !== 'object') return null;

  const row = entry as Record<string, unknown>;
  const imageUrl = toCleanText(row.image_url);
  if (!imageUrl) return null;

  const desc = (row.description && typeof row.description === 'object'
    ? row.description
    : {}) as Record<string, unknown>;

  const colors = Array.from(new Set([
    ...toTextArray(desc.color),
    ...toTextArray(desc.wall_color),
  ].filter(Boolean)));

  const keyword = toCleanText(row.keyword) || 'غير محدد';
  const style = toCleanText(desc.style) || 'غير محدد';
  const size = toCleanText(desc.size) || 'غير محدد';
  const sourcePlatform = toCleanText(row.source_platform) || 'غير محدد';

  return {
    id: toCleanText(row.source_pin_url) || `${keyword}-${index}`,
    keyword,
    imageUrl,
    sourcePlatform,
    style,
    colors,
    size,
  };
}

function getTopFilterValues(items: QlebCatalogItem[], pick: (item: QlebCatalogItem) => string[], max = 12): string[] {
  const frequency = new Map<string, number>();
  items.forEach((item) => {
    pick(item)
      .map((value) => value.trim())
      .filter(Boolean)
      .forEach((value) => frequency.set(value, (frequency.get(value) || 0) + 1));
  });

  return Array.from(frequency.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([value]) => value);
}

/* ════════════════════════════════════════════════════════════
   FEATURE VISUAL PREVIEW CARD
════════════════════════════════════════════════════════════ */
function FeatureVisual({ feature, config }: {
  feature: FeatureOption | null;
  config: FeatureConfig;
}) {
  if (!feature) {
    // Default state
    if (config.defaultVisual === 'color-stack') {
      return (
        <div className="flex gap-1 mt-2" dir="ltr">
          {(config.defaultColors || []).map((c, i) => (
            <div key={i} className={`w-7 h-7 rounded-full border-2 border-white shadow-sm`} style={{ backgroundColor: c, marginRight: i > 0 ? '-10px' : 0, zIndex: i }}></div>
          ))}
        </div>
      );
    }
    if (config.defaultVisual === 'icon' && config.defaultIcon) {
      const IconComp = config.defaultIcon;
      return <IconComp className="w-7 h-7 text-[#a88f7d] mt-2 opacity-50" />;
    }
    if (config.defaultVisual === 'image-strip') {
      return (
        <div className="w-full h-8 bg-gradient-to-r from-[#C8B89A] via-[#a88f7d] to-[#6B7C5C] rounded-lg mt-2 opacity-40"></div>
      );
    }
    return null;
  }

  // Selected state
  if (feature.type === 'color') {
    return (
      <div className="flex items-center gap-2 mt-2">
        <div className="w-9 h-9 rounded-full border-2 border-white shadow-md ring-2 ring-[#a88f7d]/40" style={{ backgroundColor: feature.value }}></div>
        <span className="text-[9px] font-bold text-[#a88f7d]">{feature.sublabel}</span>
      </div>
    );
  }
  if (feature.type === 'icon') {
    const IconComp = Icons[feature.value] as React.ElementType;
    return (
      <div className="flex items-center gap-2 mt-2">
        <div className="w-9 h-9 rounded-full bg-[#a88f7d] flex items-center justify-center shadow-md">
          <IconComp className="w-5 h-5 text-white" />
        </div>
        <span className="text-[9px] font-bold text-[#a88f7d]">{feature.sublabel}</span>
      </div>
    );
  }
  if (feature.type === 'image') {
    return (
      <div className="flex items-center gap-2 mt-2">
        <img src={feature.value} className="w-12 h-9 object-cover rounded-lg shadow-md ring-2 ring-[#a88f7d]/40" alt="" />
        <span className="text-[9px] font-bold text-[#a88f7d] leading-tight">{feature.sublabel}</span>
      </div>
    );
  }
  return null;
}

/* ════════════════════════════════════════════════════════════
   OPTION CARD IN BOTTOM SHEET
════════════════════════════════════════════════════════════ */
function OptionCard({ opt, isSelected, onSelect }: { opt: FeatureOption; isSelected: boolean; onSelect: () => void }) {
  return (
    <div
      onClick={onSelect}
      className={`relative rounded-2xl p-3 flex flex-col items-center gap-2 cursor-pointer transition-all duration-200 active:scale-95 border-2 ${isSelected ? 'border-[#a88f7d] bg-[#a88f7d]/10 shadow-md scale-[1.02]' : 'border-transparent bg-white/60 backdrop-blur-sm'}`}
    >
      {isSelected && (
        <div className="absolute top-2 left-2 w-5 h-5 rounded-full bg-[#a88f7d] flex items-center justify-center shadow">
          <Check className="w-3 h-3 text-white" />
        </div>
      )}
      {opt.type === 'color' && (
        <div className="relative w-14 h-14 rounded-2xl border border-gray-100 shadow-inner" style={{ backgroundColor: opt.value }}>
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-white/30 to-transparent"></div>
        </div>
      )}
      {opt.type === 'icon' && (() => {
        const IconComp = Icons[opt.value] as React.ElementType;
        return (
          <div className={`w-14 h-14 rounded-2xl ${isSelected ? 'bg-[#a88f7d] text-white' : 'bg-[#EAE3DA] text-[#a88f7d]'} flex items-center justify-center shadow-inner transition-colors`}>
            <IconComp className="w-7 h-7" />
          </div>
        );
      })()}
      {opt.type === 'image' && (
        <img src={opt.value} className={`w-full h-16 object-cover rounded-xl shadow-sm ${isSelected ? 'ring-2 ring-[#a88f7d] ring-offset-2' : ''}`} alt={opt.label} />
      )}
      <div className="text-center">
        <p className={`font-bold text-xs ${isSelected ? 'text-[#a88f7d]' : 'text-gray-800'}`}>{opt.label}</p>
        {opt.sublabel && <p className="text-[9px] text-gray-400 mt-0.5">{opt.sublabel}</p>}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   ROOM DETECTION BANNER
════════════════════════════════════════════════════════════ */
function RoomDetectionBanner({ roomType, onClose }: { roomType: RoomType; onClose: () => void }) {
  const meta = ROOM_META[roomType];
  return (
    <div className="flex items-center justify-between bg-gradient-to-r from-[#a88f7d]/20 to-[#C8B89A]/20 border border-[#a88f7d]/30 rounded-2xl px-4 py-3 mb-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full flex items-center justify-center text-xl bg-white/60 shadow-sm">{meta.emoji}</div>
        <div>
          <p className="text-[10px] text-gray-400 font-bold flex items-center gap-1"><ScanSearch className="w-3 h-3" /> تم تحديد نوع الغرفة</p>
          <p className="font-bold text-sm text-gray-800">{meta.label}</p>
        </div>
      </div>
      <button onClick={onClose} className="w-7 h-7 rounded-full bg-white/60 flex items-center justify-center text-gray-400 active:scale-90">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   MAIN APP
════════════════════════════════════════════════════════════ */
export default function App() {
  // Pre-load the AI detection model as soon as the app starts
  useEffect(() => {
    getObjectDetector().catch(console.error);
  }, []);

  const [currentView, setCurrentView] = useState<'bda' | 'sift' | 'beddel' | 'chouf' | 'profil'>('bda');

  /* Images */
  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  /* Room detection */
  const [detectedRoom, setDetectedRoom] = useState<RoomType>('unknown');
  const [showRoomBanner, setShowRoomBanner] = useState(false);

  /* Prompt */
  const [prompt, setPrompt] = useState('بغيت لهاذ الفضاء تصميم داخلي مناسب للدار المغربية: اختار النوع الأنسب (بيت، صالون، دوش، كوزينة) وزيد التفاصيل العملية ديال كل نوع بحال الألوان، المواد، التخزين والإضاءة.');

  /* Slider */
  const [sliderValue, setSliderValue] = useState(50);

  /* Audio */
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioClips, setAudioClips] = useState<RecordedAudio[]>([]);
  const [audioError, setAudioError] = useState('');
  const recordingIntervalRef = useRef<number | null>(null);
  const recordingTimeRef = useRef(0);
  const audioClipsRef = useRef<RecordedAudio[]>([]);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const shouldSaveRecordingRef = useRef(true);

  /* قلب تصاور */
  const [qlebImageIndex, setQlebImageIndex] = useState<number | null>(null);
  const [qlebCatalog, setQlebCatalog] = useState<QlebCatalogItem[]>([]);
  const [isQlebCatalogLoading, setIsQlebCatalogLoading] = useState(false);
  const [qlebCatalogError, setQlebCatalogError] = useState('');
  const [isQlebFilterPopupOpen, setIsQlebFilterPopupOpen] = useState(false);
  const [qlebFilters, setQlebFilters] = useState<QlebFilters>(EMPTY_QLEB_FILTERS);

  /* Bottom sheet */
  const [bottomSheet, setBottomSheet] = useState<{
    isOpen: boolean;
    type: string;
    targetKey: string;
    options: FeatureOption[];
    title: string;
  }>({ isOpen: false, type: '', targetKey: '', options: [], title: '' });

  /* Preview modal */
  const [previewModal, setPreviewModal] = useState({ isOpen: false, url: '', sourceIndex: -1, keyword: '' });
  const [savedInspirations, setSavedInspirations] = useState<SavedInspiration[]>([]);
  const [qlebVisibleCount, setQlebVisibleCount] = useState(20);
  const qlebLoadMoreRef = useRef<HTMLDivElement | null>(null);

  /* Feature selections — per-key */
  const [featureSelections, setFeatureSelections] = useState<Record<string, FeatureOption | null>>({});

  /* Refs */
  const multiFileInputRef = useRef<HTMLInputElement>(null);

  /* ── Derived ── */
  const activeImage = uploadedImages.length > 0
    ? uploadedImages[Math.min(activeImageIndex, uploadedImages.length - 1)]
    : null;
  const mainImageUrl = activeImage?.url ?? 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=800&q=80';

  const roomFeatures: FeatureConfig[] = ROOM_FEATURES[detectedRoom] ?? ROOM_FEATURES.unknown;

  /* ── Audio ── */
  const stopRecordingTimer = () => {
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }
  };

  const resetMediaStream = () => {
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setAudioError('هاد المتصفح ما كيدعمش تسجيل الصوت');
      return;
    }

    try {
      setAudioError('');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];
      shouldSaveRecordingRef.current = true;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        stopRecordingTimer();
        setIsRecording(false);

        if (shouldSaveRecordingRef.current && audioChunksRef.current.length > 0) {
          const mimeType = recorder.mimeType || 'audio/webm';
          const blob = new Blob(audioChunksRef.current, { type: mimeType });
          const url = URL.createObjectURL(blob);

          setAudioClips((prev) => [
            {
              id: `${Date.now()}`,
              url,
              duration: recordingTimeRef.current,
              mimeType,
            },
            ...prev,
          ]);
        }

        audioChunksRef.current = [];
        resetMediaStream();
      };

      recorder.start();
      recordingTimeRef.current = 0;
      setRecordingTime(0);
      setIsRecording(true);
      recordingIntervalRef.current = window.setInterval(() => {
        setRecordingTime((prev) => {
          const next = prev + 1;
          recordingTimeRef.current = next;
          return next;
        });
      }, 1000);
    } catch {
      setAudioError('ما قدرناش ناخدو الميكروفون. سمح لينا بالوصول للصوت من إعدادات المتصفح.');
      resetMediaStream();
    }
  };

  const stopRecording = (save: boolean) => {
    shouldSaveRecordingRef.current = save;
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      stopRecordingTimer();
      setIsRecording(false);
      audioChunksRef.current = [];
      resetMediaStream();
    }
  };

  const toggleRecording = async () => {
    if (isRecording) {
      stopRecording(true);
      return;
    }
    await startRecording();
  };

  const cancelRecording = () => {
    stopRecording(false);
    recordingTimeRef.current = 0;
    setRecordingTime(0);
  };

  const deleteAudioClip = (id: string) => {
    setAudioClips((prev) => {
      const clip = prev.find((item) => item.id === id);
      if (clip) URL.revokeObjectURL(clip.url);
      return prev.filter((item) => item.id !== id);
    });
  };

  useEffect(() => {
    audioClipsRef.current = audioClips;
  }, [audioClips]);

  useEffect(() => {
    return () => {
      stopRecordingTimer();
      stopRecording(false);
      audioClipsRef.current.forEach((clip) => URL.revokeObjectURL(clip.url));
    };
  }, []);

  /* ── Bottom sheet helpers ── */
  const openBottomSheet = (type: string, targetKey = '', options: FeatureOption[] = [], title = '') => {
    setBottomSheet({ isOpen: true, type, targetKey, options, title });
  };
  const closeBottomSheet = useCallback(() => {
    setBottomSheet(prev => ({ ...prev, isOpen: false }));
    setIsQlebFilterPopupOpen(false);
  }, []);

  /* ── قلب تصاور catalog ── */
  const loadQlebCatalog = useCallback(async () => {
    if (qlebCatalog.length > 0 || isQlebCatalogLoading) return;

    setIsQlebCatalogLoading(true);
    setQlebCatalogError('');
    try {
      const response = await fetch(QLEB_JSON_URL);
      if (!response.ok) throw new Error('load failed');
      const payload = (await response.json()) as unknown;
      if (!Array.isArray(payload)) throw new Error('invalid payload');

      const normalized = payload
        .map((entry, index) => normalizeQlebItem(entry, index))
        .filter((item): item is QlebCatalogItem => item !== null);

      setQlebCatalog(normalized);
    } catch {
      setQlebCatalogError('ما قدرناش نجيبو داتا التصاور دابا. جرب مرة أخرى.');
    } finally {
      setIsQlebCatalogLoading(false);
    }
  }, [isQlebCatalogLoading, qlebCatalog.length]);

  const qlebContextImage = uploadedImages.length > 0
    ? uploadedImages[Math.min(qlebImageIndex ?? activeImageIndex, uploadedImages.length - 1)]
    : null;

  const qlebContextRoom = qlebContextImage?.roomType ?? detectedRoom;
  const qlebContextKeyword = ROOM_TO_QLEB_KEYWORD[qlebContextRoom] || '';

  const qlebCatalogForActiveSpace = useMemo(() => {
    if (!qlebContextKeyword) return qlebCatalog;
    return qlebCatalog.filter((item) => item.keyword === qlebContextKeyword);
  }, [qlebCatalog, qlebContextKeyword]);

  const qlebStyleOptions = useMemo(
    () => getTopFilterValues(qlebCatalogForActiveSpace, (item) => [item.style], 12),
    [qlebCatalogForActiveSpace]
  );

  const qlebColorOptions = useMemo(
    () => getTopFilterValues(qlebCatalogForActiveSpace, (item) => item.colors, 10),
    [qlebCatalogForActiveSpace]
  );

  const qlebSizeOptions = useMemo(
    () => getTopFilterValues(qlebCatalogForActiveSpace, (item) => [item.size], 6),
    [qlebCatalogForActiveSpace]
  );

  const filteredQlebItems = useMemo(() => {
    const roomScopedItems = qlebContextKeyword
      ? qlebCatalog.filter((item) => item.keyword === qlebContextKeyword)
      : qlebCatalog;

    return roomScopedItems.filter((item) => {
      if (qlebFilters.keyword && item.keyword !== qlebFilters.keyword) return false;
      if (qlebFilters.style && item.style !== qlebFilters.style) return false;
      if (qlebFilters.color && !item.colors.includes(qlebFilters.color)) return false;
      if (qlebFilters.size && item.size !== qlebFilters.size) return false;
      return true;
    });
  }, [qlebCatalog, qlebContextKeyword, qlebFilters]);

  const qlebVisibleItems = filteredQlebItems.slice(0, qlebVisibleCount);
  const qlebHasMoreItems = qlebVisibleItems.length < filteredQlebItems.length;
  const qlebActiveFilterCount = Object.values(qlebFilters).filter(Boolean).length;

  useEffect(() => {
    setQlebVisibleCount(20);
  }, [qlebFilters]);

  useEffect(() => {
    if (bottomSheet.type !== 'qleb') return;
    setQlebFilters((prev) => ({ ...prev, keyword: qlebContextKeyword }));
  }, [bottomSheet.type, qlebContextKeyword]);

  useEffect(() => {
    if (bottomSheet.type !== 'qleb' || !qlebHasMoreItems || !qlebLoadMoreRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first?.isIntersecting) {
          setQlebVisibleCount((prev) => Math.min(prev + 20, filteredQlebItems.length));
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(qlebLoadMoreRef.current);
    return () => observer.disconnect();
  }, [bottomSheet.type, qlebHasMoreItems, filteredQlebItems.length]);

  /* ── Image upload ── */
  const [isDetectingRoom, setIsDetectingRoom] = useState(false);
  const [detectionProgress, setDetectionProgress] = useState(0);

  const handleMultiImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    const fileArray = Array.from(files);
    setIsDetectingRoom(true);
    setDetectionProgress(5);

    const toDataUrl = (file: File) =>
      new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve((e.target?.result as string) || '');
        reader.onerror = () => reject(new Error('file read error'));
        reader.readAsDataURL(file);
      });

    let completed = 0;
    const processed = await Promise.all(
      fileArray.map(async (file, i) => {
        try {
          const url = await toDataUrl(file);
          const room = await detectRoomFromImage(file.name, url);
          return { id: `${Date.now()}-${i}`, url, name: file.name, roomType: room } as UploadedImage;
        } catch {
          return null;
        } finally {
          completed += 1;
          setDetectionProgress(Math.round((completed / fileArray.length) * 100));
        }
      })
    );

    const newImages = processed.filter((item): item is UploadedImage => item !== null);

    if (newImages.length > 0) {
      setUploadedImages(prev => {
        const updated = [...prev, ...newImages];
        const newActive = updated.length - 1;
        setActiveImageIndex(newActive);
        const lastRoom = newImages[newImages.length - 1]?.roomType ?? 'unknown';
        setDetectedRoom(lastRoom);
        setShowRoomBanner(true);
        setFeatureSelections({});
        return updated;
      });
      closeBottomSheet();
    }

    setTimeout(() => {
      setIsDetectingRoom(false);
      setDetectionProgress(0);
    }, 250);
    event.target.value = '';
  };

  /* ── Delete image ── */
  const deleteImage = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setUploadedImages(prev => {
      const updated = prev.filter(img => img.id !== id);
      setActiveImageIndex(ai => Math.min(ai, Math.max(0, updated.length - 1)));
      if (updated.length === 0) { setDetectedRoom('unknown'); setShowRoomBanner(false); }
      return updated;
    });
  };

  /* ── Feature select ── */
  const selectFeature = (opt: FeatureOption) => {
    setFeatureSelections(prev => ({ ...prev, [bottomSheet.targetKey]: opt }));
    closeBottomSheet();
  };

  /* ── Prompt save ── */
  const savePromptText = () => {
    const input = document.getElementById('prompt-text-input') as HTMLTextAreaElement;
    if (input?.value.trim()) setPrompt(input.value.trim());
    closeBottomSheet();
  };

  /* ── قلب تصاور ── */
  const openQleb = (imgIndex: number) => {
    setQlebImageIndex(imgIndex);
    setQlebVisibleCount(20);
    const imageRoom = uploadedImages[Math.min(imgIndex, uploadedImages.length - 1)]?.roomType;
    const preferredKeyword = ROOM_TO_QLEB_KEYWORD[imageRoom ?? detectedRoom] || '';
    setQlebFilters((prev) => ({
      ...prev,
      keyword: preferredKeyword,
    }));
    void loadQlebCatalog();
    openBottomSheet('qleb', '', [], 'قلب تصاور');
  };
  const saveQlebInspiration = (newUrl: string, keyword: string) => {
    setSavedInspirations((prev) => {
      const exists = prev.some((item) => item.url === newUrl);
      if (exists) return prev;
      return [{ id: `${Date.now()}`, url: newUrl, keyword, savedAt: Date.now() }, ...prev];
    });
    setPreviewModal({ isOpen: false, url: '', sourceIndex: -1, keyword: '' });
  };

  /* ════════════════════════════════════════════════════════════
     RENDER
  ════════════════════════════════════════════════════════════ */
  return (
    <div id="app-container" className="mx-auto bg-[var(--app-bg)] text-gray-800 font-[Cairo]" dir="rtl">

      {/* Status Bar */}
      <div className="w-full h-12 flex justify-between items-center px-6 pt-2 absolute top-0 left-0 z-20">
        <span className="text-sm font-semibold">٩:٤١</span>
        <div className="flex space-x-2 items-center text-xs">
          <Signal size={16} /><Wifi size={16} /><BatteryFull size={20} />
        </div>
      </div>
      {/* Dynamic Island */}
      <div className="absolute top-2 left-1/2 transform -translate-x-1/2 w-32 h-7 bg-black rounded-full z-20"></div>

      {/* ════════ VIEW: BDA ════════ */}
      {currentView === 'bda' && (
        <div className="view active bg-cover bg-center" style={{ backgroundImage: `url('https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=800&q=80')` }}>
          <div className="w-full h-full bg-gradient-to-b from-[#EAE3DA] via-transparent to-[#EAE3DA] flex flex-col justify-between items-center pt-24 pb-12 px-6">
            <h1 className="text-5xl text-[#a88f7d] font-bold" style={{ fontFamily: 'Amiri, serif' }}>بَدَا</h1>
            <div className="w-full flex flex-col items-center mt-auto mb-10">
              <button
                onClick={() => setCurrentView('sift')}
                className="glass text-[#a88f7d] font-bold text-lg py-4 px-8 rounded-full shadow-lg flex items-center gap-3 w-[80%] justify-center mb-6 active:scale-95 transition-transform"
              >
                <ChevronLeft className="w-5 h-5" /> بدا التجربة
              </button>
              <p className="text-gray-700 font-bold text-sm text-center" style={{ fontFamily: 'Noto Naskh Arabic, serif' }}>
                صمم دارك بالذكاء الاصطناعي في لحظة
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ════════ VIEW: SIFT TSWIRA ════════ */}
      {currentView === 'sift' && (
        <div className="view active pt-20 px-5 pb-28 overflow-y-auto">
          <h2 className="text-center text-2xl font-bold mb-5">صيفت تصويرة</h2>
          {isDetectingRoom && (
            <div className="glass rounded-2xl p-3 mb-4 border border-[#a88f7d]/30">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold text-[#7d695b]">كنحللو الفضاء بسرعة...</p>
                <p className="text-xs font-bold text-[#a88f7d]">{detectionProgress}%</p>
              </div>
              <div className="h-2 w-full rounded-full bg-white/70 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#C8B89A] via-[#a88f7d] to-[#7d9a8f] transition-all duration-300"
                  style={{ width: `${detectionProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* ── MAIN UPLOAD ZONE — always 1 big image ── */}
          {uploadedImages.length === 0 ? (
            <div
              onClick={() => openBottomSheet('upload')}
              className="glass rounded-3xl p-6 flex flex-col items-center justify-center text-center cursor-pointer mb-4 aspect-[4/3] relative overflow-hidden active:scale-95 transition-transform border-2 border-dashed border-[#CBB5A1]"
            >
              <div className="w-16 h-16 rounded-full bg-[#EADDCD] flex items-center justify-center mb-3">
                <Camera className="w-8 h-8 text-[#a88f7d]" />
              </div>
              <p className="font-bold text-sm text-gray-700">صيفت تصويرة ديال البيت</p>
              <p className="text-[11px] text-gray-400 mt-1">يمكن تصيفت تصويرة أو أكثر</p>
            </div>
          ) : (
            <>
              {/* ── BIG ACTIVE IMAGE — always ONE ── */}
              <div className="relative rounded-3xl overflow-hidden aspect-[4/3] mb-3 shadow-lg">
                <img
                  src={uploadedImages[Math.min(activeImageIndex, uploadedImages.length - 1)].url}
                  className="w-full h-full object-cover"
                  alt="التصويرة النشيطة"
                />
                {isDetectingRoom && (
                  <div className="absolute inset-0 bg-black/45 backdrop-blur-[1px] flex items-center justify-center z-20">
                    <div className="w-[78%] rounded-2xl bg-black/45 border border-white/30 px-4 py-3 text-white overflow-hidden relative">
                      <div className="absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-white/20 to-transparent animate-[scan_1.4s_ease-in-out_infinite]" />
                      <p className="text-xs font-bold mb-2 relative z-10">AI Scan: تحديد نوع الفضاء</p>
                      <div className="h-1.5 rounded-full bg-white/20 overflow-hidden relative z-10">
                        <div className="h-full rounded-full bg-white transition-all duration-300" style={{ width: `${detectionProgress}%` }} />
                      </div>
                    </div>
                  </div>
                )}
                {/* Delete active image */}
                <button
                  onClick={(e) => deleteImage(uploadedImages[Math.min(activeImageIndex, uploadedImages.length - 1)].id, e)}
                  className="absolute top-3 left-3 w-9 h-9 rounded-full bg-black/60 backdrop-blur-sm text-white flex items-center justify-center shadow-lg active:scale-90 transition-transform z-10"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                {/* Image counter badge */}
                <div className="absolute top-3 right-3 bg-black/50 text-white text-[11px] font-bold px-2.5 py-1 rounded-full">
                  {Math.min(activeImageIndex, uploadedImages.length - 1) + 1} / {uploadedImages.length}
                </div>
                {/* Room type badge */}
                {showRoomBanner && (
                  <div className="absolute bottom-3 right-3 bg-[#a88f7d]/90 text-white text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                    <span>{ROOM_META[detectedRoom].emoji}</span>
                    <span>{ROOM_META[detectedRoom].label}</span>
                  </div>
                )}
              </div>

              {/* ── THUMBNAIL STRIP ── */}
              <div className="flex gap-2 overflow-x-auto pb-1 mb-4">
                {uploadedImages.map((img, idx) => (
                  <div
                    key={img.id}
                    className="relative flex-shrink-0 cursor-pointer"
                    onClick={() => {
                      setActiveImageIndex(idx);
                      setDetectedRoom(img.roomType);
                      setShowRoomBanner(true);
                    }}
                  >
                    <img
                      src={img.url}
                      className={`w-16 h-16 object-cover rounded-xl transition-all ${activeImageIndex === idx ? 'ring-2 ring-[#a88f7d] scale-105 shadow-md' : 'opacity-60 grayscale-[30%]'}`}
                      alt={`تصويرة ${idx + 1}`}
                    />
                    {/* Delete thumb */}
                    <button
                      onClick={(e) => deleteImage(img.id, e)}
                      className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center shadow active:scale-90 z-10"
                    >
                      <X className="w-3 h-3" />
                    </button>
                    {activeImageIndex === idx && (
                      <div className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-[#a88f7d] flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 text-white" />
                      </div>
                    )}
                  </div>
                ))}
                {/* Add more button */}
                <div
                  onClick={() => openBottomSheet('upload')}
                  className="flex-shrink-0 w-16 h-16 rounded-xl border-2 border-dashed border-[#CBB5A1] flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-transform bg-[#FAF7F4]"
                >
                  <Plus className="w-5 h-5 text-[#a88f7d]" />
                  <span className="text-[8px] font-bold text-gray-400 mt-0.5">زيد</span>
                </div>
              </div>
            </>
          )}

          {uploadedImages.length > 0 && (
            <div className="mb-4">
              <p className="text-[11px] text-gray-500 font-bold mb-2 px-1">تحديد نوع الفضاء (إلا ما كانش صحيح)</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {ROOM_PICKER_OPTIONS.map((roomType) => {
                  const meta = ROOM_META[roomType];
                  const isSelected = detectedRoom === roomType;
                  return (
                    <button
                      key={roomType}
                      onClick={() => {
                        setDetectedRoom(roomType);
                        setShowRoomBanner(true);
                        setUploadedImages((prev) => prev.map((img, idx) => (
                          idx === activeImageIndex ? { ...img, roomType } : img
                        )));
                      }}
                      className={`flex-shrink-0 rounded-full px-3 py-1.5 text-xs font-bold border transition-colors ${isSelected ? 'bg-[#a88f7d] text-white border-[#a88f7d]' : 'bg-white/70 text-gray-700 border-white'}`}
                    >
                      {meta.emoji} {meta.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Style & Voice cards ── */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div onClick={() => openBottomSheet('text')} className="glass rounded-3xl p-5 flex flex-col items-center text-center cursor-pointer active:scale-95 transition-transform">
              <div className="w-12 h-12 rounded-full bg-[#EADDCD] flex items-center justify-center mb-3">
                <MessageSquare className="w-6 h-6 text-[#a88f7d]" />
              </div>
              <h3 className="font-bold text-sm">كتب ستيل</h3>
              <p className="text-gray-500 text-[10px] mt-1 line-clamp-2">{prompt}</p>
            </div>
            <div onClick={() => openBottomSheet('audio')} className="glass rounded-3xl p-5 flex flex-col items-center text-center cursor-pointer active:scale-95 transition-transform">
              <div className="w-12 h-12 rounded-full bg-[#EADDCD] flex items-center justify-center mb-3">
                <Mic className="w-6 h-6 text-[#a88f7d]" />
              </div>
              <h3 className="font-bold text-sm">هضر</h3>
              <p className="text-gray-500 text-[10px] mt-1">قول لينا شنو باغي</p>
            </div>
          </div>

          {/* ── قلب تصاور strip card ── */}
          <div
            onClick={() => uploadedImages.length > 0 ? openQleb(activeImageIndex) : openBottomSheet('upload')}
            className="glass rounded-3xl p-4 mb-4 cursor-pointer active:scale-95 transition-transform"
          >
            <div className="flex justify-between items-center mb-3 px-1">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#EADDCD] flex items-center justify-center text-[#a88f7d]">
                  <RefreshCw className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm">قلب تصاور</h3>
                  <p className="text-[10px] text-gray-400">جمع أفكار إلهام للتصميم</p>
                </div>
              </div>
              <ChevronLeft className="w-4 h-4 text-gray-400" />
            </div>
            <div className="flex gap-3 overflow-x-auto pb-1 px-1">
              {savedInspirations.length > 0 ? (
                savedInspirations.slice(0, 10).map((item) => (
                  <button
                    key={item.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setPreviewModal({ isOpen: true, url: item.url, sourceIndex: qlebImageIndex ?? activeImageIndex, keyword: item.keyword });
                    }}
                    className="relative flex-shrink-0 w-20 h-24 rounded-xl overflow-hidden shadow-sm active:scale-95 transition-transform"
                  >
                    <img
                      src={item.url}
                      className="w-full h-full object-cover"
                      alt={item.keyword}
                      loading="lazy"
                    />
                    <span className="absolute bottom-1 left-1 bg-black/50 text-white text-[9px] px-1.5 py-0.5 rounded-full font-bold">
                      {toArabicLabel(item.keyword)}
                    </span>
                  </button>
                ))
              ) : (
                ['https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=200&q=80',
                  'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=200&q=80',
                  'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=200&q=80'].map((src, i) => (
                  <img key={i} src={src} className="w-20 h-24 object-cover rounded-xl opacity-30 grayscale flex-shrink-0" alt="" />
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ════════ VIEW: BEDDEL EL-BIT ════════ */}
      {currentView === 'beddel' && (
        <div className="view active pt-20 px-5 pb-28 overflow-y-auto">
          <h2 className="text-center text-2xl font-bold mb-2">بدل البيت</h2>
          <p className="text-center text-[11px] text-gray-500 mb-4">المعطيات دابا مركزة على 4 فضاءات أساسية: بيت، صالون، دوش، وكوزينة مع الأنواع والتفاصيل الأكثر طلبا فالمغرب</p>

          {/* Room detection banner */}
          {showRoomBanner && uploadedImages.length > 0 && (
            <RoomDetectionBanner roomType={detectedRoom} onClose={() => setShowRoomBanner(false)} />
          )}

          {/* Main image preview */}
          <div className="w-full aspect-video rounded-3xl overflow-hidden relative mb-5 shadow-md">
            <img src={mainImageUrl} className="w-full h-full object-cover" alt="معاينة" />
            <div className="absolute bottom-3 left-3 right-3 glass rounded-xl p-3">
              <p className="text-[10px] text-gray-700 font-bold leading-relaxed">{prompt}</p>
            </div>
          </div>

          {/* ── Feature cards ── */}
          <div className="grid grid-cols-2 gap-4 pb-6">
            {roomFeatures.map((cfg) => {
              const selected = featureSelections[cfg.key] ?? null;
              return (
                <div
                  key={cfg.key}
                  onClick={() => openBottomSheet('options', cfg.key, cfg.options, cfg.title)}
                  className={`glass rounded-3xl p-4 cursor-pointer active:scale-95 transition-all duration-200 flex flex-col min-h-[120px] border-2 ${selected ? 'border-[#a88f7d]/40' : 'border-transparent'}`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-sm truncate">{cfg.title}</h3>
                      <p className={`text-[10px] mt-0.5 truncate ${selected ? 'text-[#a88f7d] font-bold' : 'text-gray-400'}`}>
                        {selected ? selected.label : 'اختر...'}
                      </p>
                    </div>
                    <ChevronDown className="w-3 h-3 text-gray-400 flex-shrink-0 mt-0.5 mr-1" />
                  </div>
                  <div className="mt-auto">
                    <FeatureVisual feature={selected} config={cfg} />
                  </div>
                </div>
              );
            })}

            <button
              onClick={() => setCurrentView('chouf')}
              className="col-span-2 bg-[#a88f7d] text-white font-bold py-4 rounded-full mt-2 active:scale-95 transition-transform shadow-lg flex items-center justify-center gap-2"
            >
              <Sparkles className="w-5 h-5" /> قاد التصويرة
            </button>
          </div>
        </div>
      )}

      {/* ════════ VIEW: CHOUF NATIJA ════════ */}
      {currentView === 'chouf' && (
        <div className="view active pt-20 px-5 pb-28">
          <h2 className="text-center text-2xl font-bold mb-6">شوف النتيجة</h2>
          <div className="slider-container shadow-xl">
            <img src={mainImageUrl} className="slider-image" alt="قبل" />
            <img src={DEFAULT_AFTER_IMAGE} className="slider-image" style={{ clipPath: `inset(0 0 0 ${100 - sliderValue}%)` }} alt="بعد" />
            <div className="absolute top-0 bottom-0 w-1 bg-white cursor-ew-resize z-20" style={{ right: `${sliderValue}%` }}></div>
            <div className="absolute top-2 right-3 bg-black/50 text-white text-[10px] font-bold px-2 py-1 rounded-full">قبل</div>
            <div className="absolute top-2 left-3 bg-[#a88f7d]/90 text-white text-[10px] font-bold px-2 py-1 rounded-full">بعد</div>
          </div>
          <div className="flex items-center gap-4 mt-6 px-2">
            <span className="text-sm font-bold text-gray-600">قبل</span>
            <input type="range" min="0" max="100" value={sliderValue} className="custom-slider flex-1" onChange={e => setSliderValue(Number(e.target.value))} style={{ direction: 'rtl' }} />
            <span className="text-sm font-bold text-[#a88f7d]">بعد</span>
          </div>
          <div className="mt-8 space-y-3">
            <button className="w-full bg-[#CBB5A1] text-gray-900 font-bold py-4 rounded-full shadow-sm active:scale-95 transition-transform">حفظ التصويرة</button>
            <button onClick={() => setCurrentView('beddel')} className="w-full border border-gray-400 text-gray-800 font-bold py-4 rounded-full active:scale-95 transition-transform">بدل شي حاجة</button>
          </div>
        </div>
      )}

      {/* ════════ VIEW: PROFIL ════════ */}
      {currentView === 'profil' && (
        <div className="view active pt-20 px-5 pb-28">
          <h2 className="text-center text-2xl font-bold mb-8">البروفايل ديالي</h2>
          <div className="flex justify-center mb-8">
            <div className="w-24 h-24 rounded-full bg-[#EADDCD] flex items-center justify-center text-[#CBB5A1] overflow-hidden shadow-inner">
              <User className="w-12 h-12 mt-4" />
            </div>
          </div>
          <div className="space-y-4">
            <div className="glass rounded-2xl p-4 flex justify-between items-center cursor-pointer active:scale-95 transition-transform">
              <span className="font-bold text-sm">تصاميم اللي فاتو</span>
              <Images className="w-5 h-5 text-gray-400" />
            </div>
            <div className="glass rounded-2xl p-4 flex justify-between items-center cursor-pointer active:scale-95 transition-transform">
              <span className="font-bold text-sm">إعدادات</span>
              <Settings className="w-5 h-5 text-gray-400" />
            </div>
            <div className="glass rounded-2xl p-4 flex justify-between items-center cursor-pointer active:scale-95 transition-transform">
              <span className="font-bold text-sm">مساعدة</span>
              <HelpCircle className="w-5 h-5 text-gray-400" />
            </div>
          </div>
        </div>
      )}

      {/* ════════ BOTTOM NAV ════════ */}
      <div className={`absolute bottom-0 left-0 w-full h-20 glass rounded-t-3xl flex justify-around items-center px-4 z-30 transition-transform duration-300 ${currentView === 'bda' ? 'translate-y-full' : ''}`}>
        <div onClick={() => setCurrentView('sift')} className={`flex flex-col items-center p-2 cursor-pointer ${currentView === 'sift' ? 'text-[#a88f7d]' : 'text-gray-400'}`}>
          <House className="w-6 h-6 mb-1" /><span className="text-[10px] font-bold">الرئيسية</span>
        </div>
        <div onClick={() => setCurrentView('beddel')} className={`flex flex-col items-center p-2 cursor-pointer ${(currentView === 'beddel' || currentView === 'chouf') ? 'text-[#a88f7d]' : 'text-gray-400'}`}>
          <LayoutGrid className="w-6 h-6 mb-1" /><span className="text-[10px] font-bold">تصاميم</span>
        </div>
        <div onClick={() => setCurrentView('profil')} className={`flex flex-col items-center p-2 cursor-pointer ${currentView === 'profil' ? 'text-[#a88f7d]' : 'text-gray-400'}`}>
          <User className="w-6 h-6 mb-1" /><span className="text-[10px] font-bold">بروفايل</span>
        </div>
      </div>
      <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 w-32 h-1 bg-black rounded-full z-40"></div>

      {/* ════════ BOTTOM SHEET OVERLAY ════════ */}
      <div
        className={`absolute inset-0 bg-black/40 z-40 transition-opacity duration-300 ${bottomSheet.isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={closeBottomSheet}
      />

      {/* ════════ BOTTOM SHEET ════════ */}
      <div className={`absolute bottom-0 left-0 w-full bg-[#F5EFEB] rounded-t-[30px] z-50 transition-transform duration-300 ${bottomSheet.isOpen ? 'translate-y-0' : 'translate-y-full'} shadow-[0_-10px_40px_rgba(0,0,0,0.12)] ${bottomSheet.type === 'audio' ? 'max-h-[60vh]' : 'max-h-[88vh]'} flex flex-col`}>
        <div className="w-full flex justify-center pt-3 pb-2 flex-shrink-0">
          <div className="w-12 h-1.5 bg-gray-300 rounded-full"></div>
        </div>
        <div className="p-5 overflow-y-auto flex-1">

          {/* UPLOAD SHEET */}
          {bottomSheet.type === 'upload' && (
            <>
              <h3 className="text-xl font-bold text-center mb-2">صيفت تصويرة</h3>
              <p className="text-center text-xs text-gray-400 mb-5">يمكن تختار تصويرة أو أكثر في نفس الوقت</p>
              <div className="space-y-3">
                <label className="w-full glass rounded-2xl p-4 flex items-center justify-center gap-3 cursor-pointer active:bg-gray-100">
                  <Camera className="w-6 h-6 text-[#a88f7d]" />
                  <span className="font-bold">صور بالكاميرا</span>
                  <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleMultiImageUpload} />
                </label>
                <label className="w-full glass rounded-2xl p-4 flex items-center justify-center gap-3 cursor-pointer active:bg-gray-100">
                  <ImageIcon className="w-6 h-6 text-[#a88f7d]" />
                  <span className="font-bold">ختار من الكالري</span>
                  <input type="file" accept="image/*" multiple className="hidden" ref={multiFileInputRef} onChange={handleMultiImageUpload} />
                </label>
              </div>
            </>
          )}

          {/* TEXT SHEET */}
          {bottomSheet.type === 'text' && (
            <>
              <h3 className="text-xl font-bold text-center mb-4">كتب ستيل</h3>
              <textarea
                id="prompt-text-input"
                defaultValue={prompt}
                className="w-full h-32 rounded-2xl p-4 border border-gray-300 focus:outline-none focus:border-[#a88f7d] bg-white font-[Cairo] text-right"
                placeholder="مثال: بغيت لهاذ الفضاء نوع مناسب وتفاصيل عملية على حساب الاحتياج المغربي (الألوان، التخزين، الإضاءة...)"
                dir="rtl"
              />
              <button onClick={savePromptText} className="w-full bg-[#a88f7d] text-white font-bold py-4 rounded-full mt-4 active:scale-95 transition-transform">حفظ</button>
            </>
          )}

          {/* AUDIO SHEET */}
          {bottomSheet.type === 'audio' && (
            <>
              <h3 className="text-xl font-bold text-center mb-6">هضر</h3>
              {audioError && (
                <p className="text-xs text-red-500 text-center mb-4 font-bold">{audioError}</p>
              )}
              <div className="flex items-center justify-between bg-white rounded-full p-2 shadow-sm border border-gray-100 mb-6">
                <div className="flex items-center space-x-3 px-3 w-full">
                  {!isRecording ? (
                    <span className="text-gray-400 flex-1 text-sm font-bold">كليك على الميكرو باش تبدا التسجيل</span>
                  ) : (
                    <>
                      <div className="flex items-center space-x-2 flex-1">
                        <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></div>
                        <span className="text-gray-700 font-bold text-sm">{Math.floor(recordingTime / 60)}:{recordingTime % 60 < 10 ? `0${recordingTime % 60}` : recordingTime % 60}</span>
                        <div className="flex items-center space-x-1 h-6 mr-4">
                          {[3, 5, 4, 6, 3].map((h, i) => (
                            <div key={i} className="w-1 bg-gray-400 rounded-full animate-pulse" style={{ height: `${h * 4}px` }}></div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
                <div className="flex items-center space-x-1">
                  {isRecording && (
                    <button onClick={cancelRecording} className="w-10 h-10 rounded-full text-red-500 flex items-center justify-center">
                      <Trash2 className="w-5 h-5" />
                    </button>
                  )}
                  <button onClick={toggleRecording} className={`w-12 h-12 rounded-full text-white flex items-center justify-center shadow-md transition-all duration-300 active:scale-95 ${isRecording ? 'bg-[#128C7E]' : 'bg-[#25D366]'}`}>
                    {isRecording ? <Send className="w-5 h-5" /> : <Mic className="w-6 h-6" />}
                  </button>
                </div>
              </div>

              <div className="space-y-2 pb-4 max-h-[60vh] overflow-y-auto pr-1">
                <p className="text-sm font-bold text-gray-700">التسجيلات</p>
                {audioClips.length > 0 ? (
                  audioClips.map((clip, idx) => (
                    <div key={clip.id} className="bg-white rounded-2xl p-3 border border-gray-100 shadow-sm">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-bold text-gray-700">تسجيل {audioClips.length - idx} - {Math.floor(clip.duration / 60)}:{clip.duration % 60 < 10 ? `0${clip.duration % 60}` : clip.duration % 60}</p>
                        <button
                          onClick={() => deleteAudioClip(clip.id)}
                          className="w-7 h-7 rounded-full bg-red-50 text-red-500 flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <audio controls src={clip.url} className="w-full h-10" preload="metadata" />
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-gray-400">مازال ما سجلتي حتى صوت.</p>
                )}
              </div>
            </>
          )}

          {/* QLEB SHEET */}
          {bottomSheet.type === 'qleb' && (
            <>
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="text-xl font-bold">قلب تصاور</h3>
                  <p className="text-xs text-gray-400">اختار صور إلهام وخزنها عندك</p>
                </div>
                <button
                  onClick={() => setIsQlebFilterPopupOpen(true)}
                  className="bg-white border border-[#a88f7d]/25 text-[#7c6758] px-3 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-transform"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" /> فلترة
                  {qlebActiveFilterCount > 0 && (
                    <span className="w-5 h-5 rounded-full bg-[#a88f7d] text-white text-[10px] inline-flex items-center justify-center">
                      {qlebActiveFilterCount}
                    </span>
                  )}
                </button>
              </div>
              {uploadedImages.length > 0 ? (
                <>
                  {uploadedImages.length > 1 && (
                    <div className="mb-4">
                      <p className="text-sm font-bold text-gray-700 mb-2 px-1">تصاورك المحملة</p>
                      <div className="grid grid-cols-4 gap-2 mb-4">
                        {uploadedImages.map((img, idx) => (
                          <div key={img.id} onClick={() => setQlebImageIndex(idx)} className={`relative rounded-xl overflow-hidden aspect-square cursor-pointer transition-all ${qlebImageIndex === idx ? 'ring-2 ring-[#a88f7d] scale-105 shadow-md' : 'opacity-60'}`}>
                            <img src={img.url} className="w-full h-full object-cover" alt="" />
                            {qlebImageIndex === idx && (
                              <div className="absolute inset-0 bg-[#a88f7d]/20 flex items-center justify-center">
                                <Check className="w-5 h-5 text-[#a88f7d] drop-shadow-lg" />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {savedInspirations.length > 0 && (
                    <div className="mb-4">
                      <p className="text-sm font-bold text-gray-700 mb-2 px-1">إلهامي المحفوظ ({savedInspirations.length})</p>
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {savedInspirations.map((item) => (
                          <button
                            key={item.id}
                            onClick={() => setPreviewModal({ isOpen: true, url: item.url, sourceIndex: qlebImageIndex ?? activeImageIndex, keyword: item.keyword })}
                            className="relative flex-shrink-0 w-20 h-20 rounded-xl overflow-hidden active:scale-95 transition-transform"
                          >
                            <img src={item.url} className="w-full h-full object-cover" alt={item.keyword} loading="lazy" />
                            <span className="absolute bottom-1 right-1 bg-black/55 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                              {toArabicLabel(item.keyword)}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <p className="text-sm font-bold text-gray-700 mb-3 px-1">اختار صور للإلهام</p>
                  {isQlebCatalogLoading && (
                    <div className="bg-white/70 rounded-2xl px-4 py-6 text-center text-sm font-bold text-[#7c6758] mb-3">
                      كنوجد داتا التصاور...
                    </div>
                  )}
                  {qlebCatalogError && (
                    <div className="bg-red-50 border border-red-200 rounded-2xl px-4 py-4 mb-3">
                      <p className="text-xs text-red-600 font-bold text-center">{qlebCatalogError}</p>
                      <button
                        onClick={() => void loadQlebCatalog()}
                        className="mx-auto mt-3 block text-xs bg-red-500 text-white font-bold px-4 py-2 rounded-full"
                      >
                        عاود حاول
                      </button>
                    </div>
                  )}
                  {!isQlebCatalogLoading && !qlebCatalogError && (
                    <div className="grid grid-cols-2 gap-3 pb-4">
                      {qlebVisibleItems.map((item) => (
                        <div
                          key={item.id}
                          onClick={() => setPreviewModal({ isOpen: true, url: item.imageUrl, sourceIndex: qlebImageIndex ?? activeImageIndex, keyword: item.keyword })}
                          className="relative rounded-2xl overflow-hidden cursor-pointer active:scale-95 transition-transform shadow-sm hover:scale-[1.02]"
                        >
                          <img src={item.imageUrl} className="w-full h-28 object-cover" alt={item.style} loading="lazy" />
                          <div className="absolute top-2 left-2 bg-[#a88f7d] text-white rounded-full px-2 py-0.5 text-[10px] font-bold">
                            {toArabicLabel(item.keyword)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {!isQlebCatalogLoading && !qlebCatalogError && qlebHasMoreItems && (
                    <div ref={qlebLoadMoreRef} className="py-4 text-center text-xs font-bold text-[#a88f7d]">
                      كنحملو المزيد...
                    </div>
                  )}
                  {!isQlebCatalogLoading && !qlebCatalogError && filteredQlebItems.length === 0 && (
                    <p className="text-xs text-center text-gray-500 py-8">ما لقيناش نتائج بهاد الفلترة. بدّل الفلترة وجرب.</p>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <div className="w-16 h-16 rounded-full bg-[#EADDCD] flex items-center justify-center mb-4">
                    <Camera className="w-8 h-8 text-[#a88f7d]" />
                  </div>
                  <p className="font-bold text-gray-700">ما عندكش تصاور محملة</p>
                  <p className="text-xs text-gray-400 mt-1">صيفت تصويرة أولاً باش تقدر تقلب</p>
                  <button onClick={() => { closeBottomSheet(); setTimeout(() => openBottomSheet('upload'), 350); }} className="mt-4 bg-[#a88f7d] text-white font-bold py-3 px-6 rounded-full active:scale-95 transition-transform text-sm">
                    صيفت دابا
                  </button>
                </div>
              )}
            </>
          )}

          {/* OPTIONS SHEET */}
          {bottomSheet.type === 'options' && (
            <>
              <h3 className="text-xl font-bold text-center mb-1">{bottomSheet.title}</h3>
              <p className="text-center text-xs text-gray-400 mb-5">اختر الأنسب ليك — تقدر تبدل وقت ما بغيتي</p>
              <div className="grid grid-cols-3 gap-3 pb-8">
                {bottomSheet.options.map((opt) => {
                  const isSelected = featureSelections[bottomSheet.targetKey]?.id === opt.id;
                  return (
                    <OptionCard
                      key={opt.id}
                      opt={opt}
                      isSelected={isSelected}
                      onSelect={() => selectFeature(opt)}
                    />
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {isQlebFilterPopupOpen && (
        <div className="absolute inset-0 z-[70] bg-black/35 flex items-end" onClick={() => setIsQlebFilterPopupOpen(false)}>
          <div
            className="w-full max-h-[78vh] bg-[#F8F3EF] rounded-t-[28px] p-4 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto mb-3"></div>
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-bold text-base">فلترة قلب تصاور</h4>
              <button
                onClick={() => setQlebFilters(EMPTY_QLEB_FILTERS)}
                className="text-xs font-bold text-[#a88f7d]"
              >
                مسح الكل
              </button>
            </div>

            <p className="text-[11px] font-bold text-gray-500 mb-2">الفضاء</p>
            <div className="bg-white rounded-xl border border-gray-200 px-3 py-2 mb-3 flex items-center justify-between">
              <span className="text-xs font-bold text-gray-700">الفلترة دابا مرتبطة بنوع الفضاء المختار</span>
              <span className="text-xs font-bold text-[#a88f7d]">{toArabicLabel(qlebContextKeyword || qlebFilters.keyword || 'غير محدد')}</span>
            </div>

            <p className="text-[11px] font-bold text-gray-500 mb-2">الستايل</p>
            <div className="flex gap-2 overflow-x-auto pb-2 mb-3">
              {qlebStyleOptions.map((value) => (
                <button
                  key={value}
                  onClick={() => setQlebFilters((prev) => ({ ...prev, style: prev.style === value ? '' : value }))}
                  className={`whitespace-nowrap px-3 py-2 rounded-full text-xs font-bold border ${qlebFilters.style === value ? 'bg-[#a88f7d] text-white border-[#a88f7d]' : 'bg-white text-gray-700 border-gray-200'}`}
                >
                  {toArabicLabel(value)}
                </button>
              ))}
            </div>

            <p className="text-[11px] font-bold text-gray-500 mb-2">اللون</p>
            <div className="flex gap-2 overflow-x-auto pb-2 mb-3">
              {qlebColorOptions.map((value) => (
                <button
                  key={value}
                  onClick={() => setQlebFilters((prev) => ({ ...prev, color: prev.color === value ? '' : value }))}
                  className={`whitespace-nowrap px-3 py-2 rounded-full text-xs font-bold border ${qlebFilters.color === value ? 'bg-[#a88f7d] text-white border-[#a88f7d]' : 'bg-white text-gray-700 border-gray-200'}`}
                >
                  {toArabicLabel(value)}
                </button>
              ))}
            </div>

            <div className="mb-4">
              <p className="text-[11px] font-bold text-gray-500 mb-2">الحجم</p>
              <select
                value={qlebFilters.size}
                onChange={(e) => setQlebFilters((prev) => ({ ...prev, size: e.target.value }))}
                className="w-full bg-white border border-gray-200 rounded-xl h-10 px-3 text-xs font-bold"
              >
                <option value="">كل الأحجام</option>
                {qlebSizeOptions.map((value) => <option key={value} value={value}>{toArabicLabel(value)}</option>)}
              </select>
            </div>

            <button
              onClick={() => setIsQlebFilterPopupOpen(false)}
              className="w-full bg-[#a88f7d] text-white font-bold rounded-full py-3"
            >
              عرض النتائج ({filteredQlebItems.length})
            </button>
          </div>
        </div>
      )}

      {/* ════════ PREVIEW MODAL ════════ */}
      {previewModal.isOpen && (
        <div className="fixed inset-0 z-[100] bg-black">
          <img
            src={previewModal.url}
            className="h-full w-full object-cover"
            alt="معاينة"
            style={{ animation: 'previewPop 240ms ease-out' }}
          />

          <button
            onClick={() => setPreviewModal({ isOpen: false, url: '', sourceIndex: -1, keyword: '' })}
            className="absolute top-4 right-4 z-10 w-11 h-11 rounded-full bg-black/55 text-white flex justify-center items-center"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/80 via-black/35 to-transparent">
            <button
              onClick={() => saveQlebInspiration(previewModal.url, previewModal.keyword)}
              className="w-full bg-[#a88f7d] text-white font-bold py-4 rounded-full active:scale-95 transition-transform flex items-center justify-center gap-2"
            >
              <BookmarkPlus className="w-4 h-4" />
              حفظ فالإلهام
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
