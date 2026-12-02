import { useState } from 'react';
import { CATALOG } from './avatarCatalog';
import type { AvatarConfig, AvatarPartGroup } from '../../components/avatar/AvatarMaker';
import ModuAvatar from './ModuAvatar';
import { START_AVATAR } from './avatarConfig';
import styles from './ModuAvatarMaker.module.css';

interface ModuAvatarMakerProps {
  initialAvatar: AvatarConfig;
  saving?: boolean;
  onSave: (avatar: AvatarConfig) => void;
}

const GROUPS: { key: AvatarPartGroup; title: string; swatch: boolean }[] = [
  { key: 'skin', title: '피부색', swatch: true },
  { key: 'hair', title: '머리색', swatch: true },
  { key: 'outfit', title: '옷', swatch: true },
  { key: 'eyes', title: '눈', swatch: false },
  { key: 'mouth', title: '입', swatch: false },
  { key: 'accessory', title: '꾸미기', swatch: false },
];

// 아바타 꾸미기 화면 (새 그림용). 저장하는 값의 모양은 예전과 같습니다.
export default function ModuAvatarMaker({ initialAvatar, saving = false, onSave }: ModuAvatarMakerProps) {
  const [avatar, setAvatar] = useState<AvatarConfig>(initialAvatar);

  function setPart(group: AvatarPartGroup, id: string) {
    setAvatar((prev) => ({ ...prev, [group]: id }));
  }

  function randomize() {
    const pick = (group: AvatarPartGroup) =>
      CATALOG[group][Math.floor(Math.random() * CATALOG[group].length)].id;
    setAvatar((prev) => ({
      ...prev,
      skin: pick('skin'),
      hair: pick('hair'),
      outfit: pick('outfit'),
      eyes: pick('eyes'),
      mouth: pick('mouth'),
      accessory: pick('accessory'),
    }));
  }

  return (
    <div className={styles.maker}>
      <div className={styles.stage}>
        <ModuAvatar avatar={avatar} size={240} />
      </div>

      <div className={styles.row}>
        <span className={styles.rowTitle}>스타일</span>
        <div className={styles.chips}>
          <button
            type="button"
            className={styles.chip}
            aria-pressed={avatar.gender === 'girl'}
            onClick={() => setAvatar((prev) => ({ ...prev, gender: 'girl' }))}
          >
            올림머리
          </button>
          <button
            type="button"
            className={styles.chip}
            aria-pressed={avatar.gender !== 'girl'}
            onClick={() => setAvatar((prev) => ({ ...prev, gender: 'boy' }))}
          >
            짧은 머리
          </button>
          <button
            type="button"
            className={styles.chip}
            aria-pressed={avatar.blush}
            onClick={() => setAvatar((prev) => ({ ...prev, blush: !prev.blush }))}
          >
            볼터치
          </button>
        </div>
      </div>

      {GROUPS.map((group) => (
        <div key={group.key} className={styles.row}>
          <span className={styles.rowTitle}>{group.title}</span>
          <div className={styles.chips}>
            {CATALOG[group.key].map((part) =>
              group.swatch ? (
                <button
                  key={part.id}
                  type="button"
                  className={styles.swatch}
                  style={{ background: part.color }}
                  aria-label={part.label}
                  title={part.label}
                  aria-pressed={avatar[group.key] === part.id}
                  onClick={() => setPart(group.key, part.id)}
                />
              ) : (
                <button
                  key={part.id}
                  type="button"
                  className={styles.chip}
                  aria-pressed={avatar[group.key] === part.id}
                  onClick={() => setPart(group.key, part.id)}
                >
                  {part.label}
                </button>
              ),
            )}
          </div>
        </div>
      ))}

      <div className={styles.actions}>
        <button type="button" className={styles.ghost} onClick={randomize}>
          🎲 랜덤
        </button>
        <button type="button" className={styles.ghost} onClick={() => setAvatar(START_AVATAR)}>
          처음 모습
        </button>
        <button type="button" className={styles.save} disabled={saving} onClick={() => onSave(avatar)}>
          {saving ? '저장하는 중…' : '저장하기'}
        </button>
      </div>
    </div>
  );
}
