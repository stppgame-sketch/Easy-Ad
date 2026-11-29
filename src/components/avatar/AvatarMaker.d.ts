import type { ReactElement } from 'react';

// 제공받은 AvatarMaker.jsx 를 TypeScript 에서 쓰기 위한 타입 선언입니다.
// (소스 파일은 그대로 두고, 모양만 알려 줍니다.)

export interface AvatarConfig {
  skin: string;
  hair: string;
  outfit: string;
  eyes: string;
  mouth: string;
  accessory: string;
  blush: boolean;
  gender: string; // 'boy' | 'girl'
  version?: number;
  renderer?: string;
}

export interface AvatarMakerProps {
  initialAvatar?: Partial<AvatarConfig>;
  onSave?: (avatar: AvatarConfig) => void;
}

export interface AvatarSVGProps {
  avatar: AvatarConfig;
  size?: number;
  className?: string;
}

export type AvatarPartGroup = 'skin' | 'hair' | 'outfit' | 'eyes' | 'mouth' | 'accessory';

export interface AvatarPart {
  id: string;
  label: string;
  color?: string;
}

declare function AvatarMaker(props: AvatarMakerProps): ReactElement;
export default AvatarMaker;

export function AvatarSVG(props: AvatarSVGProps): ReactElement;
export const CATALOG: Record<AvatarPartGroup, AvatarPart[]>;
export const DEFAULT_AVATAR: AvatarConfig;
