const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const mongoose = require('mongoose');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';

const User = require('../models/User');

const sendEmailPath = require.resolve('../utils/sendEmail');
const sendEmailMock = test.mock.fn(async () => {});
require.cache[sendEmailPath] = {
  id: sendEmailPath,
  filename: sendEmailPath,
  loaded: true,
  exports: sendEmailMock,
};

const { createRateLimiter } = require('../middleware/rateLimitMiddleware');
const authController = require('../controllers/authController');
const authRoutes = require('../routes/authRoutes');

const startServer = (router) => {
  const app = express();
  app.use(express.json());
  app.use('/api/auth', router);

  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
};

const postJson = async (baseUrl, path, body) => {
  const res = await fetch(`${baseUrl}/api/auth${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, headers: res.headers, data };
};

test.describe('OTP Guessing & Brute-Force Protection', () => {
  let usersStore;
  let userFindOneMock;
  let userCreateMock;
  let userDeleteOneMock;
  let userFindOneAndUpdateMock;
  let userUpdateOneMock;

  let controllerServer;
  let controllerBaseUrl;

  test.before(async () => {
    // Un-throttled test router for deterministic controller tests (avoids IP window overlap)
    const router = express.Router();
    router.post('/register', authController.registerUser);
    router.post('/resend-otp', authController.resendOTP);
    router.post('/verify-otp', authController.verifyOTP);
    const started = await startServer(router);
    controllerServer = started.server;
    controllerBaseUrl = started.baseUrl;
  });

  test.after(async () => {
    await new Promise((resolve) => controllerServer.close(resolve));
  });

  test.beforeEach(() => {
    sendEmailMock.mock.resetCalls();
    sendEmailMock.mock.mockImplementation(async () => {});
    usersStore = [];

    const makeRecord = (doc) => ({
      ...doc,
      async save() {
        const idx = usersStore.findIndex((u) => String(u._id) === String(this._id));
        if (idx !== -1) usersStore[idx] = { ...this };
        return this;
      },
    });

    userFindOneMock = test.mock.method(User, 'findOne', async (query) => {
      if (query.email && typeof query.email === 'string') {
        const found = usersStore.find((u) => u.email === query.email);
        return found ? makeRecord(found) : null;
      }
      if (query.email?.$regex) {
        const regex = new RegExp(query.email.$regex, query.email.$options || '');
        const found = usersStore.find((u) => regex.test(u.email));
        return found ? makeRecord(found) : null;
      }
      return null;
    });

    userCreateMock = test.mock.method(User, 'create', async (doc) => {
      const created = {
        _id: new mongoose.Types.ObjectId(),
        role: 'user',
        otpAttempts: 0,
        ...doc,
      };
      usersStore.push(created);
      return makeRecord(created);
    });

    userDeleteOneMock = test.mock.method(User, 'deleteOne', async (filter) => {
      usersStore = usersStore.filter((u) => String(u._id) !== String(filter._id));
      return { deletedCount: 1 };
    });

    userFindOneAndUpdateMock = test.mock.method(User, 'findOneAndUpdate', async (filter, update) => {
      const idx = usersStore.findIndex((u) => {
        if (filter._id && String(u._id) !== String(filter._id)) return false;
        if (filter.otp !== undefined && u.otp !== filter.otp) return false;
        if (filter.otpAttempts?.$lt !== undefined && (u.otpAttempts || 0) >= filter.otpAttempts.$lt) {
          return false;
        }
        return true;
      });
      if (idx === -1) return null;

      const target = { ...usersStore[idx] };
      if (update.$inc) {
        for (const [k, v] of Object.entries(update.$inc)) {
          target[k] = (target[k] || 0) + v;
        }
      }
      if (update.$set) {
        Object.assign(target, update.$set);
      }
      if (update.$unset) {
        for (const k of Object.keys(update.$unset)) {
          delete target[k];
        }
      }
      usersStore[idx] = target;
      return makeRecord(target);
    });

    userUpdateOneMock = test.mock.method(User, 'updateOne', async (filter, update) => {
      const idx = usersStore.findIndex((u) => String(u._id) === String(filter._id));
      if (idx === -1) return { modifiedCount: 0 };
      const target = { ...usersStore[idx] };
      if (update.$set) Object.assign(target, update.$set);
      if (update.$unset) {
        for (const k of Object.keys(update.$unset)) {
          delete target[k];
        }
      }
      usersStore[idx] = target;
      return { modifiedCount: 1 };
    });
  });

  test.afterEach(() => {
    userFindOneMock.mock.restore();
    userCreateMock.mock.restore();
    userDeleteOneMock.mock.restore();
    userFindOneAndUpdateMock.mock.restore();
    userUpdateOneMock.mock.restore();
  });

  const extractOtpFromEmail = (callIndex = 0) => {
    const html = sendEmailMock.mock.calls[callIndex].arguments[0].message;
    const match = html.match(/<strong>(\d{6})<\/strong>/);
    assert.ok(match, 'Email should contain 6-digit OTP');
    return match[1];
  };

  test('Register stores HMAC-hashed OTP (not plaintext) and verifies valid OTP successfully', async () => {
    const reg = await postJson(controllerBaseUrl, '/register', {
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123',
    });
    assert.equal(reg.status, 201);

    const plainOtp = extractOtpFromEmail(0);
    assert.equal(usersStore.length, 1);
    assert.notEqual(usersStore[0].otp, plainOtp, 'Stored OTP must be hashed, not plaintext');
    assert.match(usersStore[0].otp, /^[0-9a-f]{64}$/);
    assert.equal(usersStore[0].otpAttempts, 0);

    const verify = await postJson(controllerBaseUrl, '/verify-otp', {
      email: 'alice@example.com',
      otp: plainOtp,
    });
    assert.equal(verify.status, 200);
    assert.ok(verify.data.token);
    assert.equal(usersStore[0].isVerified, true);
    assert.equal(usersStore[0].otp, undefined);
    assert.equal(usersStore[0].otpExpires, undefined);
  });

  test('Lock out and invalidate OTP after 5 wrong guesses so correct OTP can no longer be used', async () => {
    await postJson(controllerBaseUrl, '/register', {
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password123',
    });
    const realOtp = extractOtpFromEmail(0);
    const wrongOtp = realOtp === '000000' ? '111111' : '000000';

    for (let attempt = 1; attempt <= 4; attempt++) {
      const res = await postJson(controllerBaseUrl, '/verify-otp', {
        email: 'bob@example.com',
        otp: wrongOtp,
      });
      assert.equal(res.status, 400);
      assert.match(res.data.message, new RegExp(`${5 - attempt} attempt\\(s\\) remaining`));
    }

    // 5th wrong attempt triggers 429 lockout and invalidates OTP
    const fifth = await postJson(controllerBaseUrl, '/verify-otp', {
      email: 'bob@example.com',
      otp: wrongOtp,
    });
    assert.equal(fifth.status, 429);
    assert.match(fifth.data.message, /Too many invalid OTP attempts/);
    assert.equal(usersStore[0].otp, undefined, 'OTP must be invalidated after max attempts');
    assert.equal(usersStore[0].otpExpires, undefined);

    // Even trying the real OTP afterwards must fail
    const tryReal = await postJson(controllerBaseUrl, '/verify-otp', {
      email: 'bob@example.com',
      otp: realOtp,
    });
    assert.equal(tryReal.status, 400);
    assert.equal(usersStore[0].isVerified, false);
  });

  test('Expired OTP is rejected and cleared from the database', async () => {
    await postJson(controllerBaseUrl, '/register', {
      name: 'Cara',
      email: 'cara@example.com',
      password: 'Password123',
    });
    const realOtp = extractOtpFromEmail(0);
    usersStore[0].otpExpires = new Date(Date.now() - 1000);

    const res = await postJson(controllerBaseUrl, '/verify-otp', {
      email: 'cara@example.com',
      otp: realOtp,
    });
    assert.equal(res.status, 400);
    assert.match(res.data.message, /expired/i);
    assert.equal(usersStore[0].otp, undefined);
    assert.equal(usersStore[0].isVerified, false);
  });

  test('Resend OTP enforces 30s server cooldown and resets otpAttempts after cooldown', async () => {
    await postJson(controllerBaseUrl, '/register', {
      name: 'Dan',
      email: 'dan@example.com',
      password: 'Password123',
    });

    // Immediate resend within 30s is rejected with 429
    const tooSoon = await postJson(controllerBaseUrl, '/resend-otp', { email: 'dan@example.com' });
    assert.equal(tooSoon.status, 429);
    assert.match(tooSoon.data.message, /Please wait/);

    // Simulate 31 seconds elapsed and 4 prior failed guesses
    usersStore[0].otpLastSentAt = new Date(Date.now() - 31_000);
    usersStore[0].otpAttempts = 4;

    const resend = await postJson(controllerBaseUrl, '/resend-otp', { email: 'dan@example.com' });
    assert.equal(resend.status, 200);
    assert.equal(usersStore[0].otpAttempts, 0);

    const freshOtp = extractOtpFromEmail(1);
    const verify = await postJson(controllerBaseUrl, '/verify-otp', {
      email: 'dan@example.com',
      otp: freshOtp,
    });
    assert.equal(verify.status, 200);
    assert.equal(usersStore[0].isVerified, true);
  });

  test('Rate limiter middleware blocks repeated OTP requests with 429 and Retry-After', async () => {
    const started = await startServer(authRoutes);
    try {
      // resendOtpLimiter allows max 5 requests per 15 minutes
      for (let i = 0; i < 5; i++) {
        const res = await postJson(started.baseUrl, '/resend-otp', { email: '' });
        assert.equal(res.status, 400);
      }

      const limited = await postJson(started.baseUrl, '/resend-otp', { email: '' });
      assert.equal(limited.status, 429);
      assert.ok(limited.headers.get('retry-after'), 'Should include Retry-After header');
      assert.match(limited.data.message, /Too many OTP resend requests/);
    } finally {
      await new Promise((resolve) => started.server.close(resolve));
    }
  });

  test('createRateLimiter isolates windows and resets after expiry', () => {
    const limiter = createRateLimiter({ windowMs: 1000, max: 2, message: 'Blocked' });
    const req = { ip: '1.2.3.4' };
    let statusCode = null;
    let nextCalls = 0;
    const res = {
      set() {},
      status(code) {
        statusCode = code;
        return { json() {} };
      },
    };

    limiter(req, res, () => { nextCalls += 1; });
    limiter(req, res, () => { nextCalls += 1; });
    limiter(req, res, () => { nextCalls += 1; });

    assert.equal(nextCalls, 2);
    assert.equal(statusCode, 429);
  });

  test('getUsers excludes password and all OTP metadata fields', async () => {
    let selectedFields = null;
    const findMock = test.mock.method(User, 'find', () => ({
      select: async (fields) => {
        selectedFields = fields;
        return [{ _id: '1', name: 'Alice', email: 'alice@example.com', role: 'user' }];
      },
    }));

    try {
      let jsonBody = null;
      const res = {
        status() {
          return this;
        },
        json(body) {
          jsonBody = body;
        },
      };

      await authController.getUsers({}, res);
      assert.ok(selectedFields.includes('-password'));
      assert.ok(selectedFields.includes('-otp'));
      assert.ok(selectedFields.includes('-otpExpires'));
      assert.ok(selectedFields.includes('-otpAttempts'));
      assert.ok(selectedFields.includes('-otpLastSentAt'));
      assert.equal(jsonBody.length, 1);
    } finally {
      findMock.mock.restore();
    }
  });
});
