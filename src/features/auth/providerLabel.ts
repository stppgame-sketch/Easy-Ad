// 로그인 방식 이름 (화면 표시용)
const LABELS: Record<string, string> = {
  google: '구글',
  kakao: '카카오',
};

export const providerLabel = (provider: string): string => LABELS[provider] ?? '소셜';
