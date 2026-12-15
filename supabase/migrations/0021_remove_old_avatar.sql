-- 0021_remove_old_avatar.sql : 예전 아바타 완전 삭제 (아바타 옷장만 사용)
-- 실행: Supabase SQL Editor, 1회 (재실행 안전). 선행: 0020.
-- 주의: 예전 방식으로 저장된 모든 사용자의 아바타가 지워지고 기본 캐릭터로 돌아갑니다. (되돌릴 수 없음)

alter table public.profiles drop constraint if exists profiles_avatar_config_valid;

update public.profiles
   set avatar_config = '{}'::jsonb
 where coalesce(avatar_config ->> 'renderer', '') <> 'avatar-kit';

-- 저장 모양: 비어 있거나 {"renderer":"avatar-kit","version":1,"kit":{...}} 만 허용
alter table public.profiles
  add constraint profiles_avatar_config_valid
  check (
    jsonb_typeof(avatar_config) = 'object'
    and octet_length(avatar_config::text) <= 1000
    and (avatar_config - array['renderer','version','kit']) = '{}'::jsonb
    and (
      avatar_config = '{}'::jsonb
      or (avatar_config ->> 'renderer' = 'avatar-kit' and jsonb_typeof(avatar_config -> 'kit') = 'object')
    )
  );

-- 예전 저장 함수(최초 무료·재설정 100P) 삭제. 이제 저장은 save_avatar(옷장)만 사용합니다.
drop function if exists public.set_avatar(jsonb);
