import React from 'react';
import { useTranslation } from '../../../i18n/useTranslation';

type StartNewChatProps = {
  username: string;
  onClick: () => void;
};

export default function StartNewChat({ username, onClick }: StartNewChatProps) {
  const { t } = useTranslation();
  return (
    <div className="dark:bg-dark_bg_2 border-b dark:border-dark_border_1">
      <button
        onClick={onClick}
        className="w-full h-[60px] cursor-pointer dark:text-dark_text_1 px-[10px] hover:dark:bg-dark_hover_1 text-left"
      >
        <div className="relative w-full flex items-center py-[10px]">
          <div className="flex items-center gap-x-3">
            {/* Avatar placeholder */}
            <div className="relative min-w-[40px] max-w-[40px] h-[40px] rounded-full overflow-hidden">
              <div className="w-full h-full bg-green_1 flex items-center justify-center text-white text-lg font-bold">
                {username.charAt(0).toUpperCase()}
              </div>
            </div>
            {/* Text */}
            <div className="flex flex-col">
              <h1 className="font-bold text-sm">
                {t('conversations.startChat')} "{username}"
              </h1>
              <p className="text-xs dark:text-dark_text_2">
                {t('conversations.tapToCreate')}
              </p>
            </div>
          </div>
          {/* Arrow indicator */}
          <div className="ml-auto">
            <span className="text-green_1">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                <path fillRule="evenodd" d="M12.97 3.97a.75.75 0 011.06 0l7.5 7.5a.75.75 0 010 1.06l-7.5 7.5a.75.75 0 11-1.06-1.06l6.22-6.22H3a.75.75 0 010-1.5h16.19l-6.22-6.22a.75.75 0 010-1.06z" clipRule="evenodd" />
              </svg>
            </span>
          </div>
        </div>
      </button>
    </div>
  );
}
