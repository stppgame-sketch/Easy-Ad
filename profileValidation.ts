// 닉네임: 한글, 영문, 숫자, 밑줄(_)만 2~20자 (DB 규칙과 같은 기준)
const NICKNAME_PATTERN = /^[0-9A-Za-z가-힣_]{2,20}$/;

export function validateNickname(value: string): string | null {
  const text = value.trim();
  if (text.length < 2 || text.length > 20) {
    return '닉네임은 2~20자로 입력해 주세요.';
  }
  if (!NICKNAME_PATTERN.test(text)) {
    return '닉네임은 한글, 영문, 숫자, 밑줄(_)만 쓸 수 있어요.';
  }
  return null;
}

// 이름(실명): 필수. 한글이나 영문 2~30자 (공백·점·가운뎃점 허용). 다른 사람에게는 보이지 않습니다.
const NAME_PATTERN = /^[가-힣A-Za-z][가-힣A-Za-z\s.'·-]*$/;

export function validateName(value: string): string | null {
  const text = value.trim();
  if (text.length === 0) return '이름(실명)을 입력해 주세요.';
  if (text.length < 2 || text.length > 30) return '이름은 2~30자로 입력해 주세요.';
  if (!NAME_PATTERN.test(text)) return '이름은 한글이나 영문으로 입력해 주세요.';
  return null;
}
