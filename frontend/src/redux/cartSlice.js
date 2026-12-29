import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

const normalizeVariant = (val) =>
  val === undefined || val === null || val === '' ? null : String(val);

const isSameCartItem = (a, b) =>
  a.productId === b.productId &&
  normalizeVariant(a.selectedSize) === normalizeVariant(b.selectedSize) &&
  normalizeVariant(a.selectedColor) === normalizeVariant(b.selectedColor);

const getAuthToken = () => {
  try {
    const raw = localStorage.getItem('userInfo');
    return raw ? JSON.parse(raw)?.token || null : null;
  } catch {
    return null;
  }
};

const cartRequest = async (url, options = {}, tokenOverride = null) => {
  const token = tokenOverride || getAuthToken();
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Cart request failed');
  }
  return data;
};

export const fetchCart = createAsyncThunk('cart/fetchCart', async (tokenOverride = null, { rejectWithValue }) => {
  const token = tokenOverride || getAuthToken();
  if (!token) return [];
  try {
    const data = await cartRequest('/api/cart', { method: 'GET' }, token);
    return data.items || [];
  } catch (err) {
    return rejectWithValue(err.message);
  }
});

export const syncCartOnLogin = createAsyncThunk(
  'cart/syncCartOnLogin',
  async (tokenOverride = null, { getState, rejectWithValue }) => {
    const token = tokenOverride || getAuthToken();
    if (!token) return [];
    const guestItems = getState().cart.cartItems || [];
    try {
      if (guestItems.length > 0) {
        const data = await cartRequest(
          '/api/cart/merge',
          {
            method: 'POST',
            body: JSON.stringify({ items: guestItems }),
          },
          token
        );
        return data.items || [];
      }
      const data = await cartRequest('/api/cart', { method: 'GET' }, token);
      return data.items || [];
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const addToCart = createAsyncThunk(
  'cart/addToCart',
  async (item, { getState, rejectWithValue }) => {
    const token = getAuthToken();
    if (token) {
      try {
        const data = await cartRequest(
          '/api/cart/items',
          {
            method: 'POST',
            body: JSON.stringify({
              productId: item.productId,
              qty: item.qty || 1,
              selectedSize: normalizeVariant(item.selectedSize),
              selectedColor: normalizeVariant(item.selectedColor),
            }),
          },
          token
        );
        return data.items || [];
      } catch (err) {
        return rejectWithValue(err.message);
      }
    }

    // Guest session: in-memory only (no localStorage)
    const current = getState().cart.cartItems;
    const maxStock = typeof item.stock === 'number' && item.stock > 0 ? item.stock : Infinity;
    const existing = current.find((x) => isSameCartItem(x, item));
    if (existing) {
      return current.map((x) =>
        isSameCartItem(x, item)
          ? { ...x, qty: Math.min(x.qty + (item.qty || 1), maxStock) }
          : x
      );
    }
    return [
      ...current,
      {
        ...item,
        qty: Math.min(item.qty || 1, maxStock),
        selectedSize: normalizeVariant(item.selectedSize),
        selectedColor: normalizeVariant(item.selectedColor),
      },
    ];
  }
);

export const updateQuantity = createAsyncThunk(
  'cart/updateQuantity',
  async ({ productId, qty, selectedSize = null, selectedColor = null }, { getState, rejectWithValue }) => {
    const token = getAuthToken();
    if (token) {
      try {
        const data = await cartRequest(
          '/api/cart/items',
          {
            method: 'PUT',
            body: JSON.stringify({
              productId,
              qty,
              selectedSize: normalizeVariant(selectedSize),
              selectedColor: normalizeVariant(selectedColor),
            }),
          },
          token
        );
        return data.items || [];
      } catch (err) {
        return rejectWithValue(err.message);
      }
    }

    const current = getState().cart.cartItems;
    const targetCriteria = { productId, selectedSize, selectedColor };
    if (qty <= 0) {
      return current.filter((x) => !isSameCartItem(x, targetCriteria));
    }
    return current.map((x) => {
      if (!isSameCartItem(x, targetCriteria)) return x;
      const maxStock = typeof x.stock === 'number' && x.stock > 0 ? x.stock : Infinity;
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

    const token = getAuthToken();
    if (token) {
      try {
        const params = new URLSearchParams();
        if (target.selectedSize) params.set('selectedSize', target.selectedSize);
        if (target.selectedColor) params.set('selectedColor', target.selectedColor);
        const query = params.toString() ? `?${params.toString()}` : '';

        const data = await cartRequest(
          `/api/cart/items/${target.productId}${query}`,
          { method: 'DELETE' },
          token
        );
        return data.items || [];
      } catch (err) {
        return rejectWithValue(err.message);
      }
    }

    return getState().cart.cartItems.filter((x) => !isSameCartItem(x, target));
  }
);

export const clearCart = createAsyncThunk('cart/clearCart', async (_, { rejectWithValue }) => {
  const token = getAuthToken();
  if (token) {
    try {
      await cartRequest('/api/cart', { method: 'DELETE' }, token);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
  return [];
});

const initialState = {
  cartItems: [],
  loading: false,
  error: null,
};

const cartSlice = createSlice({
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
    const setPending = (state) => {
      state.loading = true;
      state.error = null;
    };
    const setRejected = (state, action) => {
      state.loading = false;
      state.error = action.payload || 'Cart operation failed';
    };

    builder
      .addCase(fetchCart.pending, setPending)
      .addCase(fetchCart.fulfilled, setItems)
      .addCase(fetchCart.rejected, setRejected)
      .addCase(syncCartOnLogin.pending, setPending)
      .addCase(syncCartOnLogin.fulfilled, setItems)
      .addCase(syncCartOnLogin.rejected, setRejected)
      .addCase(addToCart.fulfilled, setItems)
      .addCase(addToCart.rejected, setRejected)
      .addCase(updateQuantity.fulfilled, setItems)
      .addCase(updateQuantity.rejected, setRejected)
      .addCase(removeFromCart.fulfilled, setItems)
      .addCase(removeFromCart.rejected, setRejected)
      .addCase(clearCart.fulfilled, setItems)
      .addCase(clearCart.rejected, setRejected);
  },
});

export const { resetLocalCart } = cartSlice.actions;
export default cartSlice.reducer;
