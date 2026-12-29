const Cart = require('../models/Cart');
const Product = require('../models/Product');

const normalizeVariant = (val) =>
  val === undefined || val === null || val === '' ? null : String(val);

const isSameCartItem = (a, b) =>
  a.productId.toString() === b.productId.toString() &&
  normalizeVariant(a.selectedSize) === normalizeVariant(b.selectedSize) &&
  normalizeVariant(a.selectedColor) === normalizeVariant(b.selectedColor);

const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ userId });
  if (!cart) {
    cart = await Cart.create({ userId, items: [] });
  }
  return cart;
};

const formatCartResponse = async (cart) => {
  await cart.populate('items.productId', 'name price imageUrl stock');

  const validItems = cart.items.filter((item) => Boolean(item.productId));
  if (validItems.length !== cart.items.length) {
    cart.items = validItems.map((item) => ({
      productId: item.productId._id,
      qty: item.qty,
      selectedSize: item.selectedSize || null,
      selectedColor: item.selectedColor || null,
    }));
    await cart.save();
  }

  return validItems.map((item) => {
    const product = item.productId;
    const cappedQty =
      typeof product.stock === 'number' && product.stock > 0
        ? Math.min(item.qty, product.stock)
        : item.qty;

    return {
      productId: product._id.toString(),
      name: product.name,
      price: product.price,
      imageUrl: product.imageUrl,
      stock: product.stock,
      qty: Math.max(1, cappedQty),
      selectedSize: item.selectedSize || null,
      selectedColor: item.selectedColor || null,
    };
  });
};

const mergeItemIntoCart = (cart, product, qty, selectedSize, selectedColor) => {
  const parsedQty = Math.max(1, Number(qty) || 1);
  const size = normalizeVariant(selectedSize);
  const color = normalizeVariant(selectedColor);

  const existing = cart.items.find((item) =>
    isSameCartItem(item, { productId: product._id, selectedSize: size, selectedColor: color })
  );

  if (existing) {
    existing.qty = Math.min(existing.qty + parsedQty, product.stock);
  } else {
    cart.items.push({
      productId: product._id,
      qty: Math.min(parsedQty, product.stock),
      selectedSize: size,
      selectedColor: color,
    });
  }
};

const getCart = async (req, res) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    const items = await formatCartResponse(cart);
    res.json({ items });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const mergeCart = async (req, res) => {
  try {
    const incomingItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const cart = await getOrCreateCart(req.user._id);

    for (const incoming of incomingItems) {
      if (!incoming?.productId) continue;
      const product = await Product.findById(incoming.productId);
      if (!product || product.stock <= 0) continue;

      mergeItemIntoCart(
        cart,
        product,
        incoming.qty,
        incoming.selectedSize,
        incoming.selectedColor
      );
    }

    await cart.save();
    const items = await formatCartResponse(cart);
    res.json({ items });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const addToCart = async (req, res) => {
  try {
    const { productId, qty = 1, selectedSize = null, selectedColor = null } = req.body;
    if (!productId) {
      return res.status(400).json({ message: 'productId is required' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    if (product.stock <= 0) {
      return res.status(400).json({ message: 'Product is out of stock' });
    }

    const normalizedSize = normalizeVariant(selectedSize);
    const normalizedColor = normalizeVariant(selectedColor);
    if (normalizedSize && Array.isArray(product.sizes) && product.sizes.length > 0 && !product.sizes.includes(normalizedSize)) {
      return res.status(400).json({ message: `Selected size "${normalizedSize}" is not available for ${product.name}` });
    }
    if (normalizedColor && Array.isArray(product.colors) && product.colors.length > 0 && !product.colors.includes(normalizedColor)) {
      return res.status(400).json({ message: `Selected color "${normalizedColor}" is not available for ${product.name}` });
    }

    const cart = await getOrCreateCart(req.user._id);
    mergeItemIntoCart(cart, product, qty, normalizedSize, normalizedColor);
    await cart.save();

    const items = await formatCartResponse(cart);
    res.json({ items });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateCartItem = async (req, res) => {
  try {
    const { productId, qty, selectedSize = null, selectedColor = null } = req.body;
    if (!productId) {
      return res.status(400).json({ message: 'productId is required' });
    }

    const cart = await getOrCreateCart(req.user._id);
    const targetIndex = cart.items.findIndex((item) =>
      isSameCartItem(item, { productId, selectedSize, selectedColor })
    );

    if (targetIndex === -1) {
      return res.status(404).json({ message: 'Cart item not found' });
    }

    const parsedQty = Number(qty);
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      cart.items.splice(targetIndex, 1);
    } else {
      const product = await Product.findById(productId);
      if (!product) {
        cart.items.splice(targetIndex, 1);
      } else if (product.stock <= 0) {
        return res.status(400).json({ message: 'Product is out of stock' });
      } else {
        cart.items[targetIndex].qty = Math.min(Math.floor(parsedQty), product.stock);
      }
    }

    await cart.save();
    const items = await formatCartResponse(cart);
    res.json({ items });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const removeCartItem = async (req, res) => {
  try {
    const { productId } = req.params;
    const selectedSize = req.query.selectedSize ?? null;
    const selectedColor = req.query.selectedColor ?? null;

    const cart = await getOrCreateCart(req.user._id);
    cart.items = cart.items.filter(
      (item) => !isSameCartItem(item, { productId, selectedSize, selectedColor })
    );

    await cart.save();
    const items = await formatCartResponse(cart);
    res.json({ items });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const clearCart = async (req, res) => {
  try {
    await Cart.findOneAndUpdate(
      { userId: req.user._id },
      { $set: { items: [] } },
      { upsert: true }
    );
    res.json({ items: [] });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getCart,
  mergeCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};
