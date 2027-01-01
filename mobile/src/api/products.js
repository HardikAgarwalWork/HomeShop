import apiClient from './apiClient';

export const getProducts = async () => {
  const response = await apiClient.get('/products');
  return response.data;
};

export const getProductById = async (id) => {
  const response = await apiClient.get(`/products/${id}`);
  return response.data;
};

export const getVendorProductsAPI = async () => {
  const response = await apiClient.get('/products/vendor-products');
  return Array.isArray(response.data) ? response.data : [];
};

const MULTIPART_CONFIG = {
  headers: { 'Content-Type': 'multipart/form-data' },
  transformRequest: (data) => data,
};

export const createProductAPI = async (formData) => {
  const response = await apiClient.post('/products', formData, MULTIPART_CONFIG);
  return response.data;
};

export const updateProductAPI = async (id, formData) => {
  const response = await apiClient.put(`/products/${id}`, formData, MULTIPART_CONFIG);
  return response.data;
};

export const deleteProductAPI = async (id) => {
  const response = await apiClient.delete(`/products/${id}`);
  return response.data;
};
