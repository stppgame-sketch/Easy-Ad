-- =====================================================================
-- 0008_profile_interest_region.sql : 프로필에 "관심 지역" 저장 칸 추가
-- 실행 위치 : Supabase 대시보드 > SQL Editor (한 번만 실행, 여러 번 해도 안전)
-- 내용 : 1) profiles 에 interest_region 칸(지역 정보 한 건, 비어 있어도 됨)을 추가합니다.
--        2) 내 프로필에서 이 칸을 고칠 수 있게 허용합니다. (다른 사람에게는 보이지 않습니다.
--           공개용 보기 public_profiles 는 닉네임·아바타만 보여주므로 바뀌지 않습니다.)
--        3) 이름(실명)은 2~30자만 허용합니다. (이미 비어 있는 옛 데이터는 건드리지 않습니다)
-- 기존 데이터는 지워지거나 바뀌지 않습니다.
-- =====================================================================
alter table public.profiles
  add column if not exists interest_region jsonb;

alter table public.profiles drop constraint if exists profiles_interest_region_valid;
alter table public.profiles
  add constraint profiles_interest_region_valid
  check (
    interest_region is null
    or (
      jsonb_typeof(interest_region) = 'object'
      and interest_region ? 'sido'
      and octet_length(interest_region::text) <= 600
    )
  )
  not valid;

alter table public.profiles drop constraint if exists profiles_name_length;
alter table public.profiles
  add constraint profiles_name_length
  check (name is null or char_length(btrim(name)) between 2 and 30)
  not valid;

grant update (interest_region) on public.profiles to authenticated;
