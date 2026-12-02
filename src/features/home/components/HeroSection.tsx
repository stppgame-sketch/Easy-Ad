import { Link } from 'react-router-dom';
import styles from './HeroSection.module.css';

// 홈 맨 위의 큰 소개 영역
// PC(900px 이상): 시안 그대로의 큰 그림(글자 포함) + 버튼 자리에 보이지 않는 링크
// 모바일: 글자는 직접 쓰고 오른쪽에 그림만 깔아 줍니다.
export default function HeroSection() {
  return (
    <section className={styles.hero} aria-label="모두의 광고 소개">
      <img className={styles.full} src="/home/hero.webp" alt="" aria-hidden="true" />
      <Link to="/write" className={styles.fullLink} aria-label="무료 광고 시작하기" />

      <img className={styles.art} src="/home/hero-art.webp" alt="" aria-hidden="true" />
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
