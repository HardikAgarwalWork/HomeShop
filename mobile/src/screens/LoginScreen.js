import React, { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch } from 'react-redux';
import { loginAPI, resendOtpAPI } from '../api/auth';
import { saveSession } from '../api/authStorage';
import AuthLayout from '../components/AuthLayout';
import PrimaryButton from '../components/PrimaryButton';
import { COLORS } from '../constants/theme';
import { setCredentials } from '../redux/authSlice';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const data = await loginAPI(email.trim(), password);
      await saveSession(data.user, data.token);
      dispatch(setCredentials({ user: data.user, token: data.token }));
    } catch (err) {
      console.error(err);
      const errData = err.response?.data;
      if (errData?.needsVerification) {
        const verifyEmail = errData.email || email.trim();
        setError(errData.message || 'Please verify your email before signing in.');
        Alert.alert(
          'Email Not Verified',
          errData.message || 'Please verify your email first.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Verify Now',
              onPress: async () => {
                try {
                  await resendOtpAPI(verifyEmail);
                } catch {
                  // Still navigate so the user can retry resending OTP on VerifyOTP screen
                }
                navigation.navigate('VerifyOTP', { email: verifyEmail });
              },
            },
          ]
        );
      } else {
        setError(errData?.message || 'Unable to sign in. Please check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Login"
      subtitle="Sign in to continue shopping"
      error={error}
    >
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
          placeholder="Enter your password"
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
        title="Sign In"
        onPress={handleLogin}
        loading={loading}
        className="min-h-[48px]"
        textClassName="text-base"
      />

      <Pressable
        className="min-h-[44px] mt-4 items-center justify-center"
        onPress={() => navigation.navigate('Register')}
        disabled={loading}
      >
        <Text className="text-sm text-ink-muted">
          Don't have an account?{' '}
          <Text className="text-primary font-bold">Register</Text>
        </Text>
      </Pressable>
    </AuthLayout>
  );
}
