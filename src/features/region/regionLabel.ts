import type { RegionSelection } from '../../types/region';

export const DEFAULT_REGION_LABEL = '전국';

// 화면 위쪽에 보여줄 짧은 지역 이름 (예: "강남구 역삼동")
export function regionLabel(selection: RegionSelection | null): string {
  if (!selection) return DEFAULT_REGION_LABEL;
  const { sido, sigungu, dong } = selection;
  if (sigungu && dong) return `${sigungu.name} ${dong.name}`;
  if (sigungu) return sigungu.name;
  return sido.name;
}

// 광고를 찾거나 저장할 때 쓸 "가장 세부적인" 지역 코드
export function regionCode(selection: RegionSelection | null): string | null {
  if (!selection) return null;
  return (selection.dong ?? selection.sigungu ?? selection.sido).code;
}
