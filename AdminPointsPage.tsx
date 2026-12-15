import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useIsAdmin } from '../auth/useIsAdmin';
import { adminGrantPoints } from './adminToolsApi';
import styles from './Moderation.module.css';

// 관리자 전용: 닉네임으로 회원에게 포인트 지급 (서버가 관리자 권한과 금액을 다시 확인합니다)
export default function AdminPointsPage() {
  const { user, loading } = useAuth();
  const isAdmin = useIsAdmin();
  const [nickname, setNickname] = useState('');
  const [amount, setAmount] = useState('100');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ text: string; error: boolean } | null>(null);

  if (loading) return <p className={styles.info}>확인 중…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin) return <p className={styles.info}>관리자만 볼 수 있는 화면이에요.</p>;

  async function submit() {
    const value = Number(amount);
    if (!nickname.trim()) return setResult({ text: '닉네임을 입력해 주세요.', error: true });
    if (!Number.isInteger(value) || value < 1 || value > 1500) {
      return setResult({ text: '금액은 1~1,500P 사이의 숫자로 입력해 주세요.', error: true });
    }
    if (!window.confirm(`"${nickname.trim()}" 님에게 ${value.toLocaleString()}P 를 지급할까요?`)) return;
    setBusy(true);
    const res = await adminGrantPoints(nickname, value, note);
    setBusy(false);
    if (!res.ok) return setResult({ text: res.message, error: true });
    const partial = res.granted < value ? ` (보유 상한 1,500P 때문에 ${res.granted.toLocaleString()}P 만 지급됐어요)` : '';
    setResult({
      text: `${res.nickname} 님에게 ${res.granted.toLocaleString()}P 를 지급했어요${partial}. 현재 잔액 ${res.balance.toLocaleString()}P`,
      error: false,
    });
    if (res.granted > 0) setNote('');
  }

  return (
    <section className={styles.page}>
      <p className={styles.meta}>
        <Link to="/admin">← 관리자</Link>
      </p>
      <h1 className={styles.pageTitle}>회원에게 포인트 지급</h1>
      <div className={styles.card}>
        <label className={styles.formLabel}>
          받는 회원 닉네임
          <input className={styles.formInput} value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={30} />
        </label>
        <label className={styles.formLabel}>
          지급 포인트 (1~1,500)
          <input
            className={styles.formInput}
            type="number"
            inputMode="numeric"
            min={1}
            max={1500}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>
        <label className={styles.formLabel}>
          메모 (선택, 운영 기록용)
          <input className={styles.formInput} value={note} onChange={(e) => setNote(e.target.value)} maxLength={100} />
        </label>
        <button type="button" className={styles.submit} disabled={busy} onClick={() => void submit()}>
          {busy ? '지급 중…' : '포인트 지급'}
        </button>
        {result && <p className={result.error ? styles.error : styles.meta}>{result.text}</p>}
        <p className={styles.meta}>
          지급한 포인트도 일반 포인트처럼 14일 뒤 사라지고, 회원의 보유 상한(1,500P)을 넘길 수 없어요. 지급 기록은 서버에 남아요.
        </p>
      </div>
    </section>
  );
}
