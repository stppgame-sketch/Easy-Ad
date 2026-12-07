import { DEFAULT_AVATAR } from './codec';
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

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export interface AvatarPreset {
  id: string;
  label: string;
  emoji: string;
  config: AvatarConfig;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'promoFairy',
    label: '홍보 요정',
    emoji: '📢',
    config: { ...DEFAULT_AVATAR },
  },
  {
    id: 'cafeOwner',
    label: '카페 사장님',
    emoji: '☕',
    config: {
      v: 1,
      skinColor: 'porcelain',
      hairStyle: 'bob',
      hairColor: 'caramel',
      eyeStyle: 'sparkle',
      eyeColor: 'cocoa',
      eyebrowStyle: 'natural',
      noseStyle: 'button',
      mouthStyle: 'smile',
      blushLevel: 1,
      topStyle: 'apron',
      topColor: 'mintCafe',
      topBadge: 'coffee',
      bottomStyle: 'slacks',
      bottomColor: 'cream',
      faceAccessory: 'roundGlasses',
      headAccessory: 'beret',
      handProp: 'coffee',
      bgColor: 'mintShop',
    },
  },
  {
    id: 'bakeryChef',
    label: '베이커리 셰프',
    emoji: '🥖',
    config: {
      v: 1,
      skinColor: 'peach',
      hairStyle: 'ponytail',
      hairColor: 'espresso',
      eyeStyle: 'happy',
      eyeColor: 'cocoa',
      eyebrowStyle: 'cheerful',
      noseStyle: 'rounded',
      mouthStyle: 'bigSmile',
      blushLevel: 2,
      topStyle: 'chefCoat',
      topColor: 'cloudWhite',
      topBadge: 'bread',
      bottomStyle: 'cargo',
      bottomColor: 'charcoal',
      faceAccessory: 'none',
      headAccessory: 'chefHat',
      handProp: 'baguette',
      bgColor: 'warmCream',
    },
  },
  {
    id: 'shopMaster',
    label: '동네 가게 사장님',
    emoji: '🛍️',
    config: {
      v: 1,
      skinColor: 'warm',
      hairStyle: 'shortFluffy',
      hairColor: 'espresso',
      eyeStyle: 'starry',
      eyeColor: 'sapphire',
      eyebrowStyle: 'thick',
      noseStyle: 'button',
      mouthStyle: 'bigSmile',
      blushLevel: 1,
      topStyle: 'tshirt',
      topColor: 'megaBlue',
      topBadge: 'star',
      bottomStyle: 'shorts',
      bottomColor: 'denim',
      faceAccessory: 'none',
      headAccessory: 'cap',
      handProp: 'shopBag',
      bgColor: 'sunshine',
    },
  },
  {
    id: 'beautyDirector',
    label: '뷰티샵 원장님',
    emoji: '✨',
    config: {
      v: 1,
      skinColor: 'porcelain',
      hairStyle: 'longWave',
      hairColor: 'rose',
      eyeStyle: 'wink',
      eyeColor: 'violet',
      eyebrowStyle: 'arched',
      noseStyle: 'soft',
      mouthStyle: 'cat',
      blushLevel: 2,
      topStyle: 'blazer',
      topColor: 'lavender',
      topBadge: 'heart',
      bottomStyle: 'skirt',
      bottomColor: 'cloudWhite',
      faceAccessory: 'blushHeart',
      headAccessory: 'headband',
      handProp: 'phone',
      bgColor: 'peachGlow',
    },
  },
  {
    id: 'nightMarket',
    label: '야시장 푸드트럭',
    emoji: '🌙',
    config: {
      v: 1,
      skinColor: 'honey',
      hairStyle: 'sidePart',
      hairColor: 'navy',
      eyeStyle: 'calm',
      eyeColor: 'amber',
      eyebrowStyle: 'natural',
      noseStyle: 'soft',
      mouthStyle: 'smirk',
      blushLevel: 0,
      topStyle: 'hoodie',
      topColor: 'apricot',
      topBadge: 'megaphone',
      bottomStyle: 'jogger',
      bottomColor: 'charcoal',
      faceAccessory: 'sunglasses',
      headAccessory: 'headset',
      handProp: 'megaphone',
      bgColor: 'nightPop',
    },
  },
];

export interface RandomizeOptions {
  /** 'balanced' keeps accessories tasteful (default); 'wild' randomizes every slot equally */
  mode?: 'balanced' | 'wild';
  /** Keep current skin/hair if user only wants outfit/expression shuffle */
  keepIdentity?: boolean;
  base?: AvatarConfig;
}

/**
 * Generates a randomized avatar config.
 * Balanced mode ensures clean, appealing combinations for small business profiles.
 */
export function randomizeAvatar(options: RandomizeOptions = {}): AvatarConfig {
  const mode = options.mode ?? 'balanced';
  const base = options.base ?? DEFAULT_AVATAR;

  const faceAcc = mode === 'balanced' && Math.random() < 0.55
    ? 'none'
    : pick(FACE_ACC_OPTIONS).id;

  const headAcc = mode === 'balanced' && Math.random() < 0.5
    ? 'none'
    : pick(HEAD_ACC_OPTIONS).id;

  const handProp = mode === 'balanced' && Math.random() < 0.25
    ? 'none'
    : pick(HAND_PROP_OPTIONS).id;

  const topColor = pick(CLOTHING_PALETTE).id;
  let bottomColor = pick(CLOTHING_PALETTE).id;
  if (mode === 'balanced' && bottomColor === topColor) {
    bottomColor = pick(['denim', 'charcoal', 'cream', 'cloudWhite'] as const);
  }

  return {
    v: 1,
    skinColor: options.keepIdentity ? base.skinColor : pick(SKIN_PALETTE).id,
    hairStyle: options.keepIdentity ? base.hairStyle : pick(HAIR_OPTIONS).id,
    hairColor: options.keepIdentity ? base.hairColor : pick(HAIR_PALETTE).id,
    eyeStyle: pick(EYE_OPTIONS).id,
    eyeColor: pick(EYE_COLOR_PALETTE).id,
    eyebrowStyle: pick(EYEBROW_OPTIONS).id,
    noseStyle: pick(NOSE_OPTIONS).id,
    mouthStyle: pick(MOUTH_OPTIONS).id,
    blushLevel: pick([1, 2, 1, 2, 0] as const),
    topStyle: pick(TOP_OPTIONS).id,
    topColor,
    topBadge: pick(TOP_BADGE_OPTIONS).id,
    bottomStyle: pick(BOTTOM_OPTIONS).id,
    bottomColor,
    faceAccessory: faceAcc,
    headAccessory: headAcc,
    handProp,
    bgColor: pick(BG_THEMES).id,
  };
}
