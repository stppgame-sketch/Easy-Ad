import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import UserAvatar from '../../avatar/UserAvatar';
import { useAuth } from '../../auth/AuthContext';
import { useIsAdmin } from '../../auth/useIsAdmin';
import ReportDialog from '../../moderation/ReportDialog';
import { blockUser } from '../../moderation/moderationApi';
import { usePoints } from '../../points/PointsContext';
import { addComment, deleteComment, fetchComments } from '../socialApi';
import type { AdComment } from '../socialApi';
import { formatTimeAgo } from '../formatTime';
import styles from './CommentSection.module.css';

interface CommentSectionProps {
  adId: string;
  adAuthorId: string;
  readOnly?: boolean; // 만료된 광고: 댓글 쓰기를 막고 목록만 보여줍니다.
  onCountChange: (delta: number) => void; // 댓글이 늘거나 줄면 숫자를 바꿔 달라고 알립니다.
}

// 광고 상세의 댓글 목록과 댓글 쓰기
export default function CommentSection({
  adId,
  adAuthorId,
  readOnly = false,
  onCountChange,
}: CommentSectionProps) {
  const { user } = useAuth();
  const isAdmin = useIsAdmin();
  const { notify } = usePoints();
  const [reportTarget, setReportTarget] = useState<string | null>(null);
  const [comments, setComments] = useState<AdComment[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState('');
  const [posting, setPosting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    const list = await fetchComments(adId);
    if (!list) {
      setFailed(true);
      return;
    }
    setFailed(false);
    setComments(list);
  }, [adId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handlePost() {
    if (!user || posting) return;
    setPosting(true);
    setMessage(null);
    const error = await addComment(adId, user.id, text);
    setPosting(false);
    if (error) {
      setMessage(error);
      return;
    }
    setText('');
    onCountChange(1);
    await load();
  }

  async function handleDelete(commentId: string) {
    if (!window.confirm('이 댓글을 삭제할까요?')) return;
    const error = await deleteComment(commentId);
    if (error) {
      setMessage(error);
      return;
    }
    onCountChange(-1);
    await load();
  }

  async function handleBlock(authorId: string, nickname: string | null) {
    if (!user) return;
    if (!window.confirm(`${nickname ?? '이 사용자'}님을 차단할까요? 이 사용자의 광고와 댓글이 보이지 않아요.`)) return;
    const error = await blockUser(user.id, authorId);
    if (error) {
      setMessage(error);
      return;
    }
    notify('차단했어요. 차단 관리는 마이 화면에서 할 수 있어요.');
    await load();
  }

  return (
    <section className={styles.box} aria-label="댓글">
      <h2 className={styles.title}>댓글 {comments?.length ?? 0}</h2>

      {readOnly ? (
        <p className={styles.login}>노출 기간이 끝난 광고라 댓글을 쓸 수 없어요.</p>
      ) : user ? (
        <div className={styles.write}>
          <textarea
            className={styles.input}
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="댓글을 남겨 보세요. (최대 500자)"
          />
          <div className={styles.writeRow}>
            <span className={styles.count}>{text.length}/500</span>
            <button
              type="button"
              className={styles.post}
              onClick={handlePost}
              disabled={posting || text.trim().length === 0}
            >
              {posting ? '등록 중…' : '댓글 등록'}
            </button>
          </div>
        </div>
      ) : (
        <p className={styles.login}>
          댓글을 쓰려면 <Link to="/login">로그인</Link>해 주세요.
        </p>
      )}

      {message && <p className={styles.error}>{message}</p>}
      {failed && <p className={styles.empty}>댓글을 불러오지 못했어요.</p>}
      {!failed && comments === null && <p className={styles.empty}>불러오는 중…</p>}
      {comments && comments.length === 0 && <p className={styles.empty}>첫 댓글을 남겨 보세요.</p>}

      {comments && comments.length > 0 && (
        <ul className={styles.list}>
          {comments.map((comment) => {
            // 남이 쓴 댓글은 지울 수 없어요. (본인과 관리자만)
            const canDelete = isAdmin || user?.id === comment.authorId;
            const canReport = Boolean(user) && user?.id !== comment.authorId;
            return (
              <li key={comment.id} className={styles.item}>
                <UserAvatar avatar={comment.authorAvatar} size={36} />
                <div className={styles.content}>
                  <div className={styles.meta}>
                    <strong>{comment.authorNickname ?? '알 수 없음'}</strong>
                    <span>{formatTimeAgo(comment.createdAt)}</span>
                    {comment.authorId === adAuthorId && <em className={styles.owner}>작성자</em>}
                  </div>
                  <p className={styles.body}>{comment.body}</p>
                </div>
                <div className={styles.tools}>
                  {canDelete && (
                    <button
                      type="button"
                      className={styles.delete}
                      onClick={() => handleDelete(comment.id)}
                      aria-label="댓글 삭제"
                    >
                      삭제
                    </button>
                  )}
                  {canReport && (
                    <>
                      <button type="button" className={styles.delete} onClick={() => setReportTarget(comment.id)}>
                        신고
                      </button>
                      <button
                        type="button"
                        className={styles.delete}
                        onClick={() => handleBlock(comment.authorId, comment.authorNickname)}
                      >
                        차단
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {reportTarget && (
        <ReportDialog
          adId={adId}
          commentId={reportTarget}
          onClose={(done) => {
            setReportTarget(null);
            if (done) notify('신고가 접수됐어요. 확인 후 조치할게요.');
          }}
        />
      )}
    </section>
  );
}
