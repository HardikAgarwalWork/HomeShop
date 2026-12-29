import React, { useEffect, useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useParams, useNavigate } from 'react-router-dom';
import ProductFormFields, { INITIAL_PRODUCT_FORM, buildProductFormData } from '../components/ProductFormFields';

const EditProduct = () => {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ ...INITIAL_PRODUCT_FORM });
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await fetch(`/api/products/${id}`);
        const data = await res.json();
        if (!res.ok) return;
        setFormData({
          name: data.name || '',
          description: data.description || '',
          price: data.price ?? '',
          category: data.category || '',
          stock: data.stock ?? '',
          brand: data.brand || '',
          gender: data.gender || '',
          discount: data.discount ?? '',
          sizes: Array.isArray(data.sizes) ? data.sizes.join(', ') : '',
          colors: Array.isArray(data.colors) ? data.colors.join(', ') : '',
          fabric: data.fabric || '',
          fit: data.fit || '',
        });
      } catch (err) {
        console.error(err);
      }
    };
    fetchProduct();
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user?.token) {
      alert('Please login first.');
      navigate('/login');
      return;
    }
    setLoading(true);
    const data = buildProductFormData(formData, image);

    try {
      const res = await fetch(`/api/products/${id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${user.token}` },
        body: data
      });
      const responseData = await res.json().catch(() => ({}));
      if (res.ok) {
        alert('Product updated successfully!');
        if (user.role === 'admin') {
          navigate('/admin/products');
        } else {
          navigate('/vendor/products');
        }
      } else {
        alert(responseData.message || 'Failed to update product');
      }
    } catch (err) {
      console.error(err);
      alert('An error occurred while updating the product.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '600px', margin: '40px auto', background: '#ffffff', padding: '40px', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 4px 20px -2px rgba(15, 23, 42, 0.05)' }}>
      <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', color: '#a1a1aa', cursor: 'pointer', marginBottom: '20px' }}>← Back</button>
      <h2 style={{ color: '#0f172a', marginBottom: '24px', background: 'none', WebkitTextFillColor: 'initial' }}>Edit Product</h2>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <ProductFormFields formData={formData} setFormData={setFormData} inputStyle={inputStyle} />
        <div style={{ padding: '18px', border: '1px dashed #ea580c', borderRadius: '10px', background: '#fff7ed' }}>
          <label style={{ display: 'block', marginBottom: '8px', color: '#475569', fontWeight: '500' }}>Replace Image (Optional)</label>
          <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} style={{ color: '#0f172a' }} />
        </div>
        <button type="submit" disabled={loading} className="btn" style={{ marginTop: '10px' }}>
          {loading ? 'Updating...' : 'Update Product'}
        </button>
      </form>
    </div>
  );
};

const inputStyle = { padding: '12px 16px', background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', color: '#0f172a', fontSize: '15px', outline: 'none' };
export default EditProduct;
