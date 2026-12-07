import { renderAvatarSvg } from './renderer';
import type { AvatarConfig, AvatarViewMode } from './types';

export function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Exports an AvatarConfig to a lightweight WebP (or PNG fallback) Blob on the client.
 * Typically 8~22 KB at 256px, avoiding any server-side rendering costs.
 */
export async function exportAvatarToBlob(
  config: AvatarConfig,
  options: {
    size?: number;
    mode?: AvatarViewMode;
    mimeType?: 'image/webp' | 'image/png';
    quality?: number;
  } = {}
): Promise<Blob> {
  const size = options.size ?? 256;
  const mode = options.mode ?? 'bust';
  const mimeType = options.mimeType ?? 'image/webp';
  const quality = options.quality ?? 0.85;

  const height = mode === 'bust' ? size : Math.round((size * 420) / 320);
  const svg = renderAvatarSvg(config, {
    mode,
    size,
    includeBackground: true,
  });

  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = (err) => reject(err);
      image.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context is unavailable');
    ctx.drawImage(img, 0, 0, size, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, mimeType, quality)
    );
    if (blob) return blob;

    // Fallback to PNG if WebP encoder is unavailable on older Android WebView
    const fallback = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png')
    );
    if (!fallback) throw new Error('Failed to export avatar image');
    return fallback;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function downloadAvatarImage(
  config: AvatarConfig,
  filename = 'my-sosang-avatar.webp',
  mode: AvatarViewMode = 'full'
): Promise<number> {
  const blob = await exportAvatarToBlob(config, {
    size: 512,
    mode,
    mimeType: 'image/webp',
    quality: 0.86,
  });
  const dlUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = dlUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(dlUrl), 1500);
  return blob.size;
}
