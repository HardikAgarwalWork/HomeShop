import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import { createOrderAPI } from '../api/orders';
import PrimaryButton from '../components/PrimaryButton';
import { CARD_SHADOW, COLORS } from '../constants/theme';
import { clearCart } from '../redux/cartSlice';

const ADDRESS_FIELDS = [
  { key: 'fullName', label: 'Full Name *', placeholder: 'Enter recipient name' },
  { key: 'street', label: 'Street Address *', placeholder: 'House no., street, area' },
  { key: 'city', label: 'City *', placeholder: 'Enter city' },
  { key: 'postalCode', label: 'Postal Code *', placeholder: 'e.g. 227816', keyboardType: 'numeric' },
  { key: 'country', label: 'Country *', placeholder: 'Enter country' },
];

export default function CheckoutScreen({ navigation }) {
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const { user } = useSelector((state) => state.auth);
  const { cartItems, loading: cartLoading } = useSelector((state) => state.cart);

  const [address, setAddress] = useState({
    fullName: user?.name || '',
    street: '',
    city: '',
    postalCode: '',
    country: 'India',
  });
  const [focusedField, setFocusedField] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const totalAmount = cartItems.reduce(
    (sum, item) => sum + Number(item.price || 0) * (item.qty || 1),
    0
  );

  const updateField = (key, value) => {
    if (error) setError(null);
    setAddress((prev) => ({ ...prev, [key]: value }));
  };

  const handlePlaceOrder = async () => {
    if (loading) return;

    if (cartItems.length === 0) {
      setError('Your cart is empty. Please add items before placing an order.');
      return;
    }

    const trimmedAddress = {
      fullName: address.fullName.trim(),
      street: address.street.trim(),
      city: address.city.trim(),
      postalCode: address.postalCode.trim(),
      country: address.country.trim(),
    };

    const hasMissingField = Object.values(trimmedAddress).some((val) => !val);
    if (hasMissingField) {
      const msg = 'Please fill in all shipping address fields.';
      setError(msg);
      Alert.alert('Missing Details', msg);
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const createdOrder = await createOrderAPI({
        items: cartItems.map((item) => ({
          productId: item.productId,
          qty: item.qty,
          selectedSize: item.selectedSize || null,
          selectedColor: item.selectedColor || null,
        })),
        address: trimmedAddress,
      });

      dispatch(clearCart());
      navigation.replace('OrderSuccess', { order: createdOrder });
    } catch (err) {
      console.error('Order placement failed:', err);
      const msg =
        err.response?.data?.message || 'Unable to place your order. Please try again.';
      setError(msg);
      Alert.alert('Order Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  if (cartLoading && cartItems.length === 0) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-bg p-4">
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text className="text-ink-muted text-sm font-medium mt-3">
          Preparing checkout...
        </Text>
      </View>
    );
  }

  if (cartItems.length === 0) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-bg p-4">
        <View
          style={CARD_SHADOW}
          className="w-full bg-surface-card rounded-xl border border-surface-border p-6 items-center"
        >
          <View className="w-16 h-16 rounded-full bg-primary-soft border border-primary-border items-center justify-center mb-4">
            <Ionicons name="bag-outline" size={32} color={COLORS.primary} />
          </View>
          <Text className="text-xl font-bold text-ink mb-1.5 text-center">
            Nothing to Checkout
          </Text>
          <Text className="text-sm text-ink-muted text-center mb-6 leading-5">
            Your cart is currently empty. Add items before checking out.
          </Text>
          <PrimaryButton
            title="Start Shopping"
            onPress={() => navigation.navigate('MainTabs', { screen: 'Shop' })}
            className="px-6"
          />
        </View>
      </View>
    );
  }

  const bottomBarPadding = Math.max(insets.bottom, 12);

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-surface-bg"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 108 + insets.bottom,
        }}
      >
        {error ? (
          <View className="mb-4 px-4 py-3 bg-danger-soft border border-danger-border rounded-xl flex-row items-center">
            <Ionicons name="alert-circle-outline" size={20} color={COLORS.danger} />
            <Text className="text-xs font-semibold text-danger ml-2.5 flex-1">
              {error}
            </Text>
          </View>
        ) : null}

        {/* Shipping Address Form */}
        <View
          style={CARD_SHADOW}
          className="bg-surface-card rounded-xl border border-surface-border p-4 mb-4"
        >
          <Text className="text-base font-bold text-ink mb-3">
            Shipping Address
          </Text>
          {ADDRESS_FIELDS.map((field) => {
            const isFocused = focusedField === field.key;
            return (
              <View key={field.key} className="mb-3">
                <Text className="text-xs font-semibold text-ink mb-1.5">
                  {field.label}
                </Text>
                <TextInput
                  className={`bg-surface-card min-h-[44px] px-3.5 py-2.5 rounded-lg border text-ink text-sm ${
                    isFocused ? 'border-primary' : 'border-surface-border'
                  }`}
                  placeholder={field.placeholder}
                  placeholderTextColor={COLORS.muted}
                  value={address[field.key]}
                  onChangeText={(text) => updateField(field.key, text)}
                  onFocus={() => setFocusedField(field.key)}
                  onBlur={() => setFocusedField(null)}
                  keyboardType={field.keyboardType || 'default'}
                  editable={!loading}
                />
              </View>
            );
          })}
        </View>

        {/* Cash on Delivery Card */}
        <View
          style={CARD_SHADOW}
          className="bg-surface-card rounded-xl border border-surface-border p-4 mb-4"
        >
          <Text className="text-base font-bold text-ink mb-3">
            Payment Method
          </Text>

          <View className="p-3.5 rounded-xl border border-success bg-success-soft flex-row items-center">
            <View className="w-9 h-9 rounded-lg bg-success items-center justify-center mr-3">
              <Ionicons name="cash-outline" size={20} color="#ffffff" />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-bold text-ink">
                Cash on Delivery (COD)
              </Text>
              <Text className="text-xs text-ink-muted mt-0.5">
                Pay in cash when your order is delivered
              </Text>
            </View>
            <Ionicons name="checkmark-circle" size={22} color={COLORS.success} />
          </View>
        </View>

        {/* Order Summary Card */}
        <View
          style={CARD_SHADOW}
          className="bg-surface-card rounded-xl border border-surface-border p-4"
        >
          <Text className="text-base font-bold text-ink mb-2">
            Order Summary
          </Text>
          {cartItems.map((item, idx) => {
            const variantLabel = [
              item.selectedSize ? `Size: ${item.selectedSize}` : null,
              item.selectedColor ? `Color: ${item.selectedColor}` : null,
            ]
              .filter(Boolean)
              .join(' · ');

            return (
              <View
                key={`${item.productId}-${item.selectedSize || 'nosize'}-${item.selectedColor || 'nocolor'}-${idx}`}
                className="flex-row justify-between py-2 border-b border-surface-border"
              >
                <View className="flex-1 pr-3">
                  <Text className="text-sm font-medium text-ink" numberOfLines={1}>
                    {item.name} × {item.qty}
                  </Text>
                  {variantLabel ? (
                    <Text className="text-xs text-ink-muted mt-0.5">
                      {variantLabel}
                    </Text>
                  ) : null}
                </View>
                <Text className="text-sm font-semibold text-ink">
                  ₹{(Number(item.price || 0) * (item.qty || 1)).toFixed(2)}
                </Text>
              </View>
            );
          })}
          <View className="flex-row justify-between items-center pt-3 mt-1">
            <Text className="text-sm font-bold text-ink">Total Amount</Text>
            <Text className="text-lg font-extrabold text-primary">
              ₹{totalAmount.toFixed(2)}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Fixed Bottom Place Order Button */}
      <View
        style={{ paddingBottom: bottomBarPadding }}
        className="absolute bottom-0 left-0 right-0 bg-surface-card border-t border-surface-border px-4 pt-3"
      >
        <PrimaryButton
          title={`Place Order · ₹${totalAmount.toFixed(2)}`}
          onPress={handlePlaceOrder}
          loading={loading}
          className="min-h-[48px]"
          textClassName="text-base"
        />
      </View>
    </KeyboardAvoidingView>
  );
}
