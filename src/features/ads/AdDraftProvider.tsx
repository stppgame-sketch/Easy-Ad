import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AdDraftContext, EMPTY_DRAFT } from './AdDraftContext';
import type { AdDraft } from './AdDraftContext';

const STORAGE_KEY = 'modu-ad:ad-draft:v2';

type SavedDraft = Omit<AdDraft, 'photos'>;

// 글·위치는 이 탭에 임시 저장해서 새로고침해도 남고,
// 사진은 용량이 커서 앱이 열려 있는 동안(화면 이동 사이)에만 유지합니다.
function load(): AdDraft {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_DRAFT;
    const saved = JSON.parse(raw) as Partial<SavedDraft>;
    return {
      type: saved.type ?? EMPTY_DRAFT.type,
      category: saved.category ?? null,
      title: typeof saved.title === 'string' ? saved.title : '',
      body: typeof saved.body === 'string' ? saved.body : '',
      contact: typeof saved.contact === 'string' ? saved.contact : '',
      location: saved.location ?? null,
      place: typeof saved.place === 'string' ? saved.place : '',
      photos: [],
    };
  } catch {
    return EMPTY_DRAFT;
  }
}

interface AdDraftProviderProps {
  children: ReactNode;
}

export default function AdDraftProvider({ children }: AdDraftProviderProps) {
  const [draft, setDraft] = useState<AdDraft>(load);
  const draftRef = useRef(draft);

  useEffect(() => {
    draftRef.current = draft;
    try {
      const { photos: _photos, ...saved } = draft;
      void _photos;
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // 저장하지 못해도 입력은 계속 가능합니다.
    }
  }, [draft]);

  const update = useCallback((patch: Partial<AdDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
  }, []);

  // 등록을 마쳤을 때 비웁니다. (사진 미리보기용 임시 주소도 함께 정리)
  const clear = useCallback(() => {
    draftRef.current.photos.forEach((photo) => URL.revokeObjectURL(photo.previewUrl));
    setDraft(EMPTY_DRAFT);
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // 무시
    }
  }, []);

  const value = useMemo(() => ({ draft, update, clear }), [draft, update, clear]);

  return <AdDraftContext.Provider value={value}>{children}</AdDraftContext.Provider>;
}
