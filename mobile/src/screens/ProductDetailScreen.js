import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useDispatch } from 'react-redux';
import { getProductById } from '../api/products';
import { addToCart } from '../redux/cartSlice';

function OptionChips({ label, options, selected, onSelect }) {
  if (!options || options.length === 0) return null;

  return (
    <View className="mb-4">
      <Text className="text-xs font-semibold text-gray-700 uppercase mb-2">{label}</Text>
      <View className="flex-row flex-wrap gap-2">
        {options.map((option) => {
          const isSelected = selected === option;
          return (
            <TouchableOpacity
              key={option}
              onPress={() => onSelect(option)}
              className={`px-3.5 py-2 rounded-lg border ${
                isSelected
                  ? 'bg-blue-600 border-blue-600'
                  : 'bg-white border-gray-300'
              }`}
            >
              <Text
                className={`text-xs font-semibold ${
                  isSelected ? 'text-white' : 'text-gray-700'
                }`}
              >
                {option}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export default function ProductDetailScreen({ route, navigation }) {
  const { productId, initialProduct = null } = route.params;
  const dispatch = useDispatch();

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
      setSelectedSize((prev) => prev || data.sizes?.[0] || null);
      setSelectedColor((prev) => prev || data.colors?.[0] || null);
    } catch (err) {
      console.error('Error fetching product detail:', err);
      if (!initialProduct) {
        setError('Failed to load product details.');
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
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (error || !product) {
    return (
      <View className="flex-1 items-center justify-center bg-white p-6">
        <Text className="text-red-500 text-base text-center mb-4">
          {error || 'Product not found.'}
        </Text>
        <TouchableOpacity
          onPress={fetchProduct}
          className="bg-blue-600 px-5 py-2.5 rounded-lg"
        >
          <Text className="text-white font-semibold">Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const inStock = product.stock > 0;
  const originalPrice =
    product.discount > 0
      ? product.price / (1 - product.discount / 100)
      : null;

  return (
    <View className="flex-1 bg-white">
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Product Image */}
        <View className="w-full h-80 bg-gray-100">
          <Image
            source={{ uri: product.imageUrl || 'https://via.placeholder.com/400' }}
            className="w-full h-full"
            resizeMode="cover"
          />
        </View>

        <View className="p-5">
          {/* Tags Row */}
          <View className="flex-row flex-wrap items-center gap-2 mb-2">
            {product.brand ? (
              <Text className="text-xs font-bold uppercase tracking-wider text-blue-600">
                {product.brand}
              </Text>
            ) : null}
            {product.category ? (
              <View className="bg-gray-100 px-2.5 py-0.5 rounded-full">
                <Text className="text-xs text-gray-600">{product.category}</Text>
              </View>
            ) : null}
            {product.gender ? (
              <View className="bg-gray-100 px-2.5 py-0.5 rounded-full">
                <Text className="text-xs text-gray-600">{product.gender}</Text>
              </View>
            ) : null}
          </View>

          {/* Title & Rating */}
          <Text className="text-2xl font-bold text-gray-900 mb-1.5">{product.name}</Text>
          {product.ratings > 0 || product.numReviews > 0 ? (
            <Text className="text-xs text-amber-600 font-semibold mb-3">
              ★ {Number(product.ratings || 0).toFixed(1)} ({product.numReviews || 0} reviews)
            </Text>
          ) : null}

          {/* Price & Discount */}
          <View className="flex-row items-baseline mb-3">
            <Text className="text-2xl font-extrabold text-blue-600">
              ₹{Number(product.price || 0).toFixed(2)}
            </Text>
            {originalPrice ? (
              <>
                <Text className="text-sm text-gray-400 line-through ml-2.5">
                  ₹{originalPrice.toFixed(2)}
                </Text>
                <View className="bg-green-100 px-2 py-0.5 rounded ml-2">
                  <Text className="text-xs font-bold text-green-700">
                    {product.discount}% OFF
                  </Text>
                </View>
              </>
            ) : null}
          </View>

          {/* Stock Status */}
          <Text
            className={`text-xs font-semibold mb-5 ${
              inStock ? 'text-green-700' : 'text-red-600'
            }`}
          >
            {inStock
              ? `● In Stock (${product.stock} available)`
              : '● Temporarily Out of Stock'}
          </Text>

          {/* Variants */}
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
            <View className="mb-5">
              <Text className="text-xs font-semibold text-gray-700 uppercase mb-2">
                Quantity
              </Text>
              <View className="flex-row items-center self-start border border-gray-300 rounded-lg overflow-hidden">
                <TouchableOpacity
                  onPress={() => setQty((prev) => Math.max(1, prev - 1))}
                  className="px-4 py-2 bg-gray-100"
                >
                  <Text className="text-base font-bold text-gray-700">−</Text>
                </TouchableOpacity>
                <Text className="px-5 py-2 text-base font-semibold text-gray-900">
                  {qty}
                </Text>
                <TouchableOpacity
                  onPress={() => setQty((prev) => Math.min(product.stock, prev + 1))}
                  className="px-4 py-2 bg-gray-100"
                >
                  <Text className="text-base font-bold text-gray-700">+</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Description & Specs */}
          <View className="border-t border-gray-100 pt-4 mb-4">
            <Text className="text-sm font-bold text-gray-900 mb-1.5">
              Product Description
            </Text>
            <Text className="text-sm text-gray-600 leading-5 mb-3">
              {product.description}
            </Text>

            {(product.fabric || product.fit) && (
              <View className="flex-row gap-4 mt-1">
                {product.fabric ? (
                  <Text className="text-xs text-gray-500">
                    Fabric: <Text className="font-semibold text-gray-800">{product.fabric}</Text>
                  </Text>
                ) : null}
                {product.fit ? (
                  <Text className="text-xs text-gray-500">
                    Fit: <Text className="font-semibold text-gray-800">{product.fit}</Text>
                  </Text>
                ) : null}
              </View>
            )}
          </View>

          {/* Vendor Info */}
          {product.vendorId?.storeName ? (
            <View className="bg-blue-50 border border-blue-100 rounded-xl p-4">
              <Text className="text-xs font-bold uppercase text-blue-700 mb-1">
                Sold By
              </Text>
              <Text className="text-sm font-bold text-gray-900">
                {product.vendorId.storeName}
              </Text>
              {product.vendorId.description ? (
                <Text className="text-xs text-gray-600 mt-1">
                  {product.vendorId.description}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Bottom Sticky Action Bar */}
      <View className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-5 py-3.5">
        <TouchableOpacity
          onPress={handleAddToCart}
          disabled={!inStock}
          className={`py-3.5 rounded-xl items-center ${
            inStock ? 'bg-blue-600' : 'bg-gray-300'
          }`}
        >
          <Text className="text-white font-bold text-base">
            {inStock ? 'Add to Cart' : 'Out of Stock'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
