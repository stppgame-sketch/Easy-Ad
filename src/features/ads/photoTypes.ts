import type { PreparedPhoto } from './imageUtils';

// 광고 수정 화면에서 다루는 사진 한 장: 이미 올려 둔 사진 또는 새로 고른 사진
export type EditablePhoto =
  | { kind: 'existing'; key: string; path: string; thumbPath: string | null }
  | { kind: 'new'; key: string; photo: PreparedPhoto };
