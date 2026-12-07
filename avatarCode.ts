import { decodeAvatarCode } from '../../avatar/codec';
import type { AvatarConfig } from '../../avatar/types';

// DB(profiles.avatar_config)에는 21글자 코드 하나만 저장합니다. (이미지 파일 저장 없음)
export const AVATAR_STORE_RENDERER = 'modu-avatar-v2';
const CODE_PATTERN = /^v1_[0-9a-z]{18}$/;

export function toStoredAvatar(code: string): { renderer: string; version: number; code: string } {
  return { renderer: AVATAR_STORE_RENDERER, version: 2, code };
}

// 저장된 값에서 아바타 코드를 안전하게 꺼냅니다. 새 형식이 아니면(미설정·예전 아바타) null
export function readAvatarCode(raw: unknown): string | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const code = (raw as Record<string, unknown>).code;
  return typeof code === 'string' && CODE_PATTERN.test(code) ? code : null;
}

// 꾸미기 화면의 시작값: 저장된 아바타가 있으면 그것, 없으면 기본 캐릭터(확성기 소녀)
export function configFromStored(raw: unknown): AvatarConfig {
  return decodeAvatarCode(readAvatarCode(raw));
}
