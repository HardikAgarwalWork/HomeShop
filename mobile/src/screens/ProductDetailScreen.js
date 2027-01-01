import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch } from 'react-redux';
import { getProductById } from '../api/products';
import PrimaryButton from '../components/PrimaryButton';
import { CARD_SHADOW, COLORS } from '../constants/theme';
import { addToCart } from '../redux/cartSlice';

function OptionChips({ label, options, selected, onSelect }) {
  if (!options || options.length === 0) return null;

  return (
    <View className="mb-4">
      <Text className="text-xs font-bold text-ink uppercase tracking-wider mb-2">
        {label}
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {options.map((option) => {
          const isSelected = selected === option;
          return (
            <Pressable
              key={option}
              onPress={() => onSelect(option)}
              className={`min-h-[44px] min-w-[44px] px-4 rounded-lg border items-center justify-center ${
                isSelected
                  ? 'bg-primary border-primary'
                  : 'bg-surface-card border-surface-border'
              }`}
            >
              <Text
                className={`text-sm font-semibold ${
                  isSelected ? 'text-white' : 'text-ink'
                }`}
              >
                {option}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function ProductDetailScreen({ route, navigation }) {
  const { productId, initialProduct = null } = route.params;
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();

  const [product, setProduct] = useState(initialProduct);
  const [loading, setLoading] = useState(!initialProduct);
  const [error, setError] = useState(null);
  const [selectedSize, setSelectedSize] = useState(initialProduct?.sizes?.[0] || null);
  const [selectedColor, setSelectedColor] = useState(initialProduct?.colors?.[0] || null);
  const [qty, setQty] = useState(1);

  const fetchProduct = useCallback(async () => {
    try {
      setError(null);
      if (!initialProduct) setLoading(true);
      const data = await getProductById(productId);
      setProduct(data);
      setSelectedSize((prev) => prev || data?.sizes?.[0] || null);
      setSelectedColor((prev) => prev || data?.colors?.[0] || null);
    } catch (err) {
      console.error('Error fetching product detail:', err);
      if (!initialProduct) {
        setError('Failed to load product details. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }, [productId, initialProduct]);

  useEffect(() => {
    fetchProduct();
  }, [fetchProduct]);

  const handleAddToCart = async () => {
    if (!product || product.stock <= 0) return;

    try {
      await dispatch(
        addToCart({
          productId: product._id,
          name: product.name,
          price: product.price,
          imageUrl: product.imageUrl,
          stock: product.stock,
          qty,
          selectedSize,
          selectedColor,
        })
      ).unwrap();

      Alert.alert('Added to Cart', `${product.name} (×${qty}) added to your cart.`, [
        { text: 'Continue Shopping', style: 'cancel' },
        {
          text: 'Go to Cart',
          onPress: () => navigation.navigate('MainTabs', { screen: 'Cart' }),
        },
      ]);
    } catch (err) {
      Alert.alert('Error', err || 'Failed to add item to cart.');
    }
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-bg p-4">
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text className="text-ink-muted text-sm font-medium mt-3">
          Loading product...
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
            Unable to Load Product
          </Text>
          <Text className="text-danger text-sm text-center mb-5">{error}</Text>
          <PrimaryButton title="Try Again" onPress={fetchProduct} className="px-6" />
        </View>
      </View>
    );
  }

  if (!product) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-bg p-4">
        <View
          style={CARD_SHADOW}
          className="w-full bg-surface-card rounded-xl border border-surface-border p-6 items-center"
        >
          <Ionicons name="cube-outline" size={40} color={COLORS.muted} />
          <Text className="text-ink text-base font-bold mt-3 mb-1 text-center">
            Product Not Found
          </Text>
          <Text className="text-ink-muted text-sm text-center mb-5">
            This item may no longer be available.
          </Text>
          <PrimaryButton
            title="Go Back"
            onPress={() => navigation.goBack()}
            className="px-6"
          />
        </View>
      </View>
    );
  }

  const inStock = product.stock > 0;
  const bottomBarPadding = Math.max(insets.bottom, 12);

  return (
    <View className="flex-1 bg-surface-bg">
      <ScrollView
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 96 + insets.bottom,
        }}
      >
        {/* Large Product Image Card */}
        <View
          style={CARD_SHADOW}
          className="w-full h-80 rounded-xl overflow-hidden bg-surface-card border border-surface-border mb-4"
        >
          <Image
            source={{ uri: product.imageUrl || 'https://via.placeholder.com/400' }}
            className="w-full h-full"
            resizeMode="cover"
          />
        </View>

        {/* Main Details Card */}
        <View
          style={CARD_SHADOW}
          className="bg-surface-card rounded-xl border border-surface-border p-4 mb-4"
        >
          {/* Tags Row */}
          {(product.brand || product.category || product.gender) && (
            <View className="flex-row flex-wrap items-center gap-2 mb-2">
              {product.brand ? (
                <Text className="text-xs font-bold uppercase tracking-wider text-primary">
                  {product.brand}
                </Text>
              ) : null}
              {product.category ? (
                <View className="bg-surface-bg border border-surface-border px-2.5 py-0.5 rounded-full">
                  <Text className="text-xs font-medium text-ink-muted">
                    {product.category}
                  </Text>
                </View>
              ) : null}
              {product.gender ? (
                <View className="bg-surface-bg border border-surface-border px-2.5 py-0.5 rounded-full">
                  <Text className="text-xs font-medium text-ink-muted">
                    {product.gender}
                  </Text>
                </View>
              ) : null}
            </View>
          )}

          {/* Product Name */}
          <Text className="text-2xl font-bold text-ink mb-2">{product.name}</Text>

          {/* Rating */}
          {product.ratings > 0 || product.numReviews > 0 ? (
            <View className="flex-row items-center mb-2">
              <Ionicons name="star" size={14} color={COLORS.primary} />
              <Text className="text-xs text-ink-muted font-semibold ml-1">
                {Number(product.ratings || 0).toFixed(1)} ({product.numReviews || 0} reviews)
              </Text>
            </View>
          ) : null}

          {/* Price */}
          <Text className="text-2xl font-extrabold text-primary mb-3">
            ₹{Number(product.price || 0).toFixed(2)}
          </Text>

          {/* Stock Status */}
          <View
            className={`self-start px-3 py-1 rounded-full border mb-4 ${
              inStock
                ? 'bg-success-soft border-success-border'
                : 'bg-danger-soft border-danger-border'
            }`}
          >
            <Text
              className={`text-xs font-semibold ${
                inStock ? 'text-success' : 'text-danger'
              }`}
            >
              {inStock
                ? `In Stock (${product.stock} available)`
                : 'Temporarily Out of Stock'}
            </Text>
          </View>

          {/* Size & Color Chips */}
          <OptionChips
            label="Select Size"
            options={product.sizes}
            selected={selectedSize}
            onSelect={setSelectedSize}
          />
          <OptionChips
            label="Select Color"
            options={product.colors}
            selected={selectedColor}
            onSelect={setSelectedColor}
          />

          {/* Quantity Stepper */}
          {inStock && (
            <View className="mb-1">
              <Text className="text-xs font-bold text-ink uppercase tracking-wider mb-2">
                Quantity
              </Text>
              <View className="flex-row items-center self-start border border-surface-border rounded-lg overflow-hidden bg-surface-card">
                <Pressable
                  onPress={() => setQty((prev) => Math.max(1, prev - 1))}
                  className="min-w-[44px] min-h-[44px] items-center justify-center bg-surface-bg"
                  accessibilityLabel="Decrease quantity"
                >
                  <Text className="text-lg font-bold text-ink">−</Text>
                </Pressable>
                <Text className="px-5 text-base font-bold text-ink">{qty}</Text>
                <Pressable
                  onPress={() => setQty((prev) => Math.min(product.stock, prev + 1))}
                  className="min-w-[44px] min-h-[44px] items-center justify-center bg-surface-bg"
                  accessibilityLabel="Increase quantity"
                >
                  <Text className="text-lg font-bold text-ink">+</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>

        {/* Description Card */}
        <View
          style={CARD_SHADOW}
          className="bg-surface-card rounded-xl border border-surface-border p-4 mb-4"
        >
          <Text className="text-sm font-bold text-ink mb-2">
            Product Description
          </Text>
          <Text className="text-sm text-ink-muted leading-6">
            {product.description || 'No description provided.'}
          </Text>

          {(product.fabric || product.fit) && (
            <View className="flex-row flex-wrap gap-4 mt-3 pt-3 border-t border-surface-border">
              {product.fabric ? (
                <Text className="text-xs text-ink-muted">
                  Fabric:{' '}
                  <Text className="font-semibold text-ink">{product.fabric}</Text>
                </Text>
              ) : null}
              {product.fit ? (
                <Text className="text-xs text-ink-muted">
                  Fit: <Text className="font-semibold text-ink">{product.fit}</Text>
                </Text>
              ) : null}
            </View>
          )}
        </View>

        {/* Vendor Info Card */}
        {product.vendorId?.storeName ? (
          <View
            style={CARD_SHADOW}
            className="bg-primary-soft border border-primary-border rounded-xl p-4"
          >
            <Text className="text-xs font-bold uppercase tracking-wider text-primary mb-1">
              Sold By
            </Text>
            <Text className="text-sm font-bold text-ink">
              {product.vendorId.storeName}
            </Text>
            {product.vendorId.description ? (
              <Text className="text-xs text-ink-muted mt-1 leading-5">
                {product.vendorId.description}
              </Text>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      {/* Fixed Bottom Add to Cart Bar */}
      <View
        style={{ paddingBottom: bottomBarPadding }}
        className="absolute bottom-0 left-0 right-0 bg-surface-card border-t border-surface-border px-4 pt-3"
      >
        <PrimaryButton
          title={inStock ? 'Add to Cart' : 'Out of Stock'}
          onPress={handleAddToCart}
          disabled={!inStock}
          className="min-h-[48px]"
          textClassName="text-base"
          icon={
            <Ionicons
              name={inStock ? 'cart-outline' : 'close-circle-outline'}
              size={20}
              color="#ffffff"
              style={{ marginRight: 8 }}
            />
          }
        />
      </View>
    </View>
  );
}
