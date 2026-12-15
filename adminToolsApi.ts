import { supabase } from '../../lib/supabase';

const NEED_SQL = '이 기능을 쓰려면 먼저 DB 설정(SQL 0022)을 실행해야 해요.';

export type GrantResult =
  | { ok: true; nickname: string; granted: number; balance: number }
  | { ok: false; message: string };

// 관리자: 회원에게 포인트 지급 (서버가 관리자 여부·금액 1~1500 을 다시 확인합니다)
export async function adminGrantPoints(nickname: string, amount: number, note: string): Promise<GrantResult> {
  if (!supabase) return { ok: false, message: '서버 연결 정보가 없어요.' };
  const { data, error } = await supabase.rpc('admin_grant_points', {
    p_nickname: nickname.trim(),
    p_amount: amount,
    p_note: note.trim() || null,
  });
  if (error) {
    return { ok: false, message: error.code === 'PGRST202' ? NEED_SQL : '지급하지 못했어요. 잠시 후 다시 시도해 주세요.' };
  }
  const row = data as { ok?: boolean; reason?: string; nickname?: string; granted?: number; balance?: number } | null;
  if (row?.ok) return { ok: true, nickname: row.nickname ?? nickname, granted: row.granted ?? 0, balance: row.balance ?? 0 };
  switch (row?.reason) {
    case 'not_admin':
      return { ok: false, message: '관리자만 쓸 수 있어요.' };
    case 'invalid_amount':
      return { ok: false, message: '금액은 1~1,500P 사이로 입력해 주세요.' };
    case 'no_user':
      return { ok: false, message: '그 닉네임의 회원이 없어요. 철자를 확인해 주세요.' };
    default:
      return { ok: false, message: '지급하지 못했어요. 잠시 후 다시 시도해 주세요.' };
  }
}

// 아바타 아이템 현재 가격표 (누구나 읽을 수 있는 표)
export async function fetchAvatarPrices(): Promise<Map<string, number> | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from('avatar_items').select('id, price');
  if (error || !data) return null;
  return new Map((data as { id: string; price: number }[]).map((row) => [row.id, row.price]));
}

// 관리자: 아이템 가격 변경. 문제가 있을 때만 안내 문구를 돌려줍니다.
export async function adminSetItemPrice(id: string, price: number): Promise<string | null> {
  if (!supabase) return '서버 연결 정보가 없어요.';
  const { data, error } = await supabase.rpc('admin_set_item_price', { p_id: id, p_price: price });
  if (error) return error.code === 'PGRST202' ? NEED_SQL : '저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
  const row = data as { ok?: boolean; reason?: string } | null;
  if (row?.ok) return null;
  switch (row?.reason) {
    case 'not_admin':
      return '관리자만 바꿀 수 있어요.';
    case 'invalid_price':
      return '가격은 0~5,000P 사이로 입력해 주세요.';
    default:
      return '저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
  }
}
