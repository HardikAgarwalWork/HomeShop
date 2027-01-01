import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import {
  getVendorOrdersAPI,
  updateVendorOrderStatusAPI,
} from '../../api/orders';
import PrimaryButton from '../../components/PrimaryButton';
import { CARD_SHADOW, COLORS } from '../../constants/theme';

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

export default function VendorOrdersScreen() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingKey, setUpdatingKey] = useState(null);
  const [error, setError] = useState(null);

  const fetchOrders = useCallback(async () => {
    try {
      setError(null);
      const data = await getVendorOrdersAPI();
      const sorted = [...data].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
      setOrders(sorted);
    } catch (err) {
      console.error('Error fetching vendor orders:', err);
      setError(
        err.response?.data?.message || 'Failed to load vendor orders. Please try again.'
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

  const handleUpdateStatus = async (orderId, nextStatus) => {
    const key = `${orderId}:${nextStatus}`;
    setUpdatingKey(key);
    try {
      await updateVendorOrderStatusAPI(orderId, nextStatus);
      Alert.alert('Success', `Order marked as ${nextStatus}.`);
      await fetchOrders();
    } catch (err) {
      Alert.alert(
        'Update Failed',
        err.response?.data?.message || 'Error updating status.'
      );
    } finally {
      setUpdatingKey(null);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-bg p-4">
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text className="text-ink-muted text-sm font-medium mt-3">
          Loading vendor orders...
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
          const items = Array.isArray(order.items) ? order.items : [];
          const isDelivered =
            items.length > 0 && items.every((i) => i.status === 'Delivered');
          const isShipped =
            items.length > 0 &&
            items.every((i) => i.status === 'Shipped' || i.status === 'Delivered');
          const visualStatus = isDelivered
            ? 'Delivered'
            : isShipped
            ? 'Shipped'
            : 'Pending';
          const statusStyle = STATUS_BADGES[visualStatus] || STATUS_BADGES.Pending;

          const isThisOrderBusy = Boolean(
            updatingKey && updatingKey.startsWith(`${order._id}:`)
          );
          const shippingLoading = updatingKey === `${order._id}:Shipped`;
          const deliveredLoading = updatingKey === `${order._id}:Delivered`;

          return (
            <View
              style={CARD_SHADOW}
              className="bg-surface-card rounded-xl border border-surface-border p-4 mb-3"
            >
              {/* Header: Order, Customer, Payout, Status */}
              <View className="flex-row justify-between items-start pb-3 border-b border-surface-border">
                <View className="flex-1 pr-3">
                  <Text className="text-xs font-semibold text-ink mb-0.5" numberOfLines={1}>
                    Order #{order._id}
                  </Text>
                  <Text className="text-xs text-ink-muted mb-0.5" numberOfLines={1}>
                    Customer: {order.user?.name || 'Customer'}
                    {order.user?.email ? ` (${order.user.email})` : ''}
                  </Text>
                  <Text className="text-xs text-ink-muted">
                    Placed on {new Date(order.createdAt).toLocaleDateString()}
                  </Text>
                </View>

                <View className="items-end">
                  <Text className="text-base font-extrabold text-success mb-1.5">
                    ₹{Number(order.totalAmount || 0).toFixed(2)}
                  </Text>
                  <View
                    className={`px-2.5 py-0.5 rounded-full border ${statusStyle.container}`}
                  >
                    <Text className={`text-[11px] font-bold ${statusStyle.text}`}>
                      {visualStatus}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Vendor Items */}
              <View className="py-3 border-b border-surface-border">
                <Text className="text-xs font-bold text-ink uppercase tracking-wider mb-2">
                  Items to Fulfill ({items.length})
                </Text>
                {items.map((item, idx) => {
                  const variantText = [
                    item.selectedSize ? `Size: ${item.selectedSize}` : null,
                    item.selectedColor ? `Color: ${item.selectedColor}` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ');
                  const itemStyle =
                    STATUS_BADGES[item.status] || STATUS_BADGES.Pending;

                  return (
                    <View
                      key={`${item._id || item.productId || 'item'}-${idx}`}
                      className="bg-surface-bg border border-surface-border rounded-lg p-2.5 mb-2 flex-row justify-between items-center"
                    >
                      <View className="flex-1 pr-2">
                        <Text className="text-sm font-semibold text-ink">
                          {item.qty}× {item.name}
                        </Text>
                        {variantText ? (
                          <Text className="text-xs text-ink-muted mt-0.5">
                            {variantText}
                          </Text>
                        ) : null}
                      </View>
                      <View className="items-end">
                        <Text className="text-xs font-bold text-ink mb-1">
                          ₹{(Number(item.price || 0) * (item.qty || 1)).toFixed(2)}
                        </Text>
                        <View
                          className={`px-2 py-0.5 rounded-full border ${itemStyle.container}`}
                        >
                          <Text className={`text-[10px] font-bold ${itemStyle.text}`}>
                            {item.status || 'Pending'}
                          </Text>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>

              {/* Address */}
              {order.address ? (
                <View className="py-3 border-b border-surface-border">
                  <Text className="text-xs font-bold text-ink uppercase tracking-wider mb-1">
                    Shipping To
                  </Text>
                  <Text className="text-xs text-ink-muted leading-5">
                    {order.address.fullName ? `${order.address.fullName}, ` : ''}
                    {order.address.street}, {order.address.city} -{' '}
                    {order.address.postalCode}, {order.address.country}
                  </Text>
                </View>
              ) : null}

              {/* Status Action Buttons (Forward-Only) */}
              <View className="flex-row gap-2.5 pt-3">
                <PrimaryButton
                  title="Mark Shipped"
                  loading={shippingLoading}
                  disabled={visualStatus !== 'Pending' || isThisOrderBusy}
                  onPress={() => handleUpdateStatus(order._id, 'Shipped')}
                  className="flex-1"
                />
                <PrimaryButton
                  title="Mark Delivered"
                  variant="success"
                  loading={deliveredLoading}
                  disabled={visualStatus === 'Delivered' || isThisOrderBusy}
                  onPress={() => handleUpdateStatus(order._id, 'Delivered')}
                  className="flex-1"
                />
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
              No Orders Yet
            </Text>
            <Text className="text-ink-muted text-sm text-center">
              You don't have any incoming store orders yet.
            </Text>
          </View>
        }
      />
    </View>
  );
}
