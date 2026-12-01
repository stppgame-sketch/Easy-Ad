import { Link } from 'react-router-dom';
import Mascot from '../../../components/ui/Mascot';
import styles from './HeroSection.module.css';

// 홈 맨 위의 큰 소개 영역
export default function HeroSection() {
  return (
    <section className={styles.hero} aria-label="모두의 광고 소개">
      <div className={styles.skyline} aria-hidden="true">
        <span style={{ height: '46%' }} />
        <span style={{ height: '70%' }} />
        <span style={{ height: '54%' }} />
        <span style={{ height: '86%' }} />
        <span style={{ height: '62%' }} />
        <span style={{ height: '78%' }} />
      </div>
      <div className={styles.copy}>
        <h1 className={styles.title}>
          알리고 싶은 모든 것,
          <br />
          여기서 <em>무료로!</em>
        </h1>
        <p className={styles.sub}>지금 바로, 누구나 쉽게 광고해보세요!</p>
        <Link to="/write" className={styles.cta}>
          무료 광고 시작하기 ›
        </Link>
      </div>
      <div className={styles.mascot} aria-hidden="true">
        <span className={styles.bubble}>지금 바로 기회예요! ❤</span>
        <Mascot size={190} />
      </div>
    </section>
  );
}
