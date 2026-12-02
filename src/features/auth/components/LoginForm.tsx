import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { getApiErrorMessage } from '@/core/api/errors';
import { useAuth } from '@/features/auth/AuthProvider';
import { Banner } from '@/shared/components/Banner';
import { Button } from '@/shared/components/Button';
import { TextField } from '@/shared/components/TextField';
import { COLORS, FONT_SIZE, SPACING } from '@/shared/theme';

export function LoginForm() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');

  const canSubmit = username.length > 0 && password.length > 0;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsSubmitting(true);
    setApiError('');
    try {
      // On success the router guard swaps to the protected stack
      await login(username, password);
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'Credenziali non valide o errore di connessione.'));
      setIsSubmitting(false);
    }
  };

  return (
    <View>
      <Text style={styles.title}>{"Accedi all'Area Riservata"}</Text>

      {apiError ? <Banner message={apiError} /> : null}

      <TextField
        placeholder="mario.rossi@example.com"
        value={username}
        onChangeText={(text) => {
          setUsername(text);
          setApiError('');
        }}
        autoCapitalize="none"
        autoComplete="username"
        keyboardType="email-address"
      />
      <TextField
        placeholder="Esempio.2026"
        value={password}
        onChangeText={(text) => {
          setPassword(text);
          setApiError('');
        }}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        onSubmitEditing={handleSubmit}
      />

      <Button title="Accedi" onPress={handleSubmit} disabled={!canSubmit} loading={isSubmitting} />
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: FONT_SIZE.xl,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.lg,
    textAlign: 'center',
  },
});
