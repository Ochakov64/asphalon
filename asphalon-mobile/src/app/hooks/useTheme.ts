import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ThemeId = 'default' | 'midnight' | 'purple' | 'ocean' | 'charcoal';

export interface ChatTheme {
  id: ThemeId;
  name: string;
  chatBg: string;
  bubbleMine: string;
  bubbleTheirs: string;
  bgImage?: string;
}

export const THEMES: ChatTheme[] = [
  { id: 'default',  name: 'Default Dark',  chatBg: '#0D0F1A', bubbleMine: '#005C4B', bubbleTheirs: '#1F2C34' },
  { id: 'midnight', name: 'Midnight Blue',  chatBg: '#0A1628', bubbleMine: '#1A3A5C', bubbleTheirs: '#162336' },
  { id: 'purple',   name: 'Deep Purple',    chatBg: '#140E1F', bubbleMine: '#3D2066', bubbleTheirs: '#1E1530' },
  { id: 'ocean',    name: 'Ocean',          chatBg: '#0B1A1E', bubbleMine: '#0D4F5C', bubbleTheirs: '#132A30' },
  { id: 'charcoal', name: 'Charcoal',       chatBg: '#1A1A1A', bubbleMine: '#3A3A3A', bubbleTheirs: '#2A2A2A' },
];

const STORAGE_KEY = '@asphalon/chat_theme';
const BG_IMAGE_KEY = '@asphalon/chat_bg_image';

export function useTheme() {
  const [themeId, setThemeId] = useState<ThemeId>('default');
  const [bgImage, setBgImage] = useState<string | undefined>();

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(STORAGE_KEY),
      AsyncStorage.getItem(BG_IMAGE_KEY),
    ]).then(([id, img]) => {
      if (id && THEMES.find(t => t.id === id)) setThemeId(id as ThemeId);
      if (img) setBgImage(img);
    }).catch(() => {});
  }, []);

  const setTheme = async (id: ThemeId) => {
    setThemeId(id);
    await AsyncStorage.setItem(STORAGE_KEY, id);
  };

  const setBackgroundImage = async (uri: string | undefined) => {
    setBgImage(uri);
    if (uri) {
      await AsyncStorage.setItem(BG_IMAGE_KEY, uri);
    } else {
      await AsyncStorage.removeItem(BG_IMAGE_KEY);
    }
  };

  const theme: ChatTheme = { ...(THEMES.find(t => t.id === themeId) || THEMES[0]), bgImage };
  return { theme, themeId, setTheme, setBackgroundImage, themes: THEMES };
}
