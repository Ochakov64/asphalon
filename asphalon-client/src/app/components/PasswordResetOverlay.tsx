import React, { ReactNode } from 'react';
import {
  Overlay,
  OverlayBackdrop,
  Box,
  config,
  Text,
} from 'folds';
import FocusTrap from 'focus-trap-react';

export type PasswordResetOverlayProps = {
  children: ReactNode;
  onCancel: () => void;
};

export function PasswordResetOverlay({
  children,
  onCancel,
}: PasswordResetOverlayProps) {
  return (
    <Overlay open backdrop={<OverlayBackdrop />}>
      <FocusTrap focusTrapOptions={{ initialFocus: false, escapeDeactivates: false }}>
        <Box style={{ padding: config.space.S400 }} direction="Column" alignItems="Center" justifyContent="Center" gap="400">
          {children}
          <Box shrink="No" justifyContent="Center">
            <button
              onClick={onCancel}
              style={{
                padding: '10px 20px',
                backgroundColor: 'transparent',
                color: '#E9EDEF',
                border: '1px solid #3B4A54',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '14px',
              }}
            >
              Cancel
            </button>
          </Box>
        </Box>
      </FocusTrap>
    </Overlay>
  );
}
