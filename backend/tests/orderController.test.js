const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';

const User = require('../models/User');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');

const sendEmailPath = require.resolve('../utils/sendEmail');
const sendEmailMock = test.mock.fn(async () => {});
require.cache[sendEmailPath] = {
  id: sendEmailPath,
  filename: sendEmailPath,
  loaded: true,
  exports: sendEmailMock,
};

const orderRoutes = require('../routes/orderRoutes');

const USER_A_ID = new mongoose.Types.ObjectId('64f000000000000000000001');
const USER_B_ID = new mongoose.Types.ObjectId('64f000000000000000000002');
const VENDOR_ID = new mongoose.Types.ObjectId('64f000000000000000000003');
const PRODUCT_1_ID = new mongoose.Types.ObjectId('64f000000000000000000010');
const PRODUCT_2_ID = new mongoose.Types.ObjectId('64f000000000000000000020');
const PRODUCT_BAD_PRICE_ID = new mongoose.Types.ObjectId('64f000000000000000000030');

const validAddress = {
  fullName: 'Alice Tester',
  street: '123 Main St',
  city: 'Jaipur',
  postalCode: '302001',
  country: 'India',
};

const createAuthToken = (id = USER_A_ID.toString()) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '1h' });

const startTestServer = () => {
  const app = express();
  app.use(express.json());
  app.use('/api/orders', orderRoutes);

  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
};

const postOrder = async (baseUrl, body, token = createAuthToken()) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

test.describe('Phase 1 Problem 2: Quantity Validation & Atomic Stock Deduction', () => {
  let server;
  let baseUrl;
  let stockStore;
  let ordersStore;
  let cartClearedCount;

  let userFindByIdMock;
  let orderFindOneMock;
  let orderSaveMock;
  let productFindByIdMock;
  let productUpdateOneMock;
  let cartUpdateMock;

  test.before(async () => {
    const started = await startTestServer();
    server = started.server;
    baseUrl = started.baseUrl;
  });

  test.after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  test.beforeEach(() => {
    sendEmailMock.mock.resetCalls();
    sendEmailMock.mock.mockImplementation(async () => {});

    stockStore = {
      [PRODUCT_1_ID.toString()]: 10,
      [PRODUCT_2_ID.toString()]: 5,
      [PRODUCT_BAD_PRICE_ID.toString()]: 10,
    };
    ordersStore = [];
    cartClearedCount = 0;

    const users = {
      [USER_A_ID.toString()]: { _id: USER_A_ID, name: 'Alice', email: 'alice@example.com', role: 'user' },
      [USER_B_ID.toString()]: { _id: USER_B_ID, name: 'Bob', email: 'bob@example.com', role: 'user' },
    };

    userFindByIdMock = test.mock.method(User, 'findById', (id) => ({
      select: async () => users[String(id)] || null,
    }));

    orderFindOneMock = test.mock.method(Order, 'findOne', async () => null);

    orderSaveMock = test.mock.method(Order.prototype, 'save', async function () {
      if (!this.createdAt) this.createdAt = new Date();
      ordersStore.push(this);
      return this;
    });

    productFindByIdMock = test.mock.method(Product, 'findById', async (id) => {
      const key = String(id).toLowerCase();
      if (key === PRODUCT_1_ID.toString()) {
        return {
          _id: PRODUCT_1_ID,
          vendorId: VENDOR_ID,
          name: 'Cotton Polo Tee',
          price: 500,
          stock: stockStore[key],
          sizes: ['M', 'L'],
          colors: ['Black', 'Blue'],
        };
      }
      if (key === PRODUCT_2_ID.toString()) {
        return {
          _id: PRODUCT_2_ID,
          vendorId: VENDOR_ID,
          name: 'Denim Jacket',
          price: 1500,
          stock: stockStore[key],
          sizes: ['M', 'L'],
          colors: ['Navy'],
        };
      }
      if (key === PRODUCT_BAD_PRICE_ID.toString()) {
        return {
          _id: PRODUCT_BAD_PRICE_ID,
          vendorId: VENDOR_ID,
          name: 'Corrupt Price Item',
          price: -50,
          stock: stockStore[key],
          sizes: [],
          colors: [],
        };
      }
      return null;
    });

    productUpdateOneMock = test.mock.method(Product, 'updateOne', async (filter, update) => {
      const key = String(filter._id).toLowerCase();
      const current = stockStore[key] ?? 0;
      const minRequired = filter.stock?.$gte;

      if (minRequired !== undefined && current < minRequired) {
        return { acknowledged: true, matchedCount: 0, modifiedCount: 0 };
      }

      const delta = update?.$inc?.stock || 0;
      stockStore[key] = current + delta;
      return { acknowledged: true, matchedCount: 1, modifiedCount: 1 };
    });

    cartUpdateMock = test.mock.method(Cart, 'findOneAndUpdate', async () => {
      cartClearedCount += 1;
      return {};
    });
  });

  test.afterEach(() => {
    userFindByIdMock.mock.restore();
    orderFindOneMock.mock.restore();
    orderSaveMock.mock.restore();
    productFindByIdMock.mock.restore();
    productUpdateOneMock.mock.restore();
    cartUpdateMock.mock.restore();
  });

  const assertRejectedCleanly = (expectedStock1 = 10, expectedStock2 = 5) => {
    assert.equal(ordersStore.length, 0, 'No order should be created');
    assert.equal(stockStore[PRODUCT_1_ID.toString()], expectedStock1, 'Product 1 stock unchanged');
    assert.equal(stockStore[PRODUCT_2_ID.toString()], expectedStock2, 'Product 2 stock unchanged');
    assert.equal(cartClearedCount, 0, 'Cart must not be cleared');
    assert.equal(sendEmailMock.mock.callCount(), 0, 'Confirmation email must not be sent');
  };

  test('1 & 2. Normal COD order succeeds and decreases stock by exact quantity', async () => {
    const { status, data } = await postOrder(baseUrl, {
      items: [{ productId: PRODUCT_1_ID.toString(), qty: 3, selectedSize: 'M', selectedColor: 'Black' }],
      address: validAddress,
    });

    assert.equal(status, 201);
    assert.equal(data.paymentMethod, 'COD');
    assert.match(data.paymentId, /^COD_[0-9a-f-]{36}$/i);
    assert.equal(data.totalAmount, 1500);
    assert.equal(stockStore[PRODUCT_1_ID.toString()], 7);
    assert.equal(cartClearedCount, 1);
    assert.equal(sendEmailMock.mock.callCount(), 1);
  });

  test('3. Negative quantities are rejected with 400 and zero side effects', async () => {
    const { status, data } = await postOrder(baseUrl, {
      items: [{ productId: PRODUCT_1_ID.toString(), qty: -2 }],
      address: validAddress,
    });

    assert.equal(status, 400);
    assert.equal(data.message, 'Quantity must be a positive integer');
    assertRejectedCleanly();
    assert.equal(productUpdateOneMock.mock.callCount(), 0);
  });

  test('4. Zero quantities are rejected with 400 and zero side effects', async () => {
    const { status, data } = await postOrder(baseUrl, {
      items: [{ productId: PRODUCT_1_ID.toString(), qty: 0 }],
      address: validAddress,
    });

    assert.equal(status, 400);
    assert.equal(data.message, 'Quantity must be a positive integer');
    assertRejectedCleanly();
  });

  test('5. Decimal quantities are rejected with 400 and zero side effects', async () => {
    const { status, data } = await postOrder(baseUrl, {
      items: [{ productId: PRODUCT_1_ID.toString(), qty: 1.5 }],
      address: validAddress,
    });

    assert.equal(status, 400);
    assert.equal(data.message, 'Quantity must be a positive integer');
    assertRejectedCleanly();
  });

  test('6. Invalid quantity types, invalid item objects, and invalid product IDs are rejected', async () => {
    const badPayloads = [
      { items: [{ productId: PRODUCT_1_ID.toString(), qty: '2' }], address: validAddress },
      { items: [{ productId: PRODUCT_1_ID.toString(), qty: null }], address: validAddress },
      { items: [{ productId: PRODUCT_1_ID.toString() }], address: validAddress },
      { items: [{ productId: PRODUCT_1_ID.toString(), qty: Number.MAX_SAFE_INTEGER + 1 }], address: validAddress },
      { items: ['not-an-object'], address: validAddress },
      { items: [{ productId: 'invalid-id-12', qty: 1 }], address: validAddress },
      { items: [], address: validAddress },
    ];

    for (const payload of badPayloads) {
      const { status } = await postOrder(baseUrl, payload);
      assert.equal(status, 400);
    }
    assertRejectedCleanly();
    assert.equal(productUpdateOneMock.mock.callCount(), 0);
  });

  test('7. Duplicate product lines whose combined quantity exceeds stock are rejected', async () => {
    // PRODUCT_2 has stock: 5; 3 + 4 = 7 > 5
    const { status, data } = await postOrder(baseUrl, {
      items: [
        { productId: PRODUCT_2_ID.toString(), qty: 3, selectedSize: 'M', selectedColor: 'Navy' },
        { productId: PRODUCT_2_ID.toString().toUpperCase(), qty: 4, selectedSize: 'L', selectedColor: 'Navy' },
      ],
      address: validAddress,
    });

    assert.equal(status, 400);
    assert.match(data.message, /Insufficient stock/);
    assertRejectedCleanly();
    assert.equal(productUpdateOneMock.mock.callCount(), 0);
  });

  test('8 & 9 & 10. Valid duplicate product lines deduct combined qty once, preserve variants, and calculate total correctly', async () => {
    // PRODUCT_1 has stock: 10, price: 500; 3 (M/Black) + 4 (L/Blue) = 7 <= 10 -> total 3500
    const { status, data } = await postOrder(baseUrl, {
      items: [
        { productId: PRODUCT_1_ID.toString(), qty: 3, selectedSize: 'M', selectedColor: 'Black' },
        { productId: PRODUCT_1_ID.toString(), qty: 4, selectedSize: 'L', selectedColor: 'Blue' },
      ],
      address: validAddress,
      totalAmount: 1, // Must be ignored
    });

    assert.equal(status, 201);
    assert.equal(data.totalAmount, 3500);
    assert.equal(data.items.length, 2, 'Separate variant lines must not be merged');
    assert.equal(data.items[0].selectedSize, 'M');
    assert.equal(data.items[0].selectedColor, 'Black');
    assert.equal(data.items[0].qty, 3);
    assert.equal(data.items[1].selectedSize, 'L');
    assert.equal(data.items[1].selectedColor, 'Blue');
    assert.equal(data.items[1].qty, 4);
    assert.equal(stockStore[PRODUCT_1_ID.toString()], 3);
    assert.equal(productUpdateOneMock.mock.callCount(), 1, 'Combined deduction executes once per product ID');
  });

  test('10b. Negative or invalid database product price is rejected cleanly', async () => {
    const { status, data } = await postOrder(baseUrl, {
      items: [{ productId: PRODUCT_BAD_PRICE_ID.toString(), qty: 1 }],
      address: validAddress,
    });

    assert.equal(status, 400);
    assert.match(data.message, /Invalid product price/);
    assertRejectedCleanly();
  });

  test('11. Concurrent stock updates cannot drive an individual product stock negative', async () => {
    // PRODUCT_2 has stock: 5; User A and User B both simultaneously request qty: 4
    const tokenA = createAuthToken(USER_A_ID.toString());
    const tokenB = createAuthToken(USER_B_ID.toString());

    const [resA, resB] = await Promise.all([
      postOrder(baseUrl, { items: [{ productId: PRODUCT_2_ID.toString(), qty: 4 }], address: validAddress }, tokenA),
      postOrder(baseUrl, { items: [{ productId: PRODUCT_2_ID.toString(), qty: 4 }], address: validAddress }, tokenB),
    ]);

    const statuses = [resA.status, resB.status].sort((a, b) => a - b);
    assert.deepEqual(statuses, [201, 400]);
    assert.equal(stockStore[PRODUCT_2_ID.toString()], 1, 'Stock must never become negative');
    assert.equal(ordersStore.length, 1);
    assert.equal(cartClearedCount, 1);
    assert.equal(sendEmailMock.mock.callCount(), 1);
  });

  test('12. Failed stock deduction during multi-product checkout restores previously deducted stock', async () => {
    // Simulate race: Product 1 deducts 2 (10 -> 8), then Product 2 fails atomic updateOne (modifiedCount: 0)
    let updateCall = 0;
    productUpdateOneMock.mock.mockImplementation(async (filter, update) => {
      updateCall += 1;
      const key = String(filter._id).toLowerCase();
      if (updateCall === 1) {
        stockStore[key] += update.$inc.stock; // -2 => 8
        return { acknowledged: true, matchedCount: 1, modifiedCount: 1 };
      }
      if (updateCall === 2) {
        return { acknowledged: true, matchedCount: 0, modifiedCount: 0 }; // Concurrent depletion on Product 2
      }
      // Compensating restoration call for Product 1
      stockStore[key] += update.$inc.stock; // +2 => 10
      return { acknowledged: true, matchedCount: 1, modifiedCount: 1 };
    });

    const { status, data } = await postOrder(baseUrl, {
      items: [
        { productId: PRODUCT_1_ID.toString(), qty: 2 },
        { productId: PRODUCT_2_ID.toString(), qty: 2 },
      ],
      address: validAddress,
    });

    assert.equal(status, 400);
    assert.match(data.message, /Insufficient stock/);
    assert.equal(updateCall, 3, 'Must restore Product 1 after Product 2 fails');
    assertRejectedCleanly(10, 5);
  });

  test('13. Failed order creation (order.save error) triggers compensating stock restoration', async () => {
    orderSaveMock.mock.mockImplementation(async () => {
      throw new Error('Simulated DB write failure');
    });

    const { status, data } = await postOrder(baseUrl, {
      items: [
        { productId: PRODUCT_1_ID.toString(), qty: 3 },
        { productId: PRODUCT_2_ID.toString(), qty: 2 },
      ],
      address: validAddress,
    });

    assert.equal(status, 500);
    assert.match(data.message, /Simulated DB write failure/);
    assertRejectedCleanly(10, 5);
  });

  test('14. Email failure or cart-clear failure after order save does NOT restore stock', async () => {
    sendEmailMock.mock.mockImplementation(async () => {
      throw new Error('SMTP connection failed');
    });
    cartUpdateMock.mock.mockImplementation(async () => {
      throw new Error('Cart clear transient error');
    });

    const { status } = await postOrder(baseUrl, {
      items: [{ productId: PRODUCT_1_ID.toString(), qty: 3 }],
      address: validAddress,
    });

    // Wait a tick for non-blocking email .catch() to run
    await new Promise((r) => setTimeout(r, 20));

    assert.equal(status, 201);
    assert.equal(ordersStore.length, 1);
    assert.equal(stockStore[PRODUCT_1_ID.toString()], 7, 'Stock must remain deducted after order is saved');
    assert.equal(productUpdateOneMock.mock.callCount(), 1, 'No compensating stock restore may happen');
  });

  test('15 & 16. Rejected orders do not clear cart/send email; mobile/web payloads without payment fields succeed', async () => {
    // 10-second duplicate debounce rejection does not clear cart or send email
    orderFindOneMock.mock.mockImplementation(async () => ({ _id: new mongoose.Types.ObjectId() }));
    const dupRes = await postOrder(baseUrl, {
      items: [{ productId: PRODUCT_1_ID.toString(), qty: 1 }],
      address: validAddress,
    });
    assert.equal(dupRes.status, 400);
    assertRejectedCleanly();

    // Reset duplicate mock and verify standard web/mobile COD payload works
    orderFindOneMock.mock.mockImplementation(async () => null);
    const okRes = await postOrder(baseUrl, {
      items: [{ productId: PRODUCT_1_ID.toString(), qty: 1, selectedSize: null, selectedColor: null }],
      address: validAddress,
    });
    assert.equal(okRes.status, 201);
    assert.equal(okRes.data.paymentMethod, 'COD');
    assert.equal(stockStore[PRODUCT_1_ID.toString()], 9);
  });
});
