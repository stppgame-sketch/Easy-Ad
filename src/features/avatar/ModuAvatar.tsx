import { useId, useMemo } from 'react';
import { CATALOG } from './avatarCatalog';
import type { AvatarConfig, AvatarPartGroup } from '../../components/avatar/AvatarMaker';
import { buildAvatarSvg } from './avatarArt';

interface ModuAvatarProps {
  avatar: AvatarConfig; // normalizeAvatar 로 정리된 값
  size?: number;
  className?: string;
}

function colorOf(group: AvatarPartGroup, id: string): string {
  const part = CATALOG[group].find((item) => item.id === id) ?? CATALOG[group][0];
  return part.color ?? '#999999';
}

// 새 아바타 그림. 저장 형식(avatar_config)은 그대로이고, 같은 부품 번호를 새 그림으로 그립니다.
// (이미 저장된 아바타도 자동으로 새 모습으로 보입니다.)
export default function ModuAvatar({ avatar, size = 240, className }: ModuAvatarProps) {
  const uid = 'ma' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const markup = useMemo(
    () =>
      buildAvatarSvg(
        {
          skin: colorOf('skin', avatar.skin),
          hair: colorOf('hair', avatar.hair),
          outfit: colorOf('outfit', avatar.outfit),
          outfitId: avatar.outfit,
          eyes: avatar.eyes,
          mouth: avatar.mouth,
          accessory: avatar.accessory,
          blush: avatar.blush,
          girl: avatar.gender === 'girl',
        },
        uid,
      ),
    [avatar, uid],
  );

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 240 280"
      role="img"
      aria-label="사용자 아바타"
      xmlns="http://www.w3.org/2000/svg"
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}
