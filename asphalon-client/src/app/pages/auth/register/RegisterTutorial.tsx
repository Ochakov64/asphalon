import React, { useState, useEffect, useCallback } from 'react';

const REG_TUTORIAL_KEY = 'asphalon_register_tutorial_complete';

type TutorialStep = {
  title: string;
  description: string;
  targetSelector: string;
};

const steps: TutorialStep[] = [
  {
    title: 'Choose a username',
    description: 'Pick a unique username. This is how others will find and message you.',
    targetSelector: 'input[name="usernameInput"]',
  },
  {
    title: 'Create a password',
    description: 'Choose a strong password to secure your account. Use a mix of letters, numbers, and symbols.',
    targetSelector: 'input[name="passwordInput"]',
  },
  {
    title: 'Confirm your password',
    description: 'Type your password again to make sure it matches.',
    targetSelector: 'input[name="confirmPasswordInput"]',
  },
  {
    title: 'Register',
    description: 'When you\'re ready, tap the Register button to create your account.',
    targetSelector: 'button[type="submit"]',
  },
];

function SpotlightRing({ targetSelector }: { targetSelector: string }) {
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    // Small delay to ensure form is rendered
    const timer = setTimeout(() => {
      const el = document.querySelector(targetSelector);
      if (el) {
        setRect(el.getBoundingClientRect());
      } else {
        setRect(null);
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [targetSelector]);

  if (!rect) return null;

  const padding = 6;

  return (
    <div
      className="fixed pointer-events-none rounded-lg"
      style={{
        left: rect.left - padding,
        top: rect.top - padding,
        width: rect.width + padding * 2,
        height: rect.height + padding * 2,
        border: '2px solid #4A9EEA',
        boxShadow: '0 0 0 4000px rgba(0, 0, 0, 0.55), 0 0 12px 2px rgba(74, 158, 234, 0.4)',
        zIndex: 10000,
        borderRadius: '10px',
      }}
    />
  );
}

export default function RegisterTutorial() {
  const [dismissed, setDismissed] = useState(() => {
    return localStorage.getItem(REG_TUTORIAL_KEY) === 'true';
  });
  const [currentStep, setCurrentStep] = useState(0);

  const dismiss = useCallback(() => {
    localStorage.setItem(REG_TUTORIAL_KEY, 'true');
    setDismissed(true);
  }, []);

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

  return (
    <>
      <SpotlightRing targetSelector={step.targetSelector} />

      {/* Tooltip card positioned near the bottom */}
      <div
        style={{
          position: 'fixed',
          bottom: '24px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10001,
          width: '90%',
          maxWidth: '360px',
        }}
      >
        <div
          style={{
            backgroundColor: '#202C33',
            borderRadius: '16px',
            padding: '20px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
            border: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          {/* Step indicator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <span
              style={{
                backgroundColor: '#4A9EEA',
                color: '#fff',
                borderRadius: '50%',
                width: '24px',
                height: '24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '12px',
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {currentStep + 1}
            </span>
            <span style={{ color: '#E9EDEF', fontSize: '15px', fontWeight: 600 }}>
              {step.title}
            </span>
          </div>

          <p style={{ color: '#8696A0', fontSize: '13px', lineHeight: 1.5, margin: '0 0 16px 0' }}>
            {step.description}
          </p>

          {/* Step dots + buttons */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: '4px' }}>
              {steps.map((_, i) => (
                <div
                  key={i}
                  style={{
                    width: i === currentStep ? '16px' : '6px',
                    height: '6px',
                    borderRadius: '3px',
                    backgroundColor: i === currentStep ? '#4A9EEA' : i < currentStep ? 'rgba(74,158,234,0.4)' : '#374045',
                    transition: 'all 0.2s',
                  }}
                />
              ))}
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={dismiss}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#8696A0',
                  fontSize: '13px',
                  cursor: 'pointer',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  textAlign: 'center',
                }}
              >
                Skip
              </button>
              <button
                onClick={handleNext}
                style={{
                  background: '#4A9EEA',
                  border: 'none',
                  color: '#fff',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: '6px 16px',
                  borderRadius: '8px',
                  textAlign: 'center',
                }}
              >
                {isLastStep ? 'Got it!' : 'Next'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
