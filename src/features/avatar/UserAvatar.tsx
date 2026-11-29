import { useMemo } from 'react';
import { AvatarSVG } from '../../components/avatar/AvatarMaker';
import Mascot from '../../components/ui/Mascot';
import { isAvatarSet, normalizeAvatar } from './avatarConfig';
import styles from './UserAvatar.module.css';

interface UserAvatarProps {
  avatar: unknown; // DB 에 저장된 avatar_config (없어도 됨)
  size?: number;
  variant?: 'face' | 'full'; // face: 동그란 얼굴(작성자 표시), full: 전신
}

// 저장된 설정을 제공받은 AvatarSVG 로 그립니다. 저장한 적이 없으면 기본 마스코트를 보여줍니다.
export default function UserAvatar({ avatar, size = 40, variant = 'face' }: UserAvatarProps) {
  const isSet = isAvatarSet(avatar);
  const config = useMemo(() => normalizeAvatar(avatar), [avatar]);

  if (variant === 'full') {
    return isSet ? <AvatarSVG avatar={config} size={size} /> : <Mascot size={size} />;
  }

  if (!isSet) {
    return (
      <span className={styles.circle} style={{ width: size, height: size }}>
        <Mascot size={size} />
      </span>
    );
  }

  // 전신 그림에서 얼굴 부분만 동그랗게 잘라 보여줍니다.
  const svgSize = Math.round(size * 1.8);
  return (
    <span className={styles.circle} style={{ width: size, height: size }}>
      <span
        className={styles.crop}
        style={{
          width: svgSize,
          height: svgSize,
          left: (size - svgSize) / 2,
          top: size / 2 - svgSize * 0.2857,
        }}
      >
        <AvatarSVG avatar={config} size={svgSize} />
      </span>
    </span>
  );
}
