import { supabase } from '../../lib/supabase';

export type AvatarLoad = { status: 'ok'; raw: unknown } | { status: 'error' };

// 내 아바타 읽기: profiles 표의 avatar_config 칸 (저장은 옷장 화면이 서버 함수 save_avatar 로 처리)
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
