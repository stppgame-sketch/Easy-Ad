import { useEffect } from 'react';
import { usePoints } from './PointsContext';
import { readClaim, readStart } from './pointsApi';

const WAIT_MS = 10_500; // 서버 기준 10초 + 여유

// 남의 광고를 열어 10초 동안 보고 있으면 +15P (하루 최대 150P). 화면이 보일 때만 인정합니다.
export function useReadReward(adId: string | null): void {
  const { notify, refresh } = usePoints();

  useEffect(() => {
    if (!adId) return;
    let cancelled = false;
    let timer: number | undefined;

    const claim = async (retry: boolean) => {
      const result = await readClaim(adId);
      if (cancelled) return;
      if (result.granted > 0) {
        notify(`광고를 읽고 +${result.granted}P 받았어요`);
        void refresh();
      } else if (result.tooEarly && retry) {
        timer = window.setTimeout(() => void claim(false), 2000);
      }
    };

    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      document.removeEventListener('visibilitychange', onVisible);
      void claim(true);
    };

    const attempt = () => {
      if (cancelled) return;
      if (document.visibilityState === 'visible') void claim(true);
      else document.addEventListener('visibilitychange', onVisible);
    };

    void readStart(adId).then((ok) => {
      if (!ok || cancelled) return;
      timer = window.setTimeout(attempt, WAIT_MS);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [adId, notify, refresh]);
}
