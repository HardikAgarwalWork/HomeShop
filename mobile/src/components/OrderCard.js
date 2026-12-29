import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

const STATUS_STYLES = {
  Delivered: { bg: 'bg-green-100', text: 'text-green-700' },
  Shipped: { bg: 'bg-blue-100', text: 'text-blue-700' },
  Pending: { bg: 'bg-amber-100', text: 'text-amber-700' },
};

export default function OrderCard({ order }) {
  const [expanded, setExpanded] = useState(false);
  const statusStyle = STATUS_STYLES[order.status] || STATUS_STYLES.Pending;
  const placedDate = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString()
    : 'N/A';

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => setExpanded((prev) => !prev)}
      className="bg-white rounded-xl border border-gray-200 p-4 mb-3"
    >
      <View className="flex-row justify-between items-start">
        <View className="flex-1 pr-3">
          <Text className="text-xs text-gray-500 mb-0.5" numberOfLines={1}>
            Order #{order._id}
          </Text>
          <Text className="text-xs text-gray-500 mb-1.5">
            Placed on {placedDate} · {order.paymentMethod || 'COD'}
          </Text>
          <Text className="text-base font-bold text-blue-600">
            ₹{Number(order.totalAmount || 0).toFixed(2)}
          </Text>
        </View>

        <View className="items-end">
          <View className={`px-3 py-1 rounded-full ${statusStyle.bg}`}>
            <Text className={`text-xs font-semibold ${statusStyle.text}`}>
              {order.status || 'Pending'}
            </Text>
          </View>
          <Text className="text-xs text-gray-400 mt-2">
            {expanded ? 'Hide details ▲' : 'View details ▼'}
          </Text>
        </View>
      </View>

      {expanded && (
        <View className="mt-3 pt-3 border-t border-gray-100">
          <Text className="text-xs font-semibold text-gray-700 uppercase mb-2">
            Items ({order.items?.length || 0})
          </Text>
          {(order.items || []).map((item, idx) => {
            const itemStyle = STATUS_STYLES[item.status] || STATUS_STYLES.Pending;
            return (
              <View
                key={`${item._id || item.productId || 'item'}-${idx}`}
                className="flex-row justify-between items-center py-1.5 border-b border-gray-50"
              >
                <View className="flex-1 pr-2">
                  <Text className="text-sm text-gray-800 font-medium" numberOfLines={1}>
                    {item.name || 'Product'}
                  </Text>
                  {(item.selectedSize || item.selectedColor) ? (
                    <Text className="text-xs text-gray-500">
                      {[
                        item.selectedSize ? `Size: ${item.selectedSize}` : null,
                        item.selectedColor ? `Color: ${item.selectedColor}` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  ) : null}
                  <Text className="text-xs text-gray-500">
                    Qty: {item.qty} × ₹{Number(item.price || 0).toFixed(2)}
                  </Text>
                </View>
                <View className={`px-2 py-0.5 rounded-full ${itemStyle.bg}`}>
                  <Text className={`text-[11px] font-medium ${itemStyle.text}`}>
                    {item.status || 'Pending'}
                  </Text>
                </View>
              </View>
            );
          })}

          {order.address && (
            <View className="mt-3">
              <Text className="text-xs font-semibold text-gray-700 uppercase mb-1">
                Shipping Address
              </Text>
              <Text className="text-xs text-gray-600">
                {order.address.fullName}
              </Text>
              <Text className="text-xs text-gray-600">
                {order.address.street}, {order.address.city} - {order.address.postalCode}
              </Text>
              <Text className="text-xs text-gray-600">{order.address.country}</Text>
            </View>
          )}

          {order.paymentId ? (
            <Text className="text-[11px] text-gray-400 mt-2">
              Payment Ref: {order.paymentId}
            </Text>
          ) : null}
        </View>
      )}
    </TouchableOpacity>
  );
}
