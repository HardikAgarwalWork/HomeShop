import apiClient from './apiClient';

/** Normalize flat backend auth payloads ({ _id, name, email, role, token }) into { user, token }. */
const normalizeAuthResponse = (data) => {
  if (data?.user) {
    return data;
  }
  const { token, ...user } = data;
  return { user, token };
};

export const loginAPI = async (email, password) => {
  const response = await apiClient.post('/auth/login', { email, password });
  return normalizeAuthResponse(response.data);
};

export const registerAPI = async (name, email, password) => {
  const response = await apiClient.post('/auth/register', { name, email, password });
  return response.data;
};

export const verifyOtpAPI = async (email, otp) => {
  const response = await apiClient.post('/auth/verify-otp', { email, otp });
  return normalizeAuthResponse(response.data);
};

export const resendOtpAPI = async (email) => {
  const response = await apiClient.post('/auth/resend-otp', { email });
  return response.data;
};

export const getMeAPI = async () => {
  const response = await apiClient.get('/auth/me');
  return response.data;
};

export const getAdminUsersAPI = async () => {
  const response = await apiClient.get('/auth/users');
  return Array.isArray(response.data) ? response.data : [];
};
