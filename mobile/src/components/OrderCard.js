import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CARD_SHADOW, COLORS } from '../constants/theme';

const STATUS_STYLES = {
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

export default function OrderCard({ order }) {
  const [expanded, setExpanded] = useState(false);
  const statusStyle = STATUS_STYLES[order.status] || STATUS_STYLES.Pending;
  const placedDate = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString()
    : 'N/A';

  return (
    <Pressable
      onPress={() => setExpanded((prev) => !prev)}
      style={CARD_SHADOW}
      className="bg-surface-card rounded-xl border border-surface-border p-4 mb-3"
    >
      <View className="flex-row justify-between items-start">
        <View className="flex-1 pr-3">
          <Text className="text-xs font-semibold text-ink mb-0.5" numberOfLines={1}>
            Order #{order._id}
          </Text>
          <Text className="text-xs text-ink-muted mb-1.5">
            Placed on {placedDate} · {order.paymentMethod || 'COD'}
          </Text>
          <Text className="text-base font-extrabold text-primary">
            ₹{Number(order.totalAmount || 0).toFixed(2)}
          </Text>
        </View>

        <View className="items-end">
          <View className={`px-3 py-1 rounded-full border ${statusStyle.container}`}>
            <Text className={`text-xs font-bold ${statusStyle.text}`}>
              {order.status || 'Pending'}
            </Text>
          </View>
          <View className="flex-row items-center mt-2">
            <Text className="text-xs font-medium text-ink-muted mr-1">
              {expanded ? 'Hide details' : 'View details'}
            </Text>
            <Ionicons
              name={expanded ? 'chevron-up' : 'chevron-down'}
              size={14}
              color={COLORS.muted}
            />
          </View>
        </View>
      </View>

      {expanded && (
        <View className="mt-3 pt-3 border-t border-surface-border">
          <Text className="text-xs font-bold text-ink uppercase tracking-wider mb-2">
            Items ({order.items?.length || 0})
          </Text>
          {(order.items || []).map((item, idx) => {
            const itemStyle = STATUS_STYLES[item.status] || STATUS_STYLES.Pending;
            return (
              <View
                key={`${item._id || item.productId || 'item'}-${idx}`}
                className="flex-row justify-between items-center py-2 border-b border-surface-border"
              >
                <View className="flex-1 pr-2">
                  <Text className="text-sm text-ink font-semibold" numberOfLines={1}>
                    {item.name || 'Product'}
                  </Text>
                  {item.selectedSize || item.selectedColor ? (
                    <Text className="text-xs text-ink-muted mt-0.5">
                      {[
                        item.selectedSize ? `Size: ${item.selectedSize}` : null,
                        item.selectedColor ? `Color: ${item.selectedColor}` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  ) : null}
                  <Text className="text-xs text-ink-muted mt-0.5">
                    Qty: {item.qty} × ₹{Number(item.price || 0).toFixed(2)}
                  </Text>
                </View>
                <View className={`px-2.5 py-0.5 rounded-full border ${itemStyle.container}`}>
                  <Text className={`text-[11px] font-semibold ${itemStyle.text}`}>
                    {item.status || 'Pending'}
                  </Text>
                </View>
              </View>
            );
          })}

          {order.address && (
            <View className="mt-3">
              <Text className="text-xs font-bold text-ink uppercase tracking-wider mb-1">
                Shipping Address
              </Text>
              <Text className="text-xs text-ink-muted leading-5">
                {order.address.fullName}
              </Text>
              <Text className="text-xs text-ink-muted leading-5">
                {order.address.street}, {order.address.city} - {order.address.postalCode}
              </Text>
              <Text className="text-xs text-ink-muted leading-5">
                {order.address.country}
              </Text>
            </View>
          )}

          {order.paymentId ? (
            <Text className="text-[11px] text-ink-muted mt-2">
              Payment Ref: {order.paymentId}
            </Text>
          ) : null}
        </View>
      )}
    </Pressable>
  );
}
