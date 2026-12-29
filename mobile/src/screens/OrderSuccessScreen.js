import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

export default function OrderSuccessScreen({ route, navigation }) {
  const order = route.params?.order;

  return (
    <View className="flex-1 bg-white items-center justify-center p-6">
      <View className="w-20 h-20 rounded-full bg-green-100 items-center justify-center mb-5">
        <Text className="text-4xl text-green-600 font-bold">✓</Text>
      </View>

      <Text className="text-2xl font-extrabold text-gray-900 text-center mb-2">
        Order Placed!
      </Text>
      <Text className="text-sm text-gray-500 text-center mb-6">
        Thank you for shopping with Home Shop. Your order has been confirmed.
      </Text>

      {order && (
        <View className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 mb-6">
          <Text className="text-xs text-gray-500 mb-1">
            Order ID: <Text className="font-semibold text-gray-900">{order._id}</Text>
          </Text>
          <Text className="text-xs text-gray-500 mb-1">
            Payment Method:{' '}
            <Text className="font-semibold text-gray-900">{order.paymentMethod}</Text>
          </Text>
          <Text className="text-sm text-gray-700 mt-1">
            Total Paid:{' '}
            <Text className="font-bold text-blue-600">
              ₹{Number(order.totalAmount || 0).toFixed(2)}
            </Text>
          </Text>
        </View>
      )}

      <TouchableOpacity
        onPress={() => navigation.navigate('MainTabs', { screen: 'Profile' })}
        className="w-full bg-blue-600 py-3.5 rounded-xl items-center mb-3"
      >
        <Text className="text-white font-bold text-base">View My Orders</Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => navigation.navigate('MainTabs', { screen: 'Home' })}
        className="w-full bg-gray-100 py-3.5 rounded-xl items-center"
      >
        <Text className="text-gray-800 font-semibold text-base">
          Continue Shopping
        </Text>
      </TouchableOpacity>
    </View>
  );
}
