import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useAuth } from '../auth/AuthContext';
import { PointsContext } from './PointsContext';
import { POINTS_CHANGED_EVENT, dailyLogin, fetchPointStatus } from './pointsApi';
import type { PointStatus } from './pointsApi';
import styles from './Points.module.css';

// 로그인하면 하루 한 번 출석 포인트를 받고, 잔액을 불러옵니다. 포인트가 생기면 잠깐 알려 줍니다.
export default function PointsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [status, setStatus] = useState<PointStatus | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 3800);
  }, []);

  const refresh = useCallback(async () => {
    if (!userId) return;
    const next = await fetchPointStatus();
    if (next) setStatus(next);
  }, [userId]);

  // 로그인 직후: 출석 → 잔액
  useEffect(() => {
    if (!userId) {
      setStatus(null);
      return;
    }
    let active = true;
    void (async () => {
      const result = await dailyLogin();
      if (!active) return;
      if (result?.claimed) {
        const parts: string[] = [];
        if (result.login > 0) parts.push(`출석 +${result.login}P`);
        if (result.bonus > 0) parts.push(`${result.streak}일 연속 +${result.bonus}P`);
        if (result.lucky > 0) parts.push(`🎲 랜덤 보너스 +${result.lucky}P`);
        if (parts.length > 0) notify(parts.join(' · '));
      }
      const next = await fetchPointStatus();
      if (active && next) setStatus(next);
    })();
    return () => {
      active = false;
    };
  }, [userId, notify]);

  // 광고 등록·끌어올리기·아바타 변경 뒤에 숫자를 다시 불러옵니다.
  useEffect(() => {
    const onChange = () => void refresh();
    window.addEventListener(POINTS_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(POINTS_CHANGED_EVENT, onChange);
  }, [refresh]);

  const value = useMemo(() => ({ status, refresh, notify }), [status, refresh, notify]);

  return (
    <PointsContext.Provider value={value}>
      {children}
      {toast && (
        <div className={styles.toast} role="status">
          {toast}
        </div>
      )}
    </PointsContext.Provider>
  );
}
