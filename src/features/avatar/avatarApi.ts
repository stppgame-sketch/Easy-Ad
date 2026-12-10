import { supabase } from '../../lib/supabase';
import { clearAuthorCache } from '../ads/adsApi';
import { announcePointsChanged } from '../points/pointsApi';
import { toStoredAvatar } from './avatarCode';

export type AvatarLoad = { status: 'ok'; raw: unknown } | { status: 'error' };
export type AvatarSaveResult = { ok: true; charged: boolean } | { ok: false; message: string };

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

function friendly(code: string | undefined): string {
  if (code === '23514') return '아바타를 저장하려면 먼저 DB 설정(SQL 0014)을 실행해야 해요.';
  if (code === '42501') return '권한이 없어요. 다시 로그인해 주세요.';
  return '저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
}

// 내 아바타 저장. 서버 함수(set_avatar)가 "최초 무료, 재설정은 100P 차감"을 처리합니다. (SQL 0012)
// 포인트 설정 전(함수가 아직 없을 때)에는 예전 방식으로 직접 저장합니다.
export async function saveMyAvatar(userId: string, code: string): Promise<AvatarSaveResult> {
  if (!supabase) return { ok: false, message: '서버 연결 정보가 없어요.' };
  const stored = toStoredAvatar(code);
  let charged = false;

  const { data, error } = await supabase.rpc('set_avatar', { p_config: stored });
  if (error) {
    if (error.code !== 'PGRST202') return { ok: false, message: friendly(error.code) };
    const direct = await supabase
      .from('profiles')
      .update({ avatar_config: stored })
      .eq('id', userId)
      .select('avatar_config');
    if (direct.error) return { ok: false, message: friendly(direct.error.code) };
    if (!direct.data || direct.data.length === 0) {
      return { ok: false, message: '내 프로필을 찾지 못했어요. 다시 로그인해 주세요.' };
    }
  } else {
    const result = data as { ok?: boolean; reason?: string; charged?: boolean } | null;
    if (!result?.ok) {
      return {
        ok: false,
        message:
          result?.reason === 'no_points'
            ? '포인트가 부족해요. 아바타를 다시 설정하려면 100P가 필요해요.'
            : '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      };
    }
    charged = Boolean(result.charged);
  }

  if (charged) announcePointsChanged();
  clearAuthorCache(); // 광고 목록의 작성자 아바타에도 바로 반영되도록
  window.dispatchEvent(new Event('modu-ad:avatar-changed')); // 상단 헤더의 내 아바타도 갱신
  return { ok: true, charged };
}
