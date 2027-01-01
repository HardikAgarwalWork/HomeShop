import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { getVendorStatsAPI, getVendorStatusAPI } from '../../api/vendors';
import PrimaryButton from '../../components/PrimaryButton';
import { CARD_SHADOW, COLORS } from '../../constants/theme';

export default function VendorDashboardScreen({ navigation }) {
  const { user } = useSelector((state) => state.auth);
  const [status, setStatus] = useState(null);
  const [stats, setStats] = useState({
    revenue: 0,
    activeProducts: 0,
    pendingOrders: 0,
    totalCustomers: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const loadDashboard = useCallback(async () => {
    try {
      setError(null);
      const statusData = await getVendorStatusAPI();
      setStatus(statusData);
      if (statusData?.status === 'approved') {
        const statsData = await getVendorStatsAPI();
        setStats(statsData || {});
      }
    } catch (err) {
      console.error('Error loading vendor dashboard:', err);
      setError(
        err.response?.data?.message || 'Failed to load vendor dashboard. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadDashboard();
    setRefreshing(false);
  }, [loadDashboard]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-bg p-4">
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text className="text-ink-muted text-sm font-medium mt-3">
          Loading vendor dashboard...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-bg p-4">
        <View
          style={CARD_SHADOW}
          className="w-full bg-surface-card rounded-xl border border-danger-border p-6 items-center"
        >
          <Ionicons name="alert-circle-outline" size={40} color={COLORS.danger} />
          <Text className="text-ink text-base font-bold mt-3 mb-1 text-center">
            Could not load dashboard
          </Text>
          <Text className="text-danger text-sm text-center mb-5">{error}</Text>
          <PrimaryButton
            title="Try Again"
            onPress={() => {
              setLoading(true);
              loadDashboard();
            }}
            className="px-6"
          />
        </View>
      </View>
    );
  }

  if (!status || status.status !== 'approved') {
    return (
      <View className="flex-1 items-center justify-center bg-surface-bg p-4">
        <View
          style={CARD_SHADOW}
          className="w-full bg-surface-card rounded-xl border border-surface-border p-6 items-center"
        >
          <Ionicons name="storefront-outline" size={40} color={COLORS.primary} />
          <Text className="text-ink text-base font-bold mt-3 mb-1 text-center">
            Store Not Approved Yet
          </Text>
          <Text className="text-ink-muted text-sm text-center mb-5">
            Your vendor account is currently not active.
          </Text>
          <PrimaryButton
            title="Back to Profile"
            onPress={() => navigation.goBack()}
            className="px-6"
          />
        </View>
      </View>
    );
  }

  const statItems = [
    {
      label: 'Total Revenue',
      value: `₹${Number(stats.revenue || 0).toFixed(2)}`,
      icon: 'cash-outline',
      iconBg: 'bg-success-soft border-success-border',
      iconColor: COLORS.success,
    },
    {
      label: 'Active Products',
      value: String(stats.activeProducts || 0),
      icon: 'cube-outline',
      iconBg: 'bg-primary-soft border-primary-border',
      iconColor: COLORS.primary,
    },
    {
      label: 'Pending Orders',
      value: String(stats.pendingOrders || 0),
      icon: 'time-outline',
      iconBg: 'bg-amber-100 border-amber-200',
      iconColor: '#b45309',
    },
    {
      label: 'Total Customers',
      value: String(stats.totalCustomers || 0),
      icon: 'people-outline',
      iconBg: 'bg-surface-bg border-surface-border',
      iconColor: COLORS.ink,
    },
  ];

  const actions = [
    {
      title: 'Add New Product',
      subtitle: 'List a new item in your store',
      icon: 'add-circle-outline',
      onPress: () => navigation.navigate('VendorProductForm'),
    },
    {
      title: 'My Products',
      subtitle: 'View, edit, or delete your listings',
      icon: 'pricetags-outline',
      onPress: () => navigation.navigate('VendorProducts'),
    },
    {
      title: 'Manage Orders',
      subtitle: 'View and fulfill incoming customer orders',
      icon: 'receipt-outline',
      onPress: () => navigation.navigate('VendorOrders'),
    },
  ];

  return (
    <ScrollView
      className="flex-1 bg-surface-bg"
      contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={[COLORS.primary]}
          tintColor={COLORS.primary}
        />
      }
    >
      {/* Portal Banner */}
      <View
        style={CARD_SHADOW}
        className="bg-surface-card rounded-xl border border-primary-border p-5 mb-4"
      >
        <View className="flex-row items-center mb-2">
          <View className="bg-primary-soft border border-primary-border px-2.5 py-0.5 rounded-full">
            <Text className="text-[11px] font-bold uppercase text-primary">
              Vendor Portal
            </Text>
          </View>
          <Text className="text-xs font-medium text-success ml-2">
            • Active Status
          </Text>
        </View>
        <Text className="text-2xl font-extrabold text-ink mb-1">
          Welcome back, {user?.name}
        </Text>
        <Text className="text-sm text-ink-muted">
          Managing{' '}
          <Text className="font-bold text-primary">{status.storeName}</Text>
        </Text>
      </View>

      {/* Stats Grid (2x2) */}
      <View className="flex-row flex-wrap justify-between mb-2">
        {statItems.map((item) => (
          <View
            key={item.label}
            style={[CARD_SHADOW, { width: '48.5%' }]}
            className="bg-surface-card rounded-xl border border-surface-border p-4 mb-3"
          >
            <View
              className={`w-10 h-10 rounded-lg border items-center justify-center mb-2.5 ${item.iconBg}`}
            >
              <Ionicons name={item.icon} size={20} color={item.iconColor} />
            </View>
            <Text className="text-xs font-medium text-ink-muted mb-1">
              {item.label}
            </Text>
            <Text className="text-xl font-extrabold text-ink">{item.value}</Text>
          </View>
        ))}
      </View>

      {/* Store Management */}
      <Text className="text-lg font-bold text-ink mb-3">Store Management</Text>
      {actions.map((action) => (
        <Pressable
          key={action.title}
          onPress={action.onPress}
          style={CARD_SHADOW}
          className="bg-surface-card rounded-xl border border-surface-border p-4 mb-3 flex-row items-center min-h-[68px]"
        >
          <View className="w-11 h-11 rounded-lg bg-primary-soft border border-primary-border items-center justify-center mr-3.5">
            <Ionicons name={action.icon} size={22} color={COLORS.primary} />
          </View>
          <View className="flex-1 pr-2">
            <Text className="text-base font-bold text-ink">{action.title}</Text>
            <Text className="text-xs text-ink-muted mt-0.5">{action.subtitle}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.muted} />
        </Pressable>
      ))}
    </ScrollView>
  );
}
