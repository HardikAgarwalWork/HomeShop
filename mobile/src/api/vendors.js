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

export const getVendorApplicationsAPI = async () => {
  const response = await apiClient.get('/vendors/applications');
  return Array.isArray(response.data) ? response.data : [];
};

export const getApprovedVendorsAPI = async () => {
  const response = await apiClient.get('/vendors/approved');
  return Array.isArray(response.data) ? response.data : [];
};

export const approveVendorAPI = async (vendorId) => {
  const response = await apiClient.put(`/vendors/${vendorId}/approve`);
  return response.data;
};

export const rejectVendorAPI = async (vendorId) => {
  const response = await apiClient.delete(`/vendors/${vendorId}/reject`);
  return response.data;
};
