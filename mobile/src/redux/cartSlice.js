import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  addToCartAPI,
  clearCartAPI,
  getCartAPI,
  mergeCartAPI,
  removeCartItemAPI,
  updateCartItemAPI,
} from '../api/cart';
import { hydrateAuth, logout, logoutUser } from './authSlice';

const normalizeVariant = (val) =>
  val === undefined || val === null || val === '' ? null : String(val);

const isSameCartItem = (a, b) =>
  a.productId === b.productId &&
  normalizeVariant(a.selectedSize) === normalizeVariant(b.selectedSize) &&
  normalizeVariant(a.selectedColor) === normalizeVariant(b.selectedColor);

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

export const syncCartOnLogin = createAsyncThunk(
  'cart/syncCartOnLogin',
  async (_, { getState, rejectWithValue }) => {
    const { auth, cart } = getState();
    if (!auth?.token) return [];

    const guestItems = cart.cartItems || [];
    try {
      if (guestItems.length > 0) {
        const data = await mergeCartAPI(guestItems);
        return data.items || [];
      }
      const data = await getCartAPI();
      return data.items || [];
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to sync cart'));
    }
  }
);

export const addToCart = createAsyncThunk(
  'cart/addToCart',
  async (item, { getState, rejectWithValue }) => {
    const { auth, cart } = getState();
    if (auth?.token) {
      try {
        const data = await addToCartAPI({
          productId: item.productId,
          qty: item.qty || 1,
          selectedSize: normalizeVariant(item.selectedSize),
          selectedColor: normalizeVariant(item.selectedColor),
        });
        return data.items || [];
      } catch (error) {
        return rejectWithValue(getErrorMessage(error, 'Failed to add item to cart'));
      }
    }

    // Guest session: in-memory only
    const maxStock = typeof item.stock === 'number' ? item.stock : Infinity;
    const existing = cart.cartItems.find((x) => isSameCartItem(x, item));
    if (existing) {
      return cart.cartItems.map((x) =>
        isSameCartItem(x, item)
          ? {
              ...x,
              qty: Math.min(x.qty + (item.qty || 1), maxStock),
              price: item.price,
              stock: item.stock,
            }
          : x
      );
    }
    if (maxStock > 0) {
      return [
        ...cart.cartItems,
        {
          ...item,
          qty: Math.min(item.qty || 1, maxStock),
          selectedSize: normalizeVariant(item.selectedSize),
          selectedColor: normalizeVariant(item.selectedColor),
        },
      ];
    }
    return cart.cartItems;
  }
);

export const updateQuantity = createAsyncThunk(
  'cart/updateQuantity',
  async (
    { productId, selectedSize = null, selectedColor = null, qty },
    { getState, rejectWithValue }
  ) => {
    const { auth, cart } = getState();
    if (auth?.token) {
      try {
        const data = await updateCartItemAPI({
          productId,
          selectedSize: normalizeVariant(selectedSize),
          selectedColor: normalizeVariant(selectedColor),
          qty,
        });
        return data.items || [];
      } catch (error) {
        return rejectWithValue(getErrorMessage(error, 'Failed to update cart item'));
      }
    }

    const criteria = { productId, selectedSize, selectedColor };
    if (qty <= 0) {
      return cart.cartItems.filter((x) => !isSameCartItem(x, criteria));
    }
    return cart.cartItems.map((x) => {
      if (!isSameCartItem(x, criteria)) return x;
      const maxStock = typeof x.stock === 'number' ? x.stock : Infinity;
      return { ...x, qty: Math.min(qty, maxStock) };
    });
  }
);

export const removeFromCart = createAsyncThunk(
  'cart/removeFromCart',
  async (payload, { getState, rejectWithValue }) => {
    const target =
      typeof payload === 'string'
        ? { productId: payload, selectedSize: null, selectedColor: null }
        : {
            productId: payload.productId,
            selectedSize: normalizeVariant(payload.selectedSize),
            selectedColor: normalizeVariant(payload.selectedColor),
          };

    const { auth, cart } = getState();
    if (auth?.token) {
      try {
        const data = await removeCartItemAPI(target);
        return data.items || [];
      } catch (error) {
        return rejectWithValue(getErrorMessage(error, 'Failed to remove item from cart'));
      }
    }

    return cart.cartItems.filter((x) => !isSameCartItem(x, target));
  }
);

export const clearCart = createAsyncThunk(
  'cart/clearCart',
  async (_, { getState, rejectWithValue }) => {
    const { auth } = getState();
    if (auth?.token) {
      try {
        await clearCartAPI();
      } catch (error) {
        return rejectWithValue(getErrorMessage(error, 'Failed to clear cart'));
      }
    }
    return [];
  }
);

const initialState = {
  cartItems: [],
  loading: false,
  error: null,
};

export const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    resetLocalCart: (state) => {
      state.cartItems = [];
      state.loading = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    const setItems = (state, action) => {
      state.cartItems = action.payload;
      state.loading = false;
      state.error = null;
    };
    const setRejected = (state, action) => {
      state.loading = false;
      state.error = action.payload || 'Cart operation failed';
    };

    builder
      .addCase(syncCartOnLogin.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(syncCartOnLogin.fulfilled, setItems)
      .addCase(syncCartOnLogin.rejected, setRejected)
      .addCase(addToCart.fulfilled, setItems)
      .addCase(addToCart.rejected, setRejected)
      .addCase(updateQuantity.fulfilled, setItems)
      .addCase(updateQuantity.rejected, setRejected)
      .addCase(removeFromCart.fulfilled, setItems)
      .addCase(removeFromCart.rejected, setRejected)
      .addCase(clearCart.fulfilled, setItems)
      .addCase(clearCart.rejected, setRejected)
      .addCase(logout, (state) => {
        state.cartItems = [];
        state.error = null;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.cartItems = [];
        state.error = null;
      })
      .addCase(hydrateAuth.fulfilled, (state, action) => {
        if (!action.payload?.token) {
          state.cartItems = [];
          state.error = null;
        }
      });
  },
});

export const { resetLocalCart } = cartSlice.actions;
export default cartSlice.reducer;
