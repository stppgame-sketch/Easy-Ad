import type { RegionSelection } from './region';

// 내 프로필 화면에서 다루는 값
export interface MyProfile {
  nickname: string;
  name: string; // 이름(실명). 필수 입력이며 다른 사람에게는 보이지 않습니다. (옛 계정은 비어 있을 수 있음)
  interests: string[]; // 카테고리 id 목록 (food, market ...)
  interestRegion: RegionSelection | null; // 관심 지역 (없으면 전국)
  avatarConfig?: unknown; // 저장된 아바타 설정 (표시 전용, 이 화면에서는 수정하지 않음)
}

// 저장할 때는 "바뀐 항목만" 담습니다.
export interface ProfileUpdate {
  nickname?: string;
  name?: string;
  interests?: string[];
  interestRegion?: RegionSelection | null;
}
