-- 0003_ads_and_photos.sql 실행 후 결과 확인용 (읽기만 하므로 안전합니다)
-- 정상 결과: 3줄이 나오고 개수가 각각 4, 1, 3 이어야 합니다.
select 'ads 새 칸 (region_name, sido_code, sigungu_code, contact)' as "항목",
       count(*)::text as "개수"
from information_schema.columns
where table_schema = 'public' and table_name = 'ads'
  and column_name in ('region_name', 'sido_code', 'sigungu_code', 'contact')
union all
select '사진 저장소(ad-images)', count(*)::text
from storage.buckets where id = 'ad-images'
union all
select '사진 파일 규칙', count(*)::text
from pg_policies
where schemaname = 'storage' and tablename = 'objects'
  and policyname like 'ad_images_files_%';
