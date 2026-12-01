# 안드로이드 앱 만들기

같은 웹 앱 코드(dist)를 Capacitor 로 안드로이드 앱에 담습니다. 내 컴퓨터에 설치할 것은 없고, GitHub 의 무료 자동 실행(Actions)이 APK 파일을 만들어 줍니다.

## 한 번만 하는 설정
1. **Supabase 주소 규칙**: Supabase > Authentication > URL Configuration > Redirect URLs 에 `modooad://auth/callback` 을 추가하고 저장
2. **GitHub 비밀값 2개**: 저장소 > Settings > Secrets and variables > Actions > New repository secret
   - `VITE_SUPABASE_URL` = Supabase Project URL
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = Supabase publishable 키 (`sb_publishable_...`)
3. **자동 실행 파일**: 저장소에 `.github/workflows/android.yml` 이 있어야 합니다. (ZIP 업로드로 안 올라가면 GitHub 에서 Add file > Create new file, 이름에 `.github/workflows/android.yml` 입력 후 내용을 붙여넣기)

## APK 만들기 (코드를 바꿀 때마다 필요하면 반복)
1. 저장소 > Actions 탭 > 왼쪽 "Android APK" > Run workflow > Run workflow
2. 5~10분 뒤 초록색 체크가 뜨면 그 실행을 눌러 맨 아래 Artifacts 의 `modu-ad-apk` 를 내려받기 (ZIP 안에 `app-debug.apk`)
3. 휴대폰으로 APK 를 옮겨 설치 (설치 중 "출처를 알 수 없는 앱" 허용 필요)

## 동작 방식
- 웹과 앱은 같은 코드입니다. 웹을 고치면 APK 를 다시 만들면 앱에도 반영됩니다.
- 앱에서 소셜 로그인은 구글이 앱 내부 화면 로그인을 막기 때문에 **휴대폰 기본 브라우저**로 열렸다가 로그인 후 앱으로 돌아옵니다(`modooad://auth/callback`).
- 현재 위치(지도)를 쓰기 위한 위치 권한이 자동으로 추가됩니다.

## 한계
- 이 APK 는 테스트용(debug)입니다. Google Play 에 올리려면 개발자 계정(25달러 1회), 앱 서명, 아이콘 제작이 따로 필요합니다.
- 앱 아이콘은 기본 아이콘입니다.
- 코드가 바뀌었는데 APK 를 다시 만들지 않으면 앱은 이전 버전입니다.
