"""안드로이드 프로젝트(npx cap add android 로 만든 폴더)를 출시용으로 손봅니다. GitHub Actions 가 실행합니다.
 - 위치 권한(내 주변 기능), 로그인 복귀 주소(modooad://auth), 백업 끄기
 - 서명 설정(키 정보는 환경변수로만 받음), 버전 번호
"""
import os
import re
import sys

ROOT = sys.argv[1] if len(sys.argv) > 1 else 'android'
manifest_path = os.path.join(ROOT, 'app/src/main/AndroidManifest.xml')
gradle_path = os.path.join(ROOT, 'app/build.gradle')

# ---- AndroidManifest.xml
m = open(manifest_path, encoding='utf-8').read()
m = m.replace('android:allowBackup="true"', 'android:allowBackup="false"')
if 'android.permission.ACCESS_COARSE_LOCATION' not in m:
    m = m.replace(
        '<uses-permission android:name="android.permission.INTERNET" />',
        '<uses-permission android:name="android.permission.INTERNET" />\n'
        '    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />\n'
        '    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />',
    )
if 'android:scheme="modooad"' not in m:
    link = (
        '            <intent-filter>\n'
        '                <action android:name="android.intent.action.VIEW" />\n'
        '                <category android:name="android.intent.category.DEFAULT" />\n'
        '                <category android:name="android.intent.category.BROWSABLE" />\n'
        '                <data android:scheme="modooad" android:host="auth" />\n'
        '            </intent-filter>\n\n        </activity>'
    )
    m = m.replace('        </activity>', link, 1)
assert 'modooad' in m and 'ACCESS_FINE_LOCATION' in m and 'allowBackup="false"' in m, 'manifest patch failed'
open(manifest_path, 'w', encoding='utf-8').write(m)

# ---- app/build.gradle
g = open(gradle_path, encoding='utf-8').read()
code = os.environ.get('VERSION_CODE', '1')
name = os.environ.get('VERSION_NAME', '1.0.0')
g = re.sub(r'versionCode \d+', f'versionCode {int(code)}', g, count=1)
g = re.sub(r'versionName "[^"]*"', f'versionName "{name}"', g, count=1)
if 'signingConfigs' not in g:
    signing = (
        '    signingConfigs {\n'
        '        release {\n'
        '            storeFile file(System.getenv("KEYSTORE_PATH") ?: "upload.jks")\n'
        '            storePassword System.getenv("KEYSTORE_PASSWORD")\n'
        '            keyAlias System.getenv("KEY_ALIAS")\n'
        '            keyPassword System.getenv("KEY_PASSWORD")\n'
        '        }\n'
        '    }\n'
        '    buildTypes {\n'
        '        release {\n'
        '            signingConfig signingConfigs.release\n'
    )
    g = g.replace('    buildTypes {\n        release {\n', signing, 1)
assert 'signingConfig signingConfigs.release' in g, 'gradle patch failed'
open(gradle_path, 'w', encoding='utf-8').write(g)
print('android patch ok: versionCode', code, 'versionName', name)
