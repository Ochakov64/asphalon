import React, { ReactNode, useEffect, useState } from 'react';
import { WhatsAppThemeProvider } from '../../whatsapp-ui/theme';
import SplashPage from '../../whatsapp-ui/components/splash';

type SplashScreenProps = {
  children: ReactNode;
};
export function SplashScreen({ children }: SplashScreenProps) {
  const [progress, setProgress] = useState(10);

  useEffect(() => {
    const timer1 = setTimeout(() => setProgress(40), 300);
    const timer2 = setTimeout(() => setProgress(70), 800);
    const timer3 = setTimeout(() => setProgress(90), 1500);
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, []);

  return (
    <WhatsAppThemeProvider>
      <SplashPage progress={progress}>
        {children}
      </SplashPage>
    </WhatsAppThemeProvider>
  );
}
