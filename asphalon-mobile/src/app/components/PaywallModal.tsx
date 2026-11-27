import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Linking,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import i18n from 'i18next';
import { colors } from '../whatsapp-ui/theme/colors';
// import { useAppleIAP } from '../hooks/useAppleIAP'; // Temporarily disabled for React Native 0.85 compat

type Props = {
  visible: boolean;
  feature?: string;
  onClose: () => void;
};

export default function PaywallModal({ visible, feature, onClose }: Props) {
  const { t } = useTranslation();
  // const { purchasing, purchase: appleIAPPurchase } = useAppleIAP(); // Temporarily disabled

  const features = [
    { label: t('premium.fileTransfers'), free: t('premium.free50mb'), premium: t('premium.premium2gb') },
    { label: t('premium.browser'), free: t('premium.free500mb'), premium: t('premium.unlimitedBrowser') },
    { label: t('premium.disappearing'), free: '—', premium: '✓' },
    { label: t('premium.customThemes'), free: '—', premium: t('premium.comingSoon') },
  ];

  const handleGetPremium = () => {
    Linking.openURL('https://asphalon.com/premium');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <Text style={styles.title}>{t('premium.title')}</Text>
          {feature && (
            <Text style={styles.subtitle}>
              <Text style={styles.featureName}>{feature}</Text> {t('premium.requires')}
            </Text>
          )}

          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={[styles.col1, styles.headerText]} />
              <Text style={[styles.col2, styles.headerText]}>Free</Text>
              <Text style={[styles.col2, styles.headerText, styles.premiumCol]}>Premium</Text>
            </View>
            {features.map((f) => (
              <View key={f.label} style={styles.tableRow}>
                <Text style={[styles.col1, styles.rowLabel]}>{f.label}</Text>
                <Text style={[styles.col2, styles.rowFree]}>{f.free}</Text>
                <Text style={[styles.col2, styles.rowPremium]}>{f.premium}</Text>
              </View>
            ))}
          </View>

          <View style={styles.pricing}>
            <Text style={styles.price}>$4.99<Text style={styles.pricePer}>{t('premium.perMonth')}</Text></Text>
            {i18n.language?.startsWith('ru') && (
              <Text style={styles.priceAlt}>{t('premium.russiaPrice')}</Text>
            )}
          </View>

          {Platform.OS === 'ios' && (
            <TouchableOpacity
              style={styles.ctaButton}
              onPress={handleGetPremium}
            >
              <Text style={styles.ctaText}>Get Premium</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.webButton} onPress={handleGetPremium}>
            <Text style={styles.webButtonText}>{t('premium.getPremium')} (Web)</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
            <Text style={styles.cancelText}>{t('premium.maybeLater')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.dark_bg_1,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 12,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.dark_border_2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.dark_text_1,
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: colors.dark_text_2,
    textAlign: 'center',
    marginBottom: 20,
  },
  featureName: {
    color: colors.dark_text_1,
    fontWeight: '600',
  },
  table: {
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: colors.dark_bg_2,
    marginBottom: 20,
  },
  tableHeader: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.dark_border_1,
  },
  tableRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.dark_border_1,
  },
  col1: { flex: 2 },
  col2: { flex: 1, textAlign: 'center' },
  headerText: { fontSize: 12, fontWeight: '600', color: colors.dark_text_2 },
  premiumCol: { color: colors.green_1 },
  rowLabel: { fontSize: 13, color: colors.dark_text_1 },
  rowFree: { fontSize: 13, color: colors.dark_text_2 },
  rowPremium: { fontSize: 13, color: colors.green_1, fontWeight: '500' },
  pricing: {
    alignItems: 'center',
    marginBottom: 20,
  },
  price: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.dark_text_1,
  },
  pricePer: {
    fontSize: 16,
    fontWeight: '400',
    color: colors.dark_text_2,
  },
  priceAlt: {
    fontSize: 13,
    color: colors.dark_text_2,
    marginTop: 4,
  },
  ctaButton: {
    backgroundColor: '#000',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 10,
  },
  ctaButtonDisabled: {
    opacity: 0.6,
  },
  ctaText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  webButton: {
    backgroundColor: colors.green_1,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  webButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  cancelButton: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  cancelText: {
    fontSize: 15,
    color: colors.dark_text_2,
  },
});
