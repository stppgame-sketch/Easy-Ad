import type { AdType, AdTypeFilter } from '../../types/ad';

export const AD_TYPE_LABELS: Record<AdType, string> = {
  personal: '개인',
  business: '소상공인',
  company: '기업',
};

// 글쓰기에서 고르는 종류 (전체 제외)
export const AD_TYPE_OPTIONS: { id: AdType; label: string }[] = (
  Object.keys(AD_TYPE_LABELS) as AdType[]
).map((id) => ({ id, label: AD_TYPE_LABELS[id] }));

// 홈 화면 탭
export const AD_TYPE_TABS: { id: AdTypeFilter; label: string }[] = [
  { id: 'all', label: '전체' },
  ...AD_TYPE_OPTIONS,
];

export const TITLE_MAX = 100;
export const BODY_MAX = 3000;
export const CONTACT_MAX = 100;
export const MAX_PHOTOS = 5;
