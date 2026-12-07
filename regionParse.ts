import type { RegionPick, RegionSelection } from '../../types/region';

function pickOf(value: unknown): RegionPick | null {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  if (typeof v.code !== 'string' || typeof v.name !== 'string') return null;
  return { code: v.code, name: v.name };
}

// DB 에 저장된 지역 정보(관심 지역)를 안전하게 읽습니다. 모양이 맞지 않으면 null (= 전국).
export function parseRegionSelection(value: unknown): RegionSelection | null {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  const sido = pickOf(v.sido);
  if (!sido) return null;
  const result: RegionSelection = { sido };
  const sigungu = pickOf(v.sigungu);
  if (sigungu) {
    result.sigungu = sigungu;
    const dong = pickOf(v.dong);
    if (dong) result.dong = dong;
  }
  return result;
}
