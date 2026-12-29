import React from 'react';
import {
  Alert,
  FlatList,
  Image,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import {
  clearCart,
  removeFromCart,
  updateQuantity,
} from '../redux/cartSlice';

const getItemKey = (item, index) =>
  `${item.productId}-${item.selectedSize || 'nosize'}-${item.selectedColor || 'nocolor'}-${index}`;

export default function CartScreen({ navigation }) {
  const dispatch = useDispatch();
  const cartItems = useSelector((state) => state.cart.cartItems);

  const totalItems = cartItems.reduce((sum, item) => sum + (item.qty || 1), 0);
  const totalPrice = cartItems.reduce(
    (sum, item) => sum + Number(item.price || 0) * (item.qty || 1),
    0
  );

  const handleQtyChange = (item, nextQty) => {
    if (nextQty <= 0) {
      Alert.alert(
        'Remove Item',
        `Remove ${item.name} from your cart?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Remove',
            style: 'destructive',
            onPress: () =>
              dispatch(
                removeFromCart({
                  productId: item.productId,
                  selectedSize: item.selectedSize || null,
                  selectedColor: item.selectedColor || null,
                })
              ),
          },
        ]
      );
      return;
    }

    dispatch(
      updateQuantity({
        productId: item.productId,
        selectedSize: item.selectedSize || null,
        selectedColor: item.selectedColor || null,
        qty: nextQty,
      })
    );
  };

  const handleRemove = (item) => {
    dispatch(
      removeFromCart({
        productId: item.productId,
        selectedSize: item.selectedSize || null,
        selectedColor: item.selectedColor || null,
      })
    );
  };

  const handleClearCart = () => {
    Alert.alert('Clear Cart', 'Remove all items from your cart?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: () => dispatch(clearCart()),
      },
    ]);
  };

  if (cartItems.length === 0) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 p-6">
        <Text className="text-xl font-bold text-gray-800 mb-2">
          Your Cart is Empty
        </Text>
        <Text className="text-sm text-gray-500 text-center mb-6">
          Browse products on Home and add items to your cart.
        </Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('Home')}
          className="bg-blue-600 px-6 py-3 rounded-xl"
        >
          <Text className="text-white font-bold text-sm">Start Shopping</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      <View className="flex-row justify-between items-center px-4 pt-3 pb-1">
        <Text className="text-sm text-gray-600 font-medium">
          {totalItems} {totalItems === 1 ? 'item' : 'items'} in cart
        </Text>
        <TouchableOpacity onPress={handleClearCart}>
          <Text className="text-xs font-semibold text-red-600">Clear Cart</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={cartItems}
        keyExtractor={getItemKey}
        contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
        renderItem={({ item }) => {
          const maxReached =
            typeof item.stock === 'number' && item.qty >= item.stock;

          return (
            <View className="bg-white rounded-xl border border-gray-200 p-3.5 mb-3 flex-row">
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate('ProductDetail', {
                    productId: item.productId,
                  })
                }
                className="w-24 h-24 rounded-lg overflow-hidden bg-gray-100 mr-3.5"
              >
                <Image
                  source={{
                    uri: item.imageUrl || 'https://via.placeholder.com/150',
                  }}
                  className="w-full h-full"
                  resizeMode="cover"
                />
              </TouchableOpacity>

              <View className="flex-1 justify-between">
                <View>
                  <TouchableOpacity
                    onPress={() =>
                      navigation.navigate('ProductDetail', {
                        productId: item.productId,
                      })
                    }
                  >
                    <Text
                      className="text-sm font-bold text-gray-900 mb-1"
                      numberOfLines={2}
                    >
                      {item.name}
                    </Text>
                  </TouchableOpacity>

                  {(item.selectedSize || item.selectedColor) && (
                    <Text className="text-xs text-gray-500 mb-1">
                      {[
                        item.selectedSize ? `Size: ${item.selectedSize}` : null,
                        item.selectedColor ? `Color: ${item.selectedColor}` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  )}

                  <Text className="text-base font-bold text-blue-600">
                    ₹{(Number(item.price || 0) * (item.qty || 1)).toFixed(2)}
                  </Text>
                </View>

                <View className="flex-row items-center justify-between mt-2">
                  <View className="flex-row items-center border border-gray-300 rounded-lg overflow-hidden">
                    <TouchableOpacity
                      onPress={() => handleQtyChange(item, item.qty - 1)}
                      className="px-3 py-1 bg-gray-100"
                    >
                      <Text className="text-sm font-bold text-gray-700">−</Text>
                    </TouchableOpacity>
                    <Text className="px-3.5 py-1 text-sm font-semibold text-gray-900">
                      {item.qty}
                    </Text>
                    <TouchableOpacity
                      onPress={() => handleQtyChange(item, item.qty + 1)}
                      disabled={maxReached}
                      className={`px-3 py-1 ${
                        maxReached ? 'bg-gray-50' : 'bg-gray-100'
                      }`}
                    >
                      <Text
                        className={`text-sm font-bold ${
                          maxReached ? 'text-gray-300' : 'text-gray-700'
                        }`}
                      >
                        +
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    onPress={() => handleRemove(item)}
                    className="px-2.5 py-1.5"
                  >
                    <Text className="text-xs font-semibold text-red-600">
                      Remove
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        }}
      />

      {/* Sticky Bottom Summary */}
      <View className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-5 py-3.5">
        <View className="flex-row justify-between items-center mb-3">
          <Text className="text-sm font-medium text-gray-600">
            Subtotal ({totalItems} {totalItems === 1 ? 'item' : 'items'})
          </Text>
          <Text className="text-xl font-extrabold text-gray-900">
            ₹{totalPrice.toFixed(2)}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => navigation.navigate('Checkout')}
          className="bg-blue-600 py-3.5 rounded-xl items-center"
        >
          <Text className="text-white font-bold text-base">
            Proceed to Checkout
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
