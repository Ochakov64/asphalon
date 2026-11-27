import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useTranslation } from '../../i18n/useTranslation';
import { ComposeIcon, AttachmentIcon, MicrophoneIcon, VideoCallIcon, CallIcon } from '../../svg';

const ONBOARDING_KEY = 'asphalon_onboarding_complete';

function useOnboardingState() {
  const [dismissed, setDismissed] = useState(() => {
    return localStorage.getItem(ONBOARDING_KEY) === 'true';
  });

  const dismiss = useCallback(() => {
    localStorage.setItem(ONBOARDING_KEY, 'true');
    setDismissed(true);
  }, []);

  return { dismissed, dismiss };
}

type Step = {
  titleKey: 'onboarding.step1Title' | 'onboarding.step2Title' | 'onboarding.step3Title' | 'onboarding.step4Title';
  descKey: 'onboarding.step1' | 'onboarding.step2' | 'onboarding.step3' | 'onboarding.step4';
  icon: React.ReactNode;
  // CSS selector to find the element to highlight
  targetSelector: string;
};

const steps: Step[] = [
  {
    titleKey: 'onboarding.step1Title',
    descKey: 'onboarding.step1',
    icon: <ComposeIcon className="fill-white" />,
    targetSelector: '[title*="New chat"], [title*="Neuer Chat"], [title*="Yeni sohbet"], [title*="Новый чат"], [title*="Nuevo chat"], [title*="Nouveau chat"]',
  },
  {
    titleKey: 'onboarding.step2Title',
    descKey: 'onboarding.step2',
    icon: <AttachmentIcon className="fill-white" />,
    targetSelector: '[title*="Attach"], [title*="Datei"], [title*="Dosya"], [title*="Прикрепить"], [title*="Adjuntar"], [title*="Joindre"], [title*="إرفاق"]',
  },
  {
    titleKey: 'onboarding.step3Title',
    descKey: 'onboarding.step3',
    icon: <MicrophoneIcon className="fill-white" />,
    targetSelector: '[title*="Record voice"], [title*="Sprachnachricht"], [title*="Sesli mesaj"], [title*="Записать"], [title*="Grabar mensaje"], [title*="Enregistrer"], [title*="تسجيل"]',
  },
  {
    titleKey: 'onboarding.step4Title',
    descKey: 'onboarding.step4',
    icon: (
      <div className="flex gap-2">
        <CallIcon className="fill-white" />
        <VideoCallIcon className="fill-white" />
      </div>
    ),
    targetSelector: '[title*="Video call"], [title*="Voice call"], [title*="Videoanruf"], [title*="Sprachanruf"]',
  },
];

// Spotlight ring that highlights a target element
function SpotlightRing({ targetSelector }: { targetSelector: string }) {
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    const el = document.querySelector(targetSelector);
    if (el) {
      const r = el.getBoundingClientRect();
      setRect(r);
    } else {
      setRect(null);
    }
  }, [targetSelector]);

  if (!rect) return null;

  const padding = 8;
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const radius = Math.max(rect.width, rect.height) / 2 + padding;

  return (
    <div
      className="fixed pointer-events-none z-[10000] rounded-full border-[3px] border-white animate-pulse"
      style={{
        left: cx - radius,
        top: cy - radius,
        width: radius * 2,
        height: radius * 2,
        boxShadow: '0 0 0 4000px rgba(0, 0, 0, 0.5), 0 0 20px 4px rgba(128, 140, 194, 0.6)',
      }}
    />
  );
}

export default function OnboardingTutorial() {
  const { dismissed, dismiss } = useOnboardingState();
  const { t } = useTranslation();
  const [currentStep, setCurrentStep] = useState(0);

  if (dismissed) return null;

  const isLastStep = currentStep === steps.length - 1;
  const step = steps[currentStep];

  const handleNext = () => {
    if (isLastStep) {
      dismiss();
    } else {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handleSkip = () => {
    dismiss();
  };

  return (
    <>
      {/* Spotlight on the target element */}
      <SpotlightRing targetSelector={step.targetSelector} />

      {/* Tutorial card */}
      <div className="fixed inset-0 z-[10001] flex items-end sm:items-center justify-center pb-6 sm:pb-0 pointer-events-none animate-fadeIn">
        <div className="relative w-[90%] max-w-sm bg-white dark:bg-dark_bg_2 rounded-2xl shadow-2xl overflow-hidden animate-scaleIn pointer-events-auto">
          {/* Header with icon */}
          <div className="bg-gradient-to-br from-green_1 to-green_2 px-6 pt-8 pb-10 flex flex-col items-center text-center">
            {currentStep === 0 && (
              <h2 className="text-white text-xl font-semibold mb-2">
                {t('onboarding.welcome')}
              </h2>
            )}
            <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center mb-3">
              {step.icon}
            </div>
            <h3 className="text-white text-lg font-semibold">
              {t(step.titleKey)}
            </h3>
          </div>

          {/* Description */}
          <div className="px-6 py-5">
            <p className="text-sm dark:text-dark_text_2 text-gray-600 text-center leading-relaxed">
              {t(step.descKey)}
            </p>
          </div>

          {/* Step dots */}
          <div className="flex justify-center gap-1.5 pb-4">
            {steps.map((_, i) => (
              <div
                key={i}
                className={`h-2 rounded-full transition-all duration-200 ${
                  i === currentStep
                    ? 'bg-green_1 w-5'
                    : i < currentStep
                      ? 'bg-green_1/40 w-2'
                      : 'bg-gray-300 dark:bg-dark_border_1 w-2'
                }`}
              />
            ))}
          </div>

          {/* Buttons — centered text */}
          <div className="px-6 pb-6 flex gap-3">
            <button
              onClick={handleSkip}
              className="flex-1 py-2.5 text-sm text-center dark:text-dark_text_2 text-gray-500 hover:dark:text-dark_text_1 hover:text-gray-700 transition-colors duration-150 rounded-xl"
            >
              {t('onboarding.skip')}
            </button>
            <button
              onClick={handleNext}
              className="flex-1 py-2.5 text-sm text-center text-white bg-green_1 hover:bg-green_2 rounded-xl font-medium transition-colors duration-150"
            >
              {isLastStep ? t('onboarding.getStarted') : t('onboarding.next')}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
