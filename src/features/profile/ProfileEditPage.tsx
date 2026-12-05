import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import UserAvatar from '../avatar/UserAvatar';
import { useAuth } from '../auth/AuthContext';
import { CATEGORIES } from '../home/data/categories';
import { useRegion } from '../region/RegionContext';
import InterestRegionField from './InterestRegionField';
import { fetchMyProfile, updateMyProfile } from './profileApi';
import { validateName, validateNickname } from './profileValidation';
import { DEFAULT_NOTIFY } from '../../types/profile';
import type { MyProfile, NotifySettings, ProfileUpdate } from '../../types/profile';
import type { RegionSelection } from '../../types/region';
import styles from './ProfileEditPage.module.css';

type LoadState = 'loading' | 'ready' | 'error';
interface Notice {
  kind: 'ok' | 'error' | 'info';
  text: string;
}

const sameList = (a: string[], b: string[]) =>
  [...a].sort().join(',') === [...b].sort().join(',');

const NOTIFY_OPTIONS: { key: keyof NotifySettings; label: string }[] = [
  { key: 'comment', label: '내 글에 댓글이 달렸을 때' },
  { key: 'share', label: '내 글이 공유되었을 때' },
  { key: 'like', label: '내 글에 좋아요(♥)를 받았을 때' },
];

const sameRegion = (a: RegionSelection | null, b: RegionSelection | null) =>
  JSON.stringify(a) === JSON.stringify(b);

export default function ProfileEditPage() {
  const { user, loading } = useAuth();
  const { setSelection } = useRegion();
  const userId = user?.id;

  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [original, setOriginal] = useState<MyProfile | null>(null);
  const [nickname, setNickname] = useState('');
  const [name, setName] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [interestRegion, setInterestRegion] = useState<RegionSelection | null>(null);
  const [notify, setNotify] = useState<NotifySettings>(DEFAULT_NOTIFY);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  // 화면을 열 때 내 프로필을 한 번만 불러옵니다.
  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetchMyProfile(userId).then((profile) => {
      if (!active) return;
      if (!profile) {
        setLoadState('error');
        return;
      }
      setOriginal(profile);
      setNickname(profile.nickname);
      setName(profile.name);
      setInterests(profile.interests);
      setInterestRegion(profile.interestRegion);
      setNotify(profile.notify);
      setLoadState('ready');
    });
    return () => {
      active = false;
    };
  }, [userId]);

  if (loading) return <p className={styles.info}>확인 중…</p>;
  if (!user) return <Navigate to="/login" replace />;

  function toggleInterest(id: string) {
    setInterests((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    if (!original || !userId) return;

    const nextNickname = nickname.trim();
    const nextName = name.trim();
    const problem = validateNickname(nextNickname) ?? validateName(nextName);
    if (problem) {
      setNotice({ kind: 'error', text: problem });
      return;
    }

    // 바뀐 항목만 모읍니다. (서버 요청과 비용을 줄이기 위해)
    const changes: ProfileUpdate = {};
    if (nextNickname !== original.nickname) changes.nickname = nextNickname;
    if (nextName !== original.name) changes.name = nextName;
    if (!sameList(interests, original.interests)) changes.interests = interests;
    if (!sameRegion(interestRegion, original.interestRegion)) changes.interestRegion = interestRegion;
    const notifyChanges: Partial<NotifySettings> = {};
    for (const option of NOTIFY_OPTIONS) {
      if (notify[option.key] !== original.notify[option.key]) notifyChanges[option.key] = notify[option.key];
    }
    if (Object.keys(notifyChanges).length > 0) changes.notify = notifyChanges;

    if (Object.keys(changes).length === 0) {
      setNotice({ kind: 'info', text: '바뀐 내용이 없어요.' });
      return;
    }

    setSaving(true);
    setNotice(null);
    const error = await updateMyProfile(userId, changes);
    setSaving(false);

    if (error) {
      setNotice({ kind: 'error', text: error });
      return;
    }
    setOriginal({ ...original, nickname: nextNickname, name: nextName, interests, interestRegion, notify });
    // 관심 지역을 바꿨다면 지금부터 그 지역의 광고가 자동으로 보이게 합니다.
    if (changes.interestRegion !== undefined) setSelection(interestRegion);
    setNickname(nextNickname);
    setName(nextName);
    setNotice({ kind: 'ok', text: '저장했어요!' });
  }

  return (
    <section className={styles.page}>
      <div className={styles.head}>
        <Link to="/my" className={styles.back} aria-label="마이로 돌아가기">
          ←
        </Link>
        <h1 className={styles.title}>프로필 수정</h1>
      </div>

      {loadState === 'loading' && <p className={styles.info}>불러오는 중…</p>}
      {loadState === 'error' && (
        <p className={styles.info}>프로필을 불러오지 못했어요. 새로고침해 주세요.</p>
      )}

      {loadState === 'ready' && (
        <form className={styles.form} onSubmit={handleSave}>
          <div className={styles.avatarRow}>
            <UserAvatar avatar={original?.avatarConfig} size={64} />
            <Link to="/my/avatar" className={styles.avatarLink}>
              아바타 꾸미기
            </Link>
          </div>

          <label className={styles.field}>
            <span className={styles.label}>닉네임</span>
            <input
              className={styles.input}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={20}
              autoComplete="off"
            />
            <span className={styles.hint}>2~20자, 한글·영문·숫자·밑줄(_)</span>
          </label>

          <label className={styles.field}>
            <span className={styles.label}>이름 (실명) · 필수</span>
            <input
              className={styles.input}
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={30}
              placeholder="실명을 입력해 주세요"
              autoComplete="off"
            />
            <span className={styles.hint}>다른 사람에게는 보이지 않고, 나에게만 보여요.</span>
          </label>

          <div className={styles.field}>
            <span className={styles.label}>관심 지역</span>
            <InterestRegionField value={interestRegion} onChange={setInterestRegion} />
            <span className={styles.hint}>
              정하면 앱을 열 때 이 지역의 광고가 자동으로 먼저 보여요.
            </span>
          </div>

          <div className={styles.field}>
            <span className={styles.label}>알림 설정</span>
            <div className={styles.toggles}>
              {NOTIFY_OPTIONS.map((option) => (
                <label key={option.key} className={styles.toggleRow}>
                  <span>{option.label}</span>
                  <input
                    type="checkbox"
                    checked={notify[option.key]}
                    onChange={(e) => setNotify((prev) => ({ ...prev, [option.key]: e.target.checked }))}
                  />
                </label>
              ))}
            </div>
            <span className={styles.hint}>받은 알림은 위쪽 종 아이콘(알림 화면)에서 볼 수 있어요.</span>
          </div>

          <fieldset className={styles.fieldset}>
            <legend className={styles.label}>관심 분야</legend>
            <div className={styles.chips}>
              {CATEGORIES.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  className={styles.chip}
                  aria-pressed={interests.includes(category.id)}
                  onClick={() => toggleInterest(category.id)}
                >
                  {category.label}
                </button>
              ))}
            </div>
          </fieldset>

          {notice && (
            <p className={`${styles.notice} ${styles[notice.kind]}`} role="status">
              {notice.text}
            </p>
          )}

          <button type="submit" className={styles.save} disabled={saving}>
            {saving ? '저장 중…' : '저장하기'}
          </button>
        </form>
      )}
    </section>
  );
}
