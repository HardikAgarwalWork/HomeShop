import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { getAdminUsersAPI } from '../../api/auth';
import PrimaryButton from '../../components/PrimaryButton';
import { CARD_SHADOW, COLORS } from '../../constants/theme';

const ROLE_STYLES = {
  admin: {
    container: 'bg-primary-soft border-primary-border',
    text: 'text-primary',
  },
  vendor: {
    container: 'bg-success-soft border-success-border',
    text: 'text-success',
  },
  user: {
    container: 'bg-surface-bg border-surface-border',
    text: 'text-ink-muted',
  },
};

export default function AdminUsersScreen() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const fetchUsers = useCallback(async () => {
    try {
      setError(null);
      const data = await getAdminUsersAPI();
      setUsers(data);
    } catch (err) {
      console.error('Error fetching users:', err);
      setError(
        err.response?.data?.message || 'Failed to load user directory. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchUsers();
    }, [fetchUsers])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchUsers();
    setRefreshing(false);
  }, [fetchUsers]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-bg p-4">
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text className="text-ink-muted text-sm font-medium mt-3">
          Loading users...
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
            Could not load users
          </Text>
          <Text className="text-danger text-sm text-center mb-5">{error}</Text>
          <PrimaryButton
            title="Try Again"
            onPress={() => {
              setLoading(true);
              fetchUsers();
            }}
            className="px-6"
          />
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface-bg">
      <View className="px-4 pt-4 pb-1">
        <Text className="text-sm font-semibold text-ink-muted">
          {users.length} {users.length === 1 ? 'user' : 'users'}
        </Text>
      </View>

      <FlatList
        data={users}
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
        renderItem={({ item: u }) => {
          const roleKey = u.role || 'user';
          const roleStyle = ROLE_STYLES[roleKey] || ROLE_STYLES.user;

          return (
            <View
              style={CARD_SHADOW}
              className="bg-surface-card rounded-xl border border-surface-border p-4 mb-3 flex-row justify-between items-center"
            >
              <View className="flex-1 pr-3">
                <Text className="text-xs text-ink-muted mb-0.5">
                  ID: {u._id?.slice(0, 8)}...
                </Text>
                <Text className="text-base font-bold text-ink mb-0.5" numberOfLines={1}>
                  {u.name}
                </Text>
                <Text className="text-xs text-ink-muted mb-1" numberOfLines={1}>
                  {u.email}
                </Text>
                <Text className="text-[11px] text-ink-muted">
                  Joined: {new Date(u.createdAt).toLocaleDateString()}
                </Text>
              </View>

              <View
                className={`px-3 py-1 rounded-full border ${roleStyle.container}`}
              >
                <Text className={`text-xs font-bold uppercase ${roleStyle.text}`}>
                  {roleKey}
                </Text>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View
            style={CARD_SHADOW}
            className="bg-surface-card rounded-xl border border-surface-border p-6 items-center mt-2"
          >
            <Ionicons name="people-outline" size={38} color={COLORS.muted} />
            <Text className="text-ink text-base font-bold mt-3 mb-1 text-center">
              No Users Found
            </Text>
            <Text className="text-ink-muted text-sm text-center">
              No accounts found in the user directory.
            </Text>
          </View>
        }
      />
    </View>
  );
}

