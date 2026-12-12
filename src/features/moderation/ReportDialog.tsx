import { useState } from 'react';
import { reportContent } from './moderationApi';
import styles from './Moderation.module.css';

const REASONS = ['광고·도배', '욕설·비방', '사기·허위 정보', '음란·불법 내용', '개인정보 노출', '기타'];

interface ReportDialogProps {
  adId: string;
  commentId: string | null;
  onClose: (done: boolean) => void;
}

// 광고 또는 댓글 신고 창
export default function ReportDialog({ adId, commentId, onClose }: ReportDialogProps) {
  const [reason, setReason] = useState(REASONS[0]);
  const [detail, setDetail] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit() {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    const text = detail.trim() ? `${reason}: ${detail.trim()}` : reason;
    const error = await reportContent(adId, commentId, text);
    setBusy(false);
    if (error) {
      setMessage(error);
      return;
    }
    onClose(true);
  }

  return (
    <div className={styles.backdrop} onClick={() => onClose(false)}>
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-label={commentId ? '댓글 신고' : '광고 신고'}
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className={styles.title}>{commentId ? '댓글 신고' : '광고 신고'}</h2>
        <div className={styles.chips} role="radiogroup" aria-label="신고 이유">
          {REASONS.map((item) => (
            <button
              key={item}
              type="button"
              role="radio"
              aria-checked={reason === item}
              className={reason === item ? `${styles.chip} ${styles.chipOn}` : styles.chip}
              onClick={() => setReason(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <textarea
          className={styles.input}
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
          maxLength={300}
          rows={3}
          placeholder="자세한 내용을 적어 주세요. (선택)"
        />
        {message && <p className={styles.error}>{message}</p>}
        <div className={styles.row}>
          <button type="button" className={styles.ghost} onClick={() => onClose(false)}>
            취소
          </button>
          <button type="button" className={styles.primary} onClick={handleSubmit} disabled={busy}>
            {busy ? '접수 중…' : '신고하기'}
          </button>
        </div>
        <p className={styles.hint}>신고는 운영자가 확인하고, 문제가 있으면 삭제하거나 이용을 제한해요.</p>
      </div>
    </div>
  );
}
