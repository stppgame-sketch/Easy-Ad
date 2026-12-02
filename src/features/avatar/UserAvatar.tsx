import { useMemo } from 'react';
import ModuAvatar from './ModuAvatar';
import { START_AVATAR, isAvatarSet, normalizeAvatar } from './avatarConfig';
import styles from './UserAvatar.module.css';

interface UserAvatarProps {
  avatar: unknown; // DB 에 저장된 avatar_config (없어도 됨)
  size?: number;
  variant?: 'face' | 'full'; // face: 동그란 얼굴(작성자 표시), full: 상반신 전체
}

// 저장된 설정을 새 아바타 그림으로 보여줍니다. 저장한 적이 없으면 기본 소녀 모습을 보여줍니다.
export default function UserAvatar({ avatar, size = 40, variant = 'face' }: UserAvatarProps) {
  const config = useMemo(
    () => (isAvatarSet(avatar) ? normalizeAvatar(avatar) : START_AVATAR),
    [avatar],
  );

  if (variant === 'full') return <ModuAvatar avatar={config} size={size} />;

  // 상반신 그림에서 얼굴 부분만 동그랗게 잘라 보여줍니다. (얼굴 중심 = 그림 높이의 100/280)
  const svgSize = Math.round(size * 1.8);
  return (
    <span className={styles.circle} style={{ width: size, height: size }}>
      <span
        className={styles.crop}
        style={{
          width: svgSize,
          height: svgSize,
          left: (size - svgSize) / 2,
          top: size / 2 - (svgSize * 100) / 280,
        }}
      >
        <ModuAvatar avatar={config} size={svgSize} />
      </span>
    </span>
  );
}
