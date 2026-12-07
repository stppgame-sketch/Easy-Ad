import { Link } from 'react-router-dom';
import styles from './HeroSection.module.css';

// 홈 맨 위
// PC(900px 이상): 시안 그림(글자 포함) + 버튼 자리에 보이지 않는 링크
// 모바일: 광고가 바로 보이도록 그림 없이 "무료 광고 등록하기" 버튼만 보여줍니다.
export default function HeroSection() {
  return (
    <section className={styles.hero} aria-label="모두의 광고 소개">
      <img className={styles.full} src="/home/hero.webp" alt="" aria-hidden="true" />
      <Link to="/write" className={styles.fullLink} aria-label="무료 광고 시작하기" />

      <Link to="/write" className={styles.mobileCta}>
        <span className={styles.plus} aria-hidden="true">
          +
        </span>
        무료 광고 등록하기
        <span aria-hidden="true">›</span>
      </Link>
    </section>
  );
}
