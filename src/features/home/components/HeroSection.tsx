import { Link } from 'react-router-dom';
import styles from './HeroSection.module.css';

// 홈 맨 위의 큰 소개 영역 (시안의 그림: public/home/hero.webp)
export default function HeroSection() {
  return (
    <section className={styles.hero} aria-label="모두의 광고 소개">
      <img className={styles.art} src="/home/hero.webp" alt="" aria-hidden="true" />
      <div className={styles.copy}>
        <h1 className={styles.title}>
          알리고 싶은 모든 것,
          <br />
          여기서 <em>무료로!</em>
        </h1>
        <p className={styles.sub}>지금 바로, 누구나 쉽게 광고해보세요!</p>
        <Link to="/write" className={styles.cta}>
          📢 무료 광고 시작하기 ›
        </Link>
      </div>
    </section>
  );
}
