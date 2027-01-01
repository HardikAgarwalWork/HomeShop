import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { getMyOrdersAPI } from '../api/orders';
import { getVendorStatsAPI, getVendorStatusAPI } from '../api/vendors';
import OrderCard from '../components/OrderCard';
import PrimaryButton from '../components/PrimaryButton';
import VendorSection from '../components/VendorSection';
import { CARD_SHADOW, COLORS } from '../constants/theme';
import { logoutUser, refreshUser } from '../redux/authSlice';

const ROLE_BADGES = {
  admin: {
    container: 'bg-surface-bg border-surface-border',
    text: 'text-ink',
  },
  vendor: {
    container: 'bg-success-soft border-success-border',
    text: 'text-success',
  },
  user: {
    container: 'bg-primary-soft border-primary-border',
    text: 'text-primary',
  },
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
  const [logoutPressed, setLogoutPressed] = useState(false);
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
      setError('Failed to load your orders. Pull down or tap Try Again.');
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
    } catch {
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
      <View className="flex-1 items-center justify-center bg-surface-bg p-4">
        <View
          style={CARD_SHADOW}
          className="w-full bg-surface-card rounded-xl border border-surface-border p-6 items-center"
        >
          <Ionicons name="person-circle-outline" size={44} color={COLORS.muted} />
          <Text className="text-ink text-base font-bold mt-3 mb-1 text-center">
            Session Unavailable
          </Text>
          <Text className="text-ink-muted text-sm text-center mb-5">
            Please sign in again to view your profile and orders.
          </Text>
          <PrimaryButton
            title="Go to Login"
            onPress={() => dispatch(logoutUser())}
            className="px-6"
          />
        </View>
      </View>
    );
  }

  const roleKey = user.role || 'user';
  const roleBadge = ROLE_BADGES[roleKey] || ROLE_BADGES.user;

  const listHeader = (
    <View>
      {/* Account Summary Card */}
      <View
        style={CARD_SHADOW}
        className="bg-surface-card rounded-xl border border-surface-border p-4 mb-4"
      >
        <View className="flex-row items-center">
          <View className="w-14 h-14 rounded-full bg-primary items-center justify-center mr-4">
            <Text className="text-white text-xl font-bold">
              {getInitials(user.name)}
            </Text>
          </View>

          <View className="flex-1">
            <Text className="text-lg font-bold text-ink" numberOfLines={1}>
              {user.name}
            </Text>
            <Text className="text-sm text-ink-muted mb-1.5" numberOfLines={1}>
              {user.email}
            </Text>
            <View
              className={`self-start px-2.5 py-0.5 rounded-full border ${roleBadge.container}`}
            >
              <Text className={`text-[11px] font-bold uppercase ${roleBadge.text}`}>
                {roleKey}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {roleKey === 'vendor' ? (
        <View className="mb-4">
          <PrimaryButton
            title="Vendor Panel"
            onPress={() => navigation.navigate('VendorDashboard')}
            className="min-h-[48px]"
            textClassName="text-base"
            icon={
              <Ionicons
                name="storefront-outline"
                size={18}
                color="#ffffff"
                style={{ marginRight: 8 }}
              />
            }
          />
        </View>
      ) : null}

      {roleKey === 'admin' ? (
        <View className="mb-4">
          <PrimaryButton
            title="Admin Panel"
            onPress={() => navigation.navigate('AdminDashboard')}
            className="min-h-[48px]"
            textClassName="text-base"
            icon={
              <Ionicons
                name="shield-checkmark-outline"
                size={18}
                color="#ffffff"
                style={{ marginRight: 8 }}
              />
            }
          />
        </View>
      ) : null}

      {/* Role-Based Vendor Section */}
      <VendorSection
        role={roleKey}
        vendorStatus={vendorStatus}
        vendorStats={vendorStats}
        onApplied={(nextStatus) => setVendorStatus(nextStatus)}
        onRefreshRole={handleRefreshRole}
        refreshingRole={refreshingRole}
      />

      <Text className="text-lg font-bold text-ink mb-3">Order History</Text>
    </View>
  );

  const listEmpty = () => {
    if (loading) {
      return (
        <View className="py-12 items-center">
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text className="text-ink-muted text-sm font-medium mt-3">
            Fetching your orders...
          </Text>
        </View>
      );
    }

    if (error) {
      return (
        <View
          style={CARD_SHADOW}
          className="bg-surface-card rounded-xl border border-danger-border p-6 items-center"
        >
          <Ionicons name="alert-circle-outline" size={36} color={COLORS.danger} />
          <Text className="text-danger text-sm font-medium text-center mt-2 mb-4">
            {error}
          </Text>
          <PrimaryButton
            title="Try Again"
            onPress={() => {
              setLoading(true);
              loadProfileData();
            }}
            className="px-6"
          />
        </View>
      );
    }

    return (
      <View
        style={CARD_SHADOW}
        className="bg-surface-card rounded-xl border border-surface-border p-6 items-center"
      >
        <View className="w-14 h-14 rounded-full bg-primary-soft border border-primary-border items-center justify-center mb-3">
          <Ionicons name="receipt-outline" size={26} color={COLORS.primary} />
        </View>
        <Text className="text-base font-bold text-ink text-center mb-1">
          No Orders Yet
        </Text>
        <Text className="text-ink-muted text-sm text-center mb-5">
          You haven't placed any orders yet.
        </Text>
        <PrimaryButton
          title="Start Shopping"
          onPress={() => navigation.navigate('Shop')}
          className="px-6"
        />
      </View>
    );
  };

  const listFooter = (
    <View className="mt-4">
      <Pressable
        onPress={handleLogout}
        onPressIn={() => setLogoutPressed(true)}
        onPressOut={() => setLogoutPressed(false)}
        className={`min-h-[48px] rounded-lg border border-danger-border flex-row items-center justify-center ${logoutPressed ? 'bg-red-100' : 'bg-danger-soft'
          }`}
      >
        <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
        <Text className="text-danger font-bold text-sm ml-2">Logout</Text>
      </Pressable>
    </View>
  );

  return (
    <View className="flex-1 bg-surface-bg">
      <FlatList
        data={loading || error ? [] : orders}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => <OrderCard order={item} />}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={listEmpty}
        ListFooterComponent={listFooter}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      />
    </View>
  );
}
