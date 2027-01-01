import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch } from 'react-redux';
import { resendOtpAPI, verifyOtpAPI } from '../api/auth';
import { saveSession } from '../api/authStorage';
import AuthLayout from '../components/AuthLayout';
import PrimaryButton from '../components/PrimaryButton';
import { COLORS } from '../constants/theme';
import { setCredentials } from '../redux/authSlice';

const RESEND_COOLDOWN_SECONDS = 30;

export default function VerifyOTPScreen({ route, navigation }) {
  const email = route.params?.email || '';
  const [otp, setOtp] = useState('');
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const dispatch = useDispatch();

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Register');
    }
  };

  const handleVerify = async () => {
    if (!email) {
      setError('Missing email address. Please register again.');
      return;
    }
    if (!otp.trim()) {
      setError('Please enter the 6-digit OTP.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const data = await verifyOtpAPI(email, otp.trim());
      await saveSession(data.user, data.token);
      dispatch(setCredentials({ user: data.user, token: data.token }));
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Invalid OTP. Please check and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || resending || !email) return;

    setError(null);
    setResending(true);
    try {
      const data = await resendOtpAPI(email);
      setOtp('');
      setCooldown(RESEND_COOLDOWN_SECONDS);
      Alert.alert('OTP Sent', data.message || 'A new OTP has been sent to your email.');
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Could not resend OTP. Please try again.');
    } finally {
      setResending(false);
    }
  };

  const backButton = (
    <Pressable
      onPress={handleBack}
      disabled={loading || resending}
      className="self-start min-h-[44px] flex-row items-center pr-4"
    >
      <Ionicons name="arrow-back" size={18} color={COLORS.primary} />
      <Text className="text-primary font-bold text-sm ml-1.5">Back</Text>
    </Pressable>
  );

  if (!email) {
    return (
      <AuthLayout
        title="Email Required"
        subtitle="No email address was provided for OTP verification."
        topLeft={backButton}
      >
        <PrimaryButton
          title="Back to Register"
          onPress={() => navigation.navigate('Register')}
          className="min-h-[48px]"
          textClassName="text-base"
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Verify OTP"
      subtitle={`Enter the 6-digit OTP sent to\n${email}`}
      error={error}
      topLeft={backButton}
    >
      <Text className="text-xs font-semibold text-ink mb-1.5">6-Digit OTP</Text>
      <TextInput
        className={`bg-surface-card min-h-[52px] px-4 py-3 rounded-lg border mb-5 text-ink text-center text-2xl font-bold tracking-widest ${
          focused ? 'border-primary' : 'border-surface-border'
        }`}
        placeholder="------"
        placeholderTextColor={COLORS.muted}
        value={otp}
        onChangeText={(text) => {
          if (error) setError(null);
          setOtp(text);
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        maxLength={6}
        editable={!loading && !resending}
      />

      <PrimaryButton
        title="Verify & Login"
        onPress={handleVerify}
        loading={loading}
        disabled={resending}
        className="min-h-[48px]"
        textClassName="text-base"
      />

      <View className="mt-4 items-center">
        <Pressable
          onPress={handleResendOtp}
          disabled={cooldown > 0 || resending || loading}
          className="min-h-[44px] px-4 items-center justify-center"
        >
          {resending ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : (
            <Text
              className={`text-sm font-bold ${
                cooldown > 0 ? 'text-ink-muted' : 'text-primary'
              }`}
            >
              {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
            </Text>
          )}
        </Pressable>

        <Pressable
          onPress={() => navigation.navigate('Login')}
          disabled={loading || resending}
          className="min-h-[44px] px-4 items-center justify-center"
        >
          <Text className="text-ink-muted text-sm">
            Already verified?{' '}
            <Text className="text-primary font-bold">Sign In</Text>
          </Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
}
