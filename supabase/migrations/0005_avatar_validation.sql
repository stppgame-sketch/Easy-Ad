-- =====================================================================
-- 0005_avatar_validation.sql : 아바타 저장값 검증 규칙
-- 실행 위치 : Supabase 대시보드 > SQL Editor (한 번만 실행, 여러 번 해도 안전)
-- 기존 profiles.avatar_config(jsonb) 칸을 그대로 사용합니다. 표 구조·이름은 바꾸지 않고 "규칙"만 추가합니다.
--   - 반드시 JSON 객체일 것
--   - 크기 1000자 이하
--   - 정해진 키(skin, hair, outfit, eyes, mouth, accessory, blush, gender, version, renderer)만 허용
-- (앱 화면의 검사를 우회해도 DB 가 다시 막는 안전장치)
-- 보안(RLS)은 기존 규칙(0001)이 그대로 적용됩니다: 본인 행만 수정, avatar_config 칸만 수정 권한 있음
-- =====================================================================
alter table public.profiles drop constraint if exists profiles_avatar_config_valid;
alter table public.profiles
  add constraint profiles_avatar_config_valid
  check (
    jsonb_typeof(avatar_config) = 'object'
    and octet_length(avatar_config::text) <= 1000
    and (avatar_config - array['skin','hair','outfit','eyes','mouth','accessory',
                               'blush','gender','version','renderer']) = '{}'::jsonb
  );
