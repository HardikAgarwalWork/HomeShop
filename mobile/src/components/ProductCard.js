import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { CARD_SHADOW } from '../constants/theme';
import PrimaryButton from './PrimaryButton';

export default function ProductCard({ product, onPress }) {
  if (!product) return null;

  return (
    <Pressable
      onPress={onPress}
      style={[CARD_SHADOW, { width: '48.5%' }]}
      className="bg-surface-card rounded-xl border border-surface-border overflow-hidden mb-3"
    >
      {/* Product Image */}
      <View className="w-full h-40 bg-surface-bg border-b border-surface-border">
        <Image
          source={{ uri: product.imageUrl || 'https://via.placeholder.com/300' }}
          className="w-full h-full"
          resizeMode="cover"
        />
      </View>

      {/* Product Info */}
      <View className="p-3 flex-1 justify-between">
        <View>
          {product.brand ? (
            <Text
              className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider mb-1"
              numberOfLines={1}
            >
              {product.brand}
            </Text>
          ) : null}

          <Text
            className="text-sm font-semibold text-ink leading-5 min-h-[40px] mb-1.5"
            numberOfLines={2}
          >
            {product.name}
          </Text>

          <Text className="text-lg font-bold text-primary mb-3">
            ₹{Number(product.price || 0).toFixed(2)}
          </Text>
        </View>

        <PrimaryButton title="View Details" onPress={onPress} />
      </View>
    </Pressable>
  );
}
