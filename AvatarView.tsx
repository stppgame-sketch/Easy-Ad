import React, { useId, useMemo } from 'react';
import { decodeAvatarCode, normalizeAvatarConfig } from '../avatar/codec';
import { renderAvatarSvg } from '../avatar/renderer';
import type { AvatarConfig, AvatarViewMode } from '../avatar/types';

export interface AvatarViewProps {
  /** Accepts either an AvatarConfig object or a compact v1_... code string */
  config: Partial<AvatarConfig> | string | null | undefined;
  mode?: AvatarViewMode;
  size?: number;
  rounded?: 'circle' | 'rounded' | 'none';
  className?: string;
  alt?: string;
}

/**
 * Lightweight, zero-network avatar display component.
 * Ideal for post feeds, comment threads, store profiles, and Android WebView.
 */
export const AvatarView: React.FC<AvatarViewProps> = ({
  config,
  mode = 'bust',
  size = 64,
  rounded = 'circle',
  className = '',
  alt = '소상공인 프로필 아바타',
}) => {
  const reactId = useId();
  const uid = useMemo(() => `av${reactId.replace(/[^a-zA-Z0-9]/g, '')}`, [reactId]);

  const parsed = useMemo(
    () => (typeof config === 'string' ? decodeAvatarCode(config) : normalizeAvatarConfig(config)),
    [config]
  );

  const svgMarkup = useMemo(
    () =>
      renderAvatarSvg(parsed, {
        mode,
        uid,
        ariaLabel: alt,
        includeBackground: true,
      }),
    [parsed, mode, uid, alt]
  );

  const height = mode === 'bust' ? size : Math.round((size * 420) / 320);
  const borderRadius =
    rounded === 'circle' ? '9999px' : rounded === 'rounded' ? '18px' : '0px';

  return (
    <div
      className={className}
      style={{
        width: size,
        height,
        borderRadius,
        overflow: 'hidden',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
      // SVG string is generated purely from allowlisted palette/enum IDs
      dangerouslySetInnerHTML={{ __html: svgMarkup }}
    />
  );
};
