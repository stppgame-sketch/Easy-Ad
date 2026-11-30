import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES } from '../../home/data/categories';
import LocationPicker from '../../map/LocationPicker';
import { useRegion } from '../../region/RegionContext';
import { regionLabel } from '../../region/regionLabel';
import { useAdDraft } from '../AdDraftContext';
import type { AdDraft } from '../AdDraftContext';
import { validateAdText } from '../adValidation';
import { AD_TYPE_OPTIONS, BODY_MAX, CONTACT_MAX, TITLE_MAX } from '../constants';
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

const EMPTY_TEXT: TextValues = { type: 'personal', category: null, title: '', body: '', contact: '' };

export default function AdForm({
  mode,
  initial,
  initialLocation = null,
  regionText,
  submitLabel,
  onSubmit,
}: AdFormProps) {
  const { selection } = useRegion();
  const isCreate = mode === 'create';

  // 등록 화면: 앱 전체의 임시 보관소를 사용 → 지역 선택 화면에 다녀와도 글·사진·위치가 그대로 남습니다.
  // 수정 화면: 이 화면 안에서만 상태를 가집니다.
  const { draft, update: updateDraft } = useAdDraft();
  const [local, setLocal] = useState<AdDraft>({
    ...EMPTY_TEXT,
    ...(initial ?? {}),
    location: initialLocation,
    photos: [],
  });
  const form: AdDraft = isCreate ? draft : local;

  function patch(change: Partial<AdDraft>) {
    if (isCreate) updateDraft(change);
    else setLocal((current) => ({ ...current, ...change }));
  }

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;

    if (!form.category) {
      setError('카테고리를 선택해 주세요.');
      return;
    }
    const problem = validateAdText(form.title, form.body, form.contact);
    if (problem) {
      setError(problem);
      return;
    }

    setError(null);
    setSubmitting(true);
    const message = await onSubmit(
      {
        type: form.type,
        category: form.category,
        title: form.title,
        body: form.body,
        contact: form.contact,
        region: isCreate ? selection : null,
        location: form.location,
      },
      form.photos,
    );
    setSubmitting(false);

    if (message) setError(message);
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
              aria-pressed={form.type === option.id}
              onClick={() => patch({ type: option.id })}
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
              aria-pressed={form.category === category.id}
              onClick={() => patch({ category: category.id })}
            >
              {category.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className={styles.field}>
        <span className={styles.label}>지역 (선택)</span>
        {isCreate ? (
          <Link to="/region?next=/write" className={styles.regionButton}>
            {selection ? regionLabel(selection) : '선택 안 함 (전국)'}
            <span aria-hidden="true">›</span>
          </Link>
        ) : (
          <p className={styles.fixed}>{regionText}</p>
        )}
        <span className={styles.hint}>
          {isCreate
            ? '시/군/구까지 고르지 않아도 올릴 수 있어요. 지역을 고르면 그 동네 사람들에게 더 잘 보여요. 쓰던 내용은 그대로 유지돼요.'
            : '지역을 바꾸려면 광고를 새로 올려 주세요.'}
        </span>
      </div>

      <div className={styles.field}>
        <span className={styles.label}>위치 (선택)</span>
        <LocationPicker
          value={form.location}
          onChange={(next) => patch({ location: next })}
          title={form.title}
        />
      </div>

      <label className={styles.field}>
        <span className={styles.label}>제목</span>
        <input
          className={styles.input}
          value={form.title}
          onChange={(e) => patch({ title: e.target.value })}
          maxLength={TITLE_MAX}
          placeholder="무엇을 광고하나요?"
          autoComplete="off"
        />
      </label>

      <label className={styles.field}>
        <span className={styles.label}>내용</span>
        <textarea
          className={styles.textarea}
          value={form.body}
          onChange={(e) => patch({ body: e.target.value })}
          maxLength={BODY_MAX}
          rows={8}
          placeholder="자세한 내용을 적어 주세요."
        />
        <span className={styles.hint}>
          {form.body.length}/{BODY_MAX}
        </span>
      </label>

      <label className={styles.field}>
        <span className={styles.label}>연락처 (선택)</span>
        <input
          className={styles.input}
          value={form.contact}
          onChange={(e) => patch({ contact: e.target.value })}
          maxLength={CONTACT_MAX}
          placeholder="전화번호나 오픈채팅 주소"
          autoComplete="off"
        />
        <span className={styles.hint}>입력하면 누구에게나 공개돼요.</span>
      </label>

      {isCreate && (
        <div className={styles.field}>
          <span className={styles.label}>사진 (선택)</span>
          <PhotoPicker
            photos={form.photos}
            onChange={(next) => patch({ photos: next })}
            disabled={submitting}
          />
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
