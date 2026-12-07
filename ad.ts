import type { LocationValue } from './map';
import type { RegionSelection } from './region';

// 광고 작성자 구분: 개인 / 소상공인 / 기업
export type AdType = 'personal' | 'business' | 'company';

export type AdTypeFilter = AdType | 'all';

export type AdStatus = 'active' | 'hidden';

export type CategoryId =
  | 'food'
  | 'market'
  | 'travel'
  | 'realty'
  | 'job'
  | 'edu'
  | 'hobby'
  | 'etc'
  | 'sale';

// 목록에 보여주는 광고 한 건 (가볍게 필요한 항목만)
export interface AdSummary {
  id: string;
  authorId: string;
  title: string;
  regionName: string;
  type: AdType;
  categoryId: number; // DB 카테고리 번호
  createdAt: string;
  bumpedAt?: string; // 마지막으로 끌어올린 시각 (목록 정렬 기준. 없으면 올린 시각)
  expiresAt?: string; // 노출 종료 시각 (내 광고 목록에서만 채워짐)
  status: AdStatus;
  thumbPath: string | null; // 첫 번째 사진(목록용 크기) 경로
  excerpt: string; // 소개글 앞부분
  likeCount: number; // 추천(하트) 수
  viewCount: number;
  commentCount: number;
  authorNickname?: string | null; // 홈 목록에서 작성자 표시용
  authorAvatar?: unknown;
}

// 상세 화면용
export interface AdDetail {
  id: string;
  authorId: string;
  authorNickname: string | null;
  authorAvatar: unknown; // 작성자가 저장한 아바타 설정 (없으면 기본 마스코트)
  likeCount: number;
  viewCount: number;
  commentCount: number;
  type: AdType;
  categoryId: number;
  regionName: string;
  title: string;
  body: string;
  contact: string | null;
  lat: number | null;
  lng: number | null;
  addressText: string | null;
  createdAt: string;
  status: AdStatus;
  images: string[]; // 큰 사진 경로 (순서대로)
  imageRows: { path: string; thumbPath: string | null }[]; // 사진 수정 화면용 (큰 사진·작은 사진 경로)
  region: RegionSelection | null; // 광고의 지역 (없으면 전국)
}

// 새 광고를 만들 때 보내는 값
export interface AdInput {
  type: AdType;
  category: CategoryId;
  title: string;
  body: string;
  contact: string;
  region: RegionSelection | null; // 지역은 선택 사항 (없으면 전국)
  location: LocationValue | null; // 장소 글자로 찾은 대략적인 좌표 ("내 주변" 용, 없을 수 있음)
  place: string; // 장소: 주소나 이름 (필수)
}
