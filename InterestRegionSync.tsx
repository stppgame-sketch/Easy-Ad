import { useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';
import { fetchInterestRegion } from '../profile/profileApi';
import { useRegion } from './RegionContext';

// 로그인한 사람의 관심 지역이 있으면, 접속할 때 한 번 그 지역으로 자동 설정합니다.
// (이 탭에서 이미 적용했다면 다시 덮어쓰지 않아서, 직접 바꾼 지역이 유지됩니다)
export default function InterestRegionSync() {
  const { user } = useAuth();
  const { setSelection } = useRegion();
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    const key = `modu-ad:interest-applied:${userId}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
    } catch {
      // 읽지 못해도 계속 진행합니다.
    }
    let active = true;
    fetchInterestRegion(userId).then((region) => {
      if (!active) return;
      try {
        window.sessionStorage.setItem(key, '1');
      } catch {
        // 저장하지 못해도 괜찮습니다.
      }
      if (region) setSelection(region);
    });
    return () => {
      active = false;
    };
  }, [userId, setSelection]);

  return null;
}
