import apiClient from './apiClient';

export const getAdminStatsAPI = async () => {
  const response = await apiClient.get('/analytics');
  return response.data;
};

