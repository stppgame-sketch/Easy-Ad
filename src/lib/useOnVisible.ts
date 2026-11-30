import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

// 어떤 칸(보통 목록의 맨 아래)이 화면 근처에 들어오면 callback 을 부릅니다.
// 스크롤을 내리다가 목록 끝에 가까워지면 다음 광고를 자동으로 불러오는 데 사용합니다.
export function useOnVisible<T extends Element>(
  ref: RefObject<T>,
  callback: () => void,
  enabled: boolean,
  rootMargin = '600px',
): void {
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    const element = ref.current;
    if (!enabled || !element) return;
    if (typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) callbackRef.current();
      },
      { rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, enabled, rootMargin]);
}
