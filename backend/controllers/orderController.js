const crypto = require('crypto');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Vendor = require('../models/Vendor');
const sendEmail = require('../utils/sendEmail');

const normalizeVariant = (val) =>
  val === undefined || val === null || val === '' ? null : String(val).trim() || null;

const isValidObjectId = (id) => {
  if (id instanceof mongoose.Types.ObjectId) return true;
  if (typeof id !== 'string') return false;
  const trimmed = id.trim();
  return /^[0-9a-fA-F]{24}$/.test(trimmed) && mongoose.Types.ObjectId.isValid(trimmed);
};

// Best-effort compensating rollback when a pre-order deduction or order save fails.
// Note: Without MongoDB transactions, a server crash or DB outage during rollback cannot guarantee consistency.
const restoreDeductedStock = async (deductedItems) => {
  while (deductedItems.length > 0) {
    const entry = deductedItems.pop();
    try {
      await Product.updateOne(
        { _id: entry.productId },
        { $inc: { stock: entry.quantity } }
      );
    } catch (restoreErr) {
      console.error(
        `CRITICAL: Compensating stock restore failed for product ${entry.productId} (qty ${entry.quantity}):`,
        restoreErr.message
      );
    }
  }
};

const addOrderItems = async (req, res) => {
  const deductedItems = [];
  let orderSaved = false;

  try {
    const { items, address } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'No order items' });
    }

    // 1. Validate every item shape, ObjectId, and positive safe integer quantity before any DB query/write
    const combinedQtyByProduct = new Map();

    for (const item of items) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        return res.status(400).json({ message: 'Invalid order item' });
      }

      const rawProductId = item.productId || item._id;
      if (!isValidObjectId(rawProductId)) {
        return res.status(400).json({ message: 'Invalid product ID' });
      }

      if (!Number.isSafeInteger(item.qty) || item.qty <= 0) {
        return res.status(400).json({
          message: 'Quantity must be a positive integer'
        });
      }

      const normalizedProductId = String(rawProductId).trim().toLowerCase();
      const prevQty = combinedQtyByProduct.get(normalizedProductId) || 0;
      const nextQty = prevQty + item.qty;

      if (!Number.isSafeInteger(nextQty) || nextQty <= 0) {
        return res.status(400).json({
          message: 'Quantity must be a positive integer'
        });
      }

      combinedQtyByProduct.set(normalizedProductId, nextQty);
    }

    // 2. Prevent Duplicate Orders (10-second debounce per authenticated user)
    const tenSecondsAgo = new Date(Date.now() - 10000);
    const recentDuplicate = await Order.findOne({
      userId: req.user._id,
      createdAt: { $gte: tenSecondsAgo }
    });

    if (recentDuplicate) {
      return res.status(400).json({ message: 'Duplicate order request detected. Please wait a moment.' });
    }

    // 3. Fetch Products, Verify Combined Stock, Variants, and Database Prices
    const productCache = new Map();

    for (const [productId, combinedQty] of combinedQtyByProduct.entries()) {
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({ message: `Product not found: ${productId}` });
      }

      if (typeof product.price !== 'number' || !Number.isFinite(product.price) || product.price < 0) {
        return res.status(400).json({ message: `Invalid product price for ${product.name}` });
      }

      if (typeof product.stock !== 'number' || !Number.isFinite(product.stock) || product.stock < combinedQty) {
        return res.status(400).json({
          message: `Insufficient stock for ${product.name}. Available: ${product.stock}`
        });
      }

      productCache.set(productId, product);
    }

    let totalAmount = 0;
    const verifiedItems = [];

    for (const item of items) {
      const normalizedProductId = String(item.productId || item._id).trim().toLowerCase();
      const product = productCache.get(normalizedProductId);

      const selectedSize = normalizeVariant(item.selectedSize);
      const selectedColor = normalizeVariant(item.selectedColor);

      if (selectedSize && Array.isArray(product.sizes) && product.sizes.length > 0 && !product.sizes.includes(selectedSize)) {
        return res.status(400).json({ message: `Selected size "${selectedSize}" is not available for ${product.name}` });
      }
      if (selectedColor && Array.isArray(product.colors) && product.colors.length > 0 && !product.colors.includes(selectedColor)) {
        return res.status(400).json({ message: `Selected color "${selectedColor}" is not available for ${product.name}` });
      }

      const lineTotal = product.price * item.qty;
      if (!Number.isFinite(lineTotal) || lineTotal < 0) {
        return res.status(400).json({ message: `Invalid total calculated for ${product.name}` });
      }

      totalAmount += lineTotal;
      verifiedItems.push({
        productId: product._id,
        vendorId: product.vendorId,
        name: product.name,
        qty: item.qty,
        price: product.price,
        selectedSize,
        selectedColor,
        status: 'Pending'
      });
    }

    if (!Number.isFinite(totalAmount) || totalAmount < 0) {
      return res.status(400).json({ message: 'Invalid order total calculated' });
    }

    // 4. Atomically Deduct Combined Stock Once Per Product Before Saving Order
    for (const [productId, quantity] of combinedQtyByProduct.entries()) {
      const product = productCache.get(productId);
      const result = await Product.updateOne(
        {
          _id: product._id,
          stock: { $gte: quantity }
        },
        {
          $inc: { stock: -quantity }
        }
      );

      if (!result || result.modifiedCount !== 1) {
        await restoreDeductedStock(deductedItems);
        return res.status(400).json({
          message: `Insufficient stock for ${product.name}. Please try again.`
        });
      }

      deductedItems.push({ productId: product._id, quantity });
    }

    // 5. Enforce COD Payment Method & Save Order
    const paymentMethod = 'COD';
    const paymentId = `COD_${crypto.randomUUID()}`;

    const order = new Order({
      userId: req.user._id,
      items: verifiedItems,
      totalAmount,
      address,
      paymentId,
      paymentMethod
    });

    const createdOrder = await order.save();
    orderSaved = true;

    // 6. Clear User's DB Cart (Do not restore stock if cart clearing fails after order is saved)
    try {
      await Cart.findOneAndUpdate(
        { userId: req.user._id },
        { $set: { items: [] } }
      );
    } catch (cartErr) {
      console.error(`Failed to clear cart for user ${req.user._id} after order ${createdOrder._id}:`, cartErr.message);
    }

    // 7. Respond immediately, then send Order Confirmation Email non-blocking
    res.status(201).json(createdOrder);

    const message = `
      <h2>Order Confirmation</h2>
      <p>Hello ${req.user.name},</p>
      <p>Your order has been successfully placed! Order ID: <strong>${createdOrder._id}</strong></p>
      <p>Total Amount: ₹${totalAmount.toFixed(2)} (${paymentMethod})</p>
      <p>Shipping to: ${address.street}, ${address.city}</p>
      <p>Thank you for shopping with ShopNest!</p>
    `;

    sendEmail({
      email: req.user.email,
      subject: 'ShopNest - Order Confirmation',
      message
    }).catch((emailErr) => {
      console.error('Email confirmation sending failed:', emailErr.message);
    });
  } catch (error) {
    if (!orderSaved && deductedItems.length > 0) {
      await restoreDeductedStock(deductedItems);
    }
    console.error('Error creating order:', error);
    res.status(500).json({ message: error.message });
  }
};

const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getOrders = async (req, res) => {
  try {
    const orders = await Order.find({}).populate('userId', 'id name');
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (order) {
      order.status = req.body.status || order.status;

      // Admin global update applies to all items as well
      order.items.forEach(item => {
        item.status = order.status;
      });

      const updatedOrder = await order.save();
      res.json(updatedOrder);
    } else {
      res.status(404).json({ message: 'Order not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getVendorOrders = async (req, res) => {
  try {
    const vendor = await Vendor.findOne({ userId: req.user._id });
    if (!vendor) return res.status(404).json({ message: 'Vendor not found' });

    const orders = await Order.find({ 'items.vendorId': vendor._id }).populate('userId', 'name email');

    const vendorOrders = orders.map(order => {
      const vendorItems = order.items.filter(item => String(item.vendorId) === String(vendor._id));
      const orderAmount = vendorItems.reduce((acc, item) => acc + (item.price * item.qty), 0);

      return {
        _id: order._id,
        createdAt: order.createdAt,
        user: order.userId,
        address: order.address,
        paymentMethod: order.paymentMethod,
        items: vendorItems,
        totalAmount: orderAmount,
        globalStatus: order.status
      };
    });

    res.json(vendorOrders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateVendorOrderStatus = async (req, res) => {
  try {
    const STATUS_ORDER = { Pending: 0, Shipped: 1, Delivered: 2 };
    const { status } = req.body;

    if (!Object.prototype.hasOwnProperty.call(STATUS_ORDER, status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const vendor = await Vendor.findOne({ userId: req.user._id });
    if (!vendor) return res.status(404).json({ message: 'Vendor not found' });

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const vendorItems = order.items.filter(
      item => String(item.vendorId) === String(vendor._id)
    );

    if (vendorItems.length === 0) {
      return res.status(403).json({ message: 'No items in this order belong to you' });
    }

    const nextRank = STATUS_ORDER[status];
    const movesBackwards = vendorItems.some(
      item => (STATUS_ORDER[item.status] ?? 0) > nextRank
    );

    if (movesBackwards) {
      return res.status(400).json({ message: 'Status cannot move backwards' });
    }

    vendorItems.forEach(item => {
      item.status = status;
    });

    const allDelivered = order.items.every(i => i.status === 'Delivered');
    const allShipped = order.items.every(i => i.status === 'Shipped' || i.status === 'Delivered');

    if (allDelivered) order.status = 'Delivered';
    else if (allShipped) order.status = 'Shipped';
    else order.status = 'Pending';

    await order.save();
    res.json({ message: 'Order status updated' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { addOrderItems, getMyOrders, getOrders, updateOrderStatus, getVendorOrders, updateVendorOrderStatus };