import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { usePoints } from './PointsContext';
import { ATTEND_POINTS } from './pointRules';
import styles from './AttendanceCard.module.css';

// 홈 화면의 출석체크 카드
export default function AttendanceCard() {
  const { user, loading } = useAuth();
  const { attendance, checking, checkIn } = usePoints();
  if (loading) return null;

  if (!user) {
    return (
      <Link to="/login" className={`${styles.card} ${styles.guest}`}>
        <span className={styles.icon} aria-hidden="true">
          📅
        </span>
        <span className={styles.text}>
          <strong>로그인하고 출석체크</strong>
          <span>매일 +{ATTEND_POINTS}P 받아요</span>
        </span>
        <span className={styles.go} aria-hidden="true">
          ›
        </span>
      </Link>
    );
  }

  const checked = attendance?.checkedToday ?? false;
  const streak = attendance?.streak ?? 0;
  const done = checked ? ((streak - 1) % 7) + 1 : streak % 7;

  return (
    <section className={styles.card} aria-label="출석체크">
      <span className={styles.icon} aria-hidden="true">
        {checked ? '✅' : '📅'}
      </span>
      <span className={styles.text}>
        <strong>{checked ? '오늘 출석 완료!' : '오늘의 출석체크'}</strong>
        <span>{streak > 0 ? `${streak}일 연속 출석 중` : `매일 +${ATTEND_POINTS}P · 7일 연속 보너스`}</span>
        <span className={styles.dots} aria-hidden="true">
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <i key={n} className={n <= done ? styles.on : undefined} />
          ))}
        </span>
      </span>
      <button type="button" className={styles.btn} onClick={checkIn} disabled={checked || checking}>
        {checked ? '출석 완료' : checking ? '확인 중…' : `출석하고 +${ATTEND_POINTS}P`}
      </button>
    </section>
  );
}
