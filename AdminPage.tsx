import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useIsAdmin } from '../auth/useIsAdmin';
import { formatTimeAgo } from '../ads/formatTime';
import { adminHandleReport, adminListReports } from './moderationApi';
import type { AdminAction, AdminReport } from './moderationApi';
import styles from './Moderation.module.css';

type Tab = 'open' | 'resolved' | 'dismissed';
const TABS: { id: Tab; label: string }[] = [
  { id: 'open', label: '처리 대기' },
  { id: 'resolved', label: '처리 완료' },
  { id: 'dismissed', label: '문제 없음' },
];

// 관리자 전용: 신고 목록 확인과 처리 (서버가 관리자 권한을 다시 확인합니다)
export default function AdminPage() {
  const { user, loading } = useAuth();
  const isAdmin = useIsAdmin();
  const [tab, setTab] = useState<Tab>('open');
  const [reports, setReports] = useState<AdminReport[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    const list = await adminListReports(tab);
    setFailed(list === null);
    setReports(list);
  }, [tab]);

  useEffect(() => {
    if (isAdmin) void load();
  }, [isAdmin, load]);

  if (loading) return <p className={styles.info}>확인 중…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin) return <p className={styles.info}>관리자만 볼 수 있는 화면이에요.</p>;

  async function handle(report: AdminReport, action: AdminAction, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    const error = await adminHandleReport(report.id, action);
    setMessage(error);
    await load();
  }

  return (
    <section className={styles.page}>
      <h1 className={styles.pageTitle}>신고 관리</h1>
      <div className={styles.actions}>
        <Link to="/admin/points" className={styles.small}>
          회원에게 포인트 지급
        </Link>
        <Link to="/admin/avatar-prices" className={styles.small}>
          아바타 아이템 가격
        </Link>
      </div>
      <div className={styles.tabs} role="tablist">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={tab === item.id ? `${styles.tab} ${styles.tabOn}` : styles.tab}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {message && <p className={styles.error}>{message}</p>}
      {failed && <p className={styles.info}>목록을 불러오지 못했어요. SQL 0019 를 실행했는지 확인해 주세요.</p>}
      {!failed && reports === null && <p className={styles.info}>불러오는 중…</p>}
      {reports && reports.length === 0 && <p className={styles.info}>해당하는 신고가 없어요.</p>}

      {reports?.map((report) => (
        <article key={report.id} className={styles.card}>
          <div className={styles.meta}>
            {report.isComment ? '댓글 신고' : '광고 신고'} · {formatTimeAgo(report.createdAt)} · 대상 {report.targetNickname}
            {report.targetBanned ? ' (정지됨)' : ''}
            {report.openAgainstUser > 1 ? ` · 이 사용자 대기 신고 ${report.openAgainstUser}건` : ''}
          </div>
          <p className={styles.snap}>{report.snapshot || report.adTitle}</p>
          <p className={styles.meta}>이유: {report.reason}</p>
          <div className={styles.actions}>
            <Link to={`/ads/${report.adId}`} className={styles.small}>
              광고 보기
            </Link>
            {tab === 'open' && (
              <>
                <button type="button" className={styles.small} onClick={() => handle(report, 'dismiss')}>
                  문제 없음
                </button>
                <button type="button" className={styles.small} onClick={() => handle(report, 'resolve')}>
                  처리 완료
                </button>
                <button
                  type="button"
                  className={styles.danger}
                  onClick={() =>
                    handle(report, 'remove', report.isComment ? '이 댓글을 삭제할까요?' : '이 광고와 사진을 삭제할까요?')
                  }
                >
                  내용 삭제
                </button>
                {!report.targetBanned && (
                  <button
                    type="button"
                    className={styles.danger}
                    onClick={() => handle(report, 'ban', '작성자의 글쓰기·댓글·포인트 사용을 정지할까요?')}
                  >
                    작성자 정지
                  </button>
                )}
              </>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}
