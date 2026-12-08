# 아바타 (v2: 소상공인 아바타 시스템)

- 그림·꾸미기: `src/avatar/*`(코덱·렌더러·팔레트·랜덤), `src/components/AvatarView.tsx`(표시), `AvatarBuilder.tsx`(꾸미기 화면)
- 연결: `src/features/avatar/` — `UserAvatar.tsx`(앱 전체의 표시), `avatarApi.ts`(저장·읽기), `avatarCode.ts`(저장 모양), `AvatarEditPage.tsx`(/my/avatar)
- 저장: `profiles.avatar_config` = `{"renderer":"modu-avatar-v2","version":2,"code":"v1_xxxxxxxxxxxxxxxxxx"}` (21글자 코드 하나, 이미지 파일 저장 없음)
- DB 규칙: SQL 0014 가 위 모양을 허용(코드 형식까지 검사). 표·칸 이름은 그대로.
- 저장 방법: 서버 함수 `set_avatar`(SQL 0012) → 최초 무료, 다시 설정하면 -100P. 0012 실행 전에는 직접 저장(무료)으로 대체.
- 예전(v1) 아바타 값은 새 형식이 아니라서 기본 캐릭터(확성기 소녀)로 보이고, 다시 꾸미면 새 형식으로 저장됩니다.
- 패키지에서 가져오지 않은 것: `supabase/schema.sql`(프로필 전체 공개 규칙이 들어 있어 실명이 노출될 수 있음, 실행 금지), `imageOptimizer.ts`(앱에 이미 사진 압축이 있음), manifest·capacitor 설정(기존 것 사용)
- 패키지 코드 수정 2곳(빌드 오류): `codec.ts` 형 변환, `renderer.ts` 안 쓰는 매개변수 `_eyeColor`; 빌더 `onSave` 가 false 를 돌려주면 성공 문구 생략
- 정리 후보(코드에서 안 씀): `features/avatar/{ModuAvatar.tsx,ModuAvatarMaker.tsx,ModuAvatarMaker.module.css,avatarArt.ts,avatarCatalog.ts,avatarConfig.ts}`, `components/avatar/*`(예전 킷)
