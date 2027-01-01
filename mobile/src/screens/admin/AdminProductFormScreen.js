import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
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
import { getApprovedVendorsAPI } from '../../api/vendors';
import PrimaryButton from '../../components/PrimaryButton';
import ProductFormFields, {
  buildProductFormData,
  INITIAL_PRODUCT_FORM,
  mapProductToForm,
  validateProductForm,
} from '../../components/ProductFormFields';
import { CARD_SHADOW, COLORS } from '../../constants/theme';

export default function AdminProductFormScreen({ route, navigation }) {
  const productId = route.params?.productId || null;
  const initialProduct = route.params?.initialProduct || null;
  const isEdit = Boolean(productId);
  const insets = useSafeAreaInsets();

  const [formData, setFormData] = useState(() =>
    initialProduct ? mapProductToForm(initialProduct) : { ...INITIAL_PRODUCT_FORM }
  );
  const [vendorId, setVendorId] = useState('');
  const [vendors, setVendors] = useState([]);
  const [vendorsLoading, setVendorsLoading] = useState(!isEdit);
  const [vendorsError, setVendorsError] = useState(null);
  const [vendorModalVisible, setVendorModalVisible] = useState(false);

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

  const fetchVendors = useCallback(async () => {
    if (isEdit) return;
    setVendorsLoading(true);
    setVendorsError(null);
    try {
      const data = await getApprovedVendorsAPI();
      setVendors(data);
    } catch (err) {
      setVendorsError(
        err.response?.data?.message || 'Failed to load approved vendors.'
      );
    } finally {
      setVendorsLoading(false);
    }
  }, [isEdit]);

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
    fetchVendors();
  }, [fetchProduct, fetchVendors]);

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

    if (!isEdit && !vendorId) {
      setSubmitError('Please select a vendor for this product.');
      return;
    }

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
      const payload = buildProductFormData(
        formData,
        imageAsset,
        !isEdit ? { vendorId } : {}
      );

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
      console.error('Admin product submit failed:', err);
      const msg =
        err.response?.data?.message ||
        (isEdit ? 'Failed to update product.' : 'Error creating product.');
      setSubmitError(msg);
      Alert.alert('Error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || (!isEdit && vendorsLoading)) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-bg p-4">
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text className="text-ink-muted text-sm font-medium mt-3">
          {isEdit ? 'Loading product details...' : 'Loading approved vendors...'}
        </Text>
      </View>
    );
  }

  if (loadError || (!isEdit && vendorsError)) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-bg p-4">
        <View
          style={CARD_SHADOW}
          className="w-full bg-surface-card rounded-xl border border-danger-border p-6 items-center"
        >
          <Ionicons name="alert-circle-outline" size={40} color={COLORS.danger} />
          <Text className="text-ink text-base font-bold mt-3 mb-1 text-center">
            {isEdit ? 'Could not load product' : 'Could not load vendors'}
          </Text>
          <Text className="text-danger text-sm text-center mb-5">
            {loadError || vendorsError}
          </Text>
          <PrimaryButton
            title="Try Again"
            onPress={isEdit ? fetchProduct : fetchVendors}
            className="px-6"
          />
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

  if (!isEdit && vendors.length === 0) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-bg p-4">
        <View
          style={CARD_SHADOW}
          className="w-full bg-surface-card rounded-xl border border-surface-border p-6 items-center"
        >
          <Ionicons name="storefront-outline" size={40} color={COLORS.muted} />
          <Text className="text-ink text-base font-bold mt-3 mb-1 text-center">
            No Approved Vendors
          </Text>
          <Text className="text-ink-muted text-sm text-center mb-5">
            Approve at least one vendor application before creating a product.
          </Text>
          <PrimaryButton
            title="Go to Vendor Applications"
            onPress={() => navigation.replace('AdminVendors')}
            className="px-6"
          />
        </View>
      </View>
    );
  }

  const selectedVendor = vendors.find((v) => v._id === vendorId);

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

          {!isEdit && (
            <View className="mb-4">
              <Text className="text-xs font-semibold text-ink mb-1.5">
                Select Vendor *
              </Text>
              <Pressable
                onPress={() => setVendorModalVisible(true)}
                disabled={submitting}
                className="bg-surface-card min-h-[44px] px-3.5 py-2.5 rounded-lg border border-surface-border flex-row items-center justify-between"
              >
                <Text
                  className={`text-sm flex-1 pr-2 ${
                    selectedVendor ? 'text-ink font-medium' : 'text-ink-muted'
                  }`}
                  numberOfLines={1}
                >
                  {selectedVendor
                    ? `${selectedVendor.storeName}${
                        selectedVendor.userId?.email
                          ? ` (${selectedVendor.userId.email})`
                          : ''
                      }`
                    : '-- Select Vendor --'}
                </Text>
                <Ionicons name="chevron-down" size={18} color={COLORS.muted} />
              </Pressable>
            </View>
          )}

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
                  : 'Uploading & Creating...'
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

      {/* Vendor Selection Modal */}
      <Modal
        visible={vendorModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setVendorModalVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-surface-card rounded-t-2xl p-5 max-h-[70%] border-t border-surface-border">
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-lg font-bold text-ink">Select Vendor</Text>
              <Pressable
                onPress={() => setVendorModalVisible(false)}
                className="min-w-[44px] min-h-[44px] items-center justify-center"
              >
                <Ionicons name="close" size={22} color={COLORS.ink} />
              </Pressable>
            </View>

            <FlatList
              data={vendors}
              keyExtractor={(item) => item._id}
              renderItem={({ item }) => {
                const isSelected = item._id === vendorId;
                return (
                  <Pressable
                    onPress={() => {
                      if (submitError) setSubmitError(null);
                      setVendorId(item._id);
                      setVendorModalVisible(false);
                    }}
                    className={`min-h-[52px] px-3.5 py-3 rounded-xl border mb-2 flex-row items-center justify-between ${
                      isSelected
                        ? 'bg-primary-soft border-primary'
                        : 'bg-surface-bg border-surface-border'
                    }`}
                  >
                    <View className="flex-1 pr-2">
                      <Text className="text-sm font-bold text-ink">
                        {item.storeName}
                      </Text>
                      {item.userId?.email ? (
                        <Text className="text-xs text-ink-muted mt-0.5">
                          {item.userId.email}
                        </Text>
                      ) : null}
                    </View>
                    {isSelected ? (
                      <Ionicons
                        name="checkmark-circle"
                        size={20}
                        color={COLORS.primary}
                      />
                    ) : null}
                  </Pressable>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

