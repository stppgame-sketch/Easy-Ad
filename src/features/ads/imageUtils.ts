import { env } from '../../lib/env';

export const BUCKET = 'ad-images';

const MAIN_MAX_SIDE = 1280; // 큰 사진: 긴 변 최대 1280px
const THUMB_MAX_SIDE = 640; // 목록용 사진: 긴 변 최대 640px (홈 화면에서 크게 보여주기 위함)
const MAX_ORIGINAL_BYTES = 20 * 1024 * 1024; // 원본 20MB 초과 금지
const MAX_MAIN_BYTES = 900 * 1024; // 압축 후 900KB 이하 (서버 한도 1MB)

export type ImageExt = 'webp' | 'jpg';

export interface PreparedPhoto {
  id: string;
  main: Blob;
  thumb: Blob;
  ext: ImageExt;
  previewUrl: string;
}

// 저장된 사진의 인터넷 주소 (서버에 묻지 않고 주소만 조립하므로 호출 비용이 없습니다)
export function imageUrl(path: string): string {
  return env.supabaseUrl
    ? `${env.supabaseUrl}/storage/v1/object/public/${BUCKET}/${path}`
    : '';
}

function drawScaled(bitmap: ImageBitmap, maxSide: number): HTMLCanvasElement {
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('이 기기에서는 사진을 줄일 수 없어요.');
  context.drawImage(bitmap, 0, 0, width, height);
  return canvas;
}

function toBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

// WebP 로 줄이고, 기기가 WebP 를 못 만들면 JPEG 로 대신합니다.
async function encode(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<{ blob: Blob; ext: ImageExt }> {
  const webp = await toBlob(canvas, 'image/webp', quality);
  if (webp && webp.type === 'image/webp') return { blob: webp, ext: 'webp' };
  const jpeg = await toBlob(canvas, 'image/jpeg', quality);
  if (jpeg && jpeg.type === 'image/jpeg') return { blob: jpeg, ext: 'jpg' };
  throw new Error('이 기기에서는 사진을 줄일 수 없어요.');
}

// 사진 1장을 "큰 사진 + 작은 사진" 두 장으로 줄입니다. (올리기 전에 기기에서 처리)
export async function preparePhoto(file: File): Promise<PreparedPhoto> {
  if (!file.type.startsWith('image/')) {
    throw new Error('사진 파일만 올릴 수 있어요.');
  }
  if (file.size > MAX_ORIGINAL_BYTES) {
    throw new Error('사진이 너무 커요. 20MB 이하로 골라 주세요.');
  }

  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const mainCanvas = drawScaled(bitmap, MAIN_MAX_SIDE);
    let main: { blob: Blob; ext: ImageExt } | null = null;
    for (const quality of [0.8, 0.65, 0.5]) {
      main = await encode(mainCanvas, quality);
      if (main.blob.size <= MAX_MAIN_BYTES) break;
    }
    if (!main || main.blob.size > MAX_MAIN_BYTES) {
      throw new Error('사진을 충분히 줄이지 못했어요. 다른 사진을 골라 주세요.');
    }
    const thumb = await encode(drawScaled(bitmap, THUMB_MAX_SIDE), 0.7);
    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      main: main.blob,
      thumb: thumb.blob,
      ext: main.ext,
      previewUrl: URL.createObjectURL(thumb.blob),
    };
  } finally {
    bitmap.close();
  }
}
