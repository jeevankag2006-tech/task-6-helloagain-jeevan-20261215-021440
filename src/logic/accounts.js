// Hello Again: making an account and checking a login, without ever keeping the password itself. The
// functions get what they need from the phone (random bytes, a hash function) as values, so the app passes
// expo-crypto's, and node check.mjs passes Node's own.
import { cleanEmail } from './rules';

export const WRONG = 'The email or the password is not right.';
export const NO_ACCOUNT = 'There is no account on this phone yet. Sign up first.';

// toHex(bytes): random bytes as text, two letters or digits for each byte. Done for you.
export function toHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

// hashPassword(password, salt, hashFn): the salted hash of a password, as hex text. hashFn turns text into
// its SHA-256 hash; the salt goes in front, with a colon. Done for you.
export function hashPassword(password, salt, hashFn) {
  return hashFn(`${salt}:${password}`);
}

// makeAccount(email, password, { randomBytes, hashFn, now }): the account to keep on the phone:
// { email, salt, hash, createdAt }. Never the password.
export async function makeAccount(email, password, { randomBytes, hashFn, now = new Date() }) {
  // TODO 3: make a salt from 16 random bytes, toHex(randomBytes(16)), so two people with the same password
  // still get different hashes. Then hash = await hashPassword(password, salt, hashFn). Give back the email
  // cleaned with cleanEmail, the salt, the hash, and createdAt as now.toISOString().
  const salt = toHex(randomBytes(16));
  const hash = await hashPassword(password, salt, hashFn);
  return {email:cleanEmail(email),salt,hash,createdAt:now.toISOString()};
}

// checkLogin(account, email, password, hashFn): { ok: true } when the email and the password match the
// account, and { ok: false, error } when not. account is null when nobody has signed up on this phone.
export async function checkLogin(account, email, password, hashFn) {
  // TODO 4: no account gives { ok: false, error: NO_ACCOUNT }. Otherwise hash the password typed with the
  // account's own salt, and compare: the cleaned email must equal account.email, and the hash must equal
  // account.hash. Either one wrong gives { ok: false, error: WRONG }: the same message for both, so that
  // nobody can find out which emails have an account by trying.
  if (!account) return {ok:false,error:NO_ACCOUNT};
  const hash = await hashPassword(password, account.salt, hashFn);
  return cleanEmail(email) === account.email && hash === account.hash ? {ok:true} : {ok:false,error:WRONG};
}
