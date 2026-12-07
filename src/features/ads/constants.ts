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

// 글 끌어올림: 올린 지(또는 마지막으로 끌어올린 지) 이 시간이 지나야 다시 끌어올릴 수 있습니다.
// (서버 함수 bump_ad 의 '24 hours' 와 같아야 합니다)
export const BUMP_COOLDOWN_HOURS = 24;

// 광고 노출 기간: 올린 지(또는 끌어올린 지) 이 기간이 지나면 목록 노출이 끝납니다.
// (서버 함수 ad_ttl() 의 '10 days' 와 같아야 합니다)
export const AD_TTL_DAYS = 10;
