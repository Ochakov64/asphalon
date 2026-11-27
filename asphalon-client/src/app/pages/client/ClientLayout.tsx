import React, { ReactNode } from 'react';
import { Box } from 'folds';
import { ScreenSize, useScreenSizeContext } from '../../hooks/useScreenSize';

type ClientLayoutProps = {
  nav?: ReactNode;
  children: ReactNode;
};
export function ClientLayout({ nav, children }: ClientLayoutProps) {
  const screenSize = useScreenSizeContext();

  // ASPHALON: On mobile/tablet, skip the folds Box wrappers entirely to avoid layout constraints
  if (screenSize === ScreenSize.Mobile || screenSize === ScreenSize.Tablet) {
    return (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>
        {nav}
        <div style={{ flex: 1, width: '100%', height: '100%', minHeight: 0 }}>
          {children}
        </div>
      </div>
    );
  }

  // Desktop: use original folds Box layout
  return (
    <Box grow="Yes">
      {nav && <Box shrink="No">{nav}</Box>}
      <Box grow="Yes">{children}</Box>
    </Box>
  );
}
