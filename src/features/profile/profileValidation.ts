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

export function validateName(value: string): string | null {
  if (value.trim().length > 30) return '이름은 30자 이하로 입력해 주세요.';
  return null;
}
