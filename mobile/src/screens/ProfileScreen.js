import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { getMyOrdersAPI } from '../api/orders';
import { getVendorStatsAPI, getVendorStatusAPI } from '../api/vendors';
import OrderCard from '../components/OrderCard';
import VendorSection from '../components/VendorSection';
import { logoutUser, refreshUser } from '../redux/authSlice';

const ROLE_BADGES = {
  admin: { bg: 'bg-purple-100', text: 'text-purple-700' },
  vendor: { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  user: { bg: 'bg-blue-100', text: 'text-blue-700' },
};

const getInitials = (name) => {
  if (!name) return '?';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
};

export default function ProfileScreen({ navigation }) {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const [orders, setOrders] = useState([]);
  const [vendorStatus, setVendorStatus] = useState(null);
  const [vendorStats, setVendorStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshingRole, setRefreshingRole] = useState(false);
  const [error, setError] = useState(null);

  const loadProfileData = useCallback(async () => {
    try {
      setError(null);
      const ordersPromise = getMyOrdersAPI();
      const vendorPromise =
        user?.role === 'user'
          ? getVendorStatusAPI().catch(() => null)
          : user?.role === 'vendor'
            ? getVendorStatsAPI().catch(() => null)
            : Promise.resolve(null);

      const [ordersData, vendorData] = await Promise.all([ordersPromise, vendorPromise]);

      const sortedOrders = [...ordersData].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
      setOrders(sortedOrders);

      if (user?.role === 'user') setVendorStatus(vendorData);
      if (user?.role === 'vendor') setVendorStats(vendorData);
    } catch (err) {
      console.error('Error loading profile data:', err);
      setError('Failed to load your orders. Pull down or tap Retry.');
    } finally {
      setLoading(false);
    }
  }, [user?.role]);

  useFocusEffect(
    useCallback(() => {
      loadProfileData();
    }, [loadProfileData])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadProfileData();
    setRefreshing(false);
  }, [loadProfileData]);

  const handleRefreshRole = async () => {
    setRefreshingRole(true);
    try {
      await dispatch(refreshUser()).unwrap();
    } catch (err) {
      Alert.alert('Refresh Failed', 'Could not refresh your role. Please try again.');
    } finally {
      setRefreshingRole(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: () => dispatch(logoutUser()),
      },
    ]);
  };

  if (!user) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 p-6">
        <Text className="text-gray-600 text-base text-center mb-4">
          Session info is unavailable. Please sign in again.
        </Text>
        <TouchableOpacity
          onPress={() => dispatch(logoutUser())}
          className="bg-blue-600 px-6 py-3 rounded-lg"
        >
          <Text className="text-white font-bold">Go to Login</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const roleKey = user.role || 'user';
  const roleBadge = ROLE_BADGES[roleKey] || ROLE_BADGES.user;

  const renderHeader = () => (
    <View>
      {/* Account Summary Card */}
      <View className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
        <View className="flex-row items-center">
          <View className="w-14 h-14 rounded-full bg-blue-600 items-center justify-center mr-4">
            <Text className="text-white text-xl font-bold">{getInitials(user.name)}</Text>
          </View>

          <View className="flex-1">
            <Text className="text-lg font-bold text-gray-900" numberOfLines={1}>
              {user.name}
            </Text>
            <Text className="text-sm text-gray-500 mb-1.5" numberOfLines={1}>
              {user.email}
            </Text>
            <View className={`self-start px-2.5 py-0.5 rounded-full ${roleBadge.bg}`}>
              <Text className={`text-[11px] font-bold uppercase ${roleBadge.text}`}>
                {roleKey}
              </Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          onPress={handleLogout}
          className="mt-4 bg-red-50 border border-red-200 py-2.5 rounded-lg items-center"
        >
          <Text className="text-red-600 font-semibold text-sm">Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Role-Based Vendor Section */}
      <VendorSection
        role={roleKey}
        vendorStatus={vendorStatus}
        vendorStats={vendorStats}
        onApplied={(nextStatus) => setVendorStatus(nextStatus)}
        onRefreshRole={handleRefreshRole}
        refreshingRole={refreshingRole}
      />

      <Text className="text-lg font-bold text-gray-900 mb-3">Order History</Text>
    </View>
  );

  const renderEmpty = () => {
    if (loading) {
      return (
        <View className="py-12 items-center">
          <ActivityIndicator size="large" color="#2563eb" />
          <Text className="text-gray-500 text-sm mt-3">Fetching your orders...</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View className="bg-white rounded-xl border border-red-200 p-6 items-center">
          <Text className="text-red-600 text-sm text-center mb-3">{error}</Text>
          <TouchableOpacity
            onPress={loadProfileData}
            className="bg-blue-600 px-5 py-2.5 rounded-lg"
          >
            <Text className="text-white font-semibold text-sm">Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View className="bg-white rounded-xl border border-gray-200 p-8 items-center">
        <Text className="text-gray-500 text-base text-center mb-4">
          You haven't placed any orders yet.
        </Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('Home')}
          className="bg-blue-600 px-6 py-3 rounded-lg"
        >
          <Text className="text-white font-bold text-sm">Start Shopping</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View className="flex-1 bg-gray-50">
      <FlatList
        data={loading || error ? [] : orders}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => <OrderCard order={item} />}
        ListHeaderComponent={renderHeader()}
        ListEmptyComponent={renderEmpty()}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#2563eb']}
          />
        }
      />
    </View>
  );
}
