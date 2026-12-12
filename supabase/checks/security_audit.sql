-- 보안 점검용 (읽기만 하므로 안전). SQL Editor 에 붙여넣고 Run → 결과 표 전체를 캡처해 주세요.
--
-- 정상 기준
--   1_RLS 꺼진 표                       : 0건
--   2_anon 이 실행 가능한 함수          : 로그인 전에도 쓰는 읽기용 함수(조회수·인기 검색어 등)만
--   3_search_path 없는 SECURITY DEFINER : 0건
--   4_anon 쓰기 권한이 있는 표          : 0건
--   5_댓글 정책                         : select 2개 이상, insert 1, delete 2(본인·관리자), update 0
select '1_RLS 꺼진 표' as 항목, c.relname::text as 대상, '' as 상세
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
union all
select '2_anon 이 실행 가능한 함수', p.proname::text, pg_get_function_identity_arguments(p.oid)
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prokind = 'f' and has_function_privilege('anon', p.oid, 'execute')
union all
select '3_search_path 없는 SECURITY DEFINER', p.proname::text, pg_get_function_identity_arguments(p.oid)
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prosecdef
  and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')
union all
select '4_anon 쓰기 권한이 있는 표', table_name::text, string_agg(privilege_type::text, ',')
from information_schema.role_table_grants
where grantee = 'anon' and table_schema = 'public'
  and privilege_type in ('INSERT', 'UPDATE', 'DELETE', 'TRUNCATE')
group by table_name
union all
select '5_댓글 정책', policyname::text, cmd::text
from pg_policies where schemaname = 'public' and tablename = 'ad_comments'
order by 1, 2;
