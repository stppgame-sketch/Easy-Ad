import { announcePointsChanged } from '../points/pointsApi';
import { supabase } from '../../lib/supabase';
import { parseRegionSelection } from '../region/regionParse';
import { DEFAULT_NOTIFY } from '../../types/profile';
import type { MyProfile, ProfileUpdate } from '../../types/profile';
import type { RegionSelection } from '../../types/region';

const BASE_COLUMNS = 'nickname, name, interests, avatar_config';
const NOTIFY_COLUMNS = 'notify_comment, notify_like, notify_share';

// 내 프로필 읽기 (필요한 항목만 요청)
// 관심 지역 칸은 SQL 0008, 알림 설정 칸은 SQL 0009 를 실행한 뒤에만 있습니다.
// 아직 없는 칸이 있으면 있는 칸만으로 다시 읽어서, 프로필 화면이 멈추지 않게 합니다.
export async function fetchMyProfile(userId: string): Promise<MyProfile | null> {
  if (!supabase) return null;

  const candidates = [
    `${BASE_COLUMNS}, interest_region, ${NOTIFY_COLUMNS}`,
    `${BASE_COLUMNS}, interest_region`,
    BASE_COLUMNS,
  ];
  let row: Record<string, unknown> | null = null;
  for (const columns of candidates) {
    const result = await supabase.from('profiles').select(columns).eq('id', userId).maybeSingle();
    if (result.error?.code === '42703') continue; // 아직 없는 칸 → 다음 후보로
    if (result.error || !result.data) return null;
    row = result.data as unknown as Record<string, unknown>;
    break;
  }
  if (!row) return null;

  return {
    nickname: row.nickname as string,
    name: (row.name as string | null) ?? '',
    interests: (row.interests as string[] | null) ?? [],
    interestRegion: parseRegionSelection(row.interest_region),
    notify: {
      comment: (row.notify_comment as boolean | undefined) ?? DEFAULT_NOTIFY.comment,
      like: (row.notify_like as boolean | undefined) ?? DEFAULT_NOTIFY.like,
      share: (row.notify_share as boolean | undefined) ?? DEFAULT_NOTIFY.share,
    },
    avatarConfig: row.avatar_config,
  };
}

// 내 관심 지역만 읽기 (앱을 열 때 자동으로 그 지역 광고를 보여주기 위해). 없거나 실패하면 null
export async function fetchInterestRegion(userId: string): Promise<RegionSelection | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('interest_region')
    .eq('id', userId)
    .maybeSingle();
  if (error || !data) return null;
  return parseRegionSelection(data.interest_region);
}

// 내 프로필 저장. 문제가 있을 때만 안내 문구를 돌려줍니다. (성공하면 null)
export async function updateMyProfile(
  userId: string,
  changes: ProfileUpdate,
): Promise<string | null> {
  if (!supabase) return '서버 연결 정보가 없어요.';
  if (Object.keys(changes).length === 0) return null; // 바뀐 게 없으면 요청하지 않음

  const { interestRegion, notify, ...rest } = changes;
  const payload: Record<string, unknown> = { ...rest };
  if (interestRegion !== undefined) payload.interest_region = interestRegion;
  if (notify) {
    if (notify.comment !== undefined) payload.notify_comment = notify.comment;
    if (notify.like !== undefined) payload.notify_like = notify.like;
    if (notify.share !== undefined) payload.notify_share = notify.share;
  }

  const { error } = await supabase.from('profiles').update(payload).eq('id', userId);

  if (!error) {
    announcePointsChanged(); // 프로필 완성 포인트가 들어왔을 수 있어요.
    return null;
  }
  if (error.code === '23505') return '이미 사용 중인 닉네임이에요.';
  if (error.code === '23514') return '입력한 내용이 규칙에 맞지 않아요.';
  if (error.message.includes('interest_region')) {
    return '관심 지역을 저장하려면 먼저 DB 설정(SQL 0008)을 실행해야 해요.';
  }
  if (error.message.includes('notify_')) {
    return '알림 설정을 저장하려면 먼저 DB 설정(SQL 0009)을 실행해야 해요.';
  }
  return '저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
}
