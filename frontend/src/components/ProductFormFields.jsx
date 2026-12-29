import React from 'react';

export const INITIAL_PRODUCT_FORM = {
  name: '',
  description: '',
  price: '',
  category: '',
  stock: '',
  brand: '',
  gender: '',
  discount: '',
  sizes: '',
  colors: '',
  fabric: '',
  fit: '',
};

export const buildProductFormData = (formData, image = null, extraFields = {}) => {
  const data = new FormData();
  const fields = [
    'name',
    'description',
    'price',
    'category',
    'stock',
    'brand',
    'gender',
    'discount',
    'sizes',
    'colors',
    'fabric',
    'fit',
  ];

  fields.forEach((key) => {
    const val = formData[key];
    if (val !== undefined && val !== null) {
      data.append(key, val);
    }
  });

  Object.entries(extraFields).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      data.append(key, val);
    }
  });

  if (image) {
    data.append('image', image);
  }
  return data;
};

const defaultInputStyle = {
  padding: '12px 16px',
  background: '#ffffff',
  border: '1px solid #cbd5e1',
  borderRadius: '8px',
  color: '#0f172a',
  fontSize: '15px',
  outline: 'none',
  width: '100%',
  boxSizing: 'border-box',
};

const ProductFormFields = ({ formData, setFormData, inputStyle = defaultInputStyle }) => {
  const update = (field) => (e) => setFormData((prev) => ({ ...prev, [field]: e.target.value }));

  return (
    <>
      <input
        type="text"
        placeholder="Product Name *"
        required
        value={formData.name}
        onChange={update('name')}
        style={inputStyle}
      />
      <textarea
        placeholder="Description *"
        required
        rows="4"
        value={formData.description}
        onChange={update('description')}
        style={inputStyle}
      />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
        <input
          type="number"
          placeholder="Price (₹) *"
          min="0"
          step="any"
          required
          value={formData.price}
          onChange={update('price')}
          style={inputStyle}
        />
        <input
          type="number"
          placeholder="Discount % (Optional)"
          min="0"
          max="100"
          value={formData.discount}
          onChange={update('discount')}
          style={inputStyle}
        />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
        <input
          type="text"
          placeholder="Category * (e.g. T-Shirts)"
          required
          value={formData.category}
          onChange={update('category')}
          style={inputStyle}
        />
        <input
          type="number"
          placeholder="Stock Quantity *"
          min="0"
          required
          value={formData.stock}
          onChange={update('stock')}
          style={inputStyle}
        />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
        <input
          type="text"
          placeholder="Brand (Optional)"
          value={formData.brand}
          onChange={update('brand')}
          style={inputStyle}
        />
        <select value={formData.gender} onChange={update('gender')} style={inputStyle}>
          <option value="">-- Gender (Optional) --</option>
          <option value="Men">Men</option>
          <option value="Women">Women</option>
          <option value="Unisex">Unisex</option>
          <option value="Kids">Kids</option>
        </select>
      </div>
      <input
        type="text"
        placeholder="Sizes (comma-separated, e.g. S, M, L, XL)"
        value={formData.sizes}
        onChange={update('sizes')}
        style={inputStyle}
      />
      <input
        type="text"
        placeholder="Colors (comma-separated, e.g. Black, Navy Blue)"
        value={formData.colors}
        onChange={update('colors')}
        style={inputStyle}
      />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
        <input
          type="text"
          placeholder="Fabric (e.g. Cotton)"
          value={formData.fabric}
          onChange={update('fabric')}
          style={inputStyle}
        />
        <input
          type="text"
          placeholder="Fit (e.g. Regular, Slim)"
          value={formData.fit}
          onChange={update('fit')}
          style={inputStyle}
        />
      </div>
    </>
  );
};

export default ProductFormFields;
