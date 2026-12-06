import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { MAX_PHOTOS } from '../constants';
import { imageUrl, preparePhoto } from '../imageUtils';
import type { EditablePhoto } from '../photoTypes';
import styles from './PhotoEditor.module.css';

interface PhotoEditorProps {
  items: EditablePhoto[];
  onChange: (next: EditablePhoto[]) => void;
  disabled?: boolean;
}

const previewOf = (item: EditablePhoto): string =>
  item.kind === 'existing' ? imageUrl(item.thumbPath ?? item.path) : item.photo.previewUrl;

// 사진 수정: 올려 둔 사진 지우기 · 새 사진 추가 · ◀ ▶ 로 순서 바꾸기 (맨 앞 사진이 대표 사진)
export default function PhotoEditor({ items, onChange, disabled }: PhotoEditorProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;

    const room = MAX_PHOTOS - items.length;
    setMessage(files.length > room ? `사진은 최대 ${MAX_PHOTOS}장까지 올릴 수 있어요.` : null);

    setBusy(true);
    const next = [...items];
    for (const file of files.slice(0, room)) {
      try {
        const photo = await preparePhoto(file);
        next.push({ kind: 'new', key: `new-${photo.id}`, photo });
      } catch (e) {
        setMessage(e instanceof Error ? e.message : '사진을 처리하지 못했어요.');
      }
    }
    onChange(next);
    setBusy(false);
  }

  function remove(index: number) {
    const target = items[index];
    if (target.kind === 'new') URL.revokeObjectURL(target.photo.previewUrl);
    onChange(items.filter((_, i) => i !== index));
  }

  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  const full = items.length >= MAX_PHOTOS;

  return (
    <div className={styles.box}>
      <div className={styles.row}>
        {items.map((item, index) => (
          <div key={item.key} className={styles.item}>
            <div className={styles.frame}>
              <img className={styles.image} src={previewOf(item)} alt={`사진 ${index + 1}`} />
              <span className={styles.order}>{index === 0 ? '대표' : index + 1}</span>
            </div>
            <div className={styles.controls}>
              <button
                type="button"
                className={styles.ctl}
                aria-label={`사진 ${index + 1} 앞으로`}
                onClick={() => move(index, -1)}
                disabled={disabled || index === 0}
              >
                ◀
              </button>
              <button
                type="button"
                className={`${styles.ctl} ${styles.del}`}
                aria-label={`사진 ${index + 1} 삭제`}
                onClick={() => remove(index)}
                disabled={disabled}
              >
                ✕
              </button>
              <button
                type="button"
                className={styles.ctl}
                aria-label={`사진 ${index + 1} 뒤로`}
                onClick={() => move(index, 1)}
                disabled={disabled || index === items.length - 1}
              >
                ▶
              </button>
            </div>
          </div>
        ))}
        {!full && (
          <button
            type="button"
            className={styles.add}
            onClick={() => inputRef.current?.click()}
            disabled={disabled || busy}
          >
            {busy ? '줄이는 중…' : `＋ ${items.length}/${MAX_PHOTOS}`}
          </button>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={handleFiles} />
      <p className={styles.hint}>
        ◀ ▶ 로 순서를 바꾸고, 맨 앞 사진이 목록에 대표로 보여요. 저장하기를 눌러야 반영돼요. (최대 {MAX_PHOTOS}장)
      </p>
      {message && <p className={styles.error}>{message}</p>}
    </div>
  );
}
