import {
  BG_THEMES,
  BOTTOM_OPTIONS,
  CLOTHING_PALETTE,
  EYEBROW_OPTIONS,
  EYE_COLOR_PALETTE,
  EYE_OPTIONS,
  FACE_ACC_OPTIONS,
  HAIR_OPTIONS,
  HAIR_PALETTE,
  HAND_PROP_OPTIONS,
  HEAD_ACC_OPTIONS,
  MOUTH_OPTIONS,
  NOSE_OPTIONS,
  SKIN_PALETTE,
  TOP_BADGE_OPTIONS,
  TOP_OPTIONS,
} from './palettes';
import type { AvatarConfig } from './types';

/** Default mascot modeled after the cheerful megaphone promo character */
export const DEFAULT_AVATAR: AvatarConfig = {
  v: 1,
  skinColor: 'peach',
  hairStyle: 'highBun',
  hairColor: 'chestnut',
  eyeStyle: 'wink',
  eyeColor: 'cocoa',
  eyebrowStyle: 'cheerful',
  noseStyle: 'button',
  mouthStyle: 'bigSmile',
  blushLevel: 2,
  topStyle: 'hoodie',
  topColor: 'cloudWhite',
  topBadge: 'megaphone',
  bottomStyle: 'jeans',
  bottomColor: 'denim',
  faceAccessory: 'none',
  headAccessory: 'none',
  handProp: 'megaphone',
  bgColor: 'skyCity',
};

const FIELD_ORDER: Array<{
  key: keyof Omit<AvatarConfig, 'v'>;
  values: string[];
}> = [
  { key: 'skinColor', values: SKIN_PALETTE.map((x) => x.id) },
  { key: 'hairStyle', values: HAIR_OPTIONS.map((x) => x.id) },
  { key: 'hairColor', values: HAIR_PALETTE.map((x) => x.id) },
  { key: 'eyeStyle', values: EYE_OPTIONS.map((x) => x.id) },
  { key: 'eyeColor', values: EYE_COLOR_PALETTE.map((x) => x.id) },
  { key: 'eyebrowStyle', values: EYEBROW_OPTIONS.map((x) => x.id) },
  { key: 'noseStyle', values: NOSE_OPTIONS.map((x) => x.id) },
  { key: 'mouthStyle', values: MOUTH_OPTIONS.map((x) => x.id) },
  { key: 'blushLevel', values: ['0', '1', '2'] },
  { key: 'topStyle', values: TOP_OPTIONS.map((x) => x.id) },
  { key: 'topColor', values: CLOTHING_PALETTE.map((x) => x.id) },
  { key: 'topBadge', values: TOP_BADGE_OPTIONS.map((x) => x.id) },
  { key: 'bottomStyle', values: BOTTOM_OPTIONS.map((x) => x.id) },
  { key: 'bottomColor', values: CLOTHING_PALETTE.map((x) => x.id) },
  { key: 'faceAccessory', values: FACE_ACC_OPTIONS.map((x) => x.id) },
  { key: 'headAccessory', values: HEAD_ACC_OPTIONS.map((x) => x.id) },
  { key: 'handProp', values: HAND_PROP_OPTIONS.map((x) => x.id) },
  { key: 'bgColor', values: BG_THEMES.map((x) => x.id) },
];

const BASE36 = '0123456789abcdefghijklmnopqrstuvwxyz';

/**
 * Normalizes partial or untrusted JSON (e.g. from Supabase) into a safe AvatarConfig.
 */
export function normalizeAvatarConfig(input?: Partial<AvatarConfig> | null): AvatarConfig {
  if (!input || typeof input !== 'object') return { ...DEFAULT_AVATAR };
  const merged: AvatarConfig = { ...DEFAULT_AVATAR, ...input, v: 1 };
  for (const field of FIELD_ORDER) {
    const val = String(merged[field.key]);
    if (!field.values.includes(val)) {
      (merged as unknown as Record<string, unknown>)[field.key] = DEFAULT_AVATAR[field.key];
    } else if (field.key === 'blushLevel') {
      merged.blushLevel = Number(val) as 0 | 1 | 2;
    }
  }
  return merged;
}

/**
 * Encodes an entire AvatarConfig into a ~21-byte compact string (e.g. "1-100101002001090010").
 * Ideal for ultra-low Supabase DB & egress usage!
 */
export function encodeAvatarCode(config: AvatarConfig): string {
  const safe = normalizeAvatarConfig(config);
  const chars = FIELD_ORDER.map((field) => {
    const idx = field.values.indexOf(String(safe[field.key]));
    return BASE36[idx >= 0 ? idx : 0] ?? '0';
  }).join('');
  return `v1_${chars}`;
}

/**
 * Decodes a compact avatar code string back into a full AvatarConfig.
 */
export function decodeAvatarCode(code?: string | null): AvatarConfig {
  if (!code || typeof code !== 'string') return { ...DEFAULT_AVATAR };
  if (code.startsWith('{')) {
    try {
      return normalizeAvatarConfig(JSON.parse(code));
    } catch {
      return { ...DEFAULT_AVATAR };
    }
  }
  if (!code.startsWith('v1_')) return { ...DEFAULT_AVATAR };
  const body = code.slice(3);
  const result: Record<string, unknown> = { v: 1 };
  FIELD_ORDER.forEach((field, pos) => {
    const ch = body[pos];
    const idx = ch ? BASE36.indexOf(ch) : -1;
    const raw = idx >= 0 && idx < field.values.length ? field.values[idx] : String(DEFAULT_AVATAR[field.key]);
    result[field.key] = field.key === 'blushLevel' ? Number(raw) : raw;
  });
  return result as unknown as AvatarConfig;
}

/** Returns byte size comparison for UI cost transparency */
export function getAvatarPayloadStats(config: AvatarConfig): {
  codeBytes: number;
  jsonBytes: number;
} {
  const code = encodeAvatarCode(config);
  const json = JSON.stringify(normalizeAvatarConfig(config));
  return {
    codeBytes: code.length,
    jsonBytes: json.length,
  };
}
