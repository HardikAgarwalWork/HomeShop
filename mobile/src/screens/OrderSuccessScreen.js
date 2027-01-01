import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PrimaryButton from '../components/PrimaryButton';
import { CARD_SHADOW, COLORS } from '../constants/theme';

export default function OrderSuccessScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const order = route.params?.order || null;
  const error = route.params?.error || null;
  const isLoading = Boolean(route.params?.loading);
  const [secondaryPressed, setSecondaryPressed] = useState(false);

  if (isLoading) {
    return (
      <View className="flex-1 bg-surface-bg items-center justify-center p-4">
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text className="text-ink-muted text-sm font-medium mt-3">
          Confirming your order...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View className="flex-1 bg-surface-bg items-center justify-center p-4">
        <View
          style={CARD_SHADOW}
          className="w-full bg-surface-card rounded-xl border border-danger-border p-6 items-center"
        >
          <Ionicons name="alert-circle-outline" size={44} color={COLORS.danger} />
          <Text className="text-xl font-bold text-ink text-center mt-3 mb-1.5">
            Order Confirmation Issue
          </Text>
          <Text className="text-sm text-danger text-center mb-6">{error}</Text>
          <PrimaryButton
            title="View My Orders"
            onPress={() => navigation.navigate('MainTabs', { screen: 'Profile' })}
            className="w-full min-h-[48px]"
            textClassName="text-base"
          />
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-surface-bg"
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: 'center',
        padding: 16,
        paddingBottom: Math.max(insets.bottom, 16),
      }}
    >
      <View
        style={CARD_SHADOW}
        className="w-full bg-surface-card rounded-xl border border-surface-border p-6 items-center"
      >
        {/* Green Tick */}
        <View className="w-20 h-20 rounded-full bg-success-soft border border-success-border items-center justify-center mb-5">
          <Ionicons name="checkmark" size={42} color={COLORS.success} />
        </View>

        <Text className="text-2xl font-extrabold text-success text-center mb-2">
          Order Placed!
        </Text>
        <Text className="text-sm text-ink-muted text-center mb-6 leading-5">
          Thank you for shopping with HomeShop. Your Cash on Delivery order has been confirmed.
        </Text>

        {order ? (
          <View className="w-full bg-surface-bg border border-surface-border rounded-xl p-4 mb-6">
            <View className="flex-row justify-between items-center mb-2">
              <Text className="text-xs text-ink-muted">Order ID</Text>
              <Text
                className="text-xs font-semibold text-ink max-w-[65%]"
                numberOfLines={1}
              >
                {order._id}
              </Text>
            </View>
            <View className="flex-row justify-between items-center mb-2">
              <Text className="text-xs text-ink-muted">Payment Method</Text>
              <View className="bg-success-soft border border-success-border px-2.5 py-0.5 rounded-full">
                <Text className="text-[11px] font-bold text-success">
                  {order.paymentMethod || 'COD'}
                </Text>
              </View>
            </View>
            <View className="flex-row justify-between items-center pt-2 border-t border-surface-border">
              <Text className="text-sm font-bold text-ink">Total Amount</Text>
              <Text className="text-base font-extrabold text-primary">
                ₹{Number(order.totalAmount || 0).toFixed(2)}
              </Text>
            </View>
          </View>
        ) : (
          <View className="w-full bg-surface-bg border border-surface-border rounded-xl p-4 mb-6 items-center">
            <Text className="text-xs text-ink-muted text-center">
              You can track your latest order status in your Profile.
            </Text>
          </View>
        )}

        <PrimaryButton
          title="Continue Shopping"
          onPress={() => navigation.navigate('MainTabs', { screen: 'Shop' })}
          className="w-full min-h-[48px] mb-3"
          textClassName="text-base"
        />

        <Pressable
          onPress={() => navigation.navigate('MainTabs', { screen: 'Profile' })}
          onPressIn={() => setSecondaryPressed(true)}
          onPressOut={() => setSecondaryPressed(false)}
          className={`w-full min-h-[48px] rounded-lg border border-surface-border items-center justify-center ${
            secondaryPressed ? 'bg-surface-bg' : 'bg-surface-card'
          }`}
        >
          <Text className="text-ink font-semibold text-base">
            View My Orders
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
