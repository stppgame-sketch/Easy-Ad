// 내 프로필 화면에서 다루는 값
export interface MyProfile {
  nickname: string;
  name: string; // 이름은 선택 입력이라 비어 있으면 빈 문자열
  interests: string[]; // 카테고리 id 목록 (food, market ...)
  avatarConfig?: unknown; // 저장된 아바타 설정 (표시 전용, 이 화면에서는 수정하지 않음)
}

// 저장할 때는 "바뀐 항목만" 담습니다.
export interface ProfileUpdate {
  nickname?: string;
  name?: string | null;
  interests?: string[];
}
