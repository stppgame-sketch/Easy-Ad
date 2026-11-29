import { supabase } from '../../lib/supabase';
import type { AvatarConfig } from '../../components/avatar/AvatarMaker';
import { toStoredAvatar } from './avatarConfig';

export type AvatarLoad = { status: 'ok'; raw: unknown } | { status: 'error' };

// 내 아바타 읽기: 기존 profiles 표의 avatar_config 칸을 그대로 사용합니다. (표 구조 변경 없음)
export async function fetchMyAvatar(userId: string): Promise<AvatarLoad> {
  if (!supabase) return { status: 'error' };
  const { data, error } = await supabase
    .from('profiles')
    .select('avatar_config')
    .eq('id', userId)
    .maybeSingle();
  if (error || !data) return { status: 'error' };
  return { status: 'ok', raw: data.avatar_config };
}

// 내 아바타 저장. 문제가 있을 때만 안내 문구를 돌려줍니다. (성공하면 null)
// 보안: 본인 행만 수정되도록 DB 의 보안 규칙(RLS)이 막고 있고, 이 칸만 수정 권한이 열려 있습니다.
export async function saveMyAvatar(
  userId: string,
  avatar: AvatarConfig,
): Promise<string | null> {
  if (!supabase) return '서버 연결 정보가 없어요.';

  const { data, error } = await supabase
    .from('profiles')
    .update({ avatar_config: toStoredAvatar(avatar) })
    .eq('id', userId)
    .select('id');

  if (error) {
    if (error.code === '23514') return '아바타 값이 규칙에 맞지 않아요.';
    return '저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
  }
  if (!data || data.length === 0) {
    return '내 프로필을 찾지 못했어요. 다시 로그인해 주세요.';
  }
  return null;
}
