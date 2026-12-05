import type { IconName } from '../../../components/ui/Icon';
import type { CategoryId } from '../../../types/ad';

export interface Category {
  id: CategoryId;
  dbId: number; // Supabase categories 표의 번호
  label: string;
  icon: IconName;
  tone: string; // tokens.css 의 색 변수 이름
}

// 카테고리: 번호(dbId)와 내부 이름(id)은 기존 그대로 두고, 화면에 보이는 이름·아이콘만 새 디자인에 맞췄습니다.
// (food→동네가게, travel→모임·행사, edu→서비스, hobby→취미·재능, etc→기타, sale→할인이벤트(9번, 새로 추가))
// 화면에서 고를 수 있는 카테고리 (이 순서대로 보입니다)
export const CATEGORIES: Category[] = [
  { id: 'food', dbId: 1, label: '동네가게', icon: 'store', tone: '--peach-100' },
  { id: 'sale', dbId: 9, label: '할인이벤트', icon: 'tag', tone: '--pink-100' },
  { id: 'travel', dbId: 3, label: '모임·행사', icon: 'calendar', tone: '--pink-100' },
  { id: 'edu', dbId: 6, label: '서비스', icon: 'wrench', tone: '--sky-100' },
  { id: 'hobby', dbId: 7, label: '취미·재능', icon: 'palette', tone: '--lavender-100' },
  { id: 'etc', dbId: 8, label: '기타', icon: 'grid', tone: '--lavender-100' },
];

// 더 이상 고를 수 없지만, 예전에 올라온 광고의 이름·아이콘을 보여주려고 남겨 둔 카테고리 (번호는 그대로)
const LEGACY_CATEGORIES: Category[] = [
  { id: 'market', dbId: 2, label: '중고거래', icon: 'bag', tone: '--yellow-100' },
  { id: 'job', dbId: 5, label: '일자리', icon: 'briefcase', tone: '--peach-100' },
  { id: 'realty', dbId: 4, label: '부동산', icon: 'building', tone: '--sky-100' },
];

const ALL_CATEGORIES: Category[] = [...CATEGORIES, ...LEGACY_CATEGORIES];
const FALLBACK = CATEGORIES[CATEGORIES.length - 1];

export const getCategory = (id: CategoryId): Category =>
  ALL_CATEGORIES.find((category) => category.id === id) ?? FALLBACK;

export const categoryByDbId = (dbId: number): Category =>
  ALL_CATEGORIES.find((category) => category.dbId === dbId) ?? FALLBACK;

export const dbIdFromCategory = (id: CategoryId): number => getCategory(id).dbId;
