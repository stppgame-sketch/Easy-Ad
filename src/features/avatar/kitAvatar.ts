import './kit/avatar-kit.js'; // window.AvatarKit 과 <avatar-closet> 을 등록합니다.
import type { AvatarKitApi } from './kit/kit.d';

const MAX_VALUE_LENGTH = 40;

// DB 에 저장된 avatar_config 가 아바타 옷장 방식이면 그 설정(글자 값만)을 돌려줍니다. 아니면 null.
export function readKitAvatar(stored: unknown): Record<string, string> | null {
  if (typeof stored !== 'object' || stored === null) return null;
  const record = stored as Record<string, unknown>;
  if (record.renderer !== 'avatar-kit') return null;
  const kit = record.kit;
  if (typeof kit !== 'object' || kit === null) return null;
  const clean: Record<string, string> = {};
  for (const [key, value] of Object.entries(kit as Record<string, unknown>)) {
    if (typeof value === 'string' && value.length <= MAX_VALUE_LENGTH) clean[key] = value;
  }
  return clean;
}

// 그림(SVG 글자)을 만듭니다. 색·아이템은 원본 라이브러리 안의 허용 목록으로만 쓰입니다.
export function kitSvg(cfg: Record<string, string>, face: boolean): string {
  const api: AvatarKitApi | undefined = window.AvatarKit;
  if (!api) return '';
  return face ? api.face(cfg) : api.svg(cfg);
}
