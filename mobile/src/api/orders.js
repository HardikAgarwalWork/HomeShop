import apiClient from './apiClient';

export const getMyOrdersAPI = async () => {
  const response = await apiClient.get('/orders/myorders');
  return Array.isArray(response.data) ? response.data : [];
};

export const createOrderAPI = async ({ items, address }) => {
  const response = await apiClient.post('/orders', {
    items,
    address,
  });
  return response.data;
};

export const getVendorOrdersAPI = async () => {
  const response = await apiClient.get('/orders/vendor-orders');
  return Array.isArray(response.data) ? response.data : [];
};

export const updateVendorOrderStatusAPI = async (orderId, status) => {
  const response = await apiClient.put(`/orders/${orderId}/vendor-status`, { status });
  return response.data;
};

export const getAllOrdersAPI = async () => {
  const response = await apiClient.get('/orders');
  return Array.isArray(response.data) ? response.data : [];
};

export const updateOrderStatusAPI = async (orderId, status) => {
  const response = await apiClient.put(`/orders/${orderId}/status`, { status });
  return response.data;
};
