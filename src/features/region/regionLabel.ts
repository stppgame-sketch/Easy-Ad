import type { RegionScope, RegionSelection } from '../../types/region';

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

// 광고 목록을 거를 때 쓰는 범위 (선택 안 했으면 null = 전국)
export function regionScope(selection: RegionSelection | null): RegionScope | null {
  if (!selection) return null;
  if (selection.sigungu && selection.dong) {
    return { level: 3, code: selection.dong.code };
  }
  if (selection.sigungu) return { level: 2, code: selection.sigungu.code };
  return { level: 1, code: selection.sido.code };
}
