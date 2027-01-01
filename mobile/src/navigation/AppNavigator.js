import React, { useEffect } from 'react';
import { ActivityIndicator, Image, Text, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NavigationContainer } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';

import { setUnauthorizedHandler } from '../api/apiClient';
import { COLORS } from '../constants/theme';
import { hydrateAuth, logoutUser } from '../redux/authSlice';
import { syncCartOnLogin } from '../redux/cartSlice';
import HomeScreen from '../screens/HomeScreen';
import ShopScreen from '../screens/ShopScreen';
import CartScreen from '../screens/CartScreen';
import ProfileScreen from '../screens/ProfileScreen';
import VendorDashboardScreen from '../screens/vendor/VendorDashboardScreen';
import VendorProductsScreen from '../screens/vendor/VendorProductsScreen';
import VendorProductFormScreen from '../screens/vendor/VendorProductFormScreen';
import VendorOrdersScreen from '../screens/vendor/VendorOrdersScreen';
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import AdminProductsScreen from '../screens/admin/AdminProductsScreen';
import AdminProductFormScreen from '../screens/admin/AdminProductFormScreen';
import AdminOrdersScreen from '../screens/admin/AdminOrdersScreen';
import AdminUsersScreen from '../screens/admin/AdminUsersScreen';
import AdminVendorsScreen from '../screens/admin/AdminVendorsScreen';
import ProductDetailScreen from '../screens/ProductDetailScreen';
import CheckoutScreen from '../screens/CheckoutScreen';
import OrderSuccessScreen from '../screens/OrderSuccessScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import VerifyOTPScreen from '../screens/VerifyOTPScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function BrandHeaderTitle() {
  return (
    <View className="flex-row items-center">
      <Image
        source={require('../../assets/home-shop.png')}
        className="w-8 h-8 rounded-lg mr-2.5"
        resizeMode="cover"
      />
      <Text className="text-xl font-bold text-ink tracking-tight">
        HomeShop<Text className="text-primary">.</Text>
      </Text>
    </View>
  );
}

const TAB_ICONS = {
  Home: { active: 'home', inactive: 'home-outline' },
  Shop: { active: 'storefront', inactive: 'storefront-outline' },
  Cart: { active: 'cart', inactive: 'cart-outline' },
  Profile: { active: 'person', inactive: 'person-outline' },
};

function MainTabs() {
  const insets = useSafeAreaInsets();
  const cartItems = useSelector((state) => state.cart.cartItems);
  const totalCartQty = cartItems.reduce((sum, item) => sum + (item.qty || 1), 0);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: true,
        headerStyle: {
          backgroundColor: COLORS.card,
          borderBottomWidth: 1,
          borderBottomColor: COLORS.border,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTitleStyle: {
          color: COLORS.ink,
          fontWeight: '700',
          fontSize: 18,
        },
        headerTintColor: COLORS.ink,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        tabBarItemStyle: {
          minHeight: 48,
        },
        tabBarStyle: {
          backgroundColor: COLORS.card,
          borderTopWidth: 1,
          borderTopColor: COLORS.border,
          height: 58 + insets.bottom,
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 6),
        },
        tabBarIcon: ({ focused, color, size }) => {
          const iconSet = TAB_ICONS[route.name] || TAB_ICONS.Home;
          return (
            <Ionicons
              name={focused ? iconSet.active : iconSet.inactive}
              size={size}
              color={color}
            />
          );
        },
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          headerTitle: () => <BrandHeaderTitle />,
          headerTitleAlign: 'left',
        }}
      />
      <Tab.Screen
        name="Shop"
        component={ShopScreen}
        options={{
          title: 'Shop',
          headerTitle: 'All Products',
        }}
      />
      <Tab.Screen
        name="Cart"
        component={CartScreen}
        options={{
          title: 'Cart',
          headerTitle: 'Shopping Cart',
          tabBarBadge: totalCartQty > 0 ? totalCartQty : undefined,
          tabBarBadgeStyle: {
            backgroundColor: COLORS.primary,
            color: COLORS.card,
            fontSize: 11,
            fontWeight: '700',
          },
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: 'Profile',
          headerTitle: 'My Profile',
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const dispatch = useDispatch();
  const { token, isHydrating } = useSelector((state) => state.auth);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      dispatch(logoutUser());
    });
    dispatch(hydrateAuth());

    return () => {
      setUnauthorizedHandler(null);
    };
  }, [dispatch]);

  useEffect(() => {
    if (token) {
      dispatch(syncCartOnLogin());
    }
  }, [token, dispatch]);

  if (isHydrating) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-bg">
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          headerStyle: { backgroundColor: COLORS.card },
          headerTintColor: COLORS.ink,
          headerTitleStyle: { fontWeight: '700', color: COLORS.ink },
          headerShadowVisible: true,
        }}
      >
        {token == null ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
            <Stack.Screen name="VerifyOTP" component={VerifyOTPScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="MainTabs" component={MainTabs} />
            <Stack.Screen
              name="ProductDetail"
              component={ProductDetailScreen}
              options={{ headerShown: true, title: 'Product Details' }}
            />
            <Stack.Screen
              name="Checkout"
              component={CheckoutScreen}
              options={{ headerShown: true, title: 'Checkout' }}
            />
            <Stack.Screen
              name="OrderSuccess"
              component={OrderSuccessScreen}
              options={{ headerShown: true, title: 'Order Confirmed', headerBackVisible: false }}
            />
            <Stack.Screen
              name="VendorDashboard"
              component={VendorDashboardScreen}
              options={{ headerShown: true, title: 'Vendor Panel' }}
            />
            <Stack.Screen
              name="VendorProducts"
              component={VendorProductsScreen}
              options={{ headerShown: true, title: 'My Products' }}
            />
            <Stack.Screen
              name="VendorProductForm"
              component={VendorProductFormScreen}
              options={{ headerShown: true, title: 'Add New Product' }}
            />
            <Stack.Screen
              name="VendorOrders"
              component={VendorOrdersScreen}
              options={{ headerShown: true, title: 'Vendor Orders' }}
            />
            <Stack.Screen
              name="AdminDashboard"
              component={AdminDashboardScreen}
              options={{ headerShown: true, title: 'Admin Panel' }}
            />
            <Stack.Screen
              name="AdminProducts"
              component={AdminProductsScreen}
              options={{ headerShown: true, title: 'Manage Products' }}
            />
            <Stack.Screen
              name="AdminProductForm"
              component={AdminProductFormScreen}
              options={{ headerShown: true, title: 'Add New Product' }}
            />
            <Stack.Screen
              name="AdminOrders"
              component={AdminOrdersScreen}
              options={{ headerShown: true, title: 'Manage Orders' }}
            />
            <Stack.Screen
              name="AdminUsers"
              component={AdminUsersScreen}
              options={{ headerShown: true, title: 'User Directory' }}
            />
            <Stack.Screen
              name="AdminVendors"
              component={AdminVendorsScreen}
              options={{ headerShown: true, title: 'Vendor Applications' }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
