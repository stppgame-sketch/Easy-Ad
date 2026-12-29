import { readKitAvatar, kitSvg } from './kitAvatar';
import styles from './UserAvatar.module.css';

interface UserAvatarProps {
  avatar: unknown; // DB 에 저장된 avatar_config (없어도 됨)
  size?: number;
  variant?: 'face' | 'full'; // face: 동그란 얼굴(작성자 표시), full: 전신
  className?: string; // 화면 크기에 따라 크기를 바꿔야 할 때만 사용
}

// 아바타 옷장으로 꾸민 캐릭터를 그립니다. (네트워크 요청 없음)
// 아직 꾸미지 않았으면 기본 캐릭터가 보입니다.
export default function UserAvatar({ avatar, size = 40, variant = 'face', className }: UserAvatarProps) {
  const full = variant === 'full';
  const config = readKitAvatar(avatar) ?? {};
  return (
    <span
      className={[styles.kit, full ? styles.kitFull : styles.kitFace, className].filter(Boolean).join(' ')}
      style={{ width: size, height: full ? size * 1.5 : size }}
      role="img"
      aria-label="사용자 아바타"
      dangerouslySetInnerHTML={{ __html: kitSvg(config, !full) }}
    />
  );
}
