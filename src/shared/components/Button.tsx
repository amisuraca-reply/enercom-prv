import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { COLORS, FONT_SIZE, RADIUS, SPACING } from '@/shared/theme';

type ButtonVariant = 'primary' | 'secondary' | 'link';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
}

export function Button({ title, onPress, variant = 'primary', disabled = false, loading = false }: ButtonProps) {
  const isInactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isInactive, busy: loading }}
      onPress={onPress}
      disabled={isInactive}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        variant === 'primary' && isInactive && styles.primaryDisabled,
        pressed && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? COLORS.surface : COLORS.primary} />
      ) : (
        <Text style={[styles.label, labelStyles[variant]]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.sm,
  },
  primary: {
    height: 44,
    marginTop: SPACING.sm,
    backgroundColor: COLORS.primary,
  },
  primaryDisabled: {
    backgroundColor: COLORS.disabled,
  },
  secondary: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  link: {
    paddingVertical: SPACING.xs,
  },
  pressed: {
    opacity: 0.8,
  },
  label: {
    fontWeight: '600',
  },
});

const labelStyles = StyleSheet.create({
  primary: {
    color: COLORS.surface,
    fontSize: FONT_SIZE.md,
  },
  secondary: {
    color: COLORS.textSecondary,
    fontSize: FONT_SIZE.sm,
  },
  link: {
    color: COLORS.primary,
    fontSize: FONT_SIZE.sm,
  },
});
