import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Icon from '../../components/ui/Icon';
import UserAvatar from '../avatar/UserAvatar';
import { useAuth } from '../auth/AuthContext';
import { useIsAdmin } from '../auth/useIsAdmin';
import ReportDialog from '../moderation/ReportDialog';
import { blockUser } from '../moderation/moderationApi';
import { usePoints } from '../points/PointsContext';
import { BUMP_COST } from '../points/pointRules';
import { useReadPoint } from '../points/useReadReward';
import pointStyles from '../points/Points.module.css';
import { categoryByDbId } from '../home/data/categories';
import MapChooser from '../map/MapChooser';
import ShareSheet from './components/ShareSheet';
import CommentSection from './components/CommentSection';
import { AD_TYPE_LABELS } from './constants';
import { bumpAd, deleteAd, fetchAdDetail, fetchAdExpiry, fetchBumpTime } from './adsApi';
import { AD_TTL_DAYS } from './constants';
import { bumpStatus, formatTimeAgo, isExpired } from './formatTime';
import { imageUrl } from './imageUtils';
import { fetchMyLike, registerView, setLike } from './socialApi';
import type { AdDetail } from '../../types/ad';
import styles from './AdDetailPage.module.css';

type LoadState = 'loading' | 'ready' | 'missing';

// 연락처가 http(s) 주소일 때만 눌러서 열 수 있는 링크로 보여줍니다.
const isWebLink = (text: string) => /^https?:\/\/\S+$/i.test(text);

// 전화번호 모양(숫자, +, -, 공백, 괄호만)이면 눌러서 바로 전화할 수 있게 합니다.
const isPhone = (text: string) => /^[0-9+\-\s()]{7,20}$/.test(text);

export default function AdDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = useIsAdmin();
  const { notify } = usePoints();
  const [reportOpen, setReportOpen] = useState(false);
  const [state, setState] = useState<LoadState>('loading');
  const [ad, setAd] = useState<AdDetail | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [commentCount, setCommentCount] = useState(0);
  const [mapOpen, setMapOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [nextBumpAt, setNextBumpAt] = useState<number | null>(null); // 끌어올릴 수 있게 되는 시각 (내 글일 때만)
  const [bumping, setBumping] = useState(false);
  const [expiresAt, setExpiresAt] = useState<number | null>(null); // 노출 종료 시각 (알 수 없으면 null)
  const [bumpMessage, setBumpMessage] = useState<string | null>(null);

  const point = useMemo(
    () => (ad && ad.lat !== null && ad.lng !== null ? { lat: ad.lat, lng: ad.lng } : null),
    [ad],
  );

  useEffect(() => {
    let active = true;
    fetchAdDetail(id).then((detail) => {
      if (!active) return;
      setAd(detail);
      setState(detail ? 'ready' : 'missing');
      if (detail) {
        setLikeCount(detail.likeCount);
        setCommentCount(detail.commentCount);
        void registerView(detail.id); // 조회수는 이 탭에서 광고당 한 번만 올립니다.
      }
    });
    return () => {
      active = false;
    };
  }, [id]);

  // 내가 이미 추천했는지 확인
  const userId = user?.id;
  const adId = ad?.id;
  useEffect(() => {
    if (!userId || !adId) {
      setLiked(false);
      return;
    }
    let active = true;
    fetchMyLike(adId, userId).then((value) => {
      if (active) setLiked(value);
    });
    return () => {
      active = false;
    };
  }, [userId, adId]);

  async function handleLike() {
    if (!ad) return;
    if (!user) {
      navigate('/login');
      return;
    }
    const next = !liked;
    // 먼저 화면에 반영하고, 서버 저장이 실패하면 되돌립니다.
    setLiked(next);
    setLikeCount((count) => Math.max(0, count + (next ? 1 : -1)));
    const error = await setLike(ad.id, user.id, next);
    if (error) {
      setLiked(!next);
      setLikeCount((count) => Math.max(0, count + (next ? -1 : 1)));
      setMessage(error);
    }
  }

  // 노출 기간 확인 (만료된 글은 읽기 전용으로 보여줍니다)
  const loadedAdId = ad?.id ?? null;
  useEffect(() => {
    if (!loadedAdId) return;
    let active = true;
    fetchAdExpiry(loadedAdId).then((time) => {
      if (active) setExpiresAt(time);
    });
    return () => {
      active = false;
    };
  }, [loadedAdId]);

  // 남의 글을 10초 읽으면 포인트 적립 (내 글·만료 글·숨김 글은 제외)
  const rewardAdId =
    user && ad && ad.authorId !== user.id && ad.status === 'active' && !isExpired(expiresAt) ? ad.id : null;
  const readPoint = useReadPoint(rewardAdId);

  // 내 글이면 끌어올림 가능 시각을 확인합니다. (알 수 없으면 버튼을 보여주지 않습니다)
  const bumpAdId = ad && user && ad.authorId === user.id ? ad.id : null;
  useEffect(() => {
    if (!bumpAdId) return;
    let active = true;
    fetchBumpTime(bumpAdId).then((time) => {
      if (active) setNextBumpAt(time);
    });
    return () => {
      active = false;
    };
  }, [bumpAdId]);

  async function handleBump() {
    if (!ad || bumping) return;
    if (!window.confirm(`${BUMP_COST}P를 사용해서 이 광고를 맨 위로 끌어올릴까요?`)) return;
    setBumping(true);
    setBumpMessage(null);
    const result = await bumpAd(ad.id);
    setBumping(false);
    setBumpMessage(result.message);
    if (result.nextAt !== undefined) setNextBumpAt(result.nextAt);
    if (result.ok) setExpiresAt(Date.now() + AD_TTL_DAYS * 24 * 60 * 60 * 1000); // 끌올하면 다시 노출 기간 시작
  }

  async function handleBlockAuthor() {
    if (!ad || !user) return;
    if (!window.confirm(`${ad.authorNickname ?? '작성자'}님을 차단할까요? 이 사용자의 광고와 댓글이 보이지 않아요.`)) return;
    const error = await blockUser(user.id, ad.authorId);
    if (error) {
      setMessage(error);
      return;
    }
    notify('차단했어요. 차단 관리는 마이 화면에서 할 수 있어요.');
    navigate('/', { replace: true });
  }

  async function handleDelete() {
    if (!ad || busy) return;
    if (!window.confirm('이 광고를 삭제할까요? 되돌릴 수 없어요.')) return;
    setBusy(true);
    setMessage(null);
    const error = await deleteAd(ad.id);
    setBusy(false);
    if (error) {
      setMessage(error);
      return;
    }
    navigate('/', { replace: true });
  }

  if (state === 'loading') return <p className={styles.info}>불러오는 중…</p>;
  if (state === 'missing' || !ad) {
    return (
      <div className={styles.page}>
        <p className={styles.info}>광고를 찾을 수 없어요. 삭제되었거나 볼 수 없는 광고예요.</p>
        <Link to="/" className={styles.homeLink}>
          홈으로
        </Link>
      </div>
    );
  }

  // 이전 화면이 없으면(링크로 바로 들어온 경우) 홈으로 보냅니다.
  const goBack = () => {
    const index = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (index > 0) navigate(-1);
    else navigate('/');
  };

  const category = categoryByDbId(ad.categoryId);
  const mine = user?.id === ad.authorId;
  const expired = isExpired(expiresAt);
  const hasPhotos = ad.images.length > 0;

  // 위치: 적어 둔 장소(주소나 이름)를 보여주고, 누르면 지도 앱을 고를 수 있습니다.
  const placeText = ad.addressText?.trim() ?? '';
  const region = ad.regionName && ad.regionName !== '전국' ? ad.regionName : '';
  // 지도 검색어는 내가 적은 장소 글자 그대로입니다. (장소를 안 적은 옛 광고만 지역 이름 사용)
  const searchText = placeText || region;
  const canShowPlace = Boolean(point || searchText);

  return (
    <article className={styles.page}>
      <div className={styles.head}>
        <button type="button" className={styles.back} onClick={() => navigate(-1)} aria-label="뒤로 가기">
          ←
        </button>
      </div>

      <div className={`${styles.layout} ${hasPhotos ? '' : styles.noPhotos}`}>
        {hasPhotos && (
          // 사진은 잘리지 않게 원래 비율 그대로, 위에서 아래로 길게 이어서 보여줍니다.
          <div className={styles.photos}>
            {ad.images.map((path, index) => (
              <img
                key={path}
                className={styles.photo}
                src={imageUrl(path)}
                alt={`${ad.title} 사진 ${index + 1}`}
                loading={index === 0 ? 'eager' : 'lazy'}
                decoding="async"
              />
            ))}
          </div>
        )}

        <div className={styles.card}>
          <div className={styles.badges}>
            <span className={styles.badge}>{AD_TYPE_LABELS[ad.type]}</span>
            <span className={styles.category}>{category.label}</span>
            {ad.status === 'hidden' && <span className={styles.hidden}>숨김</span>}
          </div>
          <h1 className={styles.title}>{ad.title}</h1>
          {expired && (
            <p className={styles.expiredNote}>
              노출 기간이 끝난 광고예요. {mine ? '끌어올리면 다시 노출돼요.' : '댓글과 추천은 할 수 없어요.'}
            </p>
          )}
          <p className={styles.meta}>
            <span>{ad.regionName || '전국'}</span>
            <span>{formatTimeAgo(ad.createdAt)}</span>
            <span className={styles.author}>
              <UserAvatar avatar={ad.authorAvatar} size={24} />
              {ad.authorNickname ?? '알 수 없음'}
            </span>
          </p>

          <div className={styles.stats}>
            <button
              type="button"
              className={`${styles.likeBtn} ${liked ? styles.liked : ''}`}
              onClick={handleLike}
              disabled={expired && !mine}
              aria-pressed={liked}
            >
              <Icon name={liked ? 'heartFill' : 'heart'} size={20} />
              추천 {likeCount}
            </button>
            <span className={styles.stat}>
              <Icon name="message" size={16} /> 댓글 {commentCount}
            </span>
            <span className={styles.stat}>
              <Icon name="eye" size={16} /> 조회 {ad.viewCount}
            </span>
            <button type="button" className={styles.shareBtn} onClick={() => setShareOpen(true)}>
              <Icon name="share" size={18} /> 공유
            </button>
          </div>

          <p className={styles.body}>{ad.body}</p>

          {readPoint.phase !== 'hidden' && (
            <button
              type="button"
              className={pointStyles.readBtn}
              onClick={readPoint.claim}
              disabled={readPoint.phase !== 'ready'}
            >
              {readPoint.phase === 'waiting' || readPoint.phase === 'busy'
                ? '잠시 후 포인트를 받을 수 있어요…'
                : readPoint.phase === 'ready'
                  ? '⭐ 포인트 받기 +4P'
                  : readPoint.phase === 'limit'
                    ? '오늘 받을 수 있는 포인트를 모두 받았어요'
                    : '이 글의 포인트를 받았어요'}
            </button>
          )}

          {ad.contact && (
            <div className={styles.contact}>
              <span className={styles.contactLabel}>연락처</span>
              {isWebLink(ad.contact) ? (
                <a href={ad.contact} target="_blank" rel="noopener noreferrer">
                  {ad.contact}
                </a>
              ) : isPhone(ad.contact) ? (
                <a href={`tel:${ad.contact.replace(/[^0-9+]/g, '')}`}>{ad.contact}</a>
              ) : (
                <span>{ad.contact}</span>
              )}
            </div>
          )}

          {canShowPlace && (
            <div className={styles.place}>
              <span className={styles.contactLabel}>위치</span>
              <button type="button" className={styles.placeButton} onClick={() => setMapOpen(true)}>
                <span className={styles.placeText}>📍 {placeText || region || '지도에서 정한 위치'}</span>
                <span className={styles.placeGo}>지도 보기 ›</span>
              </button>
            </div>
          )}
          <ShareSheet
            open={shareOpen}
            onClose={() => setShareOpen(false)}
            adId={ad.id}
            title={ad.title}
            loggedIn={Boolean(user)}
          />
          <MapChooser
            open={mapOpen}
            onClose={() => setMapOpen(false)}
            point={point}
            searchText={searchText}
            name={placeText || ad.title}
          />

          {mine && (
            <div className={styles.actions}>
              <Link to={`/ads/${ad.id}/edit`} className={styles.edit}>
                수정
              </Link>
              <button type="button" className={styles.delete} onClick={handleDelete} disabled={busy}>
                {busy ? '삭제 중…' : '삭제'}
              </button>
            </div>
          )}
          {!mine && user && (
            <div className={styles.actions}>
              <button type="button" className={styles.delete} onClick={() => setReportOpen(true)}>
                🚨 신고
              </button>
              <button type="button" className={styles.delete} onClick={handleBlockAuthor}>
                🚫 작성자 차단
              </button>
            </div>
          )}
          {reportOpen && (
            <ReportDialog
              adId={ad.id}
              commentId={null}
              onClose={(done) => {
                setReportOpen(false);
                if (done) notify('신고가 접수됐어요. 확인 후 조치할게요.');
              }}
            />
          )}
          {!mine && isAdmin && (
            <div className={styles.actions}>
              <button type="button" className={styles.delete} onClick={handleDelete} disabled={busy}>
                {busy ? '삭제 중…' : '관리자 삭제'}
              </button>
            </div>
          )}
          {mine && nextBumpAt !== null && (
            <div className={styles.bumpBox}>
              <button
                type="button"
                className={styles.bumpBtn}
                onClick={handleBump}
                disabled={bumping || !bumpStatus(nextBumpAt).ready}
              >
                {bumping
                  ? '끌어올리는 중…'
                  : bumpStatus(nextBumpAt).ready
                    ? `⬆ 끌어올리기 (${BUMP_COST}P)`
                    : `⬆ ${bumpStatus(nextBumpAt).remaining} 뒤에 끌어올릴 수 있어요`}
              </button>
              {bumpMessage && <p className={styles.bumpMsg}>{bumpMessage}</p>}
              <p className={styles.bumpHint}>
                올린 지 24시간이 지난 글을 {BUMP_COST}P로 목록 맨 위에 다시 올려요. 24시간에 한 번만 가능해요. 노출 기간은 {AD_TTL_DAYS}일이에요.
              </p>
            </div>
          )}
          {message && <p className={styles.error}>{message}</p>}
        </div>
      </div>

      <div className={styles.comments}>
        <CommentSection
          adId={ad.id}
          adAuthorId={ad.authorId}
          readOnly={expired && !mine}
          onCountChange={(delta) => setCommentCount((count) => Math.max(0, count + delta))}
        />
      </div>

      {/* 글 맨 아래: 뒤로가기 */}
      <div className={styles.bottomBar}>
        <button type="button" className={styles.bottomBack} onClick={goBack}>
          <span aria-hidden="true">←</span> 뒤로가기
        </button>
      </div>
    </article>
  );
}
