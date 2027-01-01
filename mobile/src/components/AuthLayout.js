import React from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CARD_SHADOW, COLORS } from '../constants/theme';

export default function AuthLayout({
  title,
  subtitle,
  error,
  topLeft = null,
  children,
}) {
  return (
    <SafeAreaView className="flex-1 bg-surface-bg" edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            padding: 16,
          }}
        >
          {topLeft ? <View className="mb-3">{topLeft}</View> : null}

          {/* App Brand on Top */}
          <View className="items-center mb-6">
            <View className="flex-row items-center">
              <Image
                source={require('../../assets/home-shop.png')}
                className="w-10 h-10 rounded-lg mr-2.5"
                resizeMode="cover"
              />
              <Text className="text-3xl font-extrabold text-ink tracking-tight">
                HomeShop<Text className="text-primary">.</Text>
              </Text>
            </View>
          </View>

          {/* Centred White Card */}
          <View
            style={CARD_SHADOW}
            className="w-full bg-surface-card rounded-xl border border-surface-border overflow-hidden"
          >
            {/* Subtle Orange Top Accent Bar (matches website auth.css) */}
            <View className="h-1 bg-primary w-full" />

            <View className="p-6">
              <Text className="text-2xl font-bold text-ink text-center mb-1">
                {title}
              </Text>
              {subtitle ? (
                <Text className="text-sm text-ink-muted text-center mb-5 leading-5">
                  {subtitle}
                </Text>
              ) : (
                <View className="mb-5" />
              )}

              {error ? (
                <View className="mb-4 px-3.5 py-3 bg-danger-soft border border-danger-border rounded-lg flex-row items-center">
                  <Ionicons
                    name="alert-circle-outline"
                    size={18}
                    color={COLORS.danger}
                  />
                  <Text className="text-xs font-semibold text-danger ml-2 flex-1">
                    {error}
                  </Text>
                </View>
              ) : null}

              {children}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
