import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, NativeModules } from 'react-native';
import { colors } from '../whatsapp-ui/theme/colors';

function restartApp() {
  NativeModules.DevSettings?.reload?.();
}

interface State { hasError: boolean; error?: Error }

export default class ErrorBoundary extends React.Component<React.PropsWithChildren, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ErrorBoundary]', error.message, info.componentStack?.slice(0, 300));
  }

  handleReset = () => this.setState({ hasError: false, error: undefined });

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Something went wrong</Text>
        <Text style={styles.subtitle}>The app ran into an unexpected error.{'\n'}Tap below to recover.</Text>
        <TouchableOpacity style={styles.btn} onPress={this.handleReset} activeOpacity={0.8}>
          <Text style={styles.btnText}>Try Again</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.btnRestart]} onPress={restartApp} activeOpacity={0.8}>
          <Text style={styles.btnText}>Restart App</Text>
        </TouchableOpacity>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1, backgroundColor: colors.dark_bg_1,
    justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32,
  },
  title: { fontSize: 22, fontWeight: '700', color: colors.dark_text_1, marginBottom: 12, textAlign: 'center' },
  subtitle: { fontSize: 15, color: colors.dark_text_2, textAlign: 'center', marginBottom: 48, lineHeight: 22 },
  btn: {
    width: '100%', paddingVertical: 16, borderRadius: 12,
    backgroundColor: colors.green_1, alignItems: 'center', marginBottom: 12,
  },
  btnRestart: { backgroundColor: colors.dark_bg_2, borderWidth: 1, borderColor: colors.dark_text_2 },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 16 },
});
