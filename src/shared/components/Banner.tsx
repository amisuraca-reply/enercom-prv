import { StyleSheet, Text, View } from 'react-native';

import { COLORS, FONT_SIZE, RADIUS, SPACING } from '@/shared/theme';

type BannerTone = 'error' | 'success';

interface BannerProps {
  message: string;
  tone?: BannerTone;
}

export function Banner({ message, tone = 'error' }: BannerProps) {
  return (
    <View accessibilityRole="alert" style={[styles.banner, toneStyles[tone]]}>
      <Text style={[styles.text, textStyles[tone]]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    padding: 12,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
  },
  text: {
    fontSize: FONT_SIZE.md,
    fontWeight: '500',
    textAlign: 'center',
  },
});

const toneStyles = StyleSheet.create({
  error: {
    backgroundColor: COLORS.dangerBackground,
    borderColor: COLORS.dangerBorder,
  },
  success: {
    backgroundColor: COLORS.successBackground,
    borderColor: COLORS.successBorder,
  },
});

const textStyles = StyleSheet.create({
  error: {
    color: COLORS.dangerText,
  },
  success: {
    color: COLORS.successText,
  },
});
