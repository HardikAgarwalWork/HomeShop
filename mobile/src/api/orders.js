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
