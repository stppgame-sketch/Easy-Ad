import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { formatTimeAgo } from '../ads/formatTime';
import {
  NOTIFICATIONS_READ_EVENT,
  fetchNotifications,
  markAllNotificationsRead,
} from './notificationsApi';
import type { AppNotification } from '../../types/notification';
import styles from './AlertsPage.module.css';

type LoadState = 'loading' | 'ready' | 'error';

function messageOf(item: AppNotification): string {
  if (item.kind === 'point_expire') return item.snippet || '곧 만료되는 포인트가 있어요';
  const who = item.actorNickname || '누군가';
  if (item.kind === 'comment') return `${who}님이 내 글에 댓글을 남겼어요`;
  if (item.kind === 'like') {
    return item.count > 1
      ? `${who}님 외 ${item.count - 1}명이 내 글에 ♥ 를 눌렀어요`
      : `${who}님이 내 글에 ♥ 를 눌렀어요`;
  }
  return `${who}님이 내 글을 공유했어요`;
}

// 내 글에 댓글·좋아요·공유가 생기면 쌓이는 알림 화면
export default function AlertsPage() {
  const { user, loading } = useAuth();
  const userId = user?.id;
  const [state, setState] = useState<LoadState>('loading');
  const [items, setItems] = useState<AppNotification[]>([]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchNotifications().then(async (list) => {
      if (!active) return;
      if (!list) {
        setState('error');
        return;
      }
      setItems(list); // 이번에 처음 보는 알림은 파란 점으로 표시됩니다.
      setState('ready');
      if (list.some((item) => !item.read)) {
        await markAllNotificationsRead();
        window.dispatchEvent(new Event(NOTIFICATIONS_READ_EVENT));
      }
    });
    return () => {
      active = false;
    };
  }, [userId]);

  if (loading) return <p className={styles.info}>확인 중…</p>;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <section className={styles.page}>
      <h1 className={styles.title}>알림</h1>
      <p className={styles.sub}>
        알림 종류는 <Link to="/my/edit">내 정보 수정</Link>에서 켜고 끌 수 있어요.
      </p>

      {state === 'loading' && <p className={styles.info}>불러오는 중…</p>}
      {state === 'error' && <p className={styles.info}>알림을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>}
      {state === 'ready' && items.length === 0 && (
        <p className={styles.info}>아직 알림이 없어요. 내 글에 댓글·공유·좋아요가 생기면 여기에 알려 드려요.</p>
      )}

      {state === 'ready' && items.length > 0 && (
        <ul className={styles.list}>
          {items.map((item) => (
            <li key={item.id}>
              <Link
                to={item.kind === 'point_expire' ? '/my/points' : item.adId ? `/ads/${item.adId}` : '/'}
                className={styles.item}
              >
                <span className={item.read ? styles.dotOff : styles.dot} aria-hidden="true" />
                <span className={styles.text}>
                  <strong>{messageOf(item)}</strong>
                  {item.kind !== 'point_expire' && item.snippet && <span className={styles.snippet}>“{item.snippet}”</span>}
                  {item.kind !== 'point_expire' && <span className={styles.adTitle}>{item.adTitle}</span>}
                </span>
                <span className={styles.time}>{formatTimeAgo(item.createdAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
