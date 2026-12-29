import React, { createContext, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { fetchCart, resetLocalCart, syncCartOnLogin } from '../redux/cartSlice';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const dispatch = useDispatch();
  const [user, setUser] = useState(
    localStorage.getItem('userInfo') ? JSON.parse(localStorage.getItem('userInfo')) : null
  );

  useEffect(() => {
    // Clean up legacy shared localStorage cart key so cart is never read/stored locally
    localStorage.removeItem('cartItems');
    if (user?.token) {
      dispatch(fetchCart(user.token));
    }
    // Run once on initial mount; login/logout handle subsequent cart transitions
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  const login = (userData) => {
    setUser(userData);
    localStorage.setItem('userInfo', JSON.stringify(userData));
    dispatch(syncCartOnLogin(userData?.token));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('userInfo');
    dispatch(resetLocalCart());
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
