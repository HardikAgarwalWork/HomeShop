import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getProducts } from '../api/products';
import BannerSlider from '../components/BannerSlider';
import PrimaryButton from '../components/PrimaryButton';
import ProductCard from '../components/ProductCard';
import { CARD_SHADOW, COLORS } from '../constants/theme';

export default function HomeScreen({ navigation }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const fetchProducts = useCallback(async () => {
    try {
      setError(null);
      const data = await getProducts();
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching products:', err);
      setError('Failed to load products. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchProducts();
    setRefreshing(false);
  }, [fetchProducts]);

  const featuredProducts = products.slice(0, 4);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-bg p-4">
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text className="text-ink-muted text-sm font-medium mt-3">
          Loading products...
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
            Something went wrong
          </Text>
          <Text className="text-danger text-sm text-center mb-5">{error}</Text>
          <PrimaryButton
            title="Try Again"
            onPress={() => {
              setLoading(true);
              fetchProducts();
            }}
            className="px-6"
          />
        </View>
      </View>
    );
  }

  const listHeader = (
    <View>
      <BannerSlider />

      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-lg font-bold text-ink">Featured Products</Text>
      </View>
    </View>
  );

  const listFooter =
    featuredProducts.length > 0 ? (
      <View className="mt-2">
        <PrimaryButton
          title="View All Products"
          onPress={() => navigation.navigate('Shop')}
          className="min-h-[48px]"
          textClassName="text-base"
        />
      </View>
    ) : null;

  return (
    <View className="flex-1 bg-surface-bg">
      <FlatList
        data={featuredProducts}
        keyExtractor={(item) => item._id || item.id}
        numColumns={2}
        columnWrapperStyle={{ justifyContent: 'space-between' }}
        contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
        ListHeaderComponent={listHeader}
        ListFooterComponent={listFooter}
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            onPress={() =>
              navigation.navigate('ProductDetail', {
                productId: item._id || item.id,
                initialProduct: item,
              })
            }
          />
        )}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
        ListEmptyComponent={
          <View
            style={CARD_SHADOW}
            className="bg-surface-card rounded-xl border border-surface-border p-6 items-center mt-2"
          >
            <Ionicons name="bag-outline" size={36} color={COLORS.muted} />
            <Text className="text-ink text-base font-bold mt-3 mb-1 text-center">
              No products available
            </Text>
            <Text className="text-ink-muted text-sm text-center mb-4">
              Pull down to refresh and check for new arrivals.
            </Text>
          </View>
        }
      />
    </View>
  );
}
