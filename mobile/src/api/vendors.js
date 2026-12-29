import apiClient from './apiClient';

export const getVendorStatusAPI = async () => {
  const response = await apiClient.get('/vendors/status');
  return response.data;
};

export const applyVendorAPI = async (storeName, description) => {
  const response = await apiClient.post('/vendors/apply', { storeName, description });
  return response.data;
};

export const getVendorStatsAPI = async () => {
  const response = await apiClient.get('/vendors/stats');
  return response.data;
};
