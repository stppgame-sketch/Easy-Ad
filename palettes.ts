import type {
  BottomStyle,
  EyeStyle,
  EyebrowStyle,
  FaceAccessory,
  HairStyle,
  HeadAccessory,
  HandProp,
  MouthStyle,
  NoseStyle,
  TopBadge,
  TopStyle,
} from './types';

export interface SkinPaletteItem {
  id: string;
  label: string;
  base: string;
  shadow: string;
  highlight: string;
  blush: string;
}

export interface HairPaletteItem {
  id: string;
  label: string;
  base: string;
  dark: string;
  shine: string;
}

export interface ColorItem {
  id: string;
  label: string;
  value: string;
  dark?: string;
  light?: string;
}

export interface BgThemeItem {
  id: string;
  label: string;
  top: string;
  bottom: string;
  accent: string;
}

export const SKIN_PALETTE: SkinPaletteItem[] = [
  { id: 'porcelain', label: '맑은 우유빛', base: '#FFE7D9', shadow: '#F3C5B0', highlight: '#FFF4ED', blush: '#FF8A95' },
  { id: 'peach', label: '복숭아빛', base: '#FFD9C4', shadow: '#EBB094', highlight: '#FFECDF', blush: '#FF7B89' },
  { id: 'warm', label: '따뜻한 베이지', base: '#F5C6A5', shadow: '#D99E7B', highlight: '#FFE0C9', blush: '#F47682' },
  { id: 'honey', label: '건강한 허니', base: '#E5AE87', shadow: '#C3855E', highlight: '#F6CAAB', blush: '#E56D78' },
  { id: 'tan', label: '선탠 골드', base: '#CF9268', shadow: '#A86E47', highlight: '#E5AE87', blush: '#D86772' },
  { id: 'caramel', label: '카라멜', base: '#B2744D', shadow: '#895333', highlight: '#C98E67', blush: '#C85E6B' },
  { id: 'cocoa', label: '딥 코코아', base: '#8B5437', shadow: '#653821', highlight: '#A86E4E', blush: '#B45568' },
];

export const HAIR_PALETTE: HairPaletteItem[] = [
  { id: 'chestnut', label: '밤색 브라운', base: '#6D422E', dark: '#462619', shine: '#9E6B50' },
  { id: 'espresso', label: '에스프레소 블랙', base: '#2D2A32', dark: '#18161C', shine: '#575263' },
  { id: 'caramel', label: '카라멜 골드', base: '#B8783D', dark: '#875121', shine: '#E2A668' },
  { id: 'blonde', label: '허니 블론드', base: '#E6BD6A', dark: '#BA8F3E', shine: '#FFE099' },
  { id: 'ash', label: '애쉬 그레이', base: '#7B8291', dark: '#545A68', shine: '#A8B0C2' },
  { id: 'rose', label: '로즈 핑크', base: '#DF7A99', dark: '#AD4D6B', shine: '#F9A9C2' },
  { id: 'coral', label: '코랄 오렌지', base: '#E8734A', dark: '#B64B28', shine: '#FFA280' },
  { id: 'navy', label: '미드나잇 블루', base: '#2C4373', dark: '#19294B', shine: '#5270AC' },
  { id: 'mint', label: '민트 소다', base: '#4BAFA0', dark: '#2E8074', shine: '#83D6CA' },
  { id: 'lavender', label: '라벤더', base: '#8E73C8', dark: '#634A9A', shine: '#B9A3EB' },
  { id: 'burgundy', label: '와인 버건디', base: '#7E2E46', dark: '#53192B', shine: '#AD536E' },
  { id: 'silver', label: '실버 화이트', base: '#D8DDE6', dark: '#A4ACB9', shine: '#FFFFFF' },
];

export const EYE_COLOR_PALETTE: ColorItem[] = [
  { id: 'cocoa', label: '딥 브라운', value: '#4B281B', dark: '#27110A', light: '#8A543C' },
  { id: 'charcoal', label: '블랙', value: '#23262F', dark: '#0E1015', light: '#555C6E' },
  { id: 'sapphire', label: '사파이어 블루', value: '#2665C8', dark: '#14397B', light: '#66A6FF' },
  { id: 'emerald', label: '에메랄드 그린', value: '#278A68', dark: '#13523C', light: '#62C8A2' },
  { id: 'amber', label: '호박 골드', value: '#B97822', dark: '#75460B', light: '#F0B655' },
  { id: 'violet', label: '바이올렛', value: '#6E46B8', dark: '#3F2178', light: '#A882EF' },
  { id: 'hazel', label: '헤이즐', value: '#7C6233', dark: '#4B3A1B', light: '#B49456' },
  { id: 'berry', label: '베리 핑크', value: '#B5426E', dark: '#731F40', light: '#EC7BA5' },
];

export const CLOTHING_PALETTE: ColorItem[] = [
  { id: 'cloudWhite', label: '클라우드 화이트', value: '#F5F8FC', dark: '#D5DFEC', light: '#FFFFFF' },
  { id: 'megaBlue', label: '홍보 블루', value: '#2563EB', dark: '#1D4ED8', light: '#60A5FA' },
  { id: 'skyBlue', label: '스카이 블루', value: '#38BDF8', dark: '#0284C7', light: '#BAE6FD' },
  { id: 'mintCafe', label: '카페 민트', value: '#2EC4B6', dark: '#1A8F84', light: '#7CE8DD' },
  { id: 'apricot', label: '살구 피치', value: '#FB923C', dark: '#EA580C', light: '#FDBA74' },
  { id: 'cherry', label: '체리 레드', value: '#EF4444', dark: '#B91C1C', light: '#FCA5A5' },
  { id: 'mustard', label: '머스타드 옐로', value: '#F59E0B', dark: '#B45309', light: '#FCD34D' },
  { id: 'olive', label: '올리브 그린', value: '#4D7C0F', dark: '#365314', light: '#84CC16' },
  { id: 'lavender', label: '라벤더', value: '#8B5CF6', dark: '#6D28D9', light: '#C4B5FD' },
  { id: 'denim', label: '데님 인디고', value: '#334E7B', dark: '#1E3256', light: '#5C7DB3' },
  { id: 'charcoal', label: '차콜 블랙', value: '#2B303A', dark: '#161920', light: '#4E5666' },
  { id: 'cream', label: '크림 베이지', value: '#E8D9C5', dark: '#C4AF94', light: '#FAF2E6' },
];

export const BG_THEMES: BgThemeItem[] = [
  { id: 'skyCity', label: '맑은 홍보 하늘', top: '#4CA8FF', bottom: '#B8E5FF', accent: '#FFE066' },
  { id: 'sunshine', label: '따뜻한 햇살', top: '#FFB347', bottom: '#FFE8A3', accent: '#FFFFFF' },
  { id: 'mintShop', label: '산뜻 민트샵', top: '#3CC6B7', bottom: '#C7F5EE', accent: '#FFE66D' },
  { id: 'peachGlow', label: '러블리 피치', top: '#FF8599', bottom: '#FFD7DF', accent: '#FFF3B0' },
  { id: 'lavender', label: '파스텔 라벤더', top: '#8E7BFF', bottom: '#E2DCFF', accent: '#FFE270' },
  { id: 'studio', label: '깔끔 스튜디오', top: '#E9EFF7', bottom: '#F8FAFC', accent: '#3B82F6' },
  { id: 'nightPop', label: '네온 야시장', top: '#1E2952', bottom: '#394D8F', accent: '#38BDF8' },
  { id: 'warmCream', label: '베이커리 크림', top: '#E7B98A', bottom: '#FFF3E2', accent: '#D97706' },
];

export const EYE_OPTIONS: { id: EyeStyle; label: string }[] = [
  { id: 'sparkle', label: '초롱 반짝' },
  { id: 'wink', label: '상큼 윙크' },
  { id: 'happy', label: '반달 웃음' },
  { id: 'starry', label: '별빛 눈' },
  { id: 'gentle', label: '순한 눈' },
  { id: 'calm', label: '차분한 눈' },
];

export const EYEBROW_OPTIONS: { id: EyebrowStyle; label: string }[] = [
  { id: 'natural', label: '자연 눈썹' },
  { id: 'cheerful', label: '발랄 아치' },
  { id: 'arched', label: '깔끔 아치' },
  { id: 'thick', label: '도톰 눈썹' },
  { id: 'gentle', label: '순한 일자' },
];

export const NOSE_OPTIONS: { id: NoseStyle; label: string }[] = [
  { id: 'button', label: '동글 입체코' },
  { id: 'soft', label: '은은한 코' },
  { id: 'rounded', label: '도톰 코' },
  { id: 'tiny', label: '작은 점코' },
];

export const MOUTH_OPTIONS: { id: MouthStyle; label: string }[] = [
  { id: 'bigSmile', label: '활짝 웃음' },
  { id: 'smile', label: '상큼 미소' },
  { id: 'cat', label: '고양이 입' },
  { id: 'cheer', label: '감탄 와!' },
  { id: 'smirk', label: '자신감 미소' },
  { id: 'gentle', label: '잔잔 미소' },
];

export const HAIR_OPTIONS: { id: HairStyle; label: string }[] = [
  { id: 'highBun', label: '올림 당고머리' },
  { id: 'bob', label: 'C컬 단발' },
  { id: 'longWave', label: '긴 웨이브' },
  { id: 'ponytail', label: '포니테일' },
  { id: 'shortFluffy', label: '볼륨 숏컷' },
  { id: 'sidePart', label: '댄디 가르마' },
  { id: 'twinBuns', label: '양갈래 만두' },
  { id: 'curlyPerm', label: '복슬 펌' },
];

export const TOP_OPTIONS: { id: TopStyle; label: string }[] = [
  { id: 'hoodie', label: '후드티' },
  { id: 'apron', label: '사장님 앞치마' },
  { id: 'tshirt', label: '라운드 티' },
  { id: 'blazer', label: '깔끔 자켓' },
  { id: 'chefCoat', label: '셰프복' },
  { id: 'knit', label: '포근 니트' },
];

export const TOP_BADGE_OPTIONS: { id: TopBadge; label: string }[] = [
  { id: 'megaphone', label: '확성기' },
  { id: 'coffee', label: '커피' },
  { id: 'bread', label: '베이커리' },
  { id: 'star', label: '별' },
  { id: 'heart', label: '하트' },
  { id: 'none', label: '없음' },
];

export const BOTTOM_OPTIONS: { id: BottomStyle; label: string }[] = [
  { id: 'jeans', label: '청바지' },
  { id: 'slacks', label: '슬랙스' },
  { id: 'skirt', label: '플레어 스커트' },
  { id: 'shorts', label: '반바지' },
  { id: 'cargo', label: '카고 팬츠' },
  { id: 'jogger', label: '조거 팬츠' },
];

export const FACE_ACC_OPTIONS: { id: FaceAccessory; label: string }[] = [
  { id: 'none', label: '없음' },
  { id: 'roundGlasses', label: '동그란 안경' },
  { id: 'squareGlasses', label: '뿔테 안경' },
  { id: 'sunglasses', label: '선글라스' },
  { id: 'blushHeart', label: '볼 하트' },
];

export const HEAD_ACC_OPTIONS: { id: HeadAccessory; label: string }[] = [
  { id: 'none', label: '없음' },
  { id: 'cap', label: '볼캡 모자' },
  { id: 'chefHat', label: '셰프 모자' },
  { id: 'beret', label: '베레모' },
  { id: 'headband', label: '귀여운 리본띠' },
  { id: 'headset', label: '마이크 헤드셋' },
];

export const HAND_PROP_OPTIONS: { id: HandProp; label: string }[] = [
  { id: 'megaphone', label: '파란 확성기' },
  { id: 'coffee', label: '테이크아웃 커피' },
  { id: 'baguette', label: '바게트 빵' },
  { id: 'shopBag', label: '쇼핑백' },
  { id: 'phone', label: '홍보 스마트폰' },
  { id: 'none', label: '없음' },
];

export function resolveSkin(id: string): SkinPaletteItem {
  return SKIN_PALETTE.find((s) => s.id === id) ?? SKIN_PALETTE[1];
}

export function resolveHairColor(id: string): HairPaletteItem {
  return HAIR_PALETTE.find((h) => h.id === id) ?? HAIR_PALETTE[0];
}

export function resolveEyeColor(id: string): ColorItem {
  return EYE_COLOR_PALETTE.find((e) => e.id === id) ?? EYE_COLOR_PALETTE[0];
}

export function resolveClothingColor(id: string): ColorItem {
  return CLOTHING_PALETTE.find((c) => c.id === id) ?? CLOTHING_PALETTE[0];
}

export function resolveBgTheme(id: string): BgThemeItem {
  return BG_THEMES.find((b) => b.id === id) ?? BG_THEMES[0];
}
