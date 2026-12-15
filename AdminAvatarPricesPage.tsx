import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { KIT_SLOTS } from '../avatar/kitItems';
import { useAuth } from '../auth/AuthContext';
import { useIsAdmin } from '../auth/useIsAdmin';
import { adminSetItemPrice, fetchAvatarPrices } from './adminToolsApi';
import styles from './Moderation.module.css';

// 관리자 전용: 아바타 아이템별 가격 설정 (0~5,000P). 이미 산 회원은 그대로 쓰고, 앞으로 사는 회원부터 새 가격입니다.
export default function AdminAvatarPricesPage() {
  const { user, loading } = useAuth();
  const isAdmin = useIsAdmin();
  const [prices, setPrices] = useState<Map<string, number> | null>(null);
  const [failed, setFailed] = useState(false);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [slot, setSlot] = useState(KIT_SLOTS[0]?.slot ?? 'hair');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const load = useCallback(async () => {
    const map = await fetchAvatarPrices();
    setFailed(map === null);
    setPrices(map);
  }, []);

  useEffect(() => {
    if (isAdmin) void load();
  }, [isAdmin, load]);

  if (loading) return <p className={styles.info}>확인 중…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin) return <p className={styles.info}>관리자만 볼 수 있는 화면이에요.</p>;

  async function save(id: string, name: string) {
    const value = Number(edits[id]);
    if (!Number.isInteger(value) || value < 0 || value > 5000) {
      return setMessage({ text: '가격은 0~5,000 사이의 숫자로 입력해 주세요.', error: true });
    }
    setBusyId(id);
    const error = await adminSetItemPrice(id, value);
    setBusyId(null);
    if (error) return setMessage({ text: error, error: true });
    setMessage({ text: `${name} 가격을 ${value.toLocaleString()}P 로 바꿨어요.`, error: false });
    setEdits((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    await load();
  }

  const current = KIT_SLOTS.find((item) => item.slot === slot);

  return (
    <section className={styles.page}>
      <p className={styles.meta}>
        <Link to="/admin">← 관리자</Link>
      </p>
      <h1 className={styles.pageTitle}>아바타 아이템 가격</h1>
      <p className={styles.meta}>0P 로 두면 무료 아이템이에요. 이미 산 회원은 그대로 쓰고, 앞으로 사는 회원부터 새 가격이 적용돼요.</p>
      <div className={styles.tabs} role="tablist">
        {KIT_SLOTS.map((item) => (
          <button
            key={item.slot}
            type="button"
            role="tab"
            aria-selected={slot === item.slot}
            className={slot === item.slot ? `${styles.tab} ${styles.tabOn}` : styles.tab}
            onClick={() => setSlot(item.slot)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {message && <p className={message.error ? styles.error : styles.meta}>{message.text}</p>}
      {failed && <p className={styles.info}>가격표를 불러오지 못했어요. SQL 0020 을 실행했는지 확인해 주세요.</p>}
      {!failed && prices === null && <p className={styles.info}>불러오는 중…</p>}

      {prices &&
        current?.items.map((item) => {
          const now = prices.get(item.id);
          const edit = edits[item.id];
          const changed = edit !== undefined && edit !== String(now);
          return (
            <article key={item.id} className={styles.card}>
              <div className={styles.meta}>
                {item.name} ({item.id}) · 현재 {now === undefined ? '표에 없음' : `${now.toLocaleString()}P`}
              </div>
              <div className={styles.actions}>
                <input
                  className={styles.formInput}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={5000}
                  aria-label={`${item.name} 새 가격`}
                  value={edit ?? (now === undefined ? '' : String(now))}
                  disabled={now === undefined}
                  onChange={(e) => setEdits((prev) => ({ ...prev, [item.id]: e.target.value }))}
                />
                <button
                  type="button"
                  className={styles.small}
                  disabled={!changed || busyId === item.id}
                  onClick={() => void save(item.id, item.name)}
                >
                  {busyId === item.id ? '저장 중…' : '저장'}
                </button>
              </div>
            </article>
          );
        })}
    </section>
  );
}
