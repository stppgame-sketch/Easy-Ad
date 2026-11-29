import { supabase } from '../../lib/supabase';
import type { MyProfile, ProfileUpdate } from '../../types/profile';

// 내 프로필 읽기 (필요한 항목만 요청)
export async function fetchMyProfile(userId: string): Promise<MyProfile | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('nickname, name, interests, avatar_config')
    .eq('id', userId)
    .maybeSingle();
  if (error || !data) return null;
  return {
    nickname: data.nickname,
    name: data.name ?? '',
    interests: data.interests ?? [],
    avatarConfig: data.avatar_config,
  };
}

// 내 프로필 저장. 문제가 있을 때만 안내 문구를 돌려줍니다. (성공하면 null)
export async function updateMyProfile(
  userId: string,
  changes: ProfileUpdate,
): Promise<string | null> {
  if (!supabase) return '서버 연결 정보가 없어요.';
  if (Object.keys(changes).length === 0) return null; // 바뀐 게 없으면 요청하지 않음

  const { error } = await supabase
    .from('profiles')
    .update(changes)
    .eq('id', userId);

  if (!error) return null;
  if (error.code === '23505') return '이미 사용 중인 닉네임이에요.';
  if (error.code === '23514') return '입력한 내용이 규칙에 맞지 않아요.';
  return '저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
}
