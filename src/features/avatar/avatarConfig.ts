import { CATALOG, DEFAULT_AVATAR } from '../../components/avatar/AvatarMaker';
import type { AvatarConfig, AvatarPartGroup } from '../../components/avatar/AvatarMaker';

export const AVATAR_RENDERER = 'anyone-ad-svg';
export const AVATAR_VERSION = 1;

const PART_KEYS: AvatarPartGroup[] = ['skin', 'hair', 'outfit', 'eyes', 'mouth', 'accessory'];

// DB 에서 읽은 값(어떤 모양이든)을 안전한 아바타 설정으로 정리합니다.
// 알 수 없는 값은 기본값으로 바꿔서, 잘못된 데이터가 있어도 화면이 깨지지 않습니다.
export function normalizeAvatar(raw: unknown): AvatarConfig {
  const source =
    typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const result: AvatarConfig = { ...DEFAULT_AVATAR };

  for (const key of PART_KEYS) {
    const value = source[key];
    if (typeof value === 'string' && CATALOG[key].some((part) => part.id === value)) {
      result[key] = value;
    }
  }
  if (typeof source.blush === 'boolean') result.blush = source.blush;
  if (source.gender === 'boy' || source.gender === 'girl') result.gender = source.gender;
  return result;
}

// 사용자가 아바타를 저장한 적이 있는지 (아직 없으면 기본 마스코트를 보여줍니다)
export function isAvatarSet(raw: unknown): boolean {
  return (
    typeof raw === 'object' &&
    raw !== null &&
    (raw as Record<string, unknown>).renderer === AVATAR_RENDERER
  );
}

// 저장할 값: 정리한 설정 + 버전·렌더러 표시 (웹과 안드로이드가 같은 값을 씁니다)
export function toStoredAvatar(avatar: AvatarConfig): AvatarConfig {
  return { ...normalizeAvatar(avatar), version: AVATAR_VERSION, renderer: AVATAR_RENDERER };
}
