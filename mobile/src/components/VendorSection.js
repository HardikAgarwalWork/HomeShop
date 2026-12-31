import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { applyVendorAPI } from '../api/vendors';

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
      Alert.alert('Application Failed', error.response?.data?.message || 'Could not submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  if (role === 'vendor') {
    return (
      <View className="bg-white rounded-xl border border-gray-200 p-4 mb-5">
        <Text className="text-base font-bold text-gray-800 mb-3">Vendor Overview</Text>
        <View className="flex-row flex-wrap justify-between">
          {STAT_CARDS.map((card) => (
            <View
              key={card.key}
              className="w-[48%] bg-gray-50 rounded-lg p-3 mb-2 border border-gray-100"
            >
              <Text className="text-xs text-gray-500 mb-1">{card.label}</Text>
              <Text className="text-lg font-bold text-blue-600">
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
    <View className="bg-white rounded-xl border border-gray-200 p-4 mb-5">
      <View className="flex-row items-center justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-base font-bold text-gray-800">Sell on Home Shop</Text>
          {status === 'none' && (
            <Text className="text-xs text-gray-500 mt-1">
              Apply to open your store and list products.
            </Text>
          )}
          {status === 'pending' && (
            <Text className="text-xs text-amber-700 mt-1">
              Store "{vendorStatus.storeName}" is pending admin approval.
            </Text>
          )}
          {status === 'approved' && (
            <Text className="text-xs text-green-700 mt-1">
              Store "{vendorStatus.storeName}" is approved! Refresh to update your role.
            </Text>
          )}
        </View>

        {status === 'none' && (
          <TouchableOpacity
            onPress={() => setModalVisible(true)}
            className="bg-blue-600 px-4 py-2.5 rounded-lg"
          >
            <Text className="text-white text-xs font-bold">Become a Vendor</Text>
          </TouchableOpacity>
        )}

        {status === 'pending' && (
          <View className="bg-amber-100 px-3 py-1.5 rounded-full">
            <Text className="text-amber-700 text-xs font-semibold">PENDING</Text>
          </View>
        )}

        {status === 'approved' && (
          <TouchableOpacity
            onPress={onRefreshRole}
            disabled={refreshingRole}
            className={`px-3 py-2 rounded-lg ${refreshingRole ? 'bg-green-400' : 'bg-green-600'}`}
          >
            {refreshingRole ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text className="text-white text-xs font-bold">Refresh Role</Text>
            )}
          </TouchableOpacity>
        )}
      </View>

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-2xl p-6">
            <Text className="text-xl font-bold text-gray-800 mb-1">Apply to be a Vendor</Text>
            <Text className="text-xs text-gray-500 mb-4">
              Your application will be reviewed by an admin.
            </Text>

            <Text className="text-xs font-semibold text-gray-700 mb-1">Store Name *</Text>
            <TextInput
              className="bg-gray-100 p-3.5 rounded-lg mb-4 text-gray-800"
              placeholder="e.g. Urban Threads"
              value={storeName}
              onChangeText={setStoreName}
            />

            <Text className="text-xs font-semibold text-gray-700 mb-1">
              Store Description
            </Text>
            <TextInput
              className="bg-gray-100 p-3.5 rounded-lg mb-5 text-gray-800"
              placeholder="Tell us what you sell..."
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />

            <View className="flex-row gap-3">
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                disabled={submitting}
                className="flex-1 bg-gray-200 p-3.5 rounded-lg items-center"
              >
                <Text className="text-gray-700 font-semibold">Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleApply}
                disabled={submitting}
                className="flex-1 bg-blue-600 p-3.5 rounded-lg items-center"
              >
                {submitting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="text-white font-bold">Submit</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
