import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { deleteProductAPI, getProducts } from '../../api/products';
import PrimaryButton from '../../components/PrimaryButton';
import { CARD_SHADOW, COLORS } from '../../constants/theme';

export default function AdminProductsScreen({ navigation }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState(null);

  const fetchProducts = useCallback(async () => {
    try {
      setError(null);
      const data = await getProducts();
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching products:', err);
      setError(
        err.response?.data?.message || 'Failed to load products. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchProducts();
    }, [fetchProducts])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchProducts();
    setRefreshing(false);
  }, [fetchProducts]);

  const handleDelete = (product) => {
    Alert.alert(
      'Delete Product',
      `Are you sure you want to delete "${product.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingId(product._id);
            try {
              await deleteProductAPI(product._id);
              await fetchProducts();
            } catch (err) {
              Alert.alert(
                'Delete Failed',
                err.response?.data?.message || 'Failed to delete product.'
              );
            } finally {
              setDeletingId(null);
            }
          },
        },
      ]
    );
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
            Could not load products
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

  return (
    <View className="flex-1 bg-surface-bg">
      <View className="flex-row items-center justify-between px-4 pt-4 pb-2">
        <Text className="text-sm font-semibold text-ink-muted">
          {products.length} {products.length === 1 ? 'product' : 'products'}
        </Text>
        <PrimaryButton
          title="+ Add Product"
          onPress={() => navigation.navigate('AdminProductForm')}
          className="px-4"
        />
      </View>

      <FlatList
        data={products}
        keyExtractor={(item) => item._id}
        contentContainerStyle={{ padding: 16, paddingTop: 8, paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
        renderItem={({ item }) => {
          const isDeleting = deletingId === item._id;
          return (
            <View
              style={CARD_SHADOW}
              className="bg-surface-card rounded-xl border border-surface-border p-3.5 mb-3"
            >
              <View className="flex-row">
                <View className="w-24 h-24 rounded-lg overflow-hidden bg-surface-bg border border-surface-border mr-3.5">
                  <Image
                    source={{ uri: item.imageUrl || 'https://via.placeholder.com/150' }}
                    className="w-full h-full"
                    resizeMode="cover"
                  />
                </View>

                <View className="flex-1 justify-between">
                  <View>
                    <Text className="text-[11px] font-medium text-ink-muted mb-0.5">
                      ID: {item._id?.slice(0, 8)}...
                      {item.vendorId?.storeName ? ` · ${item.vendorId.storeName}` : ''}
                    </Text>
                    <Text
                      className="text-base font-bold text-ink mb-1"
                      numberOfLines={2}
                    >
                      {item.name}
                    </Text>
                    <Text className="text-xs text-ink-muted mb-1" numberOfLines={1}>
                      {item.category}
                    </Text>
                    <Text className="text-lg font-extrabold text-primary">
                      ₹{Number(item.price || 0).toFixed(2)}
                    </Text>
                  </View>

                  <Text
                    className={`text-xs font-semibold ${
                      item.stock > 0 ? 'text-success' : 'text-danger'
                    }`}
                  >
                    Stock: {item.stock}
                  </Text>
                </View>
              </View>

              <View className="flex-row gap-2.5 mt-3 pt-3 border-t border-surface-border">
                <PrimaryButton
                  title="Edit"
                  disabled={Boolean(deletingId)}
                  onPress={() =>
                    navigation.navigate('AdminProductForm', {
                      productId: item._id,
                      initialProduct: item,
                    })
                  }
                  className="flex-1"
                />
                <PrimaryButton
                  title="Delete"
                  variant="danger"
                  loading={isDeleting}
                  disabled={Boolean(deletingId) && !isDeleting}
                  onPress={() => handleDelete(item)}
                  className="flex-1"
                />
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View
            style={CARD_SHADOW}
            className="bg-surface-card rounded-xl border border-surface-border p-6 items-center mt-2"
          >
            <Ionicons name="cube-outline" size={38} color={COLORS.muted} />
            <Text className="text-ink text-base font-bold mt-3 mb-1 text-center">
              No Products Found
            </Text>
            <Text className="text-ink-muted text-sm text-center mb-5">
              There are no products in the catalog yet.
            </Text>
            <PrimaryButton
              title="+ Add Product"
              onPress={() => navigation.navigate('AdminProductForm')}
              className="px-6"
            />
          </View>
        }
      />
    </View>
  );
}

