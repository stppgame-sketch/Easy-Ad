import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import type { AvatarConfig } from '../../avatar/types';
import { AvatarBuilder } from '../../components/AvatarBuilder';
import { useAuth } from '../auth/AuthContext';
import { providerLabel } from '../auth/providerLabel';
import { fetchMyAvatar, saveMyAvatar } from './avatarApi';
import { configFromStored } from './avatarCode';
import styles from './AvatarEditPage.module.css';

type LoadState = 'loading' | 'ready' | 'error';
interface Notice {
  kind: 'info' | 'ok' | 'error';
  text: string;
}

export default function AvatarEditPage() {
  const { user, loading } = useAuth();
  const userId = user?.id;

  const [state, setState] = useState<LoadState>('loading');
  const [initial, setInitial] = useState<AvatarConfig | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  // 화면을 열 때 저장된 아바타를 한 번 불러옵니다. (새로고침·재로그인 후에도 복원)
  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchMyAvatar(userId).then((result) => {
      if (!active) return;
      if (result.status === 'error') {
        setState('error');
        return;
      }
      setInitial(configFromStored(result.raw)); // 저장된 아바타, 없으면 기본 캐릭터
      setState('ready');
    });
    return () => {
      active = false;
    };
  }, [userId]);

  // 저장 성공 안내는 잠시 뒤 사라집니다.
  useEffect(() => {
    if (notice?.kind !== 'ok') return;
    const timer = window.setTimeout(() => setNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  if (loading) return <p className={styles.info}>확인 중…</p>;
  if (!user) return <Navigate to="/login" replace />;

  // 빌더에는 저장 성공 여부(true/false)를 돌려줍니다. (실패하면 "저장되었습니다" 문구를 띄우지 않음)
  async function handleSave(_config: AvatarConfig, code: string): Promise<boolean> {
    if (!userId || saving) return false;
    setSaving(true);
    setNotice({ kind: 'info', text: '저장하는 중…' });
    const result = await saveMyAvatar(userId, code);
    setSaving(false);
    if (!result.ok) {
      setNotice({ kind: 'error', text: result.message });
      return false;
    }
    setNotice({ kind: 'ok', text: result.charged ? '아바타를 저장했어요! (100P 사용)' : '아바타를 저장했어요!' });
    return true;
  }

  return (
    <section className={styles.page}>
      <div className={styles.head}>
        <Link to="/my" className={styles.back} aria-label="마이로 돌아가기">
          ←
        </Link>
        <h1 className={styles.title}>아바타 꾸미기</h1>
      </div>

      <p className={styles.account}>
        처음 설정은 무료예요. 다시 설정하면 100포인트가 차감돼요.
        <br />
        {(user.identities ?? []).map((i) => providerLabel(i.provider)).join('·') || '소셜'} 계정에 저장돼요.
        구글과 카카오로 따로 로그인하면 서로 다른 계정이라 아바타가 따로 저장돼요. (마이 화면에서 로그인을 연결할 수 있어요)
      </p>

      {state === 'loading' && <p className={styles.info}>내 아바타를 불러오는 중…</p>}
      {state === 'error' && (
        <p className={styles.info}>
          아바타를 불러오지 못했어요. 새로고침하거나 다시 로그인해 주세요.
        </p>
      )}

      {state === 'ready' && initial && (
        <div className={styles.maker}>
          <AvatarBuilder initialConfig={initial} saving={saving} onSave={handleSave} />
        </div>
      )}

      {notice && (
        <p className={`${styles.toast} ${styles[notice.kind]}`} role="status" aria-live="polite">
          {notice.text}
        </p>
      )}
    </section>
  );
}
