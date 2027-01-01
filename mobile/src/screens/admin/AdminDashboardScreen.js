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
import { getAdminStatsAPI } from '../../api/analytics';
import PrimaryButton from '../../components/PrimaryButton';
import { CARD_SHADOW, COLORS } from '../../constants/theme';

export default function AdminDashboardScreen({ navigation }) {
  const { user } = useSelector((state) => state.auth);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const loadStats = useCallback(async () => {
    try {
      setError(null);
      const data = await getAdminStatsAPI();
      setStats(
        data || { totalOrders: 0, totalProducts: 0, totalUsers: 0, totalRevenue: 0 }
      );
    } catch (err) {
      console.error('Error loading admin analytics:', err);
      setError(
        err.response?.data?.message || 'Failed to load admin metrics. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [loadStats])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  }, [loadStats]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-bg p-4">
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text className="text-ink-muted text-sm font-medium mt-3">
          Loading metrics...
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
            Could not load analytics
          </Text>
          <Text className="text-danger text-sm text-center mb-5">{error}</Text>
          <PrimaryButton
            title="Try Again"
            onPress={() => {
              setLoading(true);
              loadStats();
            }}
            className="px-6"
          />
        </View>
      </View>
    );
  }

  if (!stats) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-bg p-4">
        <View
          style={CARD_SHADOW}
          className="w-full bg-surface-card rounded-xl border border-surface-border p-6 items-center"
        >
          <Ionicons name="stats-chart-outline" size={40} color={COLORS.muted} />
          <Text className="text-ink text-base font-bold mt-3 mb-1 text-center">
            No Analytics Available
          </Text>
          <PrimaryButton title="Refresh" onPress={loadStats} className="px-6 mt-3" />
        </View>
      </View>
    );
  }

  const statCards = [
    { label: 'Total Orders', value: String(stats.totalOrders || 0) },
    { label: 'Total Products', value: String(stats.totalProducts || 0) },
    { label: 'Total Users', value: String(stats.totalUsers || 0) },
    { label: 'Total Revenue', value: `₹${Number(stats.totalRevenue || 0).toFixed(2)}` },
  ];

  const controls = [
    {
      title: 'Add Product',
      subtitle: 'Create a product and assign to a vendor',
      icon: 'add-circle-outline',
      onPress: () => navigation.navigate('AdminProductForm'),
    },
    {
      title: 'Manage Products',
      subtitle: 'View, edit, or delete catalog items',
      icon: 'cube-outline',
      onPress: () => navigation.navigate('AdminProducts'),
    },
    {
      title: 'Manage Orders',
      subtitle: 'Inspect all orders and update status',
      icon: 'receipt-outline',
      onPress: () => navigation.navigate('AdminOrders'),
    },
    {
      title: 'Users Directory',
      subtitle: 'View all registered users and roles',
      icon: 'people-outline',
      onPress: () => navigation.navigate('AdminUsers'),
    },
    {
      title: 'Vendor Applications',
      subtitle: 'Review, approve, or reject pending stores',
      icon: 'storefront-outline',
      onPress: () => navigation.navigate('AdminVendors'),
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
      {/* Header Banner */}
      <View
        style={CARD_SHADOW}
        className="bg-surface-card rounded-xl border border-primary-border p-5 mb-4"
      >
        <View className="self-start bg-primary-soft border border-primary-border px-2.5 py-0.5 rounded-full mb-2">
          <Text className="text-[11px] font-bold uppercase text-primary">
            Admin Portal
          </Text>
        </View>
        <Text className="text-2xl font-extrabold text-ink mb-1">
          Admin Dashboard
        </Text>
        <Text className="text-sm text-ink-muted">
          Welcome back,{' '}
          <Text className="font-bold text-ink">{user?.name}</Text>
        </Text>
      </View>

      {/* Analytics 2x2 Grid */}
      <View className="flex-row flex-wrap justify-between mb-2">
        {statCards.map((card) => (
          <View
            key={card.label}
            style={[CARD_SHADOW, { width: '48.5%' }]}
            className="bg-surface-card rounded-xl border border-surface-border p-4 mb-3 items-center"
          >
            <Text className="text-xs font-medium text-ink-muted mb-1.5 text-center">
              {card.label}
            </Text>
            <Text className="text-2xl font-extrabold text-primary text-center">
              {card.value}
            </Text>
          </View>
        ))}
      </View>

      {/* Administrative Controls */}
      <Text className="text-lg font-bold text-ink mb-3">
        Administrative Controls
      </Text>
      {controls.map((item) => (
        <Pressable
          key={item.title}
          onPress={item.onPress}
          style={CARD_SHADOW}
          className="bg-surface-card rounded-xl border border-surface-border p-4 mb-3 flex-row items-center min-h-[68px]"
        >
          <View className="w-11 h-11 rounded-lg bg-primary-soft border border-primary-border items-center justify-center mr-3.5">
            <Ionicons name={item.icon} size={22} color={COLORS.primary} />
          </View>
          <View className="flex-1 pr-2">
            <Text className="text-base font-bold text-ink">{item.title}</Text>
            <Text className="text-xs text-ink-muted mt-0.5">{item.subtitle}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.muted} />
        </Pressable>
      ))}
    </ScrollView>
  );
}
