import apiClient from './apiClient';

export const getCartAPI = async () => {
  const response = await apiClient.get('/cart');
  return response.data;
};

export const mergeCartAPI = async (items) => {
  const response = await apiClient.post('/cart/merge', { items });
  return response.data;
};

export const addToCartAPI = async ({ productId, qty = 1, selectedSize = null, selectedColor = null }) => {
  const response = await apiClient.post('/cart/items', {
    productId,
    qty,
    selectedSize,
    selectedColor,
  });
  return response.data;
};

export const updateCartItemAPI = async ({ productId, qty, selectedSize = null, selectedColor = null }) => {
  const response = await apiClient.put('/cart/items', {
    productId,
    qty,
    selectedSize,
    selectedColor,
  });
  return response.data;
};

export const removeCartItemAPI = async ({ productId, selectedSize = null, selectedColor = null }) => {
  const params = {};
  if (selectedSize) params.selectedSize = selectedSize;
  if (selectedColor) params.selectedColor = selectedColor;
  const response = await apiClient.delete(`/cart/items/${productId}`, { params });
  return response.data;
};

export const clearCartAPI = async () => {
  const response = await apiClient.delete('/cart');
  return response.data;
};
