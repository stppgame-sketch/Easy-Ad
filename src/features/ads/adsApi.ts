import { announcePointsChanged } from '../points/pointsApi';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '../../lib/supabase';
import { categoryByDbId, dbIdFromCategory } from '../home/data/categories';
import { regionLabel } from '../region/regionLabel';
import type {
  AdDetail,
  AdInput,
  AdStatus,
  AdSummary,
  AdType,
  AdTypeFilter,
  CategoryId,
} from '../../types/ad';
import type { LocationValue } from '../../types/map';
import type { RegionScope, RegionSelection } from '../../types/region';
import { BUMP_COOLDOWN_HOURS } from './constants';
import { BUCKET } from './imageUtils';
import type { ImageExt, PreparedPhoto } from './imageUtils';
import type { EditablePhoto } from './photoTypes';

export const PAGE_SIZE = 12; // 한 번에 불러오는 광고 수

export type AdSort = 'latest' | 'popular';

// 내 주변 광고를 찾을 때 쓰는 좌표 범위
export interface Bounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

export interface AdFilters {
  scope: RegionScope | null;
  type: AdTypeFilter;
  category: CategoryId | null;
  keyword: string;
  sort?: AdSort;
  bounds?: Bounds | null;
}

export interface AdPage {
  items: AdSummary[];
  hasMore: boolean;
}

interface ImageRow {
  path: string;
  thumb_path?: string | null;
  sort_order: number;
}

interface AdRow {
  id: string;
  author_id: string;
  title: string;
  body?: string | null;
  region_name: string | null;
  type: AdType;
  category_id: number;
  created_at: string;
  bumped_at?: string | null;
  status: AdStatus;
  like_count?: number | null;
  view_count?: number | null;
  comment_count?: number | null;
  ad_images?: ImageRow[] | null;
}

interface DetailRow extends AdRow {
  sido_code: string | null;
  sigungu_code: string | null;
  region_code: string | null;
  body: string;
  contact: string | null;
  lat: number | null;
  lng: number | null;
  address_text: string | null;
}

const SUMMARY_COLUMNS =
  'id, author_id, title, body, region_name, type, category_id, created_at, status, like_count, view_count, comment_count, ad_images(path, thumb_path, sort_order)';

// 목록(피드)에서만 쓰는 열: 끌어올린 시각(bumped_at)까지 함께 읽습니다. (SQL 0011 실행 후에만 있는 칸)
const FEED_COLUMNS = `${SUMMARY_COLUMNS}, bumped_at`;

function toSummary(row: AdRow): AdSummary {
  const first = row.ad_images?.[0];
  return {
    id: row.id,
    authorId: row.author_id,
    title: row.title,
    regionName: row.region_name ?? '',
    type: row.type,
    categoryId: row.category_id,
    createdAt: row.created_at,
    bumpedAt: row.bumped_at ?? row.created_at,
    status: row.status,
    thumbPath: first ? (first.thumb_path ?? first.path) : null,
    excerpt: (row.body ?? '').replace(/\s+/g, ' ').trim().slice(0, 160),
    likeCount: row.like_count ?? 0,
    viewCount: row.view_count ?? 0,
    commentCount: row.comment_count ?? 0,
  };
}

// ---- 작성자 정보 (닉네임·아바타) ----
// 광고 목록에 작성자 아바타를 보여주기 위해, 한 페이지(12개)당 1번만 묶어서 요청합니다.
// 같은 작성자는 1분 동안 저장해 둔 값을 써서 불필요한 요청을 줄입니다.
export interface AuthorInfo {
  nickname: string | null;
  avatar: unknown;
}

const authorCache = new Map<string, { at: number; info: AuthorInfo }>();
const AUTHOR_TTL_MS = 60_000;

// 내 아바타를 바꾼 직후에는 저장해 둔 값을 비웁니다.
export function clearAuthorCache(): void {
  authorCache.clear();
}

export async function fetchAuthors(ids: string[]): Promise<Map<string, AuthorInfo>> {
  const result = new Map<string, AuthorInfo>();
  if (!supabase || ids.length === 0) return result;

  const now = Date.now();
  const missing: string[] = [];
  for (const id of new Set(ids)) {
    const hit = authorCache.get(id);
    if (hit && now - hit.at < AUTHOR_TTL_MS) result.set(id, hit.info);
    else missing.push(id);
  }

  if (missing.length > 0) {
    const { data } = await supabase
      .from('public_profiles')
      .select('id, nickname, avatar_config')
      .in('id', missing);
    const rows = (data ?? []) as { id: string; nickname: string | null; avatar_config: unknown }[];
    for (const row of rows) {
      const info: AuthorInfo = { nickname: row.nickname, avatar: row.avatar_config };
      authorCache.set(row.id, { at: now, info });
      result.set(row.id, info);
    }
  }
  return result;
}

function friendly(error: { code?: string }): string {
  if (error.code === '42501') {
    return '권한이 없어요. 로그인 상태나 계정 상태를 확인해 주세요.';
  }
  if (error.code === '23514') return '입력한 내용이 규칙에 맞지 않아요.';
  if (error.code === '23503') return '선택한 지역이나 분류가 올바르지 않아요.';
  return '저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
}

const escapeLike = (text: string) => text.replace(/[\\%_]/g, (c) => `\\${c}`);

// SQL 0011(끌어올림) / 0013(만료)을 아직 실행하지 않았다면 해당 기능 없이 예전 방식으로 보여줍니다.
let bumpColumnMissing = false;
let expiryColumnMissing = false;

// 광고 목록 (최신순 = 끌어올린 시각 기준). before 는 "이 시각보다 오래된 광고"를 이어서 불러올 때 사용합니다.
export async function fetchAdFeed(
  filters: AdFilters,
  before: string | null,
): Promise<AdPage | null> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const result = await fetchAdFeedOnce(filters, before, !bumpColumnMissing, !expiryColumnMissing);
    if (result !== 'missing-column') return result;
  }
  return null;
}

async function fetchAdFeedOnce(
  filters: AdFilters,
  before: string | null,
  useBump: boolean,
  useExpiry: boolean,
): Promise<AdPage | null | 'missing-column'> {
  if (!supabase) return null;
  const sortColumn = useBump ? 'bumped_at' : 'created_at';

  let query = supabase
    .from('ads')
    .select(useBump ? FEED_COLUMNS : SUMMARY_COLUMNS)
    .eq('status', 'active');
  // 노출 기간이 지난(만료된) 광고는 목록에서 뺍니다.
  if (useExpiry) query = query.gt('expires_at', new Date().toISOString());

  if (filters.scope) {
    const column =
      filters.scope.level === 1
        ? 'sido_code'
        : filters.scope.level === 2
          ? 'sigungu_code'
          : 'region_code';
    query = query.eq(column, filters.scope.code);
  }
  if (filters.type !== 'all') query = query.eq('type', filters.type);
  if (filters.category) {
    query = query.eq('category_id', dbIdFromCategory(filters.category));
  }
  const keyword = filters.keyword.trim();
  if (keyword.length >= 2) query = query.ilike('title', `%${escapeLike(keyword)}%`);
  if (filters.bounds) {
    query = query
      .gte('lat', filters.bounds.minLat)
      .lte('lat', filters.bounds.maxLat)
      .gte('lng', filters.bounds.minLng)
      .lte('lng', filters.bounds.maxLng);
  }
  // 최신순은 "이 시각보다 오래된 것"으로 이어서 불러옵니다. (인기순은 첫 페이지만 사용)
  const popular = filters.sort === 'popular';
  if (before && !popular) query = query.lt(sortColumn, before);

  const ordered = popular
    ? query
        .order('like_count', { ascending: false })
        .order('view_count', { ascending: false })
        .order('created_at', { ascending: false })
    : query.order(sortColumn, { ascending: false });
  const { data, error } = await ordered
    .order('sort_order', { referencedTable: 'ad_images', ascending: true })
    .limit(1, { referencedTable: 'ad_images' })
    .limit(PAGE_SIZE + 1);

  if (error?.code === '42703' && (useBump || useExpiry)) {
    if (useExpiry && error.message.includes('expires_at')) expiryColumnMissing = true;
    else bumpColumnMissing = true;
    return 'missing-column';
  }
  if (error || !data) return null;
  const rows = data as unknown as AdRow[];
  const items = rows.slice(0, PAGE_SIZE).map(toSummary);
  const authors = await fetchAuthors(items.map((item) => item.authorId));
  return {
    items: items.map((item) => ({
      ...item,
      authorNickname: authors.get(item.authorId)?.nickname ?? null,
      authorAvatar: authors.get(item.authorId)?.avatar ?? null,
    })),
    hasMore: !popular && rows.length > PAGE_SIZE,
  };
}

// 내가 올린 광고 (숨김 처리된 것 포함, 최신 50개)
export async function fetchMyAds(userId: string): Promise<AdSummary[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('ads')
    .select(SUMMARY_COLUMNS)
    .eq('author_id', userId)
    .order('created_at', { ascending: false })
    .order('sort_order', { referencedTable: 'ad_images', ascending: true })
    .limit(1, { referencedTable: 'ad_images' })
    .limit(50);
  if (error || !data) return null;
  const items = (data as AdRow[]).map(toSummary);
  const expiry = await fetchExpiryMap(items.map((item) => item.id));
  return items.map((item) => ({ ...item, expiresAt: expiry.get(item.id) }));
}

// 광고별 노출 종료 시각 (SQL 0013 실행 전이거나 실패하면 빈 값 → 만료 표시 없음)
async function fetchExpiryMap(ids: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (!supabase || ids.length === 0) return map;
  const { data, error } = await supabase.from('ads').select('id, expires_at').in('id', ids);
  if (error || !data) return map;
  for (const row of data as { id: string; expires_at: string }[]) map.set(row.id, row.expires_at);
  return map;
}

// 한 광고의 노출 종료 시각(밀리초). 알 수 없으면 null
export async function fetchAdExpiry(adId: string): Promise<number | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from('ads').select('expires_at').eq('id', adId).maybeSingle();
  if (error || !data) return null;
  return new Date((data as { expires_at: string }).expires_at).getTime();
}

// 광고 1건 상세. 없거나 볼 수 없으면 null
export async function fetchAdDetail(adId: string): Promise<AdDetail | null> {
  if (!supabase) return null;
  const client = supabase;
  const { data, error } = await client
    .from('ads')
    .select(
      'id, author_id, type, category_id, region_name, sido_code, sigungu_code, region_code, title, body, contact, lat, lng, address_text, status, created_at, like_count, view_count, comment_count, ad_images(path, thumb_path, sort_order)',
    )
    .eq('id', adId)
    .order('sort_order', { referencedTable: 'ad_images', ascending: true })
    .maybeSingle();
  if (error || !data) return null;
  const row = data as DetailRow;

  // 광고의 지역 이름(시/도·시/군/구·읍/면/동) — 지역 수정 화면에서 현재 값으로 보여줍니다.
  const region = await fetchAdRegion(client, row.sido_code, row.sigungu_code, row.region_code);

  // 작성자 닉네임은 공개용 보기(public_profiles)에서만 읽습니다.
  const { data: author } = await client
    .from('public_profiles')
    .select('nickname, avatar_config')
    .eq('id', row.author_id)
    .maybeSingle();

  return {
    id: row.id,
    authorId: row.author_id,
    authorNickname: author?.nickname ?? null,
    authorAvatar: author?.avatar_config ?? null,
    type: row.type,
    categoryId: row.category_id,
    regionName: row.region_name ?? '',
    title: row.title,
    body: row.body,
    contact: row.contact,
    lat: row.lat ?? null,
    lng: row.lng ?? null,
    addressText: row.address_text ?? null,
    createdAt: row.created_at,
    status: row.status,
    likeCount: row.like_count ?? 0,
    viewCount: row.view_count ?? 0,
    commentCount: row.comment_count ?? 0,
    images: (row.ad_images ?? []).map((image) => image.path),
    imageRows: (row.ad_images ?? []).map((image) => ({
      path: image.path,
      thumbPath: image.thumb_path ?? null,
    })),
    region,
  };
}

// 저장된 지역 코드로 지역 이름을 찾아 "고른 지역" 모양으로 만듭니다. (전국이면 null)
async function fetchAdRegion(
  client: SupabaseClient,
  sidoCode: string | null,
  sigunguCode: string | null,
  regionCode: string | null,
): Promise<RegionSelection | null> {
  if (!sidoCode) return null;
  const codes = [...new Set([sidoCode, sigunguCode, regionCode].filter((c): c is string => Boolean(c)))];
  const { data } = await client.from('regions').select('code, name, level').in('code', codes);
  const rows = (data ?? []) as { code: string; name: string; level: number }[];
  const byCode = new Map(rows.map((r) => [r.code, r]));
  const sido = byCode.get(sidoCode);
  if (!sido) return null;
  const result: RegionSelection = { sido: { code: sido.code, name: sido.name } };
  const sigungu = sigunguCode ? byCode.get(sigunguCode) : undefined;
  if (sigungu) {
    result.sigungu = { code: sigungu.code, name: sigungu.name };
    const dong = regionCode ? byCode.get(regionCode) : undefined;
    if (dong && dong.level === 3) result.dong = { code: dong.code, name: dong.name };
  }
  return result;
}

async function uploadOne(
  client: SupabaseClient,
  path: string,
  blob: Blob,
): Promise<void> {
  const { error } = await client.storage.from(BUCKET).upload(path, blob, {
    contentType: blob.type,
    cacheControl: '31536000', // 파일 이름이 광고마다 달라서 1년 보관해도 안전
    upsert: false,
  });
  if (error) throw error;
}

// 광고 등록: 글 저장 → 사진 올리기 → 사진 정보 저장. 중간에 실패하면 모두 취소합니다.
export async function createAd(
  userId: string,
  input: AdInput,
  photos: PreparedPhoto[],
): Promise<{ id: string } | { error: string }> {
  if (!supabase) return { error: '서버 연결 정보가 없어요.' };
  const client = supabase;

  // 지역은 선택 사항입니다. 고른 만큼(시도 / 시군구 / 읍면동)만 저장하고, 안 골랐으면 비워 둡니다.
  const region = input.region;
  const regionCode = region ? (region.dong ?? region.sigungu ?? region.sido).code : null;

  const contact = input.contact.trim();
  const { data, error } = await client
    .from('ads')
    .insert({
      author_id: userId,
      type: input.type,
      category_id: dbIdFromCategory(input.category),
      sido_code: region?.sido.code ?? null,
      sigungu_code: region?.sigungu?.code ?? null,
      region_code: regionCode,
      region_name: regionLabel(region),
      title: input.title.trim(),
      body: input.body.trim(),
      contact: contact === '' ? null : contact,
      lat: input.location?.lat ?? null,
      lng: input.location?.lng ?? null,
      address_text: input.place.trim() || null,
    })
    .select('id')
    .single();
  if (error?.message?.includes('insufficient_points')) {
    return { error: '포인트가 부족해요. 광고를 올리려면 300P가 필요해요.' };
  }
  if (error || !data) return { error: friendly(error ?? {}) };
  const adId = String(data.id);

  const uploaded: string[] = [];
  try {
    const rows: { ad_id: string; path: string; thumb_path: string; sort_order: number }[] = [];
    for (let i = 0; i < photos.length; i += 1) {
      const photo = photos[i];
      const ext: ImageExt = photo.ext;
      const mainPath = `${userId}/${adId}/${i}.${ext}`;
      const thumbPath = `${userId}/${adId}/${i}_t.${ext}`;
      await uploadOne(client, mainPath, photo.main);
      uploaded.push(mainPath);
      await uploadOne(client, thumbPath, photo.thumb);
      uploaded.push(thumbPath);
      rows.push({ ad_id: adId, path: mainPath, thumb_path: thumbPath, sort_order: i });
    }
    if (rows.length > 0) {
      const { error: imageError } = await client.from('ad_images').insert(rows);
      if (imageError) throw imageError;
    }
    announcePointsChanged(); // 등록으로 쓴 포인트 숫자를 다시 불러옵니다.
    return { id: adId };
  } catch {
    if (uploaded.length > 0) await client.storage.from(BUCKET).remove(uploaded);
    await client.from('ads').delete().eq('id', adId);
    return {
      error: '사진을 올리지 못해서 광고 등록을 취소했어요. 잠시 후 다시 시도해 주세요.',
    };
  }
}

export interface AdTextFields {
  type: AdType;
  category: CategoryId;
  title: string;
  body: string;
  contact: string;
  location: LocationValue | null;
  place: string;
}

// 광고 수정: 바뀐 항목만 서버에 보냅니다. 바뀐 게 없으면 요청하지 않습니다.
export async function updateAd(
  adId: string,
  original: AdDetail,
  next: AdTextFields,
): Promise<{ error: string | null; changed: boolean }> {
  if (!supabase) return { error: '서버 연결 정보가 없어요.', changed: false };

  const changes: Record<string, unknown> = {};
  const title = next.title.trim();
  const body = next.body.trim();
  const contact = next.contact.trim() === '' ? null : next.contact.trim();

  if (next.type !== original.type) changes.type = next.type;
  if (dbIdFromCategory(next.category) !== original.categoryId) {
    changes.category_id = dbIdFromCategory(next.category);
  }
  if (title !== original.title) changes.title = title;
  if (body !== original.body) changes.body = body;
  if (contact !== (original.contact ?? null)) changes.contact = contact;

  // 위치: 지도에서 바꿨을 때만 보냅니다. (좌표 2개는 항상 같이 바뀝니다)
  const nextLat = next.location ? next.location.lat : null;
  const nextLng = next.location ? next.location.lng : null;
  const nextAddress = next.place.trim() || null; // 장소(주소나 이름)
  if (nextLat !== (original.lat ?? null)) changes.lat = nextLat;
  if (nextLng !== (original.lng ?? null)) changes.lng = nextLng;
  if (nextAddress !== (original.addressText ?? null)) changes.address_text = nextAddress;

  if (Object.keys(changes).length === 0) return { error: null, changed: false };

  const { error } = await supabase.from('ads').update(changes).eq('id', adId);
  if (error) return { error: friendly(error), changed: false };
  return { error: null, changed: true };
}

// 광고 지역 수정: 바뀌었을 때만 서버 함수(update_ad_region)로 보냅니다. (서버가 시/도·시/군/구·읍/면/동 조합을 확인)
const regionKey = (r: RegionSelection | null) =>
  r ? `${r.sido.code}|${r.sigungu?.code ?? ''}|${r.dong?.code ?? ''}` : '';

export async function updateAdRegion(
  adId: string,
  original: RegionSelection | null,
  next: RegionSelection | null,
): Promise<string | null> {
  if (!supabase) return '서버 연결 정보가 없어요.';
  if (regionKey(original) === regionKey(next)) return null;
  const { error } = await supabase.rpc('update_ad_region', {
    p_ad_id: adId,
    p_sido: next?.sido.code ?? null,
    p_sigungu: next?.sigungu?.code ?? null,
    p_dong: next?.dong?.code ?? null,
    p_name: regionLabel(next),
  });
  if (!error) return null;
  if (error.code === 'PGRST202') return '지역을 고치려면 먼저 DB 설정(SQL 0010)을 실행해야 해요.';
  if (error.code === '42501') return '권한이 없어요. 내가 올린 광고만 고칠 수 있어요.';
  return '지역을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
}

// 광고 사진 수정(추가·삭제·순서 바꾸기): 새 사진을 먼저 올리고 → 서버 함수(replace_ad_images)로 목록을
// 한 번에 바꾼 뒤 → 빠진 사진 파일을 지웁니다. 중간에 실패하면 새로 올린 파일을 치우고 원래대로 둡니다.
export async function updateAdPhotos(
  userId: string,
  adId: string,
  original: { path: string; thumbPath: string | null }[],
  items: EditablePhoto[],
): Promise<string | null> {
  if (!supabase) return '서버 연결 정보가 없어요.';
  const client = supabase;

  const unchanged =
    items.length === original.length &&
    items.every((item, i) => item.kind === 'existing' && item.path === original[i].path);
  if (unchanged) return null;

  const uploaded: string[] = [];
  try {
    const finalRows: { path: string; thumb_path: string }[] = [];
    for (const item of items) {
      if (item.kind === 'existing') {
        finalRows.push({ path: item.path, thumb_path: item.thumbPath ?? '' });
        continue;
      }
      const base = `${userId}/${adId}/p${item.photo.id}`;
      const mainPath = `${base}.${item.photo.ext}`;
      const thumbPath = `${base}_t.${item.photo.ext}`;
      await uploadOne(client, mainPath, item.photo.main);
      uploaded.push(mainPath);
      await uploadOne(client, thumbPath, item.photo.thumb);
      uploaded.push(thumbPath);
      finalRows.push({ path: mainPath, thumb_path: thumbPath });
    }

    const { error } = await client.rpc('replace_ad_images', { p_ad_id: adId, p_items: finalRows });
    if (error) throw error;

    // 목록에서 빠진 사진 파일 정리 (실패해도 광고에는 영향 없음)
    const keep = new Set(finalRows.flatMap((row) => [row.path, row.thumb_path]));
    const removed = original
      .flatMap((row) => [row.path, row.thumbPath ?? ''])
      .filter((path) => path !== '' && !keep.has(path));
    if (removed.length > 0) await client.storage.from(BUCKET).remove(removed);
    return null;
  } catch (e) {
    if (uploaded.length > 0) await client.storage.from(BUCKET).remove(uploaded);
    const code = (e as { code?: string }).code;
    if (code === 'PGRST202') return '사진을 고치려면 먼저 DB 설정(SQL 0010)을 실행해야 해요.';
    return '사진을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
  }
}

// ---- 글 끌어올림 ----
export interface BumpResult {
  ok: boolean;
  message: string;
  nextAt?: number; // 다시 끌어올릴 수 있는 시각 (밀리초)
}

const BUMP_COOLDOWN_MS = BUMP_COOLDOWN_HOURS * 60 * 60 * 1000;

// 내 글을 끌어올릴 수 있게 되는 시각. 알 수 없으면(끌어올림 DB 설정 전 등) null
export async function fetchBumpTime(adId: string): Promise<number | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('ads')
    .select('created_at, bumped_at')
    .eq('id', adId)
    .maybeSingle();
  if (error || !data) return null;
  const row = data as { created_at: string; bumped_at: string | null };
  const last = Math.max(
    new Date(row.created_at).getTime(),
    row.bumped_at ? new Date(row.bumped_at).getTime() : 0,
  );
  return last + BUMP_COOLDOWN_MS;
}

// 내 글 끌어올리기 (서버 함수 bump_ad 가 내 글인지, 시간이 지났는지 확인합니다)
export async function bumpAd(adId: string): Promise<BumpResult> {
  if (!supabase) return { ok: false, message: '서버 연결 정보가 없어요.' };
  const { data, error } = await supabase.rpc('bump_ad', { p_ad_id: adId });
  if (error) {
    if (error.code === 'PGRST202') {
      return { ok: false, message: '끌어올리기를 쓰려면 먼저 DB 설정(SQL 0011)을 실행해야 해요.' };
    }
    return { ok: false, message: '끌어올리지 못했어요. 잠시 후 다시 시도해 주세요.' };
  }
  const result = data as { ok?: boolean; reason?: string; next_at?: string } | null;
  if (result?.ok) {
    announcePointsChanged();
    return { ok: true, message: '끌어올렸어요! 목록 맨 위에 올라갔어요.', nextAt: Date.now() + BUMP_COOLDOWN_MS };
  }
  if (result?.reason === 'too_soon') {
    return {
      ok: false,
      message: '아직 끌어올릴 수 없어요.',
      nextAt: result.next_at ? new Date(result.next_at).getTime() : undefined,
    };
  }
  if (result?.reason === 'hidden') {
    return { ok: false, message: '숨김 처리된 광고는 끌어올릴 수 없어요.' };
  }
  if (result?.reason === 'no_points') {
    return { ok: false, message: '포인트가 부족해요. 끌어올리려면 150P가 필요해요.' };
  }
  return { ok: false, message: '내가 올린 광고만 끌어올릴 수 있어요.' };
}

// 광고 삭제: 글을 지운 뒤 사진 파일도 함께 지웁니다.
export async function deleteAd(adId: string): Promise<string | null> {
  if (!supabase) return '서버 연결 정보가 없어요.';
  const client = supabase;

  const { data: images } = await client
    .from('ad_images')
    .select('path, thumb_path')
    .eq('ad_id', adId);
  const paths = ((images ?? []) as ImageRow[]).flatMap((row) =>
    row.thumb_path ? [row.path, row.thumb_path] : [row.path],
  );

  const { error } = await client.from('ads').delete().eq('id', adId);
  if (error) return friendly(error);

  if (paths.length > 0) await client.storage.from(BUCKET).remove(paths);
  return null;
}

// 화면 표시용: DB 카테고리 번호 → 이름
export const categoryLabel = (dbId: number): string => categoryByDbId(dbId).label;

// ---- 홈 화면용: 인기 광고(추천·조회가 많은 순) ----
// 조건에 맞는 광고를 인기순으로 가져옵니다. 한 번 가져온 결과는 1분 동안 저장해 둡니다.
let hotCache: { at: number; key: string; items: AdSummary[] } | null = null;

export async function fetchPopularAds(
  scope: RegionScope | null,
  limit = 8,
): Promise<AdSummary[] | null> {
  const key = `${scope?.level ?? 0}:${scope?.code ?? ''}:${limit}`;
  if (hotCache && hotCache.key === key && Date.now() - hotCache.at < 60_000) {
    return hotCache.items;
  }
  const page = await fetchAdFeed(
    { scope, type: 'all', category: null, keyword: '', sort: 'popular' },
    null,
  );
  if (!page) return null;
  const items = page.items.slice(0, limit);
  hotCache = { at: Date.now(), key, items };
  return items;
}

// ---- 찜(내가 추천한 광고) ----
export async function fetchLikedAds(userId: string): Promise<AdSummary[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('ad_likes')
    .select(`created_at, ads!inner(${SUMMARY_COLUMNS})`)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error || !data) return null;

  const rows = data as unknown as { ads: AdRow | AdRow[] | null }[];
  const items = rows
    .map((row) => (Array.isArray(row.ads) ? row.ads[0] : row.ads))
    .filter((ad): ad is AdRow => Boolean(ad) && ad?.status === 'active')
    .map(toSummary);

  const authors = await fetchAuthors(items.map((item) => item.authorId));
  return items.map((item) => ({
    ...item,
    authorNickname: authors.get(item.authorId)?.nickname ?? null,
    authorAvatar: authors.get(item.authorId)?.avatar ?? null,
  }));
}
