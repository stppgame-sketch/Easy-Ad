# 안드로이드 출시 준비 가이드 (구글 플레이)

> 이미 플레이 콘솔에 앱을 올려 테스트 중이라면 **2단계(서명 키)는 건너뛰고**, 3단계부터 보세요.
> 이 파일들은 `.github` 폴더에 있어서, GitHub 웹에서 올릴 때 **폴더째 끌어다 놓기**가 안 되면
> "Add file → Create new file"에서 파일 이름을 `.github/workflows/android-release.yml` 처럼 적고 내용을 붙여넣으세요.

## 1. 준비물 확인
- 아이콘: `assets/icon-only.png`(1024), `icon-foreground.png`, `icon-background.png` 가 들어 있어요. 빌드할 때 자동으로 앱 아이콘이 됩니다. (바꾸고 싶으면 같은 이름·크기로 덮어쓰기)
- 스토어 등록용 그림: `store/play-icon-512.png`(앱 아이콘 512), `store/feature-graphic-1024x500.png`(대표 그림)
- 앱 주소(패키지 이름): **이미 플레이 콘솔에 있다면 그 이름 그대로**, 없다면 새로 정합니다. (예: `com.koreanlink.moduad`) 한 번 올리면 바꿀 수 없어요.

## 2. 서명 키와 설정 (GitHub → Settings → Secrets and variables → Actions)
**변수(Variables 탭)**: `ANDROID_APP_ID` = 위의 앱 주소 / `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` = Cloudflare 빌드 변수와 같은 값(공개용 키)

**비밀(Secrets 탭)** — 이미 서명 키가 있다면 아래 4개를 직접 넣습니다:
`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`

**서명 키가 아직 없다면 (처음 1번만)**
1. GitHub 프로필 → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token
   - Repository access: Only select repositories → 이 저장소만
   - Permissions → Repository permissions → **Secrets: Read and write**
   - 만들어진 토큰을 복사해 저장소 Secrets 에 `ADMIN_PAT` 으로 저장
2. Secrets 에 `ANDROID_KEYSTORE_PASSWORD` 를 만들고, 길고 어려운 비밀번호를 넣습니다. (종이에 따로 적어 보관)
3. Actions → "Android 서명 키 만들기" → Run workflow → confirm 칸에 `yes`
4. 끝나면 Artifacts 의 `upload-key-backup` 을 내려받아 **내 컴퓨터·USB 등 안전한 곳에 보관**(위 비밀번호로 열림). 그 뒤 `ADMIN_PAT` 토큰은 GitHub 에서 삭제하세요.
5. 플레이 콘솔 앱 서명(Play App Signing)은 켜 두세요. 업로드 키를 잃어버려도 구글에 재설정을 요청할 수 있어요.

## 3. 출시용 파일(AAB) 만들기
Actions → "Android 출시용 빌드" → Run workflow → 버전 번호(올릴 때마다 +1)와 표시용 버전을 입력 → 끝나면 맨 아래 Artifacts 에서 `.aab` 다운로드 → 플레이 콘솔 → 테스트/프로덕션 → 새 버전 만들기에 업로드.
- 첫 실행에서 오류가 나면 빨간 줄의 문구를 그대로 알려 주세요. (Gradle 빌드는 제가 직접 실행해 보지 못했어요. 앞의 안드로이드 설정 변경은 실제 Capacitor 템플릿에서 확인했습니다.)

## 4. 플레이 콘솔에 적을 내용 (복사해서 사용)
**앱 이름**: 모두의 광고 / **짧은 설명(80자)**: 누구나 무료로 올리는 우리 동네 광고. 가게·할인·모임을 찾아보세요.
**개인정보처리방침 URL**: `https://(내 주소)/privacy.html`
**계정 삭제 URL**(데이터 보안 양식의 "계정 삭제" 항목): `https://(내 주소)/delete-account.html`
**앱 접근 권한(심사용 안내)**: 구글/카카오 로그인이 필요합니다. 심사용 테스트 구글 계정의 이메일·비밀번호를 만들어 콘솔의 "앱 액세스 권한"에 적어 주세요. (2단계 인증이 꺼진 계정)
**광고 포함 여부**: 아니요 (앱에 광고 SDK 없음) / **타겟 연령**: 만 18세 이상 권장(최소 만 14세 이상) — 아동용 앱 아님
**콘텐츠 등급**: 설문에서 "사용자 생성 콘텐츠: 예, 신고·차단 기능 있음"으로 답변

**데이터 보안(Data safety) 답안**
| 데이터 | 수집 | 공유 | 목적 | 비고 |
|---|---|---|---|---|
| 이메일 주소 | 예 | 아니요 | 계정 관리 | 구글·카카오 로그인 제공자가 전달 |
| 이름(실명)·닉네임 | 예 | 아니요 | 계정 관리, 앱 기능 | 실명은 비공개 |
| 사용자 ID | 예 | 아니요 | 계정 관리 | |
| 사진 | 예 | 아니요(게시물로 다른 이용자에게 공개) | 앱 기능 | 광고 사진 |
| 기타 사용자 콘텐츠(광고·댓글) | 예 | 아니요 | 앱 기능 | 이용자에게 공개되는 게시물 |
| 대략적/정확한 위치 | 예(선택) | 아니요 | 앱 기능("내 주변" 광고 찾기) | 서버에 저장하지 않고 조회에만 임시로 사용 → "임시 처리(ephemeral)" 체크 |
- 전송 중 암호화: 예 / 사용자가 데이터 삭제를 요청할 수 있음: 예(앱 안 탈퇴 + 삭제 URL)

## 5. 실기기 점검표 (휴대폰 2종 이상 권장, 아래 모두 ✅ 후 출시)
- [ ] 설치 후 앱 아이콘·이름이 올바르게 보인다
- [ ] 구글 로그인 → 브라우저 → 앱으로 자동 복귀 → 로그인됨 (카카오도 동일)
- [ ] 로그인 상태에서 앱을 완전히 종료했다가 켜도 로그인이 유지된다
- [ ] 광고 등록(사진 포함)·수정·삭제, 끌어올리기
- [ ] "내 주변" 위치 허용 팝업이 뜨고, 거부해도 앱이 정상 동작한다
- [ ] 출석체크 → 축하 팝업, 포인트 숫자 변경
- [ ] 공유(카카오톡 등), 네이버/카카오/구글 지도 열기, 뒤로가기 버튼 동작
- [ ] 신고·차단 동작, 알림 화면
- [ ] 마이 → 회원 탈퇴(테스트 계정으로) → 로그아웃 확인 후 재가입 가능
- [ ] 비행기 모드에서 앱이 멈추지 않고 안내 문구가 나온다
