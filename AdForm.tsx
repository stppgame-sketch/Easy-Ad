import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES } from '../../home/data/categories';
import InterestRegionField from '../../profile/InterestRegionField';
import { searchPlaces } from '../../map/geocode';
import { useRegion } from '../../region/RegionContext';
import { regionLabel } from '../../region/regionLabel';
import { useAdDraft } from '../AdDraftContext';
import type { AdDraft } from '../AdDraftContext';
import { validateAdText, validatePlace } from '../adValidation';
import { AD_TYPE_OPTIONS, BODY_MAX, CONTACT_MAX, TITLE_MAX } from '../constants';
import type { PreparedPhoto } from '../imageUtils';
import type { EditablePhoto } from '../photoTypes';
import type { AdType, CategoryId } from '../../../types/ad';
import { isInKorea } from '../../../types/map';
import type { LocationValue } from '../../../types/map';
import type { RegionSelection } from '../../../types/region';
import PhotoEditor from './PhotoEditor';
import PhotoPicker from './PhotoPicker';
import styles from './AdForm.module.css';

export interface AdFormValues {
  type: AdType;
  category: CategoryId;
  title: string;
  body: string;
  contact: string;
  region: RegionSelection | null;
  location: LocationValue | null; // 지도에서 찍은 정확한 위치 (선택)
  place: string; // 장소: 주소나 이름 (필수)
  photoItems: EditablePhoto[]; // 수정 화면에서만 사용: 사진 목록(순서대로). 등록 화면에서는 비어 있음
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
  initialPlace?: string;
  initialRegion?: RegionSelection | null; // 수정 화면: 지금 광고의 지역
  initialPhotos?: EditablePhoto[]; // 수정 화면: 지금 올려 둔 사진
  submitLabel: string;
  onSubmit: (values: AdFormValues, photos: PreparedPhoto[]) => Promise<string | null>;
}

// 장소 글자로 대략적인 좌표를 찾습니다. ("내 주변 광고"에 보이게 하기 위한 것이며, 지도 열기는 글자로 검색합니다)
// 등록 버튼을 눌렀을 때 한 번만 요청하고, 못 찾으면 좌표 없이 올립니다.
async function findPoint(place: string, regionName: string): Promise<LocationValue | null> {
  const text = place.trim();
  const query = regionName && !text.includes(regionName) ? `${regionName} ${text}` : text;
  const list = await searchPlaces(query);
  const first = list?.[0];
  if (!first || !isInKorea({ lat: first.lat, lng: first.lng })) return null;
  return {
    lat: Math.round(first.lat * 1e6) / 1e6,
    lng: Math.round(first.lng * 1e6) / 1e6,
    addressText: text,
  };
}

const EMPTY_TEXT: TextValues = { type: 'personal', category: null, title: '', body: '', contact: '' };

export default function AdForm({
  mode,
  initial,
  initialLocation = null,
  initialPlace = '',
  initialRegion = null,
  initialPhotos = [],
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
    place: initialPlace,
    photos: [],
  });
  const form: AdDraft = isCreate ? draft : local;

  function patch(change: Partial<AdDraft>) {
    if (isCreate) updateDraft(change);
    else setLocal((current) => ({ ...current, ...change }));
  }

  // 수정 화면 전용 상태: 지역, 사진 목록
  const [editRegion, setEditRegion] = useState<RegionSelection | null>(initialRegion);
  const [photoItems, setPhotoItems] = useState<EditablePhoto[]>(initialPhotos);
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
    // 위치(필수): 장소(주소나 이름)만 필수입니다. 지역은 전국·시/도 전체여도 괜찮습니다.
    const placeProblem = validatePlace(form.place);
    if (placeProblem) {
      setError(placeProblem);
      return;
    }

    setError(null);
    setSubmitting(true);

    // 장소 글자가 그대로면 예전 좌표를 유지하고, 새로 쓰거나 바꿨으면 글자로 다시 찾습니다.
    const placeUnchanged = !isCreate && form.place.trim() === initialPlace.trim();
    const location = placeUnchanged
      ? form.location
      : await findPoint(form.place, (isCreate ? selection : editRegion)?.sigungu?.name ?? '');

    const message = await onSubmit(
      {
        type: form.type,
        category: form.category,
        title: form.title,
        body: form.body,
        contact: form.contact,
        region: isCreate ? selection : editRegion,
        location,
        place: form.place.trim(),
        photoItems: isCreate ? [] : photoItems,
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

      <fieldset className={styles.locationBox}>
        <legend className={styles.label}>
          위치 <span className={styles.required}>(필수)</span>
        </legend>

        <div className={styles.field}>
          <span className={styles.subLabel}>지역 (선택)</span>
          {isCreate ? (
            <Link to="/region?next=/write" className={styles.regionButton}>
              {selection ? regionLabel(selection) : '전국 (선택 안 함)'}
              <span aria-hidden="true">›</span>
            </Link>
          ) : (
            <InterestRegionField value={editRegion} onChange={setEditRegion} label="광고" allowDong />
          )}
          <span className={styles.hint}>전국이나 시/도 전체도 괜찮아요. 세부 지역은 정하지 않아도 돼요.</span>
        </div>

        <label className={styles.field}>
          <span className={styles.subLabel}>장소 (주소나 이름)</span>
          <input
            className={styles.input}
            value={form.place}
            onChange={(e) => patch({ place: e.target.value })}
            maxLength={200}
            placeholder="예: 우동 1408-3 / 해운대 해수욕장 / 역삼역 3번 출구"
            autoComplete="off"
          />
          <span className={styles.hint}>
            주소나 장소 이름만 글자로 적어 주세요. 등록한 뒤 이 장소를 누르면 네이버·카카오·구글 지도로 볼 수 있어요.
          </span>
        </label>
      </fieldset>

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

      <div className={styles.field}>
        <span className={styles.label}>사진 (선택)</span>
        {isCreate ? (
          <PhotoPicker
            photos={form.photos}
            onChange={(next) => patch({ photos: next })}
            disabled={submitting}
          />
        ) : (
          <PhotoEditor items={photoItems} onChange={setPhotoItems} disabled={submitting} />
        )}
      </div>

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
