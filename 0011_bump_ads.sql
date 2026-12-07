-- =====================================================================
-- 0011_bump_ads.sql : 글 끌어올림 (오래된 글을 목록 맨 위로 다시 올리기)
-- 실행 위치 : Supabase 대시보드 > SQL Editor (한 번만 실행, 여러 번 해도 안전)
-- 내용 : 1) ads 에 bumped_at(마지막으로 끌어올린 시각) 칸 추가. 기존 글은 올린 시각과 같게 채웁니다.
--        2) 목록 정렬을 bumped_at 기준으로 빠르게 하기 위한 색인 추가
--        3) bump_ad(광고번호) 함수 : 내 글을 끌어올립니다.
--           - 내가 올린 글, 공개 중인 글만 가능
--           - 올린 지(또는 마지막으로 끌어올린 지) 24시간이 지나야 다시 가능
--           (시간을 바꾸려면 아래 함수 안의 '24 hours' 를 고치고 이 파일을 다시 실행하세요)
--        글을 끌어올려도 올린 시각(created_at)은 바뀌지 않습니다.
-- 기존 데이터는 지워지거나 바뀌지 않습니다.
-- =====================================================================

-- 1) 칸 추가 ---------------------------------------------------------------
alter table public.ads add column if not exists bumped_at timestamptz;
update public.ads set bumped_at = created_at where bumped_at is null;
alter table public.ads alter column bumped_at set default now();
alter table public.ads alter column bumped_at set not null;

-- 2) 색인 ---------------------------------------------------------------
create index if not exists ads_bumped_idx
  on public.ads (bumped_at desc, id desc) where status = 'active';
create index if not exists ads_sido_bumped_idx
  on public.ads (sido_code, bumped_at desc, id desc) where status = 'active';
create index if not exists ads_sigungu_bumped_idx
  on public.ads (sigungu_code, bumped_at desc, id desc) where status = 'active';

-- 3) 끌어올리기 함수 ---------------------------------------------------------
create or replace function public.bump_ad(p_ad_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_author  uuid;
  v_status  text;
  v_created timestamptz;
  v_bumped  timestamptz;
  v_next    timestamptz;
  v_now     timestamptz := now();
begin
  select author_id, status, created_at, bumped_at
    into v_author, v_status, v_created, v_bumped
  from public.ads where id = p_ad_id;

  if v_author is null or v_author is distinct from auth.uid()
     or not coalesce((select public.is_active_user()), false) then
    return jsonb_build_object('ok', false, 'reason', 'not_allowed');
  end if;
  if v_status <> 'active' then
    return jsonb_build_object('ok', false, 'reason', 'hidden');
  end if;

  v_next := greatest(v_created, v_bumped) + interval '24 hours';
  if v_now < v_next then
    return jsonb_build_object('ok', false, 'reason', 'too_soon', 'next_at', v_next);
  end if;

  update public.ads set bumped_at = v_now where id = p_ad_id;
  return jsonb_build_object('ok', true, 'bumped_at', v_now);
end;
$$;

revoke all on function public.bump_ad(uuid) from public, anon;
grant execute on function public.bump_ad(uuid) to authenticated;
