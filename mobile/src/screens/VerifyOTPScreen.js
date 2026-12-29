import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useDispatch } from 'react-redux';
import { resendOtpAPI, verifyOtpAPI } from '../api/auth';
import { saveSession } from '../api/authStorage';
import { setCredentials } from '../redux/authSlice';

const RESEND_COOLDOWN_SECONDS = 30;

export default function VerifyOTPScreen({ route, navigation }) {
  const email = route.params?.email || '';
  const [otp, setOtp] = useState('');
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

  const handleVerify = async () => {
    if (!email) {
      Alert.alert('Error', 'Missing email address. Please register again.');
      navigation.goBack();
      return;
    }
    if (!otp.trim()) {
      Alert.alert('Error', 'Please enter the OTP');
      return;
    }

    setLoading(true);
    try {
      const data = await verifyOtpAPI(email, otp.trim());
      await saveSession(data.user, data.token);
      dispatch(setCredentials({ user: data.user, token: data.token }));
    } catch (error) {
      console.error(error);
      Alert.alert('Verification Failed', error.response?.data?.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || resending || !email) return;

    setResending(true);
    try {
      const data = await resendOtpAPI(email);
      setOtp('');
      setCooldown(RESEND_COOLDOWN_SECONDS);
      Alert.alert('OTP Sent', data.message || 'A new OTP has been sent to your email.');
    } catch (error) {
      console.error(error);
      Alert.alert('Resend Failed', error.response?.data?.message || 'Could not resend OTP');
    } finally {
      setResending(false);
    }
  };

  const handleBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Register');
    }
  };

  return (
    <View className="flex-1 bg-white p-6">
      {/* Top Back Button */}
      <TouchableOpacity
        onPress={handleBack}
        disabled={loading || resending}
        className="self-start mt-8 py-2 pr-4"
      >
        <Text className="text-blue-600 font-semibold text-base">← Back</Text>
      </TouchableOpacity>

      <View className="flex-1 justify-center">
        <Text className="text-3xl font-bold text-center text-blue-600 mb-3">Verify OTP</Text>
        <Text className="text-center text-gray-500 mb-8">
          Enter the 6-digit OTP sent to{'\n'}
          <Text className="font-semibold text-gray-700">{email}</Text>
        </Text>

        <TextInput
          className="bg-gray-100 p-4 rounded-lg mb-6 text-gray-800 text-center text-2xl tracking-widest"
          placeholder="------"
          value={otp}
          onChangeText={setOtp}
          keyboardType="number-pad"
          maxLength={6}
        />

        <TouchableOpacity
          className="bg-blue-600 p-4 rounded-lg items-center"
          onPress={handleVerify}
          disabled={loading || resending}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text className="text-white font-bold text-lg">Verify & Login</Text>
          )}
        </TouchableOpacity>

        {/* Resend OTP Section */}
        <View className="mt-6 items-center">
          <TouchableOpacity
            onPress={handleResendOtp}
            disabled={cooldown > 0 || resending || loading}
            className="py-2 px-4"
          >
            {resending ? (
              <ActivityIndicator size="small" color="#2563eb" />
            ) : (
              <Text
                className={`font-semibold ${
                  cooldown > 0 ? 'text-gray-400' : 'text-blue-600'
                }`}
              >
                {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate('Login')}
            disabled={loading || resending}
            className="mt-3 py-2"
          >
            <Text className="text-gray-500 text-sm">
              Already verified? <Text className="text-blue-500 font-semibold">Back to Sign In</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
