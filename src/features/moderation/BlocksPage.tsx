import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { fetchBlockedUsers, unblockUser } from './moderationApi';
import type { BlockedUser } from './moderationApi';
import styles from './Moderation.module.css';

// 내가 차단한 사용자 목록과 차단 해제
export default function BlocksPage() {
  const { user, loading } = useAuth();
  const userId = user?.id;
  const [list, setList] = useState<BlockedUser[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    setList(await fetchBlockedUsers(userId));
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <p className={styles.info}>확인 중…</p>;
  if (!user) return <Navigate to="/login" replace />;

  async function handleUnblock(targetId: string) {
    if (!userId) return;
    const error = await unblockUser(userId, targetId);
    setMessage(error);
    if (!error) await load();
  }

  return (
    <section className={styles.page}>
      <h1 className={styles.pageTitle}>차단 관리</h1>
      <div className={styles.card}>
        <p className={styles.meta}>차단한 사용자의 광고와 댓글은 내 화면에 보이지 않아요.</p>
        {list === null && <p className={styles.info}>불러오는 중…</p>}
        {list !== null && list.length === 0 && <p className={styles.info}>차단한 사용자가 없어요.</p>}
        {list !== null && list.length > 0 && (
          <ul className={styles.list}>
            {list.map((item) => (
              <li key={item.id} className={styles.listItem}>
                <span>{item.nickname}</span>
                <button type="button" className={styles.small} onClick={() => handleUnblock(item.id)}>
                  차단 해제
                </button>
              </li>
            ))}
          </ul>
        )}
        {message && <p className={styles.error}>{message}</p>}
      </div>
      <Link to="/my" className={styles.small}>
        ← 마이로 돌아가기
      </Link>
    </section>
  );
}
