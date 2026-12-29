import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import ProductFormFields, { INITIAL_PRODUCT_FORM, buildProductFormData } from '../components/ProductFormFields';

const VendorAddProduct = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ ...INITIAL_PRODUCT_FORM });
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);

  if (!user || user.role !== 'vendor') {
    navigate('/login');
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!image) return alert('Please select an image');

    setLoading(true);
    const data = buildProductFormData(formData, image);

    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { Authorization: `Bearer ${user.token}` },
        body: data
      });
      const responseData = await res.json();

      if (res.ok) {
        alert('Product created successfully!');
        navigate('/vendor/products');
      } else {
        alert(responseData.message || 'Error creating product');
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '600px', margin: '40px auto', background: '#ffffff', padding: '40px', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 4px 20px -2px rgba(15, 23, 42, 0.05)' }}>
      <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', color: '#475569', cursor: 'pointer', marginBottom: '20px', fontSize: '0.95rem', fontWeight: '500' }}>← Back</button>
      <h2 style={{ color: '#0f172a', marginBottom: '24px', background: 'none', WebkitTextFillColor: 'initial' }}>Add New Product</h2>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <ProductFormFields formData={formData} setFormData={setFormData} inputStyle={inputStyle} />

        <div style={{ padding: '18px', border: '1px dashed #ea580c', borderRadius: '10px', background: '#fff7ed' }}>
          <label style={{ display: 'block', marginBottom: '8px', color: '#475569', fontWeight: '500' }}>Upload Product Image</label>
          <input
            type="file" accept="image/*" required
            onChange={(e) => setImage(e.target.files[0])}
            style={{ color: '#0f172a' }}
          />
        </div>

        <button type="submit" disabled={loading} className="btn" style={{ marginTop: '10px' }}>
          {loading ? 'Uploading...' : 'Publish Product'}
        </button>
      </form>
    </div>
  );
};

const inputStyle = {
  padding: '12px 16px',
  background: '#ffffff',
  border: '1px solid #cbd5e1',
  borderRadius: '8px',
  color: '#0f172a',
  fontSize: '15px',
  outline: 'none'
};

export default VendorAddProduct;
