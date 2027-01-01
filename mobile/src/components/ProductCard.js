import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { CARD_SHADOW, COLORS } from '../constants/theme';
import PrimaryButton from './PrimaryButton';

export default function ProductCard({ product, onPress }) {
  if (!product) return null;

  return (
    <Pressable
      onPress={onPress}
      style={[CARD_SHADOW, { width: '48.5%' }]}
      className="bg-surface-card rounded-xl border border-surface-border mb-3"
    >
      {/* Fixed-height Product Image */}
      <View
        style={{
          width: '100%',
          height: 156,
          overflow: 'hidden',
          borderTopLeftRadius: 11,
          borderTopRightRadius: 11,
          backgroundColor: COLORS.bg,
        }}
        className="border-b border-surface-border"
      >
        <Image
          source={{ uri: product.imageUrl || 'https://via.placeholder.com/300' }}
          style={{ width: '100%', height: '100%' }}
          resizeMode="cover"
        />
      </View>

      {/* Product Info (grows naturally to fit content) */}
      <View className="p-3">
        {product.brand ? (
          <Text
            className="text-[11px] font-semibold text-ink-muted uppercase tracking-wider mb-1"
            style={{ color: COLORS.muted }}
            numberOfLines={1}
          >
            {product.brand}
          </Text>
        ) : null}

        <Text
          className="text-sm font-semibold text-ink leading-5 mb-1.5"
          style={{ color: COLORS.ink, lineHeight: 20, minHeight: 40 }}
          numberOfLines={2}
        >
          {product.name}
        </Text>

        <Text
          className="text-lg font-bold text-primary mb-3"
          style={{ color: COLORS.primary }}
        >
          ₹{Number(product.price || 0).toFixed(2)}
        </Text>

        <PrimaryButton title="View Details" onPress={onPress} />
      </View>
    </Pressable>
  );
}
