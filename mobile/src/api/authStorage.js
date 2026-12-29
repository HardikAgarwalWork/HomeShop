import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'jwt_token';
const USER_KEY = 'auth_user';

const setSecureItem = async (key, value) => {
  try {
    await SecureStore.setItemAsync(key, value);
  } catch (error) {
    console.error(`Error saving ${key}`, error);
  }
};

const getSecureItem = async (key) => {
  try {
    return await SecureStore.getItemAsync(key);
  } catch (error) {
    console.error(`Error getting ${key}`, error);
    return null;
  }
};

const deleteSecureItem = async (key) => {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch (error) {
    console.error(`Error deleting ${key}`, error);
  }
};

export const saveToken = (token) => setSecureItem(TOKEN_KEY, token);
export const getToken = () => getSecureItem(TOKEN_KEY);
export const deleteToken = () => deleteSecureItem(TOKEN_KEY);

export const saveUser = (user) => setSecureItem(USER_KEY, JSON.stringify(user));

export const getUser = async () => {
  const raw = await getSecureItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (error) {
    console.error('Error parsing stored user', error);
    return null;
  }
};

export const deleteUser = () => deleteSecureItem(USER_KEY);

export const saveSession = async (user, token) => {
  await Promise.all([
    saveToken(token),
    user ? saveUser(user) : Promise.resolve(),
  ]);
};

export const getSession = async () => {
  const [token, user] = await Promise.all([getToken(), getUser()]);
  return { token, user };
};

export const clearSession = async () => {
  await Promise.all([deleteToken(), deleteUser()]);
};
