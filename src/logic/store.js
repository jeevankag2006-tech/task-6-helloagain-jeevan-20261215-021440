// Hello Again: keeping the account in the phone's secure storage. Done for you. expo-secure-store encrypts
// what it keeps: on Android with a key held by the Android Keystore, and on an iPhone in the Keychain. Even
// so, the app keeps only the salt and the hash there, never the password.
export const KEY = 'hello-again.account';

export async function saveAccount(store, account) {
  await store.setItemAsync(KEY, JSON.stringify(account));
}

// readAccount(store): the account, or null when there is none or it cannot be read.
export async function readAccount(store) {
  try {
    const text = await store.getItemAsync(KEY);
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

export async function deleteAccount(store) {
  await store.deleteItemAsync(KEY);
}
