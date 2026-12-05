import { useEffect, useState } from 'react';
import { logAdShare } from '../../notifications/notificationsApi';
import styles from './ShareSheet.module.css';

interface ShareSheetProps {
  open: boolean;
  onClose: () => void;
  adId: string;
  title: string;
  loggedIn: boolean; // 로그인했을 때만 글쓴이에게 "공유" 알림이 갑니다.
}

// 공유 창: 카카오톡 등 (폰의 공유 창) / 문자(SMS) / 링크 복사
export default function ShareSheet({ open, onClose, adId, title, loggedIn }: ShareSheetProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCopied(false);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const url = `${window.location.origin}/ads/${adId}`;
  const text = `${title} - 모두의 광고`;
  const canNativeShare = typeof navigator.share === 'function';
  const smsHref = `sms:?&body=${encodeURIComponent(`${text}\n${url}`)}`;

  // 어떤 방법으로든 공유를 시작하면 글쓴이에게 알림을 보냅니다. (하루에 한 사람당 한 번만)
  function notifyShare() {
    if (loggedIn) void logAdShare(adId);
  }

  async function copyLink(): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      return true;
    } catch {
      window.prompt('아래 링크를 복사해 주세요', url);
      return false;
    }
  }

  async function handleNative() {
    notifyShare();
    if (canNativeShare) {
      try {
        await navigator.share({ title, text, url }); // 폰의 공유 창 → 카카오톡, 문자 등을 고를 수 있어요.
        onClose();
      } catch {
        // 공유 창을 닫은 경우: 아무것도 하지 않습니다.
      }
      return;
    }
    await copyLink(); // 공유 창을 지원하지 않는 곳에서는 링크를 복사해 줍니다.
  }

  async function handleCopy() {
    notifyShare();
    await copyLink();
  }

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-label="공유하기"
        onClick={(event) => event.stopPropagation()}
      >
        <p className={styles.title}>이 광고 공유하기</p>
        <p className={styles.adTitle}>{title}</p>

        <div className={styles.buttons}>
          <button type="button" className={`${styles.button} ${styles.kakao}`} onClick={handleNative}>
            {canNativeShare ? '카카오톡 · 다른 앱으로 공유' : '링크 복사 (카카오톡에 붙여넣기)'}
          </button>
          <a className={`${styles.button} ${styles.sms}`} href={smsHref} onClick={notifyShare}>
            문자(SMS)로 보내기
          </a>
          <button type="button" className={`${styles.button} ${styles.copy}`} onClick={handleCopy}>
            {copied ? '✓ 링크를 복사했어요' : '링크 복사'}
          </button>
        </div>
        {canNativeShare && <p className={styles.hint}>공유 창이 열리면 카카오톡을 고르세요.</p>}

        <button type="button" className={styles.cancel} onClick={onClose}>
          닫기
        </button>
      </div>
    </div>
  );
}
