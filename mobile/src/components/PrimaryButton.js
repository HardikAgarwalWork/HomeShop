import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text } from 'react-native';
import { COLORS } from '../constants/theme';

const VARIANT_STYLES = {
  primary: {
    defaultClass: 'bg-primary',
    pressedClass: 'bg-primary-pressed',
    defaultHex: COLORS.primary,
    pressedHex: COLORS.primaryPressed,
  },
  success: {
    defaultClass: 'bg-success',
    pressedClass: 'bg-green-700',
    defaultHex: COLORS.success,
    pressedHex: '#15803d',
  },
  danger: {
    defaultClass: 'bg-danger',
    pressedClass: 'bg-red-700',
    defaultHex: COLORS.danger,
    pressedHex: '#b91c1c',
  },
};

export default function PrimaryButton({
  title,
  onPress,
  disabled = false,
  loading = false,
  variant = 'primary',
  icon = null,
  className = '',
  textClassName = '',
}) {
  const [pressed, setPressed] = useState(false);
  const palette = VARIANT_STYLES[variant] || VARIANT_STYLES.primary;
  const isDisabled = disabled || loading;

  const bgClass = isDisabled
    ? 'bg-slate-300'
    : pressed
    ? palette.pressedClass
    : palette.defaultClass;

  const backgroundColor = isDisabled
    ? '#cbd5e1'
    : pressed
    ? palette.pressedHex
    : palette.defaultHex;

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      disabled={isDisabled}
      style={{ backgroundColor }}
      className={`min-h-[44px] px-5 rounded-lg flex-row items-center justify-center ${bgClass} ${className}`}
    >
      {loading ? (
        <ActivityIndicator color="#ffffff" />
      ) : (
        <>
          {icon}
          <Text className={`text-white font-bold text-sm ${textClassName}`}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}
