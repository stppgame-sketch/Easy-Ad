import type { IconName } from '../../../components/ui/Icon';
import type { CategoryId } from '../../../types/ad';

export interface Category {
  id: CategoryId;
  dbId: number; // Supabase categories 표의 번호
  label: string;
  icon: IconName;
  tone: string; // tokens.css 의 색 변수 이름
}

export const CATEGORIES: Category[] = [
  { id: 'food', dbId: 1, label: '맛집', icon: 'utensils', tone: '--peach-100' },
  { id: 'market', dbId: 2, label: '생활·중고', icon: 'bag', tone: '--sky-100' },
  { id: 'travel', dbId: 3, label: '여행', icon: 'plane', tone: '--mint-100' },
  { id: 'realty', dbId: 4, label: '부동산', icon: 'building', tone: '--yellow-100' },
  { id: 'job', dbId: 5, label: '알바', icon: 'briefcase', tone: '--peach-100' },
  { id: 'edu', dbId: 6, label: '교육', icon: 'book', tone: '--lavender-100' },
  { id: 'hobby', dbId: 7, label: '취미', icon: 'smile', tone: '--pink-100' },
  { id: 'etc', dbId: 8, label: '기타', icon: 'dots', tone: '--lavender-100' },
];

const FALLBACK = CATEGORIES[CATEGORIES.length - 1];

export const getCategory = (id: CategoryId): Category =>
  CATEGORIES.find((category) => category.id === id) ?? FALLBACK;

export const categoryByDbId = (dbId: number): Category =>
  CATEGORIES.find((category) => category.dbId === dbId) ?? FALLBACK;

export const dbIdFromCategory = (id: CategoryId): number => getCategory(id).dbId;
