import { useCallback, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { RegionPick, RegionSelection } from '../../types/region';
import { RegionContext } from './RegionContext';

const STORAGE_KEY = 'modu-ad:region:v1';

function isPick(value: unknown): value is RegionPick {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.code === 'string' && typeof v.name === 'string';
}

function isSelection(value: unknown): value is RegionSelection {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    isPick(v.sido) &&
    (v.sigungu === undefined || isPick(v.sigungu)) &&
    (v.dong === undefined || isPick(v.dong))
  );
}

// 이전에 고른 지역을 기기에서 읽어옵니다. (잘못된 값이면 무시)
function loadSelection(): RegionSelection | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isSelection(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

interface RegionProviderProps {
  children: ReactNode;
}

export default function RegionProvider({ children }: RegionProviderProps) {
  const [selection, setSelectionState] = useState<RegionSelection | null>(
    loadSelection,
  );

  const setSelection = useCallback((next: RegionSelection | null) => {
    setSelectionState(next);
    try {
      if (next) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // 저장하지 못해도 이번 접속에서는 정상 동작합니다.
    }
  }, []);

  const value = useMemo(
    () => ({ selection, setSelection }),
    [selection, setSelection],
  );

  return <RegionContext.Provider value={value}>{children}</RegionContext.Provider>;
}
