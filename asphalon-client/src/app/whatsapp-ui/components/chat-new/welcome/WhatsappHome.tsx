import React from 'react';
import { Logo } from '../../../svg';
import { useTranslation } from '../../../i18n/useTranslation';

export default function WhatsappHome() {
  const { t } = useTranslation();

  return (
    <div className="h-full w-full dark:bg-dark_bg_4 bg-gray-50 select-none border-l dark:border-l-dark_border_2 border-l-gray-200 relative overflow-hidden">
      {/* Subtle gradient accent at top */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-green_3 via-green_1 to-green_2" />

      {/* Subtle radial glow behind logo */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-[300px] h-[300px] rounded-full bg-green_1/5 blur-3xl animate-pulseGlow" />
      </div>

      <div className="w-full h-full flex flex-col items-center justify-center relative z-10 animate-fadeIn">
        {/* Logo */}
        <div className="mb-8 opacity-90">
          <Logo />
        </div>

        {/* Text content */}
        <div className="text-center space-y-3 max-w-sm px-6">
          <h1 className="text-[28px] dark:text-dark_text_1 text-gray-800 font-light tracking-tight">
            {t('welcome.title')}
          </h1>
          <p className="text-sm dark:text-dark_text_2 text-gray-500 leading-relaxed">
            {t('welcome.subtitle1')}
            <br />
            {t('welcome.subtitle2')}
          </p>
        </div>

        {/* Hint */}
        <div className="mt-10 flex items-center gap-2 text-xs dark:text-dark_text_2/60 text-gray-400 animate-fadeInUp" style={{ animationDelay: '0.3s', animationFillMode: 'both' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          <span>{t('welcome.hint')}</span>
        </div>
      </div>
    </div>
  );
}
