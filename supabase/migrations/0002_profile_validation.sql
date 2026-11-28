-- =====================================================================
-- 0002_profile_validation.sql : 프로필 입력값 검증 규칙
-- 실행 위치 : Supabase 대시보드 > SQL Editor (한 번만 실행, 여러 번 해도 안전)
-- 앱 화면의 검사를 우회해도 DB 가 다시 한 번 막도록 하는 안전장치입니다.
-- =====================================================================

-- 닉네임: 한글, 영문, 숫자, 밑줄(_) 만 2~20자
alter table public.profiles
  drop constraint if exists profiles_nickname_format;
alter table public.profiles
  add constraint profiles_nickname_format
  check (nickname ~ '^[0-9A-Za-z가-힣_]{2,20}$');

-- 관심 분야: 정해진 카테고리 값만 허용, 최대 8개
alter table public.profiles
  drop constraint if exists profiles_interests_valid;
alter table public.profiles
  add constraint profiles_interests_valid
  check (
    interests <@ array['food','market','travel','realty','job','edu','hobby','etc']::text[]
    and cardinality(interests) <= 8
  );
