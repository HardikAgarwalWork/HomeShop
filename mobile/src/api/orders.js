import apiClient from './apiClient';

export const getMyOrdersAPI = async () => {
  const response = await apiClient.get('/orders/myorders');
  return Array.isArray(response.data) ? response.data : [];
};

export const createOrderAPI = async ({ items, totalAmount, address, paymentId }) => {
  const response = await apiClient.post('/orders', {
    items,
    totalAmount,
    address,
    paymentId,
  });
  return response.data;
};
