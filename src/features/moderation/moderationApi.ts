import { supabase } from '../../lib/supabase';

export const BLOCKS_CHANGED_EVENT = 'modu-ad:blocks-changed';

const NEED_SQL = '이 기능을 쓰려면 먼저 DB 설정(SQL 0019)을 실행해야 해요.';

// 신고 접수. 문제가 있을 때만 안내 문구를 돌려줍니다.
export async function reportContent(adId: string, commentId: string | null, reason: string): Promise<string | null> {
  if (!supabase) return '서버 연결 정보가 없어요.';
  const { data, error } = await supabase.rpc('report_content', {
    p_ad_id: adId,
    p_comment_id: commentId,
    p_reason: reason,
  });
  if (error) return error.code === 'PGRST202' ? NEED_SQL : '신고하지 못했어요. 잠시 후 다시 시도해 주세요.';
  const result = data as { ok?: boolean; reason?: string } | null;
  if (result?.ok) return null;
  switch (result?.reason) {
    case 'invalid_reason':
      return '신고 이유를 2글자 이상 적어 주세요.';
    case 'own':
      return '내가 쓴 글은 신고할 수 없어요.';
    case 'already':
      return '이미 신고한 글이에요. 확인 후 조치할게요.';
    case 'too_many':
      return '오늘은 더 이상 신고할 수 없어요. 내일 다시 시도해 주세요.';
    default:
      return '신고하지 못했어요. 잠시 후 다시 시도해 주세요.';
  }
}

export async function blockUser(myId: string, targetId: string): Promise<string | null> {
  if (!supabase) return '서버 연결 정보가 없어요.';
  const { error } = await supabase.from('blocks').insert({ blocker_id: myId, blocked_id: targetId });
  if (error && error.code !== '23505') return '차단하지 못했어요. 잠시 후 다시 시도해 주세요.';
  window.dispatchEvent(new Event(BLOCKS_CHANGED_EVENT));
  return null;
}

export async function unblockUser(myId: string, targetId: string): Promise<string | null> {
  if (!supabase) return '서버 연결 정보가 없어요.';
  const { error } = await supabase.from('blocks').delete().eq('blocker_id', myId).eq('blocked_id', targetId);
  if (error) return '차단을 풀지 못했어요. 잠시 후 다시 시도해 주세요.';
  window.dispatchEvent(new Event(BLOCKS_CHANGED_EVENT));
  return null;
}

export interface BlockedUser {
  id: string;
  nickname: string;
}

export async function fetchBlockedUsers(myId: string): Promise<BlockedUser[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from('blocks').select('blocked_id').eq('blocker_id', myId);
  if (error || !data) return null;
  const ids = (data as { blocked_id: string }[]).map((row) => row.blocked_id);
  if (ids.length === 0) return [];
  const { data: profiles } = await supabase.from('public_profiles').select('id, nickname').in('id', ids);
  const names = new Map(((profiles ?? []) as { id: string; nickname: string }[]).map((p) => [p.id, p.nickname]));
  return ids.map((id) => ({ id, nickname: names.get(id) ?? '알 수 없는 사용자' }));
}

// 회원 탈퇴: 성공하면 null
export async function deleteMyAccount(): Promise<string | null> {
  if (!supabase) return '서버 연결 정보가 없어요.';
  const { error } = await supabase.rpc('delete_my_account');
  if (error) return error.code === 'PGRST202' ? NEED_SQL : '탈퇴하지 못했어요. 잠시 후 다시 시도해 주세요.';
  return null;
}

export interface AdminReport {
  id: number;
  createdAt: string;
  reason: string;
  snapshot: string;
  adId: string;
  commentId: string | null;
  isComment: boolean;
  targetUserId: string | null;
  targetNickname: string;
  targetBanned: boolean;
  adTitle: string;
  openAgainstUser: number;
}

export async function adminListReports(status: 'open' | 'resolved' | 'dismissed'): Promise<AdminReport[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('admin_list_reports', { p_status: status, p_limit: 100 });
  if (error || !Array.isArray(data)) return null;
  return (data as Record<string, unknown>[]).map((row) => ({
    id: Number(row.id),
    createdAt: String(row.created_at ?? ''),
    reason: String(row.reason ?? ''),
    snapshot: String(row.snapshot ?? ''),
    adId: String(row.ad_id ?? ''),
    commentId: row.comment_id ? String(row.comment_id) : null,
    isComment: Boolean(row.is_comment),
    targetUserId: row.target_user_id ? String(row.target_user_id) : null,
    targetNickname: String(row.target_nickname ?? '알 수 없음'),
    targetBanned: Boolean(row.target_banned),
    adTitle: String(row.ad_title ?? ''),
    openAgainstUser: Number(row.open_against_user ?? 0),
  }));
}

export type AdminAction = 'dismiss' | 'resolve' | 'remove' | 'ban';

export async function adminHandleReport(id: number, action: AdminAction): Promise<string | null> {
  if (!supabase) return '서버 연결 정보가 없어요.';
  const { data, error } = await supabase.rpc('admin_handle_report', { p_id: id, p_action: action });
  if (error) return '처리하지 못했어요. 관리자 권한과 SQL 0019 실행 여부를 확인해 주세요.';
  const result = data as { ok?: boolean; reason?: string } | null;
  if (result?.ok) return null;
  return result?.reason === 'not_allowed' ? '이 사용자는 정지할 수 없어요.' : '처리하지 못했어요.';
}
