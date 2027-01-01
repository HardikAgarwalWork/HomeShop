import React, { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { registerAPI } from '../api/auth';
import AuthLayout from '../components/AuthLayout';
import PrimaryButton from '../components/PrimaryButton';
import { COLORS } from '../constants/theme';

export default function RegisterScreen({ navigation }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password) {
      setError('Please fill in your name, email, and password.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const trimmedEmail = email.trim();
      await registerAPI(name.trim(), trimmedEmail, password);
      Alert.alert('Success', 'OTP sent to your email');
      navigation.navigate('VerifyOTP', { email: trimmedEmail });
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create Account"
      subtitle="Join HomeShop to start shopping"
      error={error}
    >
      <Text className="text-xs font-semibold text-ink mb-1.5">Full Name</Text>
      <TextInput
        className={`bg-surface-card min-h-[44px] px-3.5 py-2.5 rounded-lg border mb-4 text-ink text-sm ${
          focusedField === 'name' ? 'border-primary' : 'border-surface-border'
        }`}
        placeholder="Enter your name"
        placeholderTextColor={COLORS.muted}
        value={name}
        onChangeText={(text) => {
          if (error) setError(null);
          setName(text);
        }}
        onFocus={() => setFocusedField('name')}
        onBlur={() => setFocusedField(null)}
        editable={!loading}
      />

      <Text className="text-xs font-semibold text-ink mb-1.5">Email</Text>
      <TextInput
        className={`bg-surface-card min-h-[44px] px-3.5 py-2.5 rounded-lg border mb-4 text-ink text-sm ${
          focusedField === 'email' ? 'border-primary' : 'border-surface-border'
        }`}
        placeholder="you@example.com"
        placeholderTextColor={COLORS.muted}
        value={email}
        onChangeText={(text) => {
          if (error) setError(null);
          setEmail(text);
        }}
        onFocus={() => setFocusedField('email')}
        onBlur={() => setFocusedField(null)}
        autoCapitalize="none"
        keyboardType="email-address"
        editable={!loading}
      />

      <Text className="text-xs font-semibold text-ink mb-1.5">Password</Text>
      <View
        className={`flex-row items-center bg-surface-card min-h-[44px] pl-3.5 pr-1 rounded-lg border mb-5 ${
          focusedField === 'password' ? 'border-primary' : 'border-surface-border'
        }`}
      >
        <TextInput
          className="flex-1 py-2.5 text-ink text-sm"
          placeholder="Create a password"
          placeholderTextColor={COLORS.muted}
          value={password}
          onChangeText={(text) => {
            if (error) setError(null);
            setPassword(text);
          }}
          onFocus={() => setFocusedField('password')}
          onBlur={() => setFocusedField(null)}
          secureTextEntry={!showPassword}
          editable={!loading}
        />
        <Pressable
          onPress={() => setShowPassword((prev) => !prev)}
          className="min-w-[44px] min-h-[44px] items-center justify-center"
          accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
        >
          <Ionicons
            name={showPassword ? 'eye-off-outline' : 'eye-outline'}
            size={20}
            color={COLORS.muted}
          />
        </Pressable>
      </View>

      <PrimaryButton
        title="Sign Up"
        onPress={handleRegister}
        loading={loading}
        className="min-h-[48px]"
        textClassName="text-base"
      />

      <Pressable
        className="min-h-[44px] mt-4 items-center justify-center"
        onPress={() => navigation.goBack()}
        disabled={loading}
      >
        <Text className="text-sm text-ink-muted">
          Already have an account?{' '}
          <Text className="text-primary font-bold">Sign In</Text>
        </Text>
      </Pressable>
    </AuthLayout>
  );
}
