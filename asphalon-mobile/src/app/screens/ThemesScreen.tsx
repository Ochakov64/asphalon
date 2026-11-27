import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { launchImageLibrary } from 'react-native-image-picker';
import RNFS from 'react-native-fs';
import { useTheme, THEMES, ThemeId } from '../hooks/useTheme';
import { usePremium } from '../hooks/usePremium';
import { colors } from '../whatsapp-ui/theme/colors';
import PaywallModal from '../components/PaywallModal';

export default function ThemesScreen() {
  const navigation = useNavigation();
  const { themeId, setTheme, theme, setBackgroundImage } = useTheme();
  const { isPremium } = usePremium();
  const [paywallVisible, setPaywallVisible] = useState(false);

  const handleSelect = (id: ThemeId) => {
    if (id === 'default') {
      setTheme(id);
      return;
    }
    if (!isPremium) {
      setPaywallVisible(true);
      return;
    }
    setTheme(id);
  };

  const handlePickBackground = async () => {
    if (!isPremium) {
      setPaywallVisible(true);
      return;
    }
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
        selectionLimit: 1,
      });
      if (result.didCancel || !result.assets?.[0]?.uri) return;
      const srcUri = result.assets[0].uri;
      // Copy to persistent app documents directory
      const ext = srcUri.split('.').pop() || 'jpg';
      const destPath = `${RNFS.DocumentDirectoryPath}/chat_bg_${Date.now()}.${ext}`;
      await RNFS.copyFile(srcUri.replace('file://', ''), destPath);
      await setBackgroundImage(`file://${destPath}`);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not set background image');
    }
  };

  const handleRemoveBackground = async () => {
    // Clean up old file if it exists
    if (theme.bgImage) {
      const path = theme.bgImage.replace('file://', '');
      RNFS.unlink(path).catch(() => {});
    }
    await setBackgroundImage(undefined);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Themes</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.subtitle}>Choose a chat theme</Text>

        {THEMES.map((t) => {
          const selected = t.id === themeId;
          return (
            <TouchableOpacity
              key={t.id}
              style={[styles.themeCard, selected && styles.themeCardSelected]}
              onPress={() => handleSelect(t.id)}
            >
              <View style={styles.swatchRow}>
                <View style={[styles.swatch, { backgroundColor: t.chatBg }]}>
                  <View style={[styles.bubbleLeft, { backgroundColor: t.bubbleTheirs }]} />
                  <View style={[styles.bubbleRight, { backgroundColor: t.bubbleMine }]} />
                </View>
                <View style={styles.themeInfo}>
                  <Text style={styles.themeName}>{t.name}</Text>
                  {t.id !== 'default' && !isPremium && (
                    <Text style={styles.premiumBadge}>Premium</Text>
                  )}
                </View>
                {selected && (
                  <View style={styles.checkmark}>
                    <Text style={styles.checkmarkText}>✓</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          );
        })}

        {/* Custom background section */}
        <Text style={[styles.subtitle, { marginTop: 24 }]}>Custom background</Text>

        {theme.bgImage ? (
          <View style={styles.bgPreviewCard}>
            <Image
              source={{ uri: theme.bgImage }}
              style={styles.bgPreview}
              resizeMode="cover"
            />
            <View style={styles.bgActions}>
              <TouchableOpacity style={styles.bgChangeBtn} onPress={handlePickBackground}>
                <Text style={styles.bgChangeBtnText}>Change</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.bgRemoveBtn} onPress={handleRemoveBackground}>
                <Text style={styles.bgRemoveBtnText}>Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity style={styles.bgPickCard} onPress={handlePickBackground}>
            <Text style={styles.bgPickIcon}>🖼</Text>
            <View style={styles.bgPickInfo}>
              <Text style={styles.bgPickText}>Choose a photo</Text>
              {!isPremium && <Text style={styles.premiumBadge}>Premium</Text>}
            </View>
          </TouchableOpacity>
        )}
      </ScrollView>

      <PaywallModal
        visible={paywallVisible}
        feature="Custom themes"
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.dark_border_1,
  },
  back: { marginRight: 12 },
  backText: { fontSize: 16, color: colors.green_1 },
  title: { fontSize: 20, fontWeight: '700', color: colors.dark_text_1 },
  content: { padding: 16, paddingBottom: 48 },
  subtitle: {
    fontSize: 14,
    color: colors.dark_text_2,
    marginBottom: 20,
  },
  themeCard: {
    backgroundColor: colors.dark_bg_2,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  themeCardSelected: {
    borderColor: colors.green_1,
  },
  swatchRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  swatch: {
    width: 64,
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    paddingHorizontal: 6,
    gap: 4,
  },
  bubbleLeft: {
    width: 30,
    height: 12,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  bubbleRight: {
    width: 26,
    height: 12,
    borderRadius: 6,
    alignSelf: 'flex-end',
  },
  themeInfo: {
    flex: 1,
    marginLeft: 14,
  },
  themeName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.dark_text_1,
  },
  premiumBadge: {
    fontSize: 11,
    color: colors.green_1,
    fontWeight: '600',
    marginTop: 2,
  },
  checkmark: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.green_1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkmarkText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  bgPreviewCard: {
    backgroundColor: colors.dark_bg_2,
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 12,
  },
  bgPreview: {
    width: '100%',
    height: 140,
  },
  bgActions: {
    flexDirection: 'row',
    padding: 12,
    gap: 12,
  },
  bgChangeBtn: {
    flex: 1,
    backgroundColor: colors.green_1,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  bgChangeBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  bgRemoveBtn: {
    flex: 1,
    backgroundColor: colors.dark_bg_1,
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.dark_border_1,
  },
  bgRemoveBtnText: {
    color: colors.dark_text_2,
    fontSize: 14,
    fontWeight: '600',
  },
  bgPickCard: {
    backgroundColor: colors.dark_bg_2,
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  bgPickIcon: {
    fontSize: 28,
    marginRight: 14,
  },
  bgPickInfo: {
    flex: 1,
  },
  bgPickText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.dark_text_1,
  },
});
