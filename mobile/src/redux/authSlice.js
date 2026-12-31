import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { getMeAPI } from '../api/auth';
import { clearSession, getSession, saveUser } from '../api/authStorage';

export const hydrateAuth = createAsyncThunk('auth/hydrate', async () => {
  const { token, user: cachedUser } = await getSession();
  if (!token) {
    return { user: null, token: null };
  }

  try {
    const freshUser = await getMeAPI();
    await saveUser(freshUser);
    return { user: freshUser, token };
  } catch (error) {
    if (error.response?.status === 401) {
      await clearSession();
      return { user: null, token: null };
    }
    // Preserve cached session if backend is temporarily unreachable
    if (cachedUser) {
      return { user: cachedUser, token };
    }
    await clearSession();
    return { user: null, token: null };
  }
});

export const logoutUser = createAsyncThunk('auth/logoutUser', async () => {
  await clearSession();
});

/** Refresh the authenticated user profile from the server without toggling app hydration. */
export const refreshUser = createAsyncThunk(
  'auth/refreshUser',
  async (_, { getState, rejectWithValue }) => {
    const { token } = getState().auth;
    if (!token) {
      return rejectWithValue('Not authenticated');
    }

    const freshUser = await getMeAPI();
    await saveUser(freshUser);
    return freshUser;
  }
);

const initialState = {
  user: null,
  token: null,
  isLoading: false,
  isHydrating: true,
};

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(hydrateAuth.pending, (state) => {
        state.isHydrating = true;
      })
      .addCase(hydrateAuth.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isHydrating = false;
      })
      .addCase(hydrateAuth.rejected, (state) => {
        state.user = null;
        state.token = null;
        state.isHydrating = false;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.token = null;
      })
      .addCase(refreshUser.fulfilled, (state, action) => {
        state.user = action.payload;
      });
  },
});

export const { setCredentials, logout } = authSlice.actions;
export default authSlice.reducer;
