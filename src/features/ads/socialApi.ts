import { supabase } from '../../lib/supabase';
import { fetchAuthors } from './adsApi';

// ---------------- 조회수 ----------------
// 광고를 열 때 한 번만 올립니다. (같은 탭에서 같은 광고를 다시 열어도 다시 올리지 않음)
export async function registerView(adId: string): Promise<void> {
  if (!supabase) return;
  const key = `modu-ad:viewed:${adId}`;
  try {
    if (window.sessionStorage.getItem(key)) return;
    window.sessionStorage.setItem(key, '1');
  } catch {
    // 저장이 안 되어도 계속 진행
  }
  await supabase.rpc('increment_ad_view', { p_ad_id: adId });
}

// ---------------- 추천(하트) ----------------
export async function fetchMyLike(adId: string, userId: string): Promise<boolean> {
  if (!supabase) return false;
  const { data } = await supabase
    .from('ad_likes')
    .select('ad_id')
    .eq('ad_id', adId)
    .eq('user_id', userId)
    .maybeSingle();
  return Boolean(data);
}

// 추천 켜기/끄기. 문제가 있을 때만 안내 문구를 돌려줍니다.
export async function setLike(adId: string, userId: string, liked: boolean): Promise<string | null> {
  if (!supabase) return '서버 연결 정보가 없어요.';
  const { error } = liked
    ? await supabase.from('ad_likes').insert({ ad_id: adId, user_id: userId })
    : await supabase.from('ad_likes').delete().eq('ad_id', adId).eq('user_id', userId);
  // 이미 추천한 상태에서 다시 누른 경우(중복)는 오류로 보지 않습니다.
  if (error && error.code !== '23505') return '처리하지 못했어요. 잠시 후 다시 시도해 주세요.';
  return null;
}

// ---------------- 댓글 ----------------
export interface AdComment {
  id: string;
  authorId: string;
  authorNickname: string | null;
  authorAvatar: unknown;
  body: string;
  createdAt: string;
}

interface CommentRow {
  id: string;
  author_id: string;
  body: string;
  created_at: string;
}

export async function fetchComments(adId: string): Promise<AdComment[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('ad_comments')
    .select('id, author_id, body, created_at')
    .eq('ad_id', adId)
    .order('created_at', { ascending: true })
    .limit(200);
  if (error || !data) return null;

  const rows = data as CommentRow[];
  const authors = await fetchAuthors(rows.map((row) => row.author_id));
  return rows.map((row) => ({
    id: row.id,
    authorId: row.author_id,
    authorNickname: authors.get(row.author_id)?.nickname ?? null,
    authorAvatar: authors.get(row.author_id)?.avatar ?? null,
    body: row.body,
    createdAt: row.created_at,
  }));
}

export async function addComment(adId: string, userId: string, body: string): Promise<string | null> {
  if (!supabase) return '서버 연결 정보가 없어요.';
  const text = body.trim();
  if (text.length < 1 || text.length > 500) return '댓글은 1~500자로 입력해 주세요.';
  const { error } = await supabase
    .from('ad_comments')
    .insert({ ad_id: adId, author_id: userId, body: text });
  if (error) {
    return error.code === '42501'
      ? '댓글을 쓸 수 없어요. 로그인 상태나 계정 상태를 확인해 주세요.'
      : '댓글을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
  }
  return null;
}

export async function deleteComment(commentId: string): Promise<string | null> {
  if (!supabase) return '서버 연결 정보가 없어요.';
  const { error } = await supabase.from('ad_comments').delete().eq('id', commentId);
  return error ? '삭제하지 못했어요. 잠시 후 다시 시도해 주세요.' : null;
}

// ---------------- 검색어 ----------------
let lastLogged = '';

// 검색한 말을 기록합니다. (로그인한 사람만, 같은 말을 연속으로 기록하지 않음)
export async function logSearch(term: string): Promise<void> {
  const text = term.trim().toLowerCase();
  if (!supabase || text.length < 2 || text === lastLogged) return;
  lastLogged = text;
  await supabase.rpc('log_search', { p_term: text });
}

let popularCache: { at: number; terms: string[] } | null = null;

// 인기 검색어 (1분 동안 저장해 둔 값을 씁니다)
export async function fetchPopularSearches(limit = 10): Promise<string[]> {
  if (!supabase) return [];
  if (popularCache && Date.now() - popularCache.at < 60_000) return popularCache.terms;
  const { data, error } = await supabase.rpc('popular_searches', { p_limit: limit });
  if (error || !data) return [];
  const terms = (data as { term: string }[]).map((row) => row.term);
  popularCache = { at: Date.now(), terms };
  return terms;
}
