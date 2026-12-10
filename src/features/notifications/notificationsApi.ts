import { supabase } from '../../lib/supabase';
import type { AppNotification, NotificationKind } from '../../types/notification';

// 알림을 읽음 처리한 뒤 헤더의 숫자 표시를 바로 갱신하기 위한 신호 이름
export const NOTIFICATIONS_READ_EVENT = 'modu-ad:notifications-read';

interface NotificationRow {
  id: number;
  kind: NotificationKind;
  ad_id: string | null;
  ad_title: string | null;
  actor_nickname: string | null;
  snippet: string | null;
  created_at: string;
  read_at: string | null;
  merged_count?: number | null;
}

// 내 알림 목록 (최신순). 실패하면 null — (DB 설정 SQL 0009 를 아직 실행하지 않았을 때도 여기로 옵니다)
export async function fetchNotifications(limit = 50): Promise<AppNotification[] | null> {
  if (!supabase) return null;
  const base = 'id, kind, ad_id, ad_title, actor_nickname, snippet, created_at, read_at';
  // merged_count(SQL 0017)가 아직 없어도 알림 화면은 열리도록, 실패하면 그 칸 없이 다시 요청합니다.
  let result: { data: unknown; error: unknown } = await supabase
    .from('notifications')
    .select(`${base}, merged_count`)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (result.error) {
    result = await supabase
      .from('notifications')
      .select(base)
      .order('created_at', { ascending: false })
      .limit(limit);
  }
  const { data, error } = result;
  if (error || !data) return null;
  return (data as unknown as NotificationRow[]).map((row) => ({
    id: row.id,
    kind: row.kind,
    adId: row.ad_id,
    adTitle: row.ad_title ?? '',
    actorNickname: row.actor_nickname ?? '',
    snippet: row.snippet ?? '',
    createdAt: row.created_at,
    read: row.read_at !== null,
    count: Math.max(1, row.merged_count ?? 1),
  }));
}

// 아직 읽지 않은 알림 개수 (실패하면 0)
export async function fetchUnreadCount(): Promise<number> {
  if (!supabase) return 0;
  const { count, error } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .is('read_at', null);
  if (error) return 0;
  return count ?? 0;
}

export async function markAllNotificationsRead(): Promise<void> {
  if (!supabase) return;
  await supabase.from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null);
}

// 공유 버튼을 눌렀다고 서버에 알립니다 → 글쓴이에게 "공유" 알림 (로그인한 경우만, 실패해도 조용히 넘어감)
export async function logAdShare(adId: string): Promise<void> {
  if (!supabase) return;
  await supabase.rpc('log_ad_share', { p_ad_id: adId });
}
