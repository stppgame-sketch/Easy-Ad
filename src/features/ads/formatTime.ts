// "3시간 전" 같은 표시
export function formatTimeAgo(iso: string, now: number = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return '방금 전';
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}일 전`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}개월 전`;
  return `${Math.floor(months / 12)}년 전`;
}

// 광고 목록의 시간 표시: 끌어올린 글은 "끌올 3시간 전", 아니면 올린 시각 기준
export function formatAdTime(createdAt: string, bumpedAt?: string): string {
  if (bumpedAt && new Date(bumpedAt).getTime() - new Date(createdAt).getTime() > 60_000) {
    return `끌올 ${formatTimeAgo(bumpedAt)}`;
  }
  return formatTimeAgo(createdAt);
}

// 남은 시간 표시: "3시간 20분"
export function formatRemaining(ms: number): string {
  const totalMinutes = Math.max(1, Math.ceil(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}분`;
  return minutes === 0 ? `${hours}시간` : `${hours}시간 ${minutes}분`;
}

// 끌어올림 버튼 상태: 지금 끌어올릴 수 있는지, 아니면 남은 시간
export function bumpStatus(nextAt: number, now: number = Date.now()): { ready: boolean; remaining: string } {
  return now >= nextAt ? { ready: true, remaining: '' } : { ready: false, remaining: formatRemaining(nextAt - now) };
}

// 노출 기간이 끝났는지 (알 수 없으면 false)
export function isExpired(expiresAt: number | string | null | undefined, now: number = Date.now()): boolean {
  return expiresAt != null && new Date(expiresAt).getTime() <= now;
}
