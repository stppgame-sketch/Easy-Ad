import { useEffect } from 'react';
import type { LoginResult } from './pointsApi';
import styles from './AttendancePopup.module.css';

export interface Celebration extends LoginResult {
  balance: number | null;
}

const CONFETTI = Array.from({ length: 26 }, (_, i) => i);
const COLORS = ['#ffc93c', '#ff7a00', '#3b82f6', '#ff6b9a', '#34c98a', '#9b7bff'];

// 출석체크 직후 보여 주는 축하 팝업
export default function AttendancePopup({ celebration, onClose }: { celebration: Celebration; onClose: () => void }) {
  const { login, bonus, lucky, streak, balance } = celebration;
  const gained = login + bonus + lucky;
  const day = (((streak > 0 ? streak : 1) - 1) % 7) + 1; // 이번 주기(7일) 중 몇 번째 날인지

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-label="출석체크 완료"
        onClick={(event) => event.stopPropagation()}
      >
        <div className={styles.confetti} aria-hidden="true">
          {CONFETTI.map((i) => (
            <span
              key={i}
              className={styles.piece}
              style={{
                left: `${(i * 37) % 100}%`,
                background: COLORS[i % COLORS.length],
                animationDelay: `${(i % 9) * 0.12}s`,
                animationDuration: `${2.2 + (i % 5) * 0.35}s`,
                transform: `rotate(${(i * 53) % 360}deg)`,
              }}
            />
          ))}
        </div>

        <div className={styles.emoji} aria-hidden="true">
          🎉
        </div>
        <h2 className={styles.title}>출석 완료!</h2>
        <p className={styles.gain}>{gained > 0 ? `+${gained.toLocaleString()}P` : '출석 완료'}</p>
        {gained === 0 && <p className={styles.sub}>포인트가 가득 차서(최대 1,500P) 이번엔 적립되지 않았어요.</p>}

        {lucky > 0 && (
          <p className={styles.lucky}>
            🎲 럭키 보너스 <strong>+{lucky}P</strong> 당첨!
          </p>
        )}
        {bonus > 0 && (
          <p className={styles.bonus}>
            🎁 7일 연속 달성 보너스 <strong>+{bonus}P</strong>
          </p>
        )}

        <p className={styles.streak}>{streak}일 연속 출석 중</p>
        <ol className={styles.dots} aria-label="7일 출석 현황">
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <li key={n} className={n <= day ? `${styles.dot} ${styles.on}` : styles.dot}>
              {n === 7 ? '🎁' : n <= day ? '✓' : n}
            </li>
          ))}
        </ol>

        {balance !== null && <p className={styles.balance}>내 포인트 {balance.toLocaleString()}P</p>}

        <button type="button" className={styles.close} onClick={onClose} autoFocus>
          확인
        </button>
      </div>
    </div>
  );
}
