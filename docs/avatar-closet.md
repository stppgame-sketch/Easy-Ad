# 아바타 옷장

- 화면: 마이 → 아바타 꾸미기 (`/my/avatar`). 그림·옷장은 `src/features/avatar/kit/avatar-kit.js` (원본 그대로, 수정 금지).
- 표시: `UserAvatar` 한 곳에서만 그립니다. 꾸미지 않은 사용자는 기본 캐릭터.
- 저장: `profiles.avatar_config = {"renderer":"avatar-kit","version":1,"kit":{...}}` — 서버 함수 `save_avatar` 로만 변경(무료이거나 산 아이템만 허용).
- 구매: 서버 함수 `buy_items` → 기존 포인트에서 차감(내역 "아바타 아이템 구매"). 가격표는 `avatar_items` 표.
- 아이템 추가: avatar-kit.js 의 RAW 목록 "맨 아래"에 추가 + `avatar_items` 에 같은 id·가격 추가.
- 예전 아바타(modu-avatar-v2 등)는 0021 로 완전히 삭제됨.
