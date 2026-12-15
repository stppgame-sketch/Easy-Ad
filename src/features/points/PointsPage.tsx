import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { formatTimeAgo } from '../ads/formatTime';
import GoalBar from './GoalBar';
import { usePoints } from './PointsContext';
import { fetchLedger, fetchMyReferralCode, reasonLabel, registerReferral } from './pointsApi';
import type { LedgerRow } from './pointsApi';
import styles from './Points.module.css';

const formatDay = (iso: string | null): string => {
  if (!iso) return '';
  const date = new Date(iso);
  return `${date.getMonth() + 1}/${date.getDate()}`;
};

// 내 포인트: 잔액, 사용 규칙, 추천 코드, 최근 내역
export default function PointsPage() {
  const { user, loading } = useAuth();
  const { status, refresh, notify } = usePoints();
  const userId = user?.id;
  const [code, setCode] = useState<string | null>(null);
  const [ledger, setLedger] = useState<LedgerRow[] | null>(null);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    void refresh();
    fetchMyReferralCode(userId).then((value) => {
      if (active) setCode(value);
    });
    fetchLedger().then((rows) => {
      if (active) setLedger(rows);
    });
    return () => {
      active = false;
    };
  }, [userId, refresh]);

  if (loading) return <p className={styles.info}>확인 중…</p>;
  if (!user) return <Navigate to="/login" replace />;

  async function handleReferral() {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    const error = await registerReferral(input);
    setBusy(false);
    if (error) {
      setMessage(error);
      return;
    }
    setInput('');
    setMessage('등록했어요! 첫 광고를 올리고 하루가 지나면 보상이 들어와요.');
    notify('추천 코드를 등록했어요');
  }

  async function handleCopy() {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      notify('추천 코드를 복사했어요');
    } catch {
      notify(`내 추천 코드: ${code}`);
    }
  }

  return (
    <section className={styles.page}>
      <h1 className={styles.title}>내 포인트</h1>

      <div className={styles.card}>
        <GoalBar />
        <span className={styles.msg}>보유 포인트</span>
        <span className={styles.balance}>{status ? `${status.balance.toLocaleString()}P` : '불러오는 중…'}</span>
        {status && status.expiringSoon > 0 && (
          <span className={styles.soon}>
            {status.expiringSoon.toLocaleString()}P가 3일 안에 사라져요 ({formatDay(status.nextExpireAt)})
          </span>
        )}
      </div>

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>포인트 사용 안내</h2>
        <ul className={styles.rules}>
          <li>가입 +200P · 프로필 완성(이름·관심분야) +100P</li>
          <li>출석 +50P (매일) · 7일 연속 출석 +60P</li>
          <li>🎲 출석체크 랜덤 보너스: 작은 확률로 70P, 아주 드물게 100P!</li>
          <li>글 안의 ⭐ 포인트 받기 버튼 +4P (같은 글 1회, 하루 최대 20P)</li>
          <li>친구 추천: 친구가 프로필을 완성하거나 첫 광고를 올리면 나 +1,000P, 친구 +500P</li>
          <li>광고 등록 -300P · 끌어올리기 -150P (24시간에 1번, 맨 위 노출) · 수정은 무료예요.</li>
          <li>아바타 옷장: 유료 아이템은 100~500P, 한 번 사면 계속 써요.</li>
          <li>포인트는 받은 지 14일이 지나면 사라지고, 최대 1,500P까지 모을 수 있어요.</li>
        </ul>
      </div>

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>내 추천 코드</h2>
        {code ? (
          <div className={styles.row}>
            <span className={styles.code}>{code}</span>
            <button type="button" className={styles.btn} onClick={handleCopy}>
              복사
            </button>
          </div>
        ) : (
          <span className={styles.msg}>추천 코드를 불러오지 못했어요.</span>
        )}
        <h2 className={styles.cardTitle}>추천 코드 입력</h2>
        <div className={styles.row}>
          <input
            className={styles.input}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="친구의 추천 코드 (가입 후 7일 안)"
            maxLength={12}
            aria-label="추천 코드"
          />
          <button type="button" className={styles.btn} onClick={handleReferral} disabled={busy || input.trim() === ''}>
            등록
          </button>
        </div>
        {message && <span className={styles.msg}>{message}</span>}
      </div>

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>최근 내역</h2>
        {ledger === null && <span className={styles.msg}>불러오는 중…</span>}
        {ledger !== null && ledger.length === 0 && <span className={styles.msg}>아직 내역이 없어요.</span>}
        {ledger !== null && ledger.length > 0 && (
          <ul className={styles.ledger}>
            {ledger.map((row) => (
              <li key={row.id} className={styles.ledgerItem}>
                <span>
                  {reasonLabel(row.reason)}
                  <span className={styles.time}>{formatTimeAgo(row.createdAt)}</span>
                </span>
                <span className={row.amount > 0 ? styles.plus : styles.minus}>
                  {row.amount > 0 ? '+' : ''}
                  {row.amount.toLocaleString()}P
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
