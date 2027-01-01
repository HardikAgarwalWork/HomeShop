import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  createProductAPI,
  getProductById,
  updateProductAPI,
} from '../../api/products';
import PrimaryButton from '../../components/PrimaryButton';
import ProductFormFields, {
  buildProductFormData,
  INITIAL_PRODUCT_FORM,
  mapProductToForm,
  validateProductForm,
} from '../../components/ProductFormFields';
import { CARD_SHADOW, COLORS } from '../../constants/theme';

export default function VendorProductFormScreen({ route, navigation }) {
  const productId = route.params?.productId || null;
  const initialProduct = route.params?.initialProduct || null;
  const isEdit = Boolean(productId);
  const insets = useSafeAreaInsets();

  const [formData, setFormData] = useState(() =>
    initialProduct ? mapProductToForm(initialProduct) : { ...INITIAL_PRODUCT_FORM }
  );
  const [existingImageUrl, setExistingImageUrl] = useState(
    initialProduct?.imageUrl || null
  );
  const [imageAsset, setImageAsset] = useState(null);
  const [loading, setLoading] = useState(isEdit && !initialProduct);
  const [loadError, setLoadError] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: isEdit ? 'Edit Product' : 'Add New Product',
    });
  }, [navigation, isEdit]);

  const fetchProduct = useCallback(async () => {
    if (!productId) return;
    try {
      setLoadError(null);
      setNotFound(false);
      if (!initialProduct) setLoading(true);
      const data = await getProductById(productId);
      if (!data) {
        setNotFound(true);
        return;
      }
      setFormData(mapProductToForm(data));
      setExistingImageUrl(data.imageUrl || null);
    } catch (err) {
      if (err.response?.status === 404) {
        setNotFound(true);
      } else {
        setLoadError(
          err.response?.data?.message || 'Failed to load product details.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, [productId, initialProduct]);

  useEffect(() => {
    fetchProduct();
  }, [fetchProduct]);

  const handlePickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Permission Needed',
        'Please allow photo library access to choose a product image.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.85,
    });

    if (!result.canceled && result.assets?.[0]) {
      setSubmitError(null);
      setImageAsset(result.assets[0]);
    }
  };

  const handleSubmit = async () => {
    if (submitting) return;

    const validationError = validateProductForm(formData, {
      requireImage: !isEdit,
      hasImage: Boolean(imageAsset || existingImageUrl),
    });
    if (validationError) {
      setSubmitError(validationError);
      return;
    }

    setSubmitError(null);
    setSubmitting(true);
    try {
      const payload = buildProductFormData(formData, imageAsset);
      if (isEdit) {
        await updateProductAPI(productId, payload);
        Alert.alert('Success', 'Product updated successfully!', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      } else {
        await createProductAPI(payload);
        Alert.alert('Success', 'Product created successfully!', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      }
    } catch (err) {
      console.error('Product submit failed:', err);
      const msg =
        err.response?.data?.message ||
        (isEdit ? 'Failed to update product.' : 'Error creating product.');
      setSubmitError(msg);
      Alert.alert('Error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-bg p-4">
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text className="text-ink-muted text-sm font-medium mt-3">
          Loading product details...
        </Text>
      </View>
    );
  }

  if (loadError) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-bg p-4">
        <View
          style={CARD_SHADOW}
          className="w-full bg-surface-card rounded-xl border border-danger-border p-6 items-center"
        >
          <Ionicons name="alert-circle-outline" size={40} color={COLORS.danger} />
          <Text className="text-ink text-base font-bold mt-3 mb-1 text-center">
            Could not load product
          </Text>
          <Text className="text-danger text-sm text-center mb-5">{loadError}</Text>
          <PrimaryButton title="Try Again" onPress={fetchProduct} className="px-6" />
        </View>
      </View>
    );
  }

  if (notFound) {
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
            This product could not be found.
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

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-surface-bg"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: 16,
          paddingBottom: Math.max(insets.bottom, 24) + 16,
        }}
      >
        <View
          style={CARD_SHADOW}
          className="bg-surface-card rounded-xl border border-surface-border p-4"
        >
          {submitError ? (
            <View className="mb-4 px-3.5 py-3 bg-danger-soft border border-danger-border rounded-lg flex-row items-center">
              <Ionicons
                name="alert-circle-outline"
                size={18}
                color={COLORS.danger}
              />
              <Text className="text-xs font-semibold text-danger ml-2 flex-1">
                {submitError}
              </Text>
            </View>
          ) : null}

          <ProductFormFields
            formData={formData}
            setFormData={(updater) => {
              if (submitError) setSubmitError(null);
              setFormData(updater);
            }}
            imageAsset={imageAsset}
            existingImageUrl={existingImageUrl}
            onPickImage={handlePickImage}
            imageRequired={!isEdit}
            disabled={submitting}
          />

          <PrimaryButton
            title={
              submitting
                ? isEdit
                  ? 'Updating...'
                  : 'Publishing...'
                : isEdit
                ? 'Update Product'
                : 'Publish Product'
            }
            onPress={handleSubmit}
            loading={submitting}
            className="min-h-[48px] mt-5"
            textClassName="text-base"
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
