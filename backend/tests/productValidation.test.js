const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const { createProduct } = require('../controllers/productController');

const baseProduct = () => ({
  name: 'Test Tee',
  description: 'Cotton tee',
  price: 499,
  category: 'T-Shirts',
  stock: 10,
  imageUrl: 'https://example.com/tee.jpg',
  vendorId: new mongoose.Types.ObjectId(),
  discount: 10,
});

test.describe('Product Schema Validation (price, stock, discount)', () => {
  test('Accepts valid price (>= 0), stock (>= 0), and discount (0..100)', async () => {
    const valid = new Product(baseProduct());
    await valid.validate();

    const boundary = new Product({ ...baseProduct(), price: 0, stock: 0, discount: 100 });
    await boundary.validate();
  });

  test('Rejects negative price', async () => {
    const doc = new Product({ ...baseProduct(), price: -1 });
    await assert.rejects(() => doc.validate(), (err) => {
      assert.equal(err.name, 'ValidationError');
      assert.ok(err.errors.price);
      return true;
    });
  });

  test('Rejects negative stock', async () => {
    const doc = new Product({ ...baseProduct(), stock: -5 });
    await assert.rejects(() => doc.validate(), (err) => {
      assert.equal(err.name, 'ValidationError');
      assert.ok(err.errors.stock);
      return true;
    });
  });

  test('Rejects discount below 0 or above 100', async () => {
    const low = new Product({ ...baseProduct(), discount: -1 });
    await assert.rejects(() => low.validate(), (err) => {
      assert.equal(err.name, 'ValidationError');
      assert.ok(err.errors.discount);
      return true;
    });

    const high = new Product({ ...baseProduct(), discount: 101 });
    await assert.rejects(() => high.validate(), (err) => {
      assert.equal(err.name, 'ValidationError');
      assert.ok(err.errors.discount);
      return true;
    });
  });

  test('createProduct returns HTTP 400 when schema validation fails', async () => {
    let statusCode = 200;
    let body = null;
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(data) {
        body = data;
        return this;
      },
    };

    const req = {
      user: { _id: new mongoose.Types.ObjectId(), role: 'admin' },
      body: {
        name: 'Bad Product',
        description: 'Desc',
        price: -100,
        category: 'Shirts',
        stock: 5,
        imageUrl: 'https://example.com/img.jpg',
        vendorId: new mongoose.Types.ObjectId().toString(),
      },
    };

    await createProduct(req, res);
    assert.equal(statusCode, 400);
    assert.match(body.message, /Price cannot be negative/);
  });
});
