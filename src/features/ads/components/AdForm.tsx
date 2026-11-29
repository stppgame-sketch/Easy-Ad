import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES } from '../../home/data/categories';
import LocationPicker from '../../map/LocationPicker';
import { useRegion } from '../../region/RegionContext';
import { regionLabel } from '../../region/regionLabel';
import { validateAdText } from '../adValidation';
import {
  AD_TYPE_OPTIONS,
  BODY_MAX,
  CONTACT_MAX,
  TITLE_MAX,
} from '../constants';
import type { PreparedPhoto } from '../imageUtils';
import type { AdType, CategoryId } from '../../../types/ad';
import type { LocationValue } from '../../../types/map';
import type { RegionSelection } from '../../../types/region';
import PhotoPicker from './PhotoPicker';
import styles from './AdForm.module.css';

export interface AdFormValues {
  type: AdType;
  category: CategoryId;
  title: string;
  body: string;
  contact: string;
  region: RegionSelection | null;
  location: LocationValue | null;
}

interface TextValues {
  type: AdType;
  category: CategoryId | null;
  title: string;
  body: string;
  contact: string;
}

interface AdFormProps {
  mode: 'create' | 'edit';
  initial?: TextValues;
  initialLocation?: LocationValue | null;
  regionText?: string; // 수정 화면에서는 지역을 바꿀 수 없어 이름만 보여줍니다.
  submitLabel: string;
  onSubmit: (values: AdFormValues, photos: PreparedPhoto[]) => Promise<string | null>;
}

const DRAFT_KEY = 'modu-ad:ad-draft:v1';
const EMPTY: TextValues = { type: 'personal', category: null, title: '', body: '', contact: '' };

// 지역 선택 화면에 다녀와도 쓰던 글이 사라지지 않도록 이 탭에 임시 저장합니다.
function loadDraft(): TextValues {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<TextValues>;
    return {
      type: parsed.type ?? EMPTY.type,
      category: parsed.category ?? null,
      title: typeof parsed.title === 'string' ? parsed.title : '',
      body: typeof parsed.body === 'string' ? parsed.body : '',
      contact: typeof parsed.contact === 'string' ? parsed.contact : '',
    };
  } catch {
    return EMPTY;
  }
}

function saveDraft(values: TextValues) {
  try {
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(values));
  } catch {
    // 저장하지 못해도 입력은 계속 가능합니다.
  }
}

function clearDraft() {
  try {
    window.sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // 무시
  }
}

export default function AdForm({
  mode,
  initial,
  initialLocation = null,
  regionText,
  submitLabel,
  onSubmit,
}: AdFormProps) {
  const { selection } = useRegion();
  const [values, setValues] = useState<TextValues>(() =>
    initial ?? (mode === 'create' ? loadDraft() : EMPTY),
  );
  const [photos, setPhotos] = useState<PreparedPhoto[]>([]);
  const [location, setLocation] = useState<LocationValue | null>(initialLocation);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (mode === 'create') saveDraft(values);
  }, [mode, values]);

  function update<K extends keyof TextValues>(key: K, value: TextValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  const hasRegion = Boolean(selection?.sigungu);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;

    if (!values.category) {
      setError('카테고리를 선택해 주세요.');
      return;
    }
    if (mode === 'create' && !hasRegion) {
      setError('지역을 시/군/구 이상까지 선택해 주세요.');
      return;
    }
    const problem = validateAdText(values.title, values.body, values.contact);
    if (problem) {
      setError(problem);
      return;
    }

    setError(null);
    setSubmitting(true);
    const message = await onSubmit(
      {
        type: values.type,
        category: values.category,
        title: values.title,
        body: values.body,
        contact: values.contact,
        region: mode === 'create' ? selection : null,
        location,
      },
      photos,
    );
    setSubmitting(false);

    if (message) {
      setError(message);
      return;
    }
    if (mode === 'create') clearDraft();
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <fieldset className={styles.fieldset}>
        <legend className={styles.label}>광고 종류</legend>
        <div className={styles.chips}>
          {AD_TYPE_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              className={styles.chip}
              aria-pressed={values.type === option.id}
              onClick={() => update('type', option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend className={styles.label}>카테고리</legend>
        <div className={styles.chips}>
          {CATEGORIES.map((category) => (
            <button
              key={category.id}
              type="button"
              className={styles.chip}
              aria-pressed={values.category === category.id}
              onClick={() => update('category', category.id)}
            >
              {category.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className={styles.field}>
        <span className={styles.label}>지역</span>
        {mode === 'create' ? (
          <Link to="/region?next=/write" className={styles.regionButton}>
            {hasRegion ? regionLabel(selection) : '지역 선택하기'}
            <span aria-hidden="true">›</span>
          </Link>
        ) : (
          <p className={styles.fixed}>{regionText}</p>
        )}
        {mode === 'edit' && (
          <span className={styles.hint}>지역을 바꾸려면 광고를 새로 올려 주세요.</span>
        )}
      </div>

      <label className={styles.field}>
        <span className={styles.label}>제목</span>
        <input
          className={styles.input}
          value={values.title}
          onChange={(e) => update('title', e.target.value)}
          maxLength={TITLE_MAX}
          placeholder="무엇을 광고하나요?"
          autoComplete="off"
        />
      </label>

      <label className={styles.field}>
        <span className={styles.label}>내용</span>
        <textarea
          className={styles.textarea}
          value={values.body}
          onChange={(e) => update('body', e.target.value)}
          maxLength={BODY_MAX}
          rows={8}
          placeholder="자세한 내용을 적어 주세요."
        />
        <span className={styles.hint}>
          {values.body.length}/{BODY_MAX}
        </span>
      </label>

      <label className={styles.field}>
        <span className={styles.label}>연락처 (선택)</span>
        <input
          className={styles.input}
          value={values.contact}
          onChange={(e) => update('contact', e.target.value)}
          maxLength={CONTACT_MAX}
          placeholder="전화번호나 오픈채팅 주소"
          autoComplete="off"
        />
        <span className={styles.hint}>입력하면 누구에게나 공개돼요.</span>
      </label>

      <div className={styles.field}>
        <span className={styles.label}>위치 (선택)</span>
        <LocationPicker value={location} onChange={setLocation} title={values.title} />
      </div>

      {mode === 'create' && (
        <div className={styles.field}>
          <span className={styles.label}>사진 (선택)</span>
          <PhotoPicker photos={photos} onChange={setPhotos} disabled={submitting} />
        </div>
      )}

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <button type="submit" className={styles.submit} disabled={submitting}>
        {submitting ? '처리 중…' : submitLabel}
      </button>
    </form>
  );
}
