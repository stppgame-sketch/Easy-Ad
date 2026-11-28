import { useEffect, useState } from 'react';

// 값이 바뀐 뒤 잠깐(기본 0.4초) 더 바뀌지 않을 때만 새 값을 알려 줍니다.
// 검색어를 칠 때마다 서버에 요청하지 않도록 하기 위한 도구입니다.
export function useDebouncedValue<T>(value: T, delayMs = 400): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
