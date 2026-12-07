import { AvatarView } from '../../components/AvatarView';
import { readAvatarCode } from './avatarCode';

interface UserAvatarProps {
  avatar: unknown; // DB 에 저장된 avatar_config (없어도 됨)
  size?: number;
  variant?: 'face' | 'full'; // face: 동그란 얼굴(작성자 표시), full: 전신
}

// 저장된 아바타 코드로 캐릭터를 그립니다. (네트워크 요청 없음)
// 아직 설정하지 않았거나 예전 방식으로 저장된 경우에는 기본 캐릭터(확성기 소녀)가 보입니다.
export default function UserAvatar({ avatar, size = 40, variant = 'face' }: UserAvatarProps) {
  const full = variant === 'full';
  return (
    <AvatarView
      config={readAvatarCode(avatar)}
      mode={full ? 'full' : 'bust'}
      size={size}
      rounded={full ? 'rounded' : 'circle'}
      alt="사용자 아바타"
    />
  );
}
