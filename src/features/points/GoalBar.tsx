import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { usePoints } from './PointsContext';
import { POST_COST } from './pointRules';
import styles from './GoalBar.module.css';

// "광고 등록 300P" 목표까지 얼마나 모았는지 보여 주는 진행바
export default function GoalBar({ linked = false }: { linked?: boolean }) {
  const { user } = useAuth();
  const { status } = usePoints();
  if (!user) return null;

  const balance = status?.balance ?? 0;
  const pct = Math.min(100, Math.round((balance / POST_COST) * 100));
  const left = Math.max(0, POST_COST - balance);

  const body = (
    <>
      <div className={styles.row}>
        <span>🎯 광고 등록 목표 {POST_COST}P</span>
        <strong className={left === 0 ? styles.done : undefined}>
          {status === null ? '불러오는 중…' : left > 0 ? `${left.toLocaleString()}P 남았어요` : '목표 달성! 🎉'}
        </strong>
      </div>
      <div
        className={styles.track}
        role="progressbar"
        aria-label="광고 등록 포인트 목표"
        aria-valuemin={0}
        aria-valuemax={POST_COST}
        aria-valuenow={Math.min(balance, POST_COST)}
      >
        <div className={left === 0 ? `${styles.fill} ${styles.full}` : styles.fill} style={{ width: `${pct}%` }} />
      </div>
      <p className={styles.foot}>
        {balance.toLocaleString()}P / {POST_COST}P
      </p>
    </>
  );

  return linked ? (
    <Link to="/my/points" className={styles.wrap}>
      {body}
    </Link>
  ) : (
    <div className={styles.wrap}>{body}</div>
  );
}
