import { StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';

import { COLORS, FONT_SIZE, RADIUS, SPACING } from '@/shared/theme';

interface TextFieldProps extends TextInputProps {
  errorMessage?: string;
}

export function TextField({ errorMessage, style, ...inputProps }: TextFieldProps) {
  return (
    <View style={styles.container}>
      {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
      <TextInput
        placeholderTextColor={COLORS.placeholder}
        style={[styles.input, errorMessage ? styles.inputError : null, style]}
        {...inputProps}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 14,
  },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    fontSize: FONT_SIZE.md,
    backgroundColor: COLORS.inputBackground,
    color: COLORS.text,
  },
  inputError: {
    borderColor: COLORS.danger,
  },
  error: {
    color: COLORS.danger,
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    marginBottom: SPACING.xs,
  },
});
