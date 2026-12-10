import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from './AuthContext';

// 관리자 여부는 서버(is_admin 함수)가 판단합니다. 화면의 버튼은 편의일 뿐이고, 실제 삭제 권한도 서버가 다시 확인합니다.
const cache = new Map<string, boolean>();

export function useIsAdmin(): boolean {
  const { user } = useAuth();
  const id = user?.id ?? null;
  const [value, setValue] = useState<boolean>(id ? (cache.get(id) ?? false) : false);

  useEffect(() => {
    if (!supabase || !id) {
      setValue(false);
      return;
    }
    const known = cache.get(id);
    if (known !== undefined) {
      setValue(known);
      return;
    }
    let active = true;
    supabase.rpc('is_admin').then(
      ({ data, error }) => {
        const next = !error && data === true;
        if (!error) cache.set(id, next);
        if (active) setValue(next);
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [id]);

  return value;
}
