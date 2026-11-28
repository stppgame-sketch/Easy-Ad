// 지역 한 칸: 코드와 이름
export interface RegionPick {
  code: string;
  name: string;
}

// 사용자가 고른 지역. 시도는 필수, 시군구·읍면동은 고른 만큼만 채워집니다.
export interface RegionSelection {
  sido: RegionPick;
  sigungu?: RegionPick;
  dong?: RegionPick;
}

export type RegionLevel = 1 | 2 | 3;

// 광고를 걸러 볼 때 쓰는 지역 범위 (어느 단계의 어떤 코드인지)
export interface RegionScope {
  level: RegionLevel;
  code: string;
}
