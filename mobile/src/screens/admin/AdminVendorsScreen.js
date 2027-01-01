import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import {
  approveVendorAPI,
  getVendorApplicationsAPI,
  rejectVendorAPI,
} from '../../api/vendors';
import PrimaryButton from '../../components/PrimaryButton';
import { CARD_SHADOW, COLORS } from '../../constants/theme';

export default function AdminVendorsScreen() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyKey, setBusyKey] = useState(null);
  const [error, setError] = useState(null);

  const fetchApplications = useCallback(async () => {
    try {
      setError(null);
      const data = await getVendorApplicationsAPI();
      setApplications(data);
    } catch (err) {
      console.error('Error fetching vendor applications:', err);
      setError(
        err.response?.data?.message ||
          'Failed to load vendor applications. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchApplications();
    }, [fetchApplications])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchApplications();
    setRefreshing(false);
  }, [fetchApplications]);

  const handleApprove = async (app) => {
    setBusyKey(`${app._id}:approve`);
    try {
      await approveVendorAPI(app._id);
      Alert.alert('Approved', `"${app.storeName}" has been approved.`);
      await fetchApplications();
    } catch (err) {
      Alert.alert(
        'Approve Failed',
        err.response?.data?.message || 'Failed to approve vendor.'
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleReject = (app) => {
    Alert.alert(
      'Reject Application',
      `Are you sure you want to reject "${app.storeName}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: async () => {
            setBusyKey(`${app._id}:reject`);
            try {
              await rejectVendorAPI(app._id);
              await fetchApplications();
            } catch (err) {
              Alert.alert(
                'Reject Failed',
                err.response?.data?.message || 'Failed to reject vendor.'
              );
            } finally {
              setBusyKey(null);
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
          Loading applications...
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
            Could not load applications
          </Text>
          <Text className="text-danger text-sm text-center mb-5">{error}</Text>
          <PrimaryButton
            title="Try Again"
            onPress={() => {
              setLoading(true);
              fetchApplications();
            }}
            className="px-6"
          />
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface-bg">
      <FlatList
        data={applications}
        keyExtractor={(item) => item._id}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
        renderItem={({ item: app }) => {
          const isThisBusy = Boolean(
            busyKey && busyKey.startsWith(`${app._id}:`)
          );
          const approving = busyKey === `${app._id}:approve`;
          const rejecting = busyKey === `${app._id}:reject`;

          return (
            <View
              style={CARD_SHADOW}
              className="bg-surface-card rounded-xl border border-surface-border p-4 mb-3"
            >
              <Text className="text-lg font-bold text-ink mb-1">
                {app.storeName}
              </Text>
              <Text className="text-sm text-ink-muted mb-2 leading-5">
                Description: {app.description || 'N/A'}
              </Text>
              <Text className="text-xs text-ink-muted mb-3">
                Applicant:{' '}
                <Text className="font-semibold text-ink">
                  {app.userId?.name ? `${app.userId.name} · ` : ''}
                  {app.userId?.email || 'N/A'}
                </Text>
              </Text>

              <View className="flex-row gap-2.5 pt-3 border-t border-surface-border">
                <PrimaryButton
                  title="Approve"
                  variant="success"
                  loading={approving}
                  disabled={isThisBusy && !approving}
                  onPress={() => handleApprove(app)}
                  className="flex-1"
                />
                <PrimaryButton
                  title="Reject"
                  variant="danger"
                  loading={rejecting}
                  disabled={isThisBusy && !rejecting}
                  onPress={() => handleReject(app)}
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
            <Ionicons name="storefront-outline" size={38} color={COLORS.muted} />
            <Text className="text-ink text-base font-bold mt-3 mb-1 text-center">
              No Pending Applications
            </Text>
            <Text className="text-ink-muted text-sm text-center">
              All vendor applications have been reviewed.
            </Text>
          </View>
        }
      />
    </View>
  );
}

