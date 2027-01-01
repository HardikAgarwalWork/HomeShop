import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import PrimaryButton from '../components/PrimaryButton';
import { CARD_SHADOW, COLORS } from '../constants/theme';
import {
  clearCart,
  removeFromCart,
  syncCartOnLogin,
  updateQuantity,
} from '../redux/cartSlice';

const getItemKey = (item, index) =>
  `${item.productId}-${item.selectedSize || 'nosize'}-${item.selectedColor || 'nocolor'}-${index}`;

export default function CartScreen({ navigation }) {
  const dispatch = useDispatch();
  const { cartItems, loading, error } = useSelector((state) => state.cart);
  const [refreshing, setRefreshing] = useState(false);

  const totalItems = cartItems.reduce((sum, item) => sum + (item.qty || 1), 0);
  const totalPrice = cartItems.reduce(
    (sum, item) => sum + Number(item.price || 0) * (item.qty || 1),
    0
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await dispatch(syncCartOnLogin()).unwrap();
    } catch {
      // Error state is handled in cartSlice
    } finally {
      setRefreshing(false);
    }
  }, [dispatch]);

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

  if (loading && cartItems.length === 0) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-bg p-4">
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text className="text-ink-muted text-sm font-medium mt-3">
          Loading your cart...
        </Text>
      </View>
    );
  }

  if (error && cartItems.length === 0) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-bg p-4">
        <View
          style={CARD_SHADOW}
          className="w-full bg-surface-card rounded-xl border border-danger-border p-6 items-center"
        >
          <Ionicons name="alert-circle-outline" size={40} color={COLORS.danger} />
          <Text className="text-ink text-base font-bold mt-3 mb-1 text-center">
            Could not load cart
          </Text>
          <Text className="text-danger text-sm text-center mb-5">{error}</Text>
          <PrimaryButton
            title="Try Again"
            onPress={() => dispatch(syncCartOnLogin())}
            className="px-6"
          />
        </View>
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
            <Ionicons name="cart-outline" size={32} color={COLORS.primary} />
          </View>
          <Text className="text-xl font-bold text-ink mb-1.5 text-center">
            Your Cart is Empty
          </Text>
          <Text className="text-sm text-ink-muted text-center mb-6 leading-5">
            Browse products on Home and add items to get started.
          </Text>
          <PrimaryButton
            title="Start Shopping"
            onPress={() => navigation.navigate('Shop')}
            className="px-6"
          />
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface-bg">
      {/* Top Bar: Item Count & Clear Cart */}
      <View className="flex-row justify-between items-center px-4 pt-3 pb-1">
        <Text className="text-sm text-ink-muted font-semibold">
          {totalItems} {totalItems === 1 ? 'item' : 'items'} in cart
        </Text>
        <Pressable
          onPress={handleClearCart}
          className="min-h-[44px] px-3 justify-center rounded-lg"
        >
          <Text className="text-xs font-bold text-danger">Clear Cart</Text>
        </Pressable>
      </View>

      {error ? (
        <View className="mx-4 mb-2 px-3.5 py-2.5 bg-danger-soft border border-danger-border rounded-xl flex-row items-center justify-between">
          <Text className="text-xs font-medium text-danger flex-1 pr-2">
            {error}
          </Text>
          <Pressable
            onPress={() => dispatch(syncCartOnLogin())}
            className="min-h-[44px] px-2 justify-center"
          >
            <Text className="text-xs font-bold text-danger underline">Retry</Text>
          </Pressable>
        </View>
      ) : null}

      <FlatList
        data={cartItems}
        keyExtractor={getItemKey}
        contentContainerStyle={{ padding: 16, paddingTop: 6, paddingBottom: 132 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
        renderItem={({ item }) => {
          const maxReached =
            typeof item.stock === 'number' && item.qty >= item.stock;
          const variantText = [
            item.selectedSize ? `Size: ${item.selectedSize}` : null,
            item.selectedColor ? `Color: ${item.selectedColor}` : null,
          ]
            .filter(Boolean)
            .join(' · ');

          return (
            <View
              style={CARD_SHADOW}
              className="bg-surface-card rounded-xl border border-surface-border p-3.5 mb-3 flex-row"
            >
              <Pressable
                onPress={() =>
                  navigation.navigate('ProductDetail', {
                    productId: item.productId,
                  })
                }
                className="w-24 h-24 rounded-lg overflow-hidden bg-surface-bg border border-surface-border mr-3.5"
              >
                <Image
                  source={{
                    uri: item.imageUrl || 'https://via.placeholder.com/150',
                  }}
                  className="w-full h-full"
                  resizeMode="cover"
                />
              </Pressable>

              <View className="flex-1 justify-between">
                <View>
                  <Pressable
                    onPress={() =>
                      navigation.navigate('ProductDetail', {
                        productId: item.productId,
                      })
                    }
                  >
                    <Text
                      className="text-sm font-bold text-ink mb-1 leading-5"
                      numberOfLines={2}
                    >
                      {item.name}
                    </Text>
                  </Pressable>

                  {variantText ? (
                    <Text className="text-xs text-ink-muted mb-1">
                      {variantText}
                    </Text>
                  ) : null}

                  <Text className="text-base font-bold text-primary">
                    ₹{(Number(item.price || 0) * (item.qty || 1)).toFixed(2)}
                  </Text>
                </View>

                <View className="flex-row items-center justify-between mt-3">
                  {/* Quantity - / + Stepper */}
                  <View className="flex-row items-center border border-surface-border rounded-lg overflow-hidden bg-surface-card">
                    <Pressable
                      onPress={() => handleQtyChange(item, item.qty - 1)}
                      className="min-w-[44px] min-h-[44px] items-center justify-center bg-surface-bg"
                      accessibilityLabel="Decrease quantity"
                    >
                      <Text className="text-base font-bold text-ink">−</Text>
                    </Pressable>
                    <Text className="px-3 text-sm font-bold text-ink">
                      {item.qty}
                    </Text>
                    <Pressable
                      onPress={() => handleQtyChange(item, item.qty + 1)}
                      disabled={maxReached}
                      className="min-w-[44px] min-h-[44px] items-center justify-center bg-surface-bg"
                      accessibilityLabel="Increase quantity"
                    >
                      <Text
                        className={`text-base font-bold ${
                          maxReached ? 'text-ink-muted/40' : 'text-ink'
                        }`}
                      >
                        +
                      </Text>
                    </Pressable>
                  </View>

                  {/* Remove Button */}
                  <Pressable
                    onPress={() => handleRemove(item)}
                    className="min-h-[44px] px-3 rounded-lg bg-danger-soft border border-danger-border flex-row items-center justify-center"
                    accessibilityLabel={`Remove ${item.name}`}
                  >
                    <Ionicons name="trash-outline" size={14} color={COLORS.danger} />
                    <Text className="text-xs font-bold text-danger ml-1">
                      Remove
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          );
        }}
      />

      {/* Sticky Bottom Summary & Checkout */}
      <View className="absolute bottom-0 left-0 right-0 bg-surface-card border-t border-surface-border px-4 py-3">
        <View className="flex-row justify-between items-center mb-3">
          <Text className="text-sm font-medium text-ink-muted">
            Total ({totalItems} {totalItems === 1 ? 'item' : 'items'})
          </Text>
          <Text className="text-xl font-extrabold text-ink">
            ₹{totalPrice.toFixed(2)}
          </Text>
        </View>

        <PrimaryButton
          title="Checkout →"
          onPress={() => navigation.navigate('Checkout')}
          className="min-h-[48px]"
          textClassName="text-base"
        />
      </View>
    </View>
  );
}
