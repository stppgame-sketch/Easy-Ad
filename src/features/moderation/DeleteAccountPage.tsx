import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { signOut } from '../auth/authApi';
import { deleteMyAccount } from './moderationApi';
import styles from './Moderation.module.css';

const CONFIRM_WORD = '탈퇴';

// 회원 탈퇴: 내 데이터를 모두 삭제하고 로그아웃합니다.
export default function DeleteAccountPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (loading) return <p className={styles.info}>확인 중…</p>;
  if (!user) return <Navigate to="/login" replace />;

  async function handleDelete() {
    if (busy || input.trim() !== CONFIRM_WORD) return;
    setBusy(true);
    setMessage(null);
    const error = await deleteMyAccount();
    if (error) {
      setBusy(false);
      setMessage(error);
      return;
    }
    await signOut();
    navigate('/', { replace: true });
  }

  return (
    <section className={styles.page}>
      <h1 className={styles.pageTitle}>회원 탈퇴</h1>
      <div className={styles.card}>
        <p className={styles.meta}>탈퇴하면 아래 정보가 모두 삭제되고 되돌릴 수 없어요.</p>
        <ul className={styles.warn}>
          <li>프로필(닉네임·이름·관심 분야·아바타)과 로그인 연결 정보</li>
          <li>내가 올린 광고와 사진, 내가 쓴 댓글·추천·찜</li>
          <li>받은 알림, 보유 포인트와 추천 기록</li>
        </ul>
        <p className={styles.meta}>
          포인트 사용 내역은 누구의 것인지 알 수 없는 상태로만 남고, 사진 파일은 하루 안에 완전히 지워져요. 같은
          계정으로 다시 가입해도 이전 포인트·광고는 돌아오지 않아요.
        </p>
      </div>
      <div className={styles.card}>
        <label htmlFor="confirm-word" className={styles.meta}>
          계속하려면 아래 칸에 <strong>{CONFIRM_WORD}</strong> 라고 입력해 주세요.
        </label>
        <input
          id="confirm-word"
          className={styles.field}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={CONFIRM_WORD}
          autoComplete="off"
        />
        {message && <p className={styles.error}>{message}</p>}
        <button type="button" className={styles.danger} onClick={handleDelete} disabled={busy || input.trim() !== CONFIRM_WORD}>
          {busy ? '삭제 중…' : '탈퇴하기'}
        </button>
      </div>
      <Link to="/my" className={styles.small}>
        ← 취소하고 돌아가기
      </Link>
    </section>
  );
}
