import axios from 'axios';
import Constants from 'expo-constants';
import { NativeModules, Platform } from 'react-native';
import { getToken } from './authStorage';

const getDevHost = () => {
  // In Expo Go / dev builds over LAN, Metro exposes the machine's current IP via hostUri
  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest2?.extra?.expoGo?.debuggerHost ||
    Constants.manifest?.debuggerHost;

  if (hostUri) {
    return hostUri.split(':')[0];
  }

  // Fallback to Metro's bundle scriptURL if hostUri is unavailable
  const scriptURL = NativeModules.SourceCode?.getConstants?.()?.scriptURL;
  const match = scriptURL?.match(/^https?:\/\/([^/:]+)/);
  if (match?.[1]) {
    return match[1];
  }

  return Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
};

const getBaseUrl = () => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }
  if (__DEV__) {
    return `http://${getDevHost()}:5000/api`;
  }
  return 'https://your-production-url.com/api';
};

const AUTH_PUBLIC_ROUTES = ['/auth/login', '/auth/register', '/auth/verify-otp', '/auth/resend-otp'];
let unauthorizedHandler = null;

/** Register a callback invoked when an authenticated API call returns 401. */
export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

const apiClient = axios.create({
  baseURL: getBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  async (config) => {
    const token = await getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isPublicAuthRoute = AUTH_PUBLIC_ROUTES.some((route) => url.includes(route));

    if (status === 401 && !isPublicAuthRoute && unauthorizedHandler) {
      unauthorizedHandler();
    }
    return Promise.reject(error);
  }
);

export default apiClient;
