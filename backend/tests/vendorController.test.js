const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const Vendor = require('../models/Vendor');
const User = require('../models/User');
const { approveVendor, rejectVendor } = require('../controllers/vendorController');

const makeRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
  };
  return res;
};

test.describe('approveVendor Role Protection', () => {
  test('Promotes regular user role to vendor on approval', async () => {
    const userId = new mongoose.Types.ObjectId();
    const vendorDoc = {
      _id: new mongoose.Types.ObjectId(),
      userId,
      isApproved: false,
      saved: false,
      async save() {
        this.saved = true;
        return this;
      },
    };
    const userDoc = {
      _id: userId,
      role: 'user',
      saved: false,
      async save() {
        this.saved = true;
        return this;
      },
    };

    const vendorFindMock = test.mock.method(Vendor, 'findById', async () => vendorDoc);
    const userFindMock = test.mock.method(User, 'findById', async () => userDoc);

    try {
      const res = makeRes();
      await approveVendor({ params: { id: vendorDoc._id.toString() } }, res);

      assert.equal(res.statusCode, 200);
      assert.equal(vendorDoc.isApproved, true);
      assert.equal(vendorDoc.saved, true);
      assert.equal(userDoc.role, 'vendor');
      assert.equal(userDoc.saved, true);
    } finally {
      vendorFindMock.mock.restore();
      userFindMock.mock.restore();
    }
  });

  test('Preserves admin role and does not demote admin when approving their vendor application', async () => {
    const adminId = new mongoose.Types.ObjectId();
    const vendorDoc = {
      _id: new mongoose.Types.ObjectId(),
      userId: adminId,
      isApproved: false,
      saved: false,
      async save() {
        this.saved = true;
        return this;
      },
    };
    const adminDoc = {
      _id: adminId,
      role: 'admin',
      saved: false,
      async save() {
        this.saved = true;
        return this;
      },
    };

    const vendorFindMock = test.mock.method(Vendor, 'findById', async () => vendorDoc);
    const userFindMock = test.mock.method(User, 'findById', async () => adminDoc);

    try {
      const res = makeRes();
      await approveVendor({ params: { id: vendorDoc._id.toString() } }, res);

      assert.equal(res.statusCode, 200);
      assert.equal(vendorDoc.isApproved, true);
      assert.equal(vendorDoc.saved, true);
      assert.equal(adminDoc.role, 'admin', 'Admin role must never be demoted to vendor');
      assert.equal(adminDoc.saved, false);
    } finally {
      vendorFindMock.mock.restore();
      userFindMock.mock.restore();
    }
  });
});

test.describe('rejectVendor Pending-Only Guard', () => {
  test('Rejects and deletes a pending vendor application (isApproved: false)', async () => {
    const vendorId = new mongoose.Types.ObjectId();
    const deleteMock = test.mock.method(Vendor, 'findOneAndDelete', async (filter) => {
      assert.equal(filter._id, vendorId.toString());
      assert.equal(filter.isApproved, false);
      return { _id: vendorId, isApproved: false };
    });

    try {
      const res = makeRes();
      await rejectVendor({ params: { id: vendorId.toString() } }, res);
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.message, 'Vendor application rejected');
    } finally {
      deleteMock.mock.restore();
    }
  });

  test('Returns 400 and refuses to delete an already approved vendor', async () => {
    const vendorId = new mongoose.Types.ObjectId();
    const deleteMock = test.mock.method(Vendor, 'findOneAndDelete', async () => null);
    const findMock = test.mock.method(Vendor, 'findById', async () => ({
      _id: vendorId,
      isApproved: true,
    }));

    try {
      const res = makeRes();
      await rejectVendor({ params: { id: vendorId.toString() } }, res);
      assert.equal(res.statusCode, 400);
      assert.equal(res.body.message, 'Cannot reject an already approved vendor.');
    } finally {
      deleteMock.mock.restore();
      findMock.mock.restore();
    }
  });

  test('Returns 404 when vendor application does not exist', async () => {
    const vendorId = new mongoose.Types.ObjectId();
    const deleteMock = test.mock.method(Vendor, 'findOneAndDelete', async () => null);
    const findMock = test.mock.method(Vendor, 'findById', async () => null);

    try {
      const res = makeRes();
      await rejectVendor({ params: { id: vendorId.toString() } }, res);
      assert.equal(res.statusCode, 404);
      assert.equal(res.body.message, 'Vendor application not found');
    } finally {
      deleteMock.mock.restore();
      findMock.mock.restore();
    }
  });
});
