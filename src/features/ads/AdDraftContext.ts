import { createContext, useContext } from 'react';
import type { AdType, CategoryId } from '../../types/ad';
import type { LocationValue } from '../../types/map';
import type { PreparedPhoto } from './imageUtils';

// 광고 등록 화면에서 쓰던 내용 전부
export interface AdDraft {
  type: AdType;
  category: CategoryId | null;
  title: string;
  body: string;
  contact: string;
  location: LocationValue | null;
  place: string; // 장소(주소나 이름)
  photos: PreparedPhoto[];
}

export const EMPTY_DRAFT: AdDraft = {
  type: 'personal',
  category: null,
  title: '',
  body: '',
  contact: '',
  location: null,
  place: '',
  photos: [],
};

export interface AdDraftState {
  draft: AdDraft;
  update: (patch: Partial<AdDraft>) => void;
  clear: () => void;
}

export const AdDraftContext = createContext<AdDraftState>({
  draft: EMPTY_DRAFT,
  update: () => {},
  clear: () => {},
});

export const useAdDraft = (): AdDraftState => useContext(AdDraftContext);
