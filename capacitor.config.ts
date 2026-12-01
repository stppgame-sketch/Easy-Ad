import type { CapacitorConfig } from '@capacitor/cli';

// 같은 웹 앱(dist)을 안드로이드 앱 안에 담아서 실행합니다. (코드는 하나, 웹과 앱이 같이 업데이트됨)
const config: CapacitorConfig = {
  appId: 'kr.modooad.app',
  appName: '모두의 광고',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
