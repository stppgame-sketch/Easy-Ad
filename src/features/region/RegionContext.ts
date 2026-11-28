import { createContext, useContext } from 'react';
import type { RegionSelection } from '../../types/region';

// 앱 어디서든 "지금 고른 지역"을 알 수 있게 해 주는 공용 상태
export interface RegionState {
  selection: RegionSelection | null;
  setSelection: (next: RegionSelection | null) => void;
}

export const RegionContext = createContext<RegionState>({
  selection: null,
  setSelection: () => {},
});

export const useRegion = (): RegionState => useContext(RegionContext);
