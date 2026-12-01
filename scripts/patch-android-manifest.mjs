// 안드로이드 프로젝트(npx cap add android 가 만든 것)에 필요한 설정을 덧붙입니다.
//  1) 소셜 로그인을 마치고 앱으로 돌아오는 주소(modooad://auth)를 앱이 받도록 등록
//  2) 현재 위치(지도)를 쓰기 위한 위치 권한
import fs from 'node:fs';

const file = 'android/app/src/main/AndroidManifest.xml';
let xml = fs.readFileSync(file, 'utf8');

if (!xml.includes('android:scheme="modooad"')) {
  const filter = `
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="modooad" android:host="auth" />
            </intent-filter>
        `;
  const index = xml.indexOf('</activity>');
  if (index === -1) throw new Error('AndroidManifest.xml 에서 </activity> 를 찾지 못했어요.');
  xml = xml.slice(0, index) + filter + xml.slice(index);
}

for (const permission of [
  'android.permission.ACCESS_COARSE_LOCATION',
  'android.permission.ACCESS_FINE_LOCATION',
]) {
  if (!xml.includes(permission)) {
    xml = xml.replace('</manifest>', `    <uses-permission android:name="${permission}" />\n</manifest>`);
  }
}

fs.writeFileSync(file, xml);
console.log('AndroidManifest.xml 수정 완료');
