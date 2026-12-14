// Who is logged in, shared with every screen through React context, as the habits were in task 3. Done for
// you: read it, then use useAuth() in the screens. The account itself lives in secure storage (store.js);
// this keeps only the logged-in email, and only while the app runs.
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useEffect, useState } from 'react';

import { checkLogin, makeAccount } from './logic/accounts';
import { deleteAccount, readAccount, saveAccount } from './logic/store';

const AuthContext = createContext(null);

// SHA-256 of a piece of text, as hex, from expo-crypto.
function sha256(text) {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);              // the email of whoever is logged in, or null
  const [hasAccount, setHasAccount] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    readAccount(SecureStore).then((account) => {
      if (!live) return;
      setHasAccount(Boolean(account));
      setReady(true);
    });
    return () => {
      live = false;
    };
  }, []);

  const value = {
    user,
    hasAccount,
    ready,
    // Makes the account, keeps it, and logs in. The screen has checked the email and the password first.
    async signUp(email, password) {
      const account = await makeAccount(email, password, { randomBytes: Crypto.getRandomBytes, hashFn: sha256 });
      await saveAccount(SecureStore, account);
      setHasAccount(true);
      setUser(account.email);
    },
    // Gives back an empty text when the email and the password are right (and logs in), or a message.
    async logIn(email, password) {
      const account = await readAccount(SecureStore);
      const result = await checkLogin(account, email, password, sha256);
      if (!result.ok) return result.error;
      setUser(account.email);
      return '';
    },
    logOut() {
      setUser(null);
    },
    async removeAccount() {
      await deleteAccount(SecureStore);
      setHasAccount(false);
      setUser(null);
    },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// useAuth(): { user, hasAccount, ready, signUp, logIn, logOut, removeAccount }.
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth() works only inside <AuthProvider>, as App.js sets it up');
  return value;
}
