import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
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
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchFocused, setSearchFocused] = useState(false);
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

  const categories = useMemo(() => {
    const unique = [];
    const seen = new Set();
    products.forEach((p) => {
      const cat = p?.category?.trim();
      if (cat && !seen.has(cat.toLowerCase())) {
        seen.add(cat.toLowerCase());
        unique.push(cat);
      }
    });
    return ['All', ...unique];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesSearch =
        !query ||
        (p.name || '').toLowerCase().includes(query) ||
        (p.brand || '').toLowerCase().includes(query);
      const matchesCategory =
        selectedCategory === 'All' ||
        (p.category && p.category.toLowerCase() === selectedCategory.toLowerCase());
      return matchesSearch && matchesCategory;
    });
  }, [products, search, selectedCategory]);

  const hasActiveFilters = search.trim().length > 0 || selectedCategory !== 'All';

  const clearFilters = () => {
    setSearch('');
    setSelectedCategory('All');
  };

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
    <View className="mb-1">
      <BannerSlider />

      {/* Horizontal Category Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="mb-4"
        contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
      >
        {categories.map((cat) => {
          const isSelected = selectedCategory.toLowerCase() === cat.toLowerCase();
          return (
            <Pressable
              key={cat}
              onPress={() => setSelectedCategory(cat)}
              className={`min-h-[44px] px-4 rounded-full border items-center justify-center ${
                isSelected
                  ? 'bg-primary border-primary'
                  : 'bg-surface-card border-surface-border'
              }`}
            >
              <Text
                className={`text-sm font-semibold ${
                  isSelected ? 'text-white' : 'text-ink-muted'
                }`}
              >
                {cat}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Products Section Header */}
      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-lg font-bold text-ink">
          {selectedCategory === 'All' ? 'All Products' : selectedCategory}
        </Text>
        <Text className="text-xs font-medium text-ink-muted">
          {filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'}
        </Text>
      </View>
    </View>
  );

  return (
    <View className="flex-1 bg-surface-bg">
      {/* Search Bar */}
      <View className="px-4 pt-4 pb-2 bg-surface-bg">
        <View
          className={`flex-row items-center bg-surface-card rounded-lg border min-h-[44px] px-3 ${
            searchFocused ? 'border-primary' : 'border-surface-border'
          }`}
        >
          <Ionicons name="search-outline" size={20} color={COLORS.muted} />
          <TextInput
            className="flex-1 text-sm text-ink px-2.5 py-2.5"
            placeholder="Search products by name..."
            placeholderTextColor={COLORS.muted}
            value={search}
            onChangeText={setSearch}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            returnKeyType="search"
          />
          {search.length > 0 && (
            <Pressable
              onPress={() => setSearch('')}
              className="min-w-[44px] min-h-[44px] items-center justify-center -mr-2"
              accessibilityLabel="Clear search"
            >
              <Ionicons name="close-circle" size={20} color={COLORS.muted} />
            </Pressable>
          )}
        </View>
      </View>

      <FlatList
        data={filteredProducts}
        keyExtractor={(item) => item._id || item.id}
        numColumns={2}
        columnWrapperStyle={{ justifyContent: 'space-between' }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24 }}
        ListHeaderComponent={listHeader}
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
              {hasActiveFilters ? 'No matching products' : 'No products available'}
            </Text>
            <Text className="text-ink-muted text-sm text-center mb-4">
              {hasActiveFilters
                ? 'Try clearing your search or choosing another category.'
                : 'Pull down to refresh and check for new arrivals.'}
            </Text>
            {hasActiveFilters && (
              <PrimaryButton title="Clear Filters" onPress={clearFilters} />
            )}
          </View>
        }
      />
    </View>
  );
}
