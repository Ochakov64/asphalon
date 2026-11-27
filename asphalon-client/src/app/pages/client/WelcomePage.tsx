import React from 'react';
import WhatsappHome from '../../whatsapp-ui/components/chat-new/welcome/WhatsappHome';

// ASPHALON: WhatsApp-style welcome screen when no chat is selected
export function WelcomePage() {
  return (
    <div className="flex-1 h-full">
      <WhatsappHome />
    </div>
  );
}
