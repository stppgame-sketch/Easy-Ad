import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { MAX_PHOTOS } from '../constants';
import { preparePhoto } from '../imageUtils';
import type { PreparedPhoto } from '../imageUtils';
import styles from './PhotoPicker.module.css';

interface PhotoPickerProps {
  photos: PreparedPhoto[];
  onChange: (next: PreparedPhoto[]) => void;
  disabled?: boolean;
}

// 사진 고르기: 고른 즉시 기기에서 줄여 두고, 등록할 때 줄인 사진만 올립니다.
export default function PhotoPicker({ photos, onChange, disabled }: PhotoPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef(photos);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  // 화면을 벗어날 때 미리보기용 임시 주소를 정리합니다.
  useEffect(
    () => () => {
      photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.previewUrl));
    },
    [],
  );

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;

    const room = MAX_PHOTOS - photos.length;
    if (files.length > room) {
      setMessage(`사진은 최대 ${MAX_PHOTOS}장까지 올릴 수 있어요.`);
    } else {
      setMessage(null);
    }

    setBusy(true);
    const next = [...photos];
    for (const file of files.slice(0, room)) {
      try {
        next.push(await preparePhoto(file));
      } catch (e) {
        setMessage(e instanceof Error ? e.message : '사진을 처리하지 못했어요.');
      }
    }
    onChange(next);
    setBusy(false);
  }

  function remove(id: string) {
    const target = photos.find((photo) => photo.id === id);
    if (target) URL.revokeObjectURL(target.previewUrl);
    onChange(photos.filter((photo) => photo.id !== id));
  }

  const full = photos.length >= MAX_PHOTOS;

  return (
    <div className={styles.box}>
      <div className={styles.row}>
        {photos.map((photo, index) => (
          <div key={photo.id} className={styles.item}>
            <img className={styles.image} src={photo.previewUrl} alt={`사진 ${index + 1}`} />
            <button
              type="button"
              className={styles.remove}
              aria-label={`사진 ${index + 1} 삭제`}
              onClick={() => remove(photo.id)}
              disabled={disabled}
            >
              ✕
            </button>
          </div>
        ))}
        {!full && (
          <button
            type="button"
            className={styles.add}
            onClick={() => inputRef.current?.click()}
            disabled={disabled || busy}
          >
            {busy ? '줄이는 중…' : `＋ ${photos.length}/${MAX_PHOTOS}`}
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={handleFiles}
      />
      <p className={styles.hint}>
        사진은 자동으로 작게 줄여서 올려요. (최대 {MAX_PHOTOS}장)
      </p>
      {message && <p className={styles.error}>{message}</p>}
    </div>
  );
}
