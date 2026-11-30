import { supabase } from '../../lib/supabase';

export type SocialProvider = 'google' | 'kakao';

// 소셜 로그인을 시작합니다. 성공하면 브라우저가 구글/카카오 화면으로 이동하므로
// 이 함수는 "문제가 생겼을 때만" 오류 문구를 돌려줍니다.
export async function signInWithSocial(
  provider: SocialProvider,
): Promise<string | null> {
  if (!supabase) return '서버 연결 정보가 없어서 로그인할 수 없어요.';

  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      // 로그인이 끝나면 마이 화면으로 돌아옵니다.
      redirectTo: `${window.location.origin}/my`,
      // 카카오: 이메일(account_email)은 비즈앱만 받을 수 있어서 닉네임·프로필 사진만 요청합니다.
      ...(provider === 'kakao' ? { scopes: 'profile_nickname profile_image' } : {}),
    },
  });

  return error ? error.message : null;
}

export async function signOut(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

// 지금 로그인한 계정에 다른 로그인 방식(구글/카카오)을 연결합니다.
// 연결하면 어느 쪽으로 로그인해도 같은 계정(같은 프로필·아바타·광고)이 열립니다.
// 문제가 있을 때만 안내 문구를 돌려줍니다. (성공하면 브라우저가 해당 로그인 화면으로 이동)
export async function linkSocial(provider: SocialProvider): Promise<string | null> {
  if (!supabase) return '서버 연결 정보가 없어서 연결할 수 없어요.';

  const { error } = await supabase.auth.linkIdentity({
    provider,
    options: {
      redirectTo: `${window.location.origin}/my`,
      ...(provider === 'kakao' ? { scopes: 'profile_nickname profile_image' } : {}),
    },
  });
  if (!error) return null;

  const text = error.message.toLowerCase();
  if (text.includes('manual linking')) {
    return '아직 Supabase에서 "계정 연결" 기능이 꺼져 있어요. 설정에서 켜 주세요.';
  }
  if (text.includes('already')) {
    return '이미 다른 계정에 연결된 로그인이에요. 그 계정으로 따로 가입되어 있어서 합칠 수 없어요.';
  }
  return '연결하지 못했어요. 잠시 후 다시 시도해 주세요.';
}
