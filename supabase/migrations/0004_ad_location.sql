-- =====================================================================
-- 0004_ad_location.sql : 광고 위치(지도) 입력값 검증 규칙
-- 실행 위치 : Supabase 대시보드 > SQL Editor (한 번만 실행, 여러 번 해도 안전)
-- 내용 : 위도·경도는 둘 다 있거나 둘 다 없어야 하고, 대한민국 범위 안이어야 합니다.
--        (앱 화면의 검사를 우회해도 DB 가 다시 막는 안전장치)
-- =====================================================================
alter table public.ads drop constraint if exists ads_location_valid;
alter table public.ads
  add constraint ads_location_valid
  check (
    (lat is null) = (lng is null)
    and (lat is null or (lat between 32 and 39.5 and lng between 123.5 and 132.5))
  )
  not valid;
