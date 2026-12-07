import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { NOTIFICATIONS_READ_EVENT, fetchUnreadCount } from './notificationsApi';

// 읽지 않은 알림 개수 (화면을 옮기거나, 앱으로 돌아왔을 때 다시 확인합니다)
export function useUnreadCount(): number {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [count, setCount] = useState(0);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    let active = true;
    const load = () => {
      fetchUnreadCount().then((n) => {
        if (active) setCount(n);
      });
    };
    load();
    window.addEventListener('focus', load);
    window.addEventListener(NOTIFICATIONS_READ_EVENT, load);
    return () => {
      active = false;
      window.removeEventListener('focus', load);
      window.removeEventListener(NOTIFICATIONS_READ_EVENT, load);
    };
  }, [userId, pathname]);

  return userId ? count : 0;
}
