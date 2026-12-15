import { supabase } from '../../lib/supabase';

// 포인트 변경은 전부 서버 함수(SQL 0012)가 처리합니다. 여기서는 부르기만 합니다.
export const POINTS_CHANGED_EVENT = 'modu-ad:points-changed';

export interface PointStatus {
  balance: number;
  expiringSoon: number; // 3일 안에 사라질 포인트
  nextExpireAt: string | null;
}

export interface LoginResult {
  claimed: boolean;
  streak: number;
  login: number;
  bonus: number;
  lucky: number; // 🎲 랜덤 보너스
}

export interface AttendanceStatus {
  checkedToday: boolean;
  streak: number;
}

export interface LedgerRow {
  id: number;
  amount: number;
  reason: string;
  createdAt: string;
}

export async function fetchPointStatus(): Promise<PointStatus | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('point_status');
  if (error || !data) return null;
  const row = data as { balance?: number; expiring_soon?: number; next_expire_at?: string | null };
  return {
    balance: row.balance ?? 0,
    expiringSoon: row.expiring_soon ?? 0,
    nextExpireAt: row.next_expire_at ?? null,
  };
}

// 오늘 출석했는지 (포인트는 주지 않음). SQL 0017 전이면 null.
export async function fetchAttendance(): Promise<AttendanceStatus | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('attendance_status');
  if (error || !data) return null;
  const row = data as { checked_today?: boolean; streak?: number };
  return { checkedToday: Boolean(row.checked_today), streak: row.streak ?? 0 };
}

export async function dailyLogin(): Promise<LoginResult | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('daily_login');
  if (error || !data) return null;
  const row = data as { claimed?: boolean; streak?: number; login?: number; bonus?: number; lucky?: number };
  return {
    claimed: Boolean(row.claimed),
    streak: row.streak ?? 0,
    login: row.login ?? 0,
    bonus: row.bonus ?? 0,
    lucky: row.lucky ?? 0,
  };
}

export type ReadStart = 'claimable' | 'already' | 'daily_limit' | 'none';

// 글을 열 때 호출: 포인트 버튼을 보여줄 수 있는지 서버가 알려 줍니다.
export async function readStart(adId: string): Promise<ReadStart> {
  if (!supabase) return 'none';
  const { data, error } = await supabase.rpc('read_start', { p_ad_id: adId });
  if (error || !data) return 'none';
  const row = data as { ok?: boolean; claimable?: boolean; reason?: string };
  if (!row.ok) return 'none';
  if (row.claimable) return 'claimable';
  return row.reason === 'daily_limit' ? 'daily_limit' : 'already';
}

export interface ReadClaim {
  granted: number;
  reason: string | null; // too_early · already · daily_limit · invalid …
}

export async function readClaim(adId: string): Promise<ReadClaim> {
  if (!supabase) return { granted: 0, reason: 'error' };
  const { data, error } = await supabase.rpc('read_claim', { p_ad_id: adId });
  if (error || !data) return { granted: 0, reason: 'error' };
  const row = data as { ok?: boolean; reason?: string; granted?: number };
  return { granted: row.ok ? (row.granted ?? 0) : 0, reason: row.ok ? null : (row.reason ?? 'error') };
}

// 추천 코드 등록. 문제가 있을 때만 안내 문구를 돌려줍니다.
export async function registerReferral(code: string): Promise<string | null> {
  if (!supabase) return '서버 연결 정보가 없어요.';
  const text = code.trim();
  if (text.length < 4) return '추천 코드를 입력해 주세요.';
  const { data, error } = await supabase.rpc('register_referral', { p_code: text });
  if (error) {
    return error.code === 'PGRST202'
      ? '추천 기능을 쓰려면 먼저 DB 설정(SQL 0012)을 실행해야 해요.'
      : '등록하지 못했어요. 잠시 후 다시 시도해 주세요.';
  }
  const result = data as { ok?: boolean; reason?: string } | null;
  if (result?.ok) return null;
  switch (result?.reason) {
    case 'invalid':
      return '없는 추천 코드예요. 다시 확인해 주세요.';
    case 'self':
      return '내 코드는 내가 쓸 수 없어요.';
    case 'too_late':
      return '추천 코드는 가입 후 7일 안에만 입력할 수 있어요.';
    case 'already':
      return '이미 추천 코드를 등록했어요.';
    default:
      return '등록하지 못했어요. 잠시 후 다시 시도해 주세요.';
  }
}

export async function fetchMyReferralCode(userId: string): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('referral_code')
    .eq('id', userId)
    .maybeSingle();
  if (error || !data) return null;
  return (data as { referral_code: string | null }).referral_code ?? null;
}

export async function fetchLedger(limit = 30): Promise<LedgerRow[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('point_ledger')
    .select('id, amount, reason, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error || !data) return null;
  return (data as { id: number; amount: number; reason: string; created_at: string }[]).map((row) => ({
    id: row.id,
    amount: row.amount,
    reason: row.reason,
    createdAt: row.created_at,
  }));
}

const REASON_LABELS: Record<string, string> = {
  signup: '가입 선물',
  profile_complete: '프로필 완성',
  login_lucky: '🎲 출석 랜덤 보너스',
  login: '출석',
  login_bonus: '7일 연속 출석 보너스',
  read: '글 열람 포인트',
  referral_referrer: '친구 추천 보상',
  referral_invitee: '추천 코드 가입 보상',
  post: '광고 등록',
  post_refund: '광고 등록 환불',
  bump: '끌어올리기',
  avatar: '아바타 다시 설정',
  avatar_item: '아바타 아이템 구매',
  expire: '기간 만료',
  admin_gift: '관리자 지급',
};

export const reasonLabel = (reason: string): string => REASON_LABELS[reason] ?? '포인트';

// 앱 어디서든 포인트가 바뀌었다고 알립니다. (헤더·마이 화면의 숫자가 다시 불러옵니다)
export const announcePointsChanged = (): void => {
  window.dispatchEvent(new Event(POINTS_CHANGED_EVENT));
};
