import React, { useState } from 'react';
import { Image, Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';

export const INITIAL_PRODUCT_FORM = {
  name: '',
  description: '',
  price: '',
  category: '',
  stock: '',
  brand: '',
  gender: '',
  discount: '',
  sizes: '',
  colors: '',
  fabric: '',
  fit: '',
};

const GENDER_OPTIONS = ['Men', 'Women', 'Unisex', 'Kids'];

export const mapProductToForm = (data) => ({
  name: data?.name || '',
  description: data?.description || '',
  price: data?.price !== undefined && data?.price !== null ? String(data.price) : '',
  category: data?.category || '',
  stock: data?.stock !== undefined && data?.stock !== null ? String(data.stock) : '',
  brand: data?.brand || '',
  gender: data?.gender || '',
  discount:
    data?.discount !== undefined && data?.discount !== null && data?.discount !== 0
      ? String(data.discount)
      : '',
  sizes: Array.isArray(data?.sizes) ? data.sizes.join(', ') : '',
  colors: Array.isArray(data?.colors) ? data.colors.join(', ') : '',
  fabric: data?.fabric || '',
  fit: data?.fit || '',
});

export const validateProductForm = (formData, { requireImage = false, hasImage = false } = {}) => {
  if (!formData.name.trim()) return 'Product name is required.';
  if (!formData.description.trim()) return 'Description is required.';

  const priceNum = Number(formData.price);
  if (formData.price === '' || !Number.isFinite(priceNum) || priceNum < 0) {
    return 'Price must be a valid non-negative number.';
  }

  if (formData.discount !== '') {
    const discountNum = Number(formData.discount);
    if (!Number.isFinite(discountNum) || discountNum < 0 || discountNum > 100) {
      return 'Discount must be between 0 and 100.';
    }
  }

  if (!formData.category.trim()) return 'Category is required.';

  const stockNum = Number(formData.stock);
  if (formData.stock === '' || !Number.isFinite(stockNum) || stockNum < 0) {
    return 'Stock must be a valid non-negative number.';
  }

  if (requireImage && !hasImage) {
    return 'Please select a product image.';
  }

  return null;
};

export const buildProductFormData = (formData, imageAsset = null, extraFields = {}) => {
  const data = new FormData();
  const fields = [
    'name',
    'description',
    'price',
    'category',
    'stock',
    'brand',
    'gender',
    'discount',
    'sizes',
    'colors',
    'fabric',
    'fit',
  ];

  fields.forEach((key) => {
    const val = formData[key];
    if (val !== undefined && val !== null) {
      data.append(key, String(val));
    }
  });

  Object.entries(extraFields).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      data.append(key, String(val));
    }
  });

  if (imageAsset?.uri) {
    const uri = imageAsset.uri;
    const rawName = imageAsset.fileName || uri.split('/').pop() || `product-${Date.now()}.jpg`;
    const ext = rawName.includes('.') ? rawName.split('.').pop().toLowerCase() : 'jpg';
    const mimeType =
      imageAsset.mimeType || (ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg');

    data.append('image', {
      uri,
      name: rawName,
      type: mimeType,
    });
  }

  return data;
};

export default function ProductFormFields({
  formData,
  setFormData,
  imageAsset,
  existingImageUrl,
  onPickImage,
  imageRequired = false,
  disabled = false,
}) {
  const [focusedField, setFocusedField] = useState(null);

  const update = (key) => (value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const inputClass = (key) =>
    `bg-surface-card min-h-[44px] px-3.5 py-2.5 rounded-lg border text-ink text-sm ${
      focusedField === key ? 'border-primary' : 'border-surface-border'
    }`;

  const previewUri = imageAsset?.uri || existingImageUrl || null;

  return (
    <View>
      <Text className="text-xs font-semibold text-ink mb-1.5">Product Name *</Text>
      <TextInput
        className={`${inputClass('name')} mb-3.5`}
        placeholder="e.g. Classic Cotton T-Shirt"
        placeholderTextColor={COLORS.muted}
        value={formData.name}
        onChangeText={update('name')}
        onFocus={() => setFocusedField('name')}
        onBlur={() => setFocusedField(null)}
        editable={!disabled}
      />

      <Text className="text-xs font-semibold text-ink mb-1.5">Description *</Text>
      <TextInput
        className={`${inputClass('description')} min-h-[96px] mb-3.5`}
        placeholder="Describe material, design, and key features..."
        placeholderTextColor={COLORS.muted}
        value={formData.description}
        onChangeText={update('description')}
        onFocus={() => setFocusedField('description')}
        onBlur={() => setFocusedField(null)}
        multiline
        numberOfLines={4}
        textAlignVertical="top"
        editable={!disabled}
      />

      <View className="flex-row gap-3 mb-3.5">
        <View className="flex-1">
          <Text className="text-xs font-semibold text-ink mb-1.5">Price (₹) *</Text>
          <TextInput
            className={inputClass('price')}
            placeholder="0.00"
            placeholderTextColor={COLORS.muted}
            value={formData.price}
            onChangeText={update('price')}
            onFocus={() => setFocusedField('price')}
            onBlur={() => setFocusedField(null)}
            keyboardType="decimal-pad"
            editable={!disabled}
          />
        </View>

        <View className="flex-1">
          <Text className="text-xs font-semibold text-ink mb-1.5">Discount %</Text>
          <TextInput
            className={inputClass('discount')}
            placeholder="0 - 100"
            placeholderTextColor={COLORS.muted}
            value={formData.discount}
            onChangeText={update('discount')}
            onFocus={() => setFocusedField('discount')}
            onBlur={() => setFocusedField(null)}
            keyboardType="decimal-pad"
            editable={!disabled}
          />
        </View>
      </View>

      <View className="flex-row gap-3 mb-3.5">
        <View className="flex-1">
          <Text className="text-xs font-semibold text-ink mb-1.5">Category *</Text>
          <TextInput
            className={inputClass('category')}
            placeholder="e.g. T-Shirts"
            placeholderTextColor={COLORS.muted}
            value={formData.category}
            onChangeText={update('category')}
            onFocus={() => setFocusedField('category')}
            onBlur={() => setFocusedField(null)}
            editable={!disabled}
          />
        </View>

        <View className="flex-1">
          <Text className="text-xs font-semibold text-ink mb-1.5">Stock *</Text>
          <TextInput
            className={inputClass('stock')}
            placeholder="0"
            placeholderTextColor={COLORS.muted}
            value={formData.stock}
            onChangeText={update('stock')}
            onFocus={() => setFocusedField('stock')}
            onBlur={() => setFocusedField(null)}
            keyboardType="number-pad"
            editable={!disabled}
          />
        </View>
      </View>

      <Text className="text-xs font-semibold text-ink mb-1.5">Brand (Optional)</Text>
      <TextInput
        className={`${inputClass('brand')} mb-3.5`}
        placeholder="e.g. HomeShop"
        placeholderTextColor={COLORS.muted}
        value={formData.brand}
        onChangeText={update('brand')}
        onFocus={() => setFocusedField('brand')}
        onBlur={() => setFocusedField(null)}
        editable={!disabled}
      />

      <Text className="text-xs font-semibold text-ink mb-1.5">Gender (Optional)</Text>
      <View className="flex-row flex-wrap gap-2 mb-3.5">
        {GENDER_OPTIONS.map((option) => {
          const selected = formData.gender === option;
          return (
            <Pressable
              key={option}
              disabled={disabled}
              onPress={() => update('gender')(selected ? '' : option)}
              className={`min-h-[44px] px-4 rounded-lg border items-center justify-center ${
                selected
                  ? 'bg-primary border-primary'
                  : 'bg-surface-card border-surface-border'
              }`}
            >
              <Text
                className={`text-sm font-semibold ${
                  selected ? 'text-white' : 'text-ink-muted'
                }`}
              >
                {option}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text className="text-xs font-semibold text-ink mb-1.5">
        Sizes (comma-separated, e.g. S, M, L, XL)
      </Text>
      <TextInput
        className={`${inputClass('sizes')} mb-3.5`}
        placeholder="S, M, L, XL"
        placeholderTextColor={COLORS.muted}
        value={formData.sizes}
        onChangeText={update('sizes')}
        onFocus={() => setFocusedField('sizes')}
        onBlur={() => setFocusedField(null)}
        editable={!disabled}
      />

      <Text className="text-xs font-semibold text-ink mb-1.5">
        Colors (comma-separated, e.g. Black, Navy Blue)
      </Text>
      <TextInput
        className={`${inputClass('colors')} mb-3.5`}
        placeholder="Black, White, Navy"
        placeholderTextColor={COLORS.muted}
        value={formData.colors}
        onChangeText={update('colors')}
        onFocus={() => setFocusedField('colors')}
        onBlur={() => setFocusedField(null)}
        editable={!disabled}
      />

      <View className="flex-row gap-3 mb-4">
        <View className="flex-1">
          <Text className="text-xs font-semibold text-ink mb-1.5">Fabric</Text>
          <TextInput
            className={inputClass('fabric')}
            placeholder="e.g. Cotton"
            placeholderTextColor={COLORS.muted}
            value={formData.fabric}
            onChangeText={update('fabric')}
            onFocus={() => setFocusedField('fabric')}
            onBlur={() => setFocusedField(null)}
            editable={!disabled}
          />
        </View>

        <View className="flex-1">
          <Text className="text-xs font-semibold text-ink mb-1.5">Fit</Text>
          <TextInput
            className={inputClass('fit')}
            placeholder="e.g. Regular, Slim"
            placeholderTextColor={COLORS.muted}
            value={formData.fit}
            onChangeText={update('fit')}
            onFocus={() => setFocusedField('fit')}
            onBlur={() => setFocusedField(null)}
            editable={!disabled}
          />
        </View>
      </View>

      {/* Image Picker Box */}
      <Text className="text-xs font-semibold text-ink mb-1.5">
        {imageRequired ? 'Product Image *' : 'Replace Image (Optional)'}
      </Text>
      <Pressable
        onPress={onPickImage}
        disabled={disabled}
        className="border border-dashed border-primary bg-primary-soft rounded-xl p-4 items-center justify-center min-h-[120px]"
      >
        {previewUri ? (
          <View className="w-full items-center">
            <Image
              source={{ uri: previewUri }}
              className="w-32 h-32 rounded-lg bg-surface-card mb-2.5"
              resizeMode="cover"
            />
            <View className="flex-row items-center">
              <Ionicons name="image-outline" size={16} color={COLORS.primary} />
              <Text className="text-xs font-bold text-primary ml-1.5">
                {imageAsset ? 'Change Selected Image' : 'Tap to Choose New Image'}
              </Text>
            </View>
          </View>
        ) : (
          <View className="items-center py-2">
            <Ionicons name="cloud-upload-outline" size={30} color={COLORS.primary} />
            <Text className="text-sm font-bold text-primary mt-2">
              Choose Product Image
            </Text>
            <Text className="text-xs text-ink-muted mt-0.5">
              Opens your photo library
            </Text>
          </View>
        )}
      </Pressable>
    </View>
  );
}
