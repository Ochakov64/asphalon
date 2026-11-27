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
  ScrollView,
  Modal,
  FlatList,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '../whatsapp-ui/theme/colors';
import { registerToMatrix, loginAfterRegister } from './MatrixAuth';
import { SUPPORTED_LANGUAGES, setLanguage } from '../../i18n';

type RegisterScreenProps = {
  onRegisterSuccess: () => void;
  onBackToLogin: () => void;
};

export default function RegisterScreen({
  onRegisterSuccess,
  onBackToLogin,
}: RegisterScreenProps) {
  const { t, i18n } = useTranslation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!username.trim() || !password.trim() || !confirmPassword.trim()) {
      Alert.alert(t('common.error'), 'Please fill in all required fields');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert(t('common.error'), t('auth.passwordMismatch'));
      return;
    }

    if (password.length < 6) {
      Alert.alert(t('common.error'), 'Password must be at least 6 characters');
      return;
    }

    const phoneVal = phone.trim();
    if (phoneVal && !/^\+\d{7,15}$/.test(phoneVal)) {
      Alert.alert(t('common.error'), 'Phone number must be in international format (e.g. +391234567890)');
      return;
    }

    setLoading(true);
    try {
      await registerToMatrix(username, password);

      if (phoneVal) {
        try {
          const { access_token } = await loginAfterRegister(username, password);
          await fetch('https://matrix.example.com/api/v1/account/phone', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${access_token}`,
            },
            body: JSON.stringify({ phone: phoneVal }),
          });
        } catch {
          // Non-fatal — phone can be added later in Settings
        }
      }

      Alert.alert(
        'Success',
        'Account created! You can now log in.',
        [{ text: t('common.ok'), onPress: onBackToLogin }]
      );
    } catch (error: any) {
      const code = error?.data?.errcode || error?.errcode || '';
      if (code === 'M_USER_IN_USE') {
        Alert.alert('Username Taken', 'That username is already registered. Please choose a different one.');
      } else {
        Alert.alert(t('auth.registerFailed'), error.message || 'Unable to create account. Please try again.');
      }
      setLoading(false);
    }
  };

  const currentLang = i18n.language?.split('-')[0] || 'en';
  const currentLangLabel = SUPPORTED_LANGUAGES.find(l => l.code === currentLang)?.label || 'English';
  const [langPickerOpen, setLangPickerOpen] = useState(false);

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={colors.dark_bg_1} />
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.logo}>Asphalon</Text>

          <View style={styles.form}>
            <TextInput
              style={styles.input}
              placeholder={t('auth.username')}
              placeholderTextColor={colors.dark_text_2}
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
            />

            <TextInput
              style={styles.input}
              placeholder={t('auth.password')}
              placeholderTextColor={colors.dark_text_2}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              editable={!loading}
            />

            <TextInput
              style={styles.input}
              placeholder={t('auth.confirmPassword')}
              placeholderTextColor={colors.dark_text_2}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              autoCapitalize="none"
              editable={!loading}
            />

            {/* Language dropdown */}
            <Text style={styles.langLabel}>{t('auth.language')}</Text>
            <TouchableOpacity
              style={styles.langDropdown}
              onPress={() => setLangPickerOpen(true)}
              disabled={loading}
            >
              <Text style={styles.langDropdownText}>{currentLangLabel}</Text>
              <Text style={styles.langDropdownArrow}>▼</Text>
            </TouchableOpacity>

            <TextInput
              style={[styles.input, styles.inputOptional]}
              placeholder="Phone number — optional (e.g. +391234567890)"
              placeholderTextColor={colors.dark_text_2}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              autoCapitalize="none"
              editable={!loading}
            />
            <Text style={styles.optionalHint}>
              Adding your phone number lets others find you by number
            </Text>

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleRegister}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={colors.dark_text_1} />
              ) : (
                <Text style={styles.buttonText}>{t('auth.registerButton')}</Text>
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity onPress={onBackToLogin} disabled={loading}>
            <Text style={styles.linkText}>{t('common.back')} to Sign In</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>

      {/* Language picker modal */}
      <Modal visible={langPickerOpen} transparent animationType="fade" onRequestClose={() => setLangPickerOpen(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setLangPickerOpen(false)}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>{t('auth.language')}</Text>
            <FlatList
              data={SUPPORTED_LANGUAGES}
              keyExtractor={(item) => item.code}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.langOption, currentLang === item.code && styles.langOptionActive]}
                  onPress={() => {
                    setLanguage(item.code);
                    setLangPickerOpen(false);
                  }}
                >
                  <Text style={[styles.langOptionText, currentLang === item.code && styles.langOptionTextActive]}>
                    {item.label}
                  </Text>
                  {currentLang === item.code && <Text style={styles.langCheck}>✓</Text>}
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.dark_bg_1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 40,
    backgroundColor: colors.dark_bg_1,
  },
  logo: {
    fontSize: 48,
    fontWeight: '700',
    color: colors.green_1,
    textAlign: 'center',
    marginBottom: 24,
  },
  form: { marginBottom: 32 },
  input: {
    backgroundColor: colors.dark_bg_2,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: colors.dark_text_1,
    marginBottom: 16,
  },
  inputOptional: {
    marginBottom: 4,
    borderWidth: 1,
    borderColor: colors.dark_border_1,
  },
  optionalHint: {
    fontSize: 12,
    color: colors.dark_text_2,
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  langLabel: {
    fontSize: 13,
    color: colors.dark_text_2,
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  langDropdown: {
    backgroundColor: colors.dark_bg_2,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  langDropdownText: {
    fontSize: 16,
    color: colors.dark_text_1,
  },
  langDropdownArrow: {
    fontSize: 12,
    color: colors.dark_text_2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalSheet: {
    backgroundColor: colors.dark_bg_1,
    borderRadius: 16,
    width: '80%',
    maxHeight: '60%',
    paddingVertical: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.dark_text_1,
    textAlign: 'center',
    marginBottom: 12,
    paddingHorizontal: 20,
  },
  langOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.dark_border_1,
  },
  langOptionActive: {
    backgroundColor: 'rgba(80, 200, 120, 0.1)',
  },
  langOptionText: {
    fontSize: 16,
    color: colors.dark_text_1,
  },
  langOptionTextActive: {
    color: colors.green_1,
    fontWeight: '600',
  },
  langCheck: {
    fontSize: 16,
    color: colors.green_1,
    fontWeight: '700',
  },
  button: {
    backgroundColor: colors.green_1,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { fontSize: 17, fontWeight: '600', color: colors.dark_text_1 },
  linkText: {
    fontSize: 14,
    color: colors.green_1,
    textAlign: 'center',
    marginTop: 16,
  },
});
