# 아바타 기능 메모

## 출처와 사용 방식
- 제공받은 "누구나 광고 아바타 킷"(anyone-ad-avatar-kit)의 React 소스를 그대로 사용합니다.
  - `src/components/avatar/AvatarMaker.jsx` : 꾸미기 화면(`AvatarMaker`)과 그림 그리기(`AvatarSVG`)
  - `src/components/avatar/avatar-maker.css` : 킷 원본 스타일 (수정 없음)
  - `src/components/avatar/avatar-default.json` : 기본 설정 (참고용)
  - `src/components/avatar/AvatarMaker.d.ts` : TypeScript 용 타입 선언 (추가)
- 그림 파일(DESIGN_PREVIEW.png)은 구현에 쓰지 않아 가져오지 않았습니다.

## 원본에서 바꾼 부분 (AvatarMaker.jsx, 3곳)
1. `import` 에 `useId` 추가
2. `AvatarSVG` 안에서 `shirtId` 만들기 (`"avatarShirt" + useId()...`)
3. 그라데이션의 `id` 와 `fill` 이 고정 문자열 `avatarShirt` 대신 `shirtId` 를 사용
→ 이유: 한 화면에 아바타가 여러 개일 때 같은 id 가 겹쳐 의상 색이 첫 번째 아바타 색으로 섞이는 문제를 막기 위함. 파츠 레이어 구조는 그대로입니다.

## 저장
- 위치: 기존 `profiles.avatar_config` (jsonb) — 표 구조 변경 없음
- 값 예: `{"skin":"ivory","hair":"black","outfit":"cream","eyes":"sparkle","mouth":"open","accessory":"none","blush":true,"gender":"boy","version":1,"renderer":"anyone-ad-svg"}`
- 저장할 때 `normalizeAvatar` 로 알 수 없는 값을 걸러내고 `version`, `renderer` 를 붙입니다. (`src/features/avatar/avatarConfig.ts`)
- 읽을 때도 같은 함수로 정리해서, 잘못된 값이 있어도 화면이 깨지지 않습니다.
- 보안: 본인 행만 수정(RLS), `avatar_config` 칸만 수정 권한 있음(0001). 값 형식은 DB 규칙(0005)이 한 번 더 막습니다.
- 다른 사람에게 보이는 것: 공개용 보기 `public_profiles`(닉네임, 아바타)만 사용 (광고 상세의 작성자)

## 표시 위치
- 마이 > 프로필 카드: 전신 아바타 (저장 전에는 기본 마스코트)
- 프로필 수정: 얼굴 아바타 + "아바타 꾸미기" 버튼
- 광고 상세: 작성자 이름 옆 얼굴 아바타
- 아바타 꾸미기 화면: `/my/avatar`

## 한계 (킷 안내 그대로)
- 현재 1차 버전: 피부 4, 머리색 5, 눈 4, 입 4, 볼터치, 의상 4, 액세서리 5, 소년/소녀
- 헤어스타일 여러 종, 얼굴형·코, 하의·신발, 표정 스티커, 아이템 상점은 다음 단계 확장 사항
- 안드로이드: Capacitor(웹뷰) 방식이면 그대로 동작합니다.
