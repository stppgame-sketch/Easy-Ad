import { useCallback, useEffect, useState } from 'react';
import { usePoints } from './PointsContext';
import { readClaim, readStart } from './pointsApi';

export type ReadPhase = 'hidden' | 'waiting' | 'ready' | 'busy' | 'got' | 'limit';

// 글 안의 "포인트 받기" 버튼: 진입 후 3~5초(무작위) 뒤에 켜지고, 서버가 글당 1회·일 한도를 확인합니다.
export function useReadPoint(adId: string | null): { phase: ReadPhase; claim: () => Promise<void> } {
  const { notify, refresh } = usePoints();
  const [phase, setPhase] = useState<ReadPhase>('hidden');

  useEffect(() => {
    setPhase('hidden');
    if (!adId) return;
    let cancelled = false;
    let timer: number | undefined;
    void readStart(adId).then((result) => {
      if (cancelled) return;
      if (result === 'none') return;
      if (result === 'already') return setPhase('got');
      if (result === 'daily_limit') return setPhase('limit');
      setPhase('waiting');
      timer = window.setTimeout(() => !cancelled && setPhase('ready'), 3000 + Math.random() * 2000);
    });
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [adId]);

  const claim = useCallback(async () => {
    if (!adId || phase !== 'ready') return;
    setPhase('busy');
    const result = await readClaim(adId);
    if (result.granted > 0) {
      notify(`+${result.granted}P 받았어요`);
      void refresh();
      setPhase('got');
    } else if (result.reason === 'daily_limit') {
      setPhase('limit');
    } else if (result.reason === 'too_early') {
      setPhase('waiting');
      window.setTimeout(() => setPhase('ready'), 1500);
    } else {
      setPhase('got');
    }
  }, [adId, phase, notify, refresh]);

  return { phase, claim };
}
