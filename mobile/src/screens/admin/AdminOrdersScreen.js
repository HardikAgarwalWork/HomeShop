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
import { getAllOrdersAPI, updateOrderStatusAPI } from '../../api/orders';
import PrimaryButton from '../../components/PrimaryButton';
import { CARD_SHADOW, COLORS } from '../../constants/theme';

const STATUS_OPTIONS = ['Pending', 'Shipped', 'Delivered'];

const STATUS_BADGES = {
  Delivered: {
    container: 'bg-success-soft border-success-border',
    text: 'text-success',
  },
  Shipped: {
    container: 'bg-primary-soft border-primary-border',
    text: 'text-primary',
  },
  Pending: {
    container: 'bg-amber-100 border-amber-200',
    text: 'text-amber-700',
  },
};

export default function AdminOrdersScreen() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [error, setError] = useState(null);

  const fetchOrders = useCallback(async () => {
    try {
      setError(null);
      const data = await getAllOrdersAPI();
      const sorted = [...data].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
      setOrders(sorted);
    } catch (err) {
      console.error('Error fetching admin orders:', err);
      setError(
        err.response?.data?.message || 'Failed to load orders. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchOrders();
    }, [fetchOrders])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchOrders();
    setRefreshing(false);
  }, [fetchOrders]);

  const confirmStatusChange = (order, nextStatus) => {
    if (order.status === nextStatus || updatingOrderId) return;

    Alert.alert(
      'Change Order Status',
      `Update Order #${order._id.slice(0, 8)}... status from "${order.status}" to "${nextStatus}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            setUpdatingOrderId(order._id);
            try {
              await updateOrderStatusAPI(order._id, nextStatus);
              await fetchOrders();
            } catch (err) {
              Alert.alert(
                'Update Failed',
                err.response?.data?.message || 'Failed to update order status.'
              );
            } finally {
              setUpdatingOrderId(null);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-bg p-4">
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text className="text-ink-muted text-sm font-medium mt-3">
          Loading all orders...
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
            Could not load orders
          </Text>
          <Text className="text-danger text-sm text-center mb-5">{error}</Text>
          <PrimaryButton
            title="Try Again"
            onPress={() => {
              setLoading(true);
              fetchOrders();
            }}
            className="px-6"
          />
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface-bg">
      <FlatList
        data={orders}
        keyExtractor={(item) => item._id}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
        renderItem={({ item: order }) => {
          const badge = STATUS_BADGES[order.status] || STATUS_BADGES.Pending;
          const isUpdating = updatingOrderId === order._id;

          return (
            <View
              style={CARD_SHADOW}
              className="bg-surface-card rounded-xl border border-surface-border p-4 mb-3"
            >
              <View className="flex-row justify-between items-start pb-3 border-b border-surface-border">
                <View className="flex-1 pr-3">
                  <Text className="text-xs font-semibold text-ink mb-0.5">
                    Order #{order._id?.slice(0, 8)}...
                  </Text>
                  <Text className="text-sm font-bold text-ink mb-0.5">
                    {order.userId?.name || 'Deleted User'}
                  </Text>
                  <Text className="text-xs text-ink-muted">
                    {new Date(order.createdAt).toLocaleDateString()} ·{' '}
                    {order.paymentMethod || 'COD'}
                  </Text>
                </View>

                <View className="items-end">
                  <Text className="text-base font-extrabold text-primary mb-1.5">
                    ₹{Number(order.totalAmount || 0).toFixed(2)}
                  </Text>
                  <View
                    className={`px-2.5 py-0.5 rounded-full border ${badge.container}`}
                  >
                    <Text className={`text-[11px] font-bold ${badge.text}`}>
                      {order.status}
                    </Text>
                  </View>
                </View>
              </View>

              <Text className="text-xs font-bold text-ink uppercase tracking-wider mt-3 mb-2">
                Update Status {isUpdating ? '(Saving...)' : ''}
              </Text>
              <View className="flex-row gap-2">
                {STATUS_OPTIONS.map((statusOption) => {
                  const isActive = order.status === statusOption;
                  return (
                    <Pressable
                      key={statusOption}
                      disabled={isActive || isUpdating}
                      onPress={() => confirmStatusChange(order, statusOption)}
                      className={`flex-1 min-h-[44px] rounded-lg border items-center justify-center ${
                        isActive
                          ? 'bg-primary border-primary'
                          : 'bg-surface-bg border-surface-border'
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          isActive
                            ? 'text-white'
                            : isUpdating
                            ? 'text-ink-muted/50'
                            : 'text-ink'
                        }`}
                      >
                        {statusOption}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View
            style={CARD_SHADOW}
            className="bg-surface-card rounded-xl border border-surface-border p-6 items-center mt-2"
          >
            <Ionicons name="receipt-outline" size={38} color={COLORS.muted} />
            <Text className="text-ink text-base font-bold mt-3 mb-1 text-center">
              No Orders Found
            </Text>
            <Text className="text-ink-muted text-sm text-center">
              No customer orders have been placed yet.
            </Text>
          </View>
        }
      />
    </View>
  );
}

