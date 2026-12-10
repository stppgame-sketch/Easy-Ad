export type NotificationKind = 'comment' | 'like' | 'share' | 'point_expire';

// 내 글에 대한 알림 한 건
export interface AppNotification {
  id: number;
  kind: NotificationKind;
  adId: string | null;
  adTitle: string;
  actorNickname: string;
  snippet: string; // 댓글 알림일 때 댓글 앞부분
  createdAt: string;
  read: boolean;
  count: number; // 같은 글의 좋아요를 묶은 사람 수 (그 밖의 알림은 1)
}
