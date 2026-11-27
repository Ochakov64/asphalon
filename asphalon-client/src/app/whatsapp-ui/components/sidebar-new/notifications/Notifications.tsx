import React, { useState, useCallback } from 'react';
import { ArrowIcon, CloseIcon, NotificationIcon } from '../../../svg';
import { useTranslation } from '../../../i18n/useTranslation';

export default function Notifications() {
  const { t } = useTranslation();
  const [dismissed, setDismissed] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(
    typeof Notification !== 'undefined' && Notification.permission === 'granted'
  );

  const handleClick = useCallback(() => {
    if (typeof Notification === 'undefined') return;
    if (Notification.permission === 'default') {
      Notification.requestPermission().then((permission) => {
        if (permission === 'granted') {
          setPermissionGranted(true);
        }
      });
    }
  }, []);

  const handleDismiss = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setDismissed(true);
  }, []);

  if (dismissed || permissionGranted) return null;

  return (
    <div
      className="h-[90px] min-h-[90px] dark:bg-dark_bg_3 flex items-center p-[13px] cursor-pointer flex-shrink-0"
      onClick={handleClick}
    >
      <div className="w-full flex items-center justify-between">
        <div className="flex items-center gap-x-4">
          <div className="cursor-pointer">
            <NotificationIcon className="dark:fill-blue_1" />
          </div>
          <div className="flex flex-col">
            <span className="textPrimary">{t('notifications.title')}</span>
            <span className="textSecondary mt-0.5 flex items-center gap-0.5">
              {t('notifications.subtitle')}
              <ArrowIcon className="dark:fill-dark_svg_2 mt-1" />
            </span>
          </div>
        </div>
        <div className="cursor-pointer" onClick={handleDismiss}>
          <CloseIcon className="dark:fill-dark_svg_2" />
        </div>
      </div>
    </div>
  );
}
