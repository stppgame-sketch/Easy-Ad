import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useAuth } from '../auth/AuthContext';
import AttendancePopup from './AttendancePopup';
import type { Celebration } from './AttendancePopup';
import { PointsContext } from './PointsContext';
import { POINTS_CHANGED_EVENT, dailyLogin, fetchAttendance, fetchPointStatus } from './pointsApi';
import type { AttendanceStatus, PointStatus } from './pointsApi';
import styles from './Points.module.css';

// 로그인하면 잔액과 오늘 출석 여부를 불러옵니다. 출석 포인트는 "출석체크" 버튼을 눌러야 받습니다.
export default function PointsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [status, setStatus] = useState<PointStatus | null>(null);
  const [attendance, setAttendance] = useState<AttendanceStatus | null>(null);
  const [celebration, setCelebration] = useState<Celebration | null>(null);
  const [checking, setChecking] = useState(false);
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

  useEffect(() => {
    if (!userId) {
      setStatus(null);
      setAttendance(null);
      return;
    }
    let active = true;
    void (async () => {
      const [nextStatus, nextAttendance] = await Promise.all([fetchPointStatus(), fetchAttendance()]);
      if (!active) return;
      if (nextStatus) setStatus(nextStatus);
      setAttendance(nextAttendance);
    })();
    return () => {
      active = false;
    };
  }, [userId]);

  const checkIn = useCallback(async () => {
    if (!userId || checking) return;
    setChecking(true);
    const result = await dailyLogin();
    if (!result) {
      setChecking(false);
      notify('출석체크에 실패했어요. 잠시 후 다시 시도해 주세요.');
      return;
    }
    setAttendance({ checkedToday: true, streak: result.streak });
    if (result.claimed) {
      const next = await fetchPointStatus();
      if (next) setStatus(next);
      setCelebration({ ...result, balance: next?.balance ?? null });
    } else {
      notify('오늘은 이미 출석했어요 ✅');
    }
    setChecking(false);
  }, [userId, checking, notify]);

  // 광고 등록·끌어올리기·프로필 저장 뒤에 숫자를 다시 불러옵니다.
  useEffect(() => {
    const onChange = () => void refresh();
    window.addEventListener(POINTS_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(POINTS_CHANGED_EVENT, onChange);
  }, [refresh]);

  const value = useMemo(
    () => ({ status, attendance, checking, refresh, notify, checkIn }),
    [status, attendance, checking, refresh, notify, checkIn],
  );

  return (
    <PointsContext.Provider value={value}>
      {children}
      {celebration && <AttendancePopup celebration={celebration} onClose={() => setCelebration(null)} />}
      {toast && (
        <div className={styles.toast} role="status">
          {toast}
        </div>
      )}
    </PointsContext.Provider>
  );
}
