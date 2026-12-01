import { Capacitor } from '@capacitor/core';

// 안드로이드 앱 안에서 실행 중인지 (웹 브라우저에서는 false)
export const isNativeApp = (): boolean => Capacitor.isNativePlatform();

// 앱에서 소셜 로그인을 마친 뒤 앱으로 돌아오는 주소(딥링크).
// Supabase 의 Redirect URLs 에도 똑같이 등록해야 합니다.
export const NATIVE_REDIRECT_URL = 'modooad://auth/callback';
