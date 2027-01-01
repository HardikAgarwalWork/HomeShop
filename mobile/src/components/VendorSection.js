import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { applyVendorAPI } from '../api/vendors';
import { CARD_SHADOW, COLORS } from '../constants/theme';
import PrimaryButton from './PrimaryButton';

const STAT_CARDS = [
  { key: 'revenue', label: 'Revenue', format: (v) => `₹${Number(v || 0).toFixed(0)}` },
  { key: 'activeProducts', label: 'Active Products', format: (v) => String(v || 0) },
  { key: 'pendingOrders', label: 'Pending Orders', format: (v) => String(v || 0) },
  { key: 'totalCustomers', label: 'Customers', format: (v) => String(v || 0) },
];

export default function VendorSection({
  role,
  vendorStatus,
  vendorStats,
  onApplied,
  onRefreshRole,
  refreshingRole = false,
}) {
  const [modalVisible, setModalVisible] = useState(false);
  const [storeName, setStoreName] = useState('');
  const [description, setDescription] = useState('');
  const [focusedField, setFocusedField] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleApply = async () => {
    const trimmedName = storeName.trim();
    if (!trimmedName) {
      Alert.alert('Validation Error', 'Store name is required.');
      return;
    }

    setSubmitting(true);
    try {
      await applyVendorAPI(trimmedName, description.trim());
      setModalVisible(false);
      setStoreName('');
      setDescription('');
      Alert.alert('Success', 'Vendor application submitted and pending admin approval.');
      onApplied?.({ status: 'pending', storeName: trimmedName });
    } catch (error) {
      Alert.alert(
        'Application Failed',
        error.response?.data?.message || 'Could not submit application.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (role === 'vendor') {
    return (
      <View
        style={CARD_SHADOW}
        className="bg-surface-card rounded-xl border border-surface-border p-4 mb-4"
      >
        <Text className="text-base font-bold text-ink mb-3">Vendor Overview</Text>
        <View className="flex-row flex-wrap justify-between">
          {STAT_CARDS.map((card) => (
            <View
              key={card.key}
              className="w-[48.5%] bg-surface-bg rounded-xl p-3 mb-2 border border-surface-border"
            >
              <Text className="text-xs font-medium text-ink-muted mb-1">
                {card.label}
              </Text>
              <Text className="text-lg font-extrabold text-primary">
                {card.format(vendorStats?.[card.key])}
              </Text>
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (role !== 'user') return null;

  const status = vendorStatus?.status || 'none';

  return (
    <View
      style={CARD_SHADOW}
      className="bg-surface-card rounded-xl border border-surface-border p-4 mb-4"
    >
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-1">
          <Text className="text-base font-bold text-ink">Sell on HomeShop</Text>
          {status === 'none' && (
            <Text className="text-xs text-ink-muted mt-1 leading-4">
              Apply to open your store and list products.
            </Text>
          )}
          {status === 'pending' && (
            <Text className="text-xs text-amber-700 mt-1 leading-4">
              Store "{vendorStatus.storeName}" is pending admin approval.
            </Text>
          )}
          {status === 'approved' && (
            <Text className="text-xs text-success mt-1 leading-4">
              Store "{vendorStatus.storeName}" is approved! Refresh to update your role.
            </Text>
          )}
        </View>

        {status === 'none' && (
          <PrimaryButton
            title="Become a Vendor"
            onPress={() => setModalVisible(true)}
            className="px-4"
          />
        )}

        {status === 'pending' && (
          <View className="bg-amber-100 border border-amber-200 px-3 py-1.5 rounded-full">
            <Text className="text-amber-700 text-xs font-bold">PENDING</Text>
          </View>
        )}

        {status === 'approved' && (
          <PrimaryButton
            title="Refresh Role"
            onPress={onRefreshRole}
            loading={refreshingRole}
            variant="success"
            className="px-4"
          />
        )}
      </View>

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          className="flex-1 justify-end bg-black/50"
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View className="bg-surface-card rounded-t-2xl p-6 border-t border-surface-border">
            <Text className="text-xl font-bold text-ink mb-1">
              Apply to be a Vendor
            </Text>
            <Text className="text-xs text-ink-muted mb-4">
              Your application will be reviewed by an admin.
            </Text>

            <Text className="text-xs font-semibold text-ink mb-1.5">
              Store Name *
            </Text>
            <TextInput
              className={`bg-surface-card min-h-[44px] px-3.5 py-2.5 rounded-lg border mb-4 text-ink text-sm ${
                focusedField === 'storeName' ? 'border-primary' : 'border-surface-border'
              }`}
              placeholder="e.g. Urban Threads"
              placeholderTextColor={COLORS.muted}
              value={storeName}
              onChangeText={setStoreName}
              onFocus={() => setFocusedField('storeName')}
              onBlur={() => setFocusedField(null)}
              editable={!submitting}
            />

            <Text className="text-xs font-semibold text-ink mb-1.5">
              Store Description
            </Text>
            <TextInput
              className={`bg-surface-card px-3.5 py-2.5 rounded-lg border mb-5 text-ink text-sm min-h-[88px] ${
                focusedField === 'description' ? 'border-primary' : 'border-surface-border'
              }`}
              placeholder="Tell us what you sell..."
              placeholderTextColor={COLORS.muted}
              value={description}
              onChangeText={setDescription}
              onFocus={() => setFocusedField('description')}
              onBlur={() => setFocusedField(null)}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              editable={!submitting}
            />

            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setModalVisible(false)}
                disabled={submitting}
                className="flex-1 min-h-[44px] bg-surface-bg border border-surface-border rounded-lg items-center justify-center"
              >
                <Text className="text-ink font-semibold text-sm">Cancel</Text>
              </Pressable>

              <PrimaryButton
                title="Submit"
                onPress={handleApply}
                loading={submitting}
                className="flex-1"
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
