import React from 'react';
import { Box, Text } from 'folds';
import { useTranslation } from 'react-i18next';
import * as css from './styles.css';

// ASPHALON: Language options
const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'de', label: 'Deutsch' },
  { code: 'ru', label: 'Русский' },
];

// ASPHALON: Simplified footer with Asphalon branding and language selector
export function AuthFooter() {
  const { i18n } = useTranslation();

  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLang = e.target.value;
    i18n.changeLanguage(newLang);
    localStorage.setItem('i18nextLng', newLang);
  };

  return (
    <Box className={css.AuthFooter} justifyContent="Center" alignItems="Center" gap="400" wrap="Wrap">
      {/* Language selector */}
      <select
        value={i18n.language?.split('-')[0] || 'en'}
        onChange={handleLanguageChange}
        style={{
          background: 'rgba(255, 255, 255, 0.1)',
          color: '#fff',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          borderRadius: '6px',
          padding: '6px 12px',
          fontSize: '14px',
          cursor: 'pointer',
          outline: 'none',
        }}
      >
        {LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code} style={{ background: '#1a1a2e', color: '#fff' }}>
            {lang.label}
          </option>
        ))}
      </select>
      <Text as="span" size="T300" style={{ opacity: 0.8 }}>
        Powered by Asphalon
      </Text>
    </Box>
  );
}
