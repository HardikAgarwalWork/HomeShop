import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { createOrderAPI } from '../api/orders';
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
  const { user } = useSelector((state) => state.auth);
  const cartItems = useSelector((state) => state.cart.cartItems);

  const [address, setAddress] = useState({
    fullName: user?.name || '',
    street: '',
    city: '',
    postalCode: '',
    country: 'India',
  });
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [loading, setLoading] = useState(false);

  const totalAmount = cartItems.reduce(
    (sum, item) => sum + Number(item.price || 0) * (item.qty || 1),
    0
  );

  const updateField = (key, value) => {
    setAddress((prev) => ({ ...prev, [key]: value }));
  };

  const handlePlaceOrder = async () => {
    if (loading) return;

    if (cartItems.length === 0) {
      Alert.alert('Cart Empty', 'Please add items before placing an order.');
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
      Alert.alert('Missing Details', 'Please fill in all shipping address fields.');
      return;
    }

    const paymentId =
      paymentMethod === 'COD'
        ? `COD_${Date.now()}`
        : `bypass_txn_${Date.now()}`;

    setLoading(true);
    try {
      const createdOrder = await createOrderAPI({
        items: cartItems.map((item) => ({
          productId: item.productId,
          qty: item.qty,
          selectedSize: item.selectedSize || null,
          selectedColor: item.selectedColor || null,
        })),
        totalAmount,
        address: trimmedAddress,
        paymentId,
      });

      dispatch(clearCart());
      navigation.replace('OrderSuccess', { order: createdOrder });
    } catch (error) {
      console.error('Order placement failed:', error);
      Alert.alert(
        'Order Failed',
        error.response?.data?.message || 'Unable to place your order. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-gray-50"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        {/* Shipping Address Form */}
        <View className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
          <Text className="text-base font-bold text-gray-900 mb-3">
            Shipping Address
          </Text>
          {ADDRESS_FIELDS.map((field) => (
            <View key={field.key} className="mb-3">
              <Text className="text-xs font-semibold text-gray-700 mb-1">
                {field.label}
              </Text>
              <TextInput
                className="bg-gray-100 px-3.5 py-3 rounded-lg text-gray-900 text-sm"
                placeholder={field.placeholder}
                value={address[field.key]}
                onChangeText={(text) => updateField(field.key, text)}
                keyboardType={field.keyboardType || 'default'}
              />
            </View>
          ))}
        </View>

        {/* Payment Method */}
        <View className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
          <Text className="text-base font-bold text-gray-900 mb-3">
            Payment Method
          </Text>

          {[
            {
              id: 'COD',
              title: 'Cash on Delivery (COD)',
              subtitle: 'Pay when your order arrives',
            },
          ].map((option) => {
            const selected = paymentMethod === option.id;
            return (
              <TouchableOpacity
                key={option.id}
                onPress={() => setPaymentMethod(option.id)}
                className={`p-3.5 rounded-xl border mb-2.5 flex-row items-center ${selected
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-200 bg-white'
                  }`}
              >
                <View
                  className={`w-5 h-5 rounded-full border-2 items-center justify-center mr-3 ${selected ? 'border-blue-600' : 'border-gray-400'
                    }`}
                >
                  {selected ? (
                    <View className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                  ) : null}
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-bold text-gray-900">
                    {option.title}
                  </Text>
                  <Text className="text-xs text-gray-500 mt-0.5">
                    {option.subtitle}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Order Summary */}
        <View className="bg-white rounded-xl border border-gray-200 p-4">
          <Text className="text-base font-bold text-gray-900 mb-2">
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
                className="flex-row justify-between py-1.5 border-b border-gray-100"
              >
                <View className="flex-1 pr-2">
                  <Text className="text-xs text-gray-700" numberOfLines={1}>
                    {item.name} × {item.qty}
                  </Text>
                  {variantLabel ? (
                    <Text className="text-[11px] text-gray-400">{variantLabel}</Text>
                  ) : null}
                </View>
                <Text className="text-xs font-semibold text-gray-900">
                  ₹{(Number(item.price || 0) * (item.qty || 1)).toFixed(2)}
                </Text>
              </View>
            );
          })}
          <View className="flex-row justify-between items-center pt-3 mt-1">
            <Text className="text-sm font-bold text-gray-900">Total Amount</Text>
            <Text className="text-lg font-extrabold text-blue-600">
              ₹{totalAmount.toFixed(2)}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Place Order Button */}
      <View className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-5 py-3.5">
        <TouchableOpacity
          onPress={handlePlaceOrder}
          disabled={loading}
          className={`py-3.5 rounded-xl items-center ${loading ? 'bg-blue-400' : 'bg-blue-600'
            }`}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className="text-white font-bold text-base">
              Place Order · ₹{totalAmount.toFixed(2)}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}
