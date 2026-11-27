import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  StatusBar,
  Linking,
} from 'react-native';
import { colors } from '../whatsapp-ui/theme/colors';
import { loginToMatrix } from './MatrixAuth';
import { MatrixClient } from 'matrix-js-sdk';

type LoginScreenProps = {
  onLoginSuccess: (client: MatrixClient) => void;
  onRegisterPress?: () => void;
};

export default function LoginScreen({ onLoginSuccess, onRegisterPress }: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      Alert.alert('Error', 'Please enter both username and password');
      return;
    }

    setLoading(true);
    try {
      const client = await loginToMatrix(username, password);
      onLoginSuccess(client);
    } catch (error: any) {
      Alert.alert('Login Failed', error.message || 'Invalid credentials');
      setLoading(false);
    }
  };

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={colors.dark_bg_1} />
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.logo}>Asphalon</Text>

          <View style={styles.form}>
            <TextInput
              style={styles.input}
              placeholder="Username"
              placeholderTextColor={colors.dark_text_2}
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
            />

            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor={colors.dark_text_2}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              editable={!loading}
            />

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={colors.dark_text_1} />
              ) : (
                <Text style={styles.buttonText}>Sign In</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                const user = username.trim();
                const subject = user
                  ? `Password Reset — @${user}`
                  : 'Password Reset Request';
                Linking.openURL(`mailto:support@example.com?subject=${encodeURIComponent(subject)}`);
              }}
              disabled={loading}
            >
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.secondaryButton, loading && styles.buttonDisabled]}
              onPress={onRegisterPress}
              disabled={loading || !onRegisterPress}
            >
              <Text style={styles.secondaryButtonText}>Create Account</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.dark_bg_1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
    backgroundColor: colors.dark_bg_1,
  },
  logo: {
    fontSize: 48,
    fontWeight: '700',
    color: colors.green_1,
    textAlign: 'center',
    marginBottom: 48,
  },
  form: {
    marginBottom: 32,
  },
  input: {
    backgroundColor: colors.dark_bg_2,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: colors.dark_text_1,
    marginBottom: 16,
  },
  button: {
    backgroundColor: colors.green_1,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.dark_text_1,
  },
  secondaryButton: {
    backgroundColor: colors.dark_bg_2,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
    borderWidth: 1,
    borderColor: colors.green_1,
  },
  secondaryButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.green_1,
  },
  forgotText: {
    fontSize: 14,
    color: colors.dark_text_2,
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
});
