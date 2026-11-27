import React, { useState, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
  Linking,
  requireNativeComponent,
  UIManager,
  findNodeHandle,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { colors } from '../whatsapp-ui/theme/colors';
import { usePremium } from '../hooks/usePremium';
import { useBrowserBandwidth } from '../hooks/useBrowserBandwidth';
import PaywallModal from '../components/PaywallModal';

const ProxiedWebView = requireNativeComponent<{
  url: string;
  style?: any;
  onNavigationChange?: (e: any) => void;
  onLoadingChange?: (e: any) => void;
}>('ProxiedWebView');

function dispatchCommand(ref: React.RefObject<any>, command: string) {
  const node = findNodeHandle(ref.current);
  if (!node) return;
  UIManager.dispatchViewManagerCommand(node, command, []);
}

type NavState = {
  url: string;
  title: string;
  canGoBack: boolean;
  canGoForward: boolean;
  loading: boolean;
};

export default function BrowserScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { isPremium } = usePremium();
  const { usedMB, limitMB, isOverLimit, recordPageLoad } = useBrowserBandwidth(isPremium);
  const webViewRef = useRef<any>(null);
  const [addressText, setAddressText] = useState('https://');
  const [navState, setNavState] = useState<NavState>({
    url: '',
    title: '',
    canGoBack: false,
    canGoForward: false,
    loading: false,
  });
  const [committedUrl, setCommittedUrl] = useState('https://duckduckgo.com');
  const [paywallVisible, setPaywallVisible] = useState(false);
  const wasLoadingRef = useRef(false);

  const handleNavigationChange = useCallback((e: any) => {
    const state: NavState = e?.nativeEvent;
    if (!state) return;
    setNavState(state);
    if (state.url && state.url !== addressText) {
      setAddressText(state.url);
    }
  }, [addressText]);

  const handleLoadingChange = useCallback((e: any) => {
    const loading = e?.nativeEvent?.loading;
    if (loading === undefined) return;
    // Track page loads: when loading transitions from true→false, a page finished
    if (wasLoadingRef.current && !loading) {
      recordPageLoad();
    }
    wasLoadingRef.current = loading;
    setNavState(prev => ({ ...prev, loading }));
  }, [recordPageLoad]);

  const handleSubmit = useCallback(() => {
    if (isOverLimit) {
      setPaywallVisible(true);
      return;
    }
    let url = addressText.trim();
    if (!url) return;
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = url.includes('.') ? `https://${url}` : `https://duckduckgo.com/?q=${encodeURIComponent(url)}`;
    }
    setAddressText(url);
    setCommittedUrl(url);
  }, [addressText, isOverLimit]);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
          <Text style={styles.closeText}>✕</Text>
        </TouchableOpacity>

        <View style={styles.addressBarWrapper}>
          {navState.loading && (
            <ActivityIndicator size="small" color={colors.green_1} style={styles.spinner} />
          )}
          <TextInput
            style={styles.addressBar}
            value={addressText}
            onChangeText={setAddressText}
            onSubmitEditing={handleSubmit}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            returnKeyType="go"
            selectTextOnFocus
            placeholderTextColor={colors.dark_text_2}
            placeholder={t('browser.searchPlaceholder')}
          />
        </View>

        <View style={styles.navButtons}>
          <TouchableOpacity
            onPress={() => dispatchCommand(webViewRef, 'goBack')}
            disabled={!navState.canGoBack}
            style={styles.navBtn}
          >
            <Text style={[styles.navBtnText, !navState.canGoBack && styles.disabled]}>‹</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => dispatchCommand(webViewRef, 'goForward')}
            disabled={!navState.canGoForward}
            style={styles.navBtn}
          >
            <Text style={[styles.navBtnText, !navState.canGoForward && styles.disabled]}>›</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Proxy badge */}
      <View style={styles.proxyBadge}>
        <View style={styles.proxyDot} />
        <Text style={styles.proxyText}>{t('browser.protected')}</Text>
      </View>

      {/* Free tier bandwidth banner */}
      {!isPremium && (
        <TouchableOpacity
          style={[styles.bandwidthBanner, isOverLimit && styles.bandwidthBannerOver]}
          onPress={() => setPaywallVisible(true)}
        >
          <Text style={[styles.bandwidthText, isOverLimit && styles.bandwidthTextOver]}>
            {isOverLimit
              ? `Limit reached: ${usedMB} / ${limitMB} MB · `
              : `${usedMB} / ${limitMB} MB used · `}
            <Text style={styles.bandwidthLink}>Upgrade for unlimited</Text>
          </Text>
        </TouchableOpacity>
      )}

      {/* Web view or limit overlay */}
      {isOverLimit ? (
        <View style={styles.limitOverlay}>
          <Text style={styles.limitTitle}>Browsing Limit Reached</Text>
          <Text style={styles.limitSubtitle}>
            You've used {usedMB} MB of your {limitMB} MB free monthly allowance.
          </Text>
          <TouchableOpacity style={styles.limitButton} onPress={() => setPaywallVisible(true)}>
            <Text style={styles.limitButtonText}>Upgrade to Premium</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ProxiedWebView
          ref={webViewRef}
          url={committedUrl}
          style={styles.webView}
          onNavigationChange={handleNavigationChange}
          onLoadingChange={handleLoadingChange}
        />
      )}

      <PaywallModal
        visible={paywallVisible}
        feature={t('premium.browser')}
        onClose={() => setPaywallVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.dark_bg_1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.dark_border_1,
    gap: 6,
  },
  headerBtn: { padding: 6 },
  closeText: { fontSize: 18, color: colors.dark_text_2 },
  addressBarWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dark_bg_2,
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 36,
  },
  spinner: { marginRight: 6 },
  addressBar: { flex: 1, fontSize: 13, color: colors.dark_text_1 },
  navButtons: { flexDirection: 'row', gap: 4 },
  navBtn: { padding: 4 },
  navBtnText: { fontSize: 26, color: colors.dark_text_1, lineHeight: 28 },
  disabled: { opacity: 0.3 },
  proxyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    gap: 5,
    backgroundColor: 'rgba(37,211,102,0.07)',
  },
  proxyDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.green_1 },
  proxyText: { fontSize: 11, color: colors.green_1, fontWeight: '500' },
  bandwidthBanner: {
    backgroundColor: 'rgba(255,180,0,0.1)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,180,0,0.2)',
    paddingVertical: 5,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  bandwidthBannerOver: {
    backgroundColor: 'rgba(239,68,68,0.12)',
    borderBottomColor: 'rgba(239,68,68,0.25)',
  },
  bandwidthText: { fontSize: 11, color: '#FFB400' },
  bandwidthTextOver: { color: '#EF4444' },
  bandwidthLink: { fontWeight: '600', textDecorationLine: 'underline' },
  webView: { flex: 1 },
  limitOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  limitTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.dark_text_1,
    marginBottom: 8,
  },
  limitSubtitle: {
    fontSize: 14,
    color: colors.dark_text_2,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  limitButton: {
    backgroundColor: colors.green_1,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
  },
  limitButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
});
