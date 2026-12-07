import { useCallback, useEffect, useState } from 'react';
import type { AdSummary, AdTypeFilter, CategoryId } from '../../types/ad';
import type { RegionScope } from '../../types/region';
import { fetchAdFeed } from './adsApi';
import type { AdFilters, AdSort, Bounds } from './adsApi';

interface FeedParams {
  scope: RegionScope | null;
  type: AdTypeFilter;
  category: CategoryId | null;
  keyword: string;
  sort?: AdSort;
  bounds?: Bounds | null;
  enabled?: boolean; // false 이면 불러오지 않고 기다립니다 (예: 내 위치를 아직 모를 때)
}

type FeedStatus = 'loading' | 'ready' | 'error';

// 광고 목록: 조건이 바뀌면 처음부터 다시 불러오고, loadMore 로 이어서 불러옵니다.
export function useAdFeed({
  scope,
  type,
  category,
  keyword,
  sort = 'latest',
  bounds = null,
  enabled = true,
}: FeedParams) {
  const [items, setItems] = useState<AdSummary[]>([]);
  const [status, setStatus] = useState<FeedStatus>('loading');
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);

  const level = scope?.level;
  const code = scope?.code;
  const minLat = bounds?.minLat;
  const maxLat = bounds?.maxLat;
  const minLng = bounds?.minLng;
  const maxLng = bounds?.maxLng;

  const buildFilters = useCallback((): AdFilters => {
    return {
      scope: level && code ? { level, code } : null,
      type,
      category,
      keyword,
      sort,
      bounds:
        minLat !== undefined && maxLat !== undefined && minLng !== undefined && maxLng !== undefined
          ? { minLat, maxLat, minLng, maxLng }
          : null,
    };
  }, [level, code, type, category, keyword, sort, minLat, maxLat, minLng, maxLng]);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    setStatus('loading');
    fetchAdFeed(buildFilters(), null).then((page) => {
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
  }, [buildFilters, reloadCount, enabled]);

  const loadMore = useCallback(async () => {
    const last = items[items.length - 1];
    if (!last || loadingMore) return;
    setLoadingMore(true);
    const page = await fetchAdFeed(buildFilters(), last.bumpedAt ?? last.createdAt);
    if (page) {
      setItems((current) => [...current, ...page.items]);
      setHasMore(page.hasMore);
    }
    setLoadingMore(false);
  }, [items, loadingMore, buildFilters]);

  const reload = useCallback(() => setReloadCount((n) => n + 1), []);

  return { items, status, hasMore, loadingMore, loadMore, reload };
}
