import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { isNativeApp, NATIVE_REDIRECT_URL } from '../../lib/native';
import { supabase } from '../../lib/supabase';

// 안드로이드 앱 전용: 시스템 브라우저에서 로그인을 마치고 앱으로 돌아오면
// 주소(modooad://auth/callback...)에 담긴 로그인 정보를 읽어 로그인을 완료합니다.
// 웹에서는 아무 일도 하지 않습니다.
export default function NativeAuthListener() {
  const navigate = useNavigate();

  useEffect(() => {
    if (!isNativeApp() || !supabase) return;
    const client = supabase;
    let disposed = false;
    let remove: (() => void) | undefined;

    (async () => {
      const { App } = await import('@capacitor/app');
      const { Browser } = await import('@capacitor/browser');

      const handle = await App.addListener('appUrlOpen', async ({ url }) => {
        if (!url.startsWith(NATIVE_REDIRECT_URL)) return;
        try {
          await Browser.close();
        } catch {
          // 이미 닫혔으면 무시
        }

        const parsed = new URL(url);
        const params = new URLSearchParams(parsed.hash.slice(1) || parsed.search.slice(1));
        const code = params.get('code');
        const accessToken = params.get('access_token');
        const refreshToken = params.get('refresh_token');

        if (code) {
          await client.auth.exchangeCodeForSession(code);
        } else if (accessToken && refreshToken) {
          await client.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
        }
        navigate('/my', { replace: true });
      });

      if (disposed) void handle.remove();
      else remove = () => void handle.remove();
    })();

    return () => {
      disposed = true;
      remove?.();
    };
  }, [navigate]);

  return null;
}
