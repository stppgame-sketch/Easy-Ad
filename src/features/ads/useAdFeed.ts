import { useCallback, useEffect, useState } from 'react';
import type { AdSummary, AdTypeFilter, CategoryId } from '../../types/ad';
import type { RegionScope } from '../../types/region';
import { fetchAdFeed } from './adsApi';

interface FeedParams {
  scope: RegionScope | null;
  type: AdTypeFilter;
  category: CategoryId | null;
  keyword: string;
}

type FeedStatus = 'loading' | 'ready' | 'error';

// 홈 광고 목록: 조건이 바뀌면 처음부터 다시 불러오고, "더 보기"로 이어서 불러옵니다.
export function useAdFeed({ scope, type, category, keyword }: FeedParams) {
  const [items, setItems] = useState<AdSummary[]>([]);
  const [status, setStatus] = useState<FeedStatus>('loading');
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);

  const level = scope?.level;
  const code = scope?.code;

  useEffect(() => {
    let active = true;
    setStatus('loading');
    const filters = {
      scope: level && code ? { level, code } : null,
      type,
      category,
      keyword,
    };
    fetchAdFeed(filters, null).then((page) => {
      if (!active) return;
      if (!page) {
        setStatus('error');
        return;
      }
      setItems(page.items);
      setHasMore(page.hasMore);
      setStatus('ready');
    });
    return () => {
      active = false;
    };
  }, [level, code, type, category, keyword, reloadCount]);

  const loadMore = useCallback(async () => {
    const last = items[items.length - 1];
    if (!last || loadingMore) return;
    setLoadingMore(true);
    const page = await fetchAdFeed(
      {
        scope: level && code ? { level, code } : null,
        type,
        category,
        keyword,
      },
      last.createdAt,
    );
    if (page) {
      setItems((current) => [...current, ...page.items]);
      setHasMore(page.hasMore);
    }
    setLoadingMore(false);
  }, [items, loadingMore, level, code, type, category, keyword]);

  const reload = useCallback(() => setReloadCount((n) => n + 1), []);

  return { items, status, hasMore, loadingMore, loadMore, reload };
}
