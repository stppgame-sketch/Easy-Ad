-- =====================================================================
-- 0006_ad_region_optional.sql : 광고 지역을 선택 사항으로 변경
-- 실행 위치 : Supabase 대시보드 > SQL Editor (한 번만 실행, 여러 번 해도 안전)
-- 변경 : 이전에는 새 광고에 시도·시군구·세부 지역이 모두 필요했습니다.
--        이제는 지역 없이도, 시도만, 시도+시군구만 골라도 등록할 수 있습니다.
--        단, 하위 지역만 있고 상위 지역(시도)이 없는 잘못된 조합은 막습니다.
-- 기존 광고 데이터는 건드리지 않습니다.
-- =====================================================================
alter table public.ads drop constraint if exists ads_region_required;
alter table public.ads drop constraint if exists ads_region_hierarchy;
alter table public.ads
  add constraint ads_region_hierarchy
  check (
    (sigungu_code is null or sido_code is not null)
    and (region_code is null or sido_code is not null)
  )
  not valid;
