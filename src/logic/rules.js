// Hello Again: what counts as a good email address and a good password. Plain JavaScript, so node check.mjs
// can test it without a phone.

export const MIN_LENGTH = 8;
export const MAX_LENGTH = 64;

// Passwords that people choose so often that they are the first ones anyone tries. Done for you. A real app
// checks against a much longer list of passwords known from leaks.
export const COMMON = [
  '12345678', '123456789', '1234567890', '11111111', '00000000', '87654321', 'password', 'password1',
  'password123', 'passw0rd', 'qwerty123', 'qwertyuiop', 'iloveyou', 'abcd1234', 'abc12345', '1q2w3e4r',
  'sunshine', 'princess', 'football', 'baseball', 'welcome1', 'letmein1', 'admin123', 'india123',
  'india@123', 'krishna1', 'cricket1', 'computer', 'internet', 'whatever',
];

// cleanEmail(' Meera@Example.com ') is 'meera@example.com': email addresses are kept trimmed and in small
// letters, so the same person always matches. Done for you.
export function cleanEmail(text) {
  return String(text ?? '').trim().toLowerCase();
}

// checkEmail(text): '' for an address that looks right, or a message that says what to type.
export function checkEmail(text) {
  // TODO 1: clean the text with cleanEmail. Nothing left gives 'Enter your email address.' Then it must be
  // something with no spaces, an @, and after it a name with a dot in it, such as name@example.com: test
  // it with the regular expression /^[^\s@]+@[^\s@]+\.[^\s@]+$/. If it does not match, give back
  // 'Enter an email address like name@example.com.'
  const email = cleanEmail(text);
  if (!email) return 'Enter your email address.';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? '' : 'Enter an email address like name@example.com.';
}

// checkPassword(password, email): '' for a password the app accepts, or a message that says what to change.
export function checkPassword(password, email = '') {
  // TODO 2: in this order. Shorter than MIN_LENGTH gives `Use at least ${MIN_LENGTH} characters.`; longer
  // than MAX_LENGTH gives `Use ${MAX_LENGTH} characters or fewer.`; one of the COMMON passwords, in any
  // capitals, gives 'This password is too common. Choose one that is harder to guess.'; and one that
  // contains the part of the email before the @ (when that part has 3 letters or more), in any capitals,
  // gives 'Do not put your email name in your password.' Do not trim the password: spaces count.
  if (password.length < MIN_LENGTH) return `Use at least ${MIN_LENGTH} characters.`;
  if (password.length > MAX_LENGTH) return `Use ${MAX_LENGTH} characters or fewer.`;
  const lower = password.toLowerCase();
  if (COMMON.includes(lower)) return 'This password is too common. Choose one that is harder to guess.';
  const name = cleanEmail(email).split('@')[0];
  if (name.length >= 3 && lower.includes(name)) return 'Do not put your email name in your password.';
  return '';
}
