import React from 'react';
// ASPHALON: Import from shared package
import { ConversationDisplay, dateHandler } from '@asphalon/shared';
import { useTranslation } from '../../../i18n/useTranslation';

type ConversationProps = {
  convo: ConversationDisplay;
  isActive: boolean;
  isTyping: boolean;
  onClick: () => void;
};

export default function Conversation({
  convo,
  isActive,
  isTyping,
  onClick,
}: ConversationProps) {
  const { t } = useTranslation();
  return (
    <li
      onClick={onClick}
      className={`list-none h-[72px] w-full cursor-pointer dark:text-dark_text_1 text-gray-900 px-3 transition-colors duration-150 ease-out ${
        isActive
          ? 'dark:bg-dark_hover_1 bg-asphalon-50 border-l-[3px] border-l-green_1'
          : 'dark:bg-dark_bg_1 bg-white hover:dark:bg-dark_bg_2 hover:bg-gray-50 border-l-[3px] border-l-transparent'
      }`}
    >
      <div className="relative w-full flex items-center justify-between py-[10px]">
        {/* Left */}
        <div className="flex items-center gap-x-3 min-w-0">
          {/* Avatar */}
          <div className="relative min-w-[48px] max-w-[48px] h-[48px] rounded-full overflow-hidden flex-shrink-0">
            {convo.picture ? (
              <img
                src={convo.picture}
                alt={convo.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-green_1 to-green_2 flex items-center justify-center text-white text-lg font-semibold">
                {convo.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          {/* Name and message */}
          <div className="min-w-0 flex flex-col gap-y-0.5">
            <h1 className="font-semibold text-[15px] truncate">
              {convo.name}
            </h1>
            <div className="text-sm dark:text-dark_text_2 text-gray-500 truncate">
              {isTyping ? (
                <span className="text-green_1 font-medium">{t('conversations.typing')}</span>
              ) : (
                <span className="truncate">
                  {convo.latestMessage
                    ? convo.latestMessage.message.length > 30
                      ? `${convo.latestMessage.message.substring(0, 30)}...`
                      : convo.latestMessage.message
                    : ''}
                </span>
              )}
            </div>
          </div>
        </div>
        {/* Right */}
        <div className="flex flex-col gap-y-3 items-end text-xs flex-shrink-0 ml-2">
          <span className={`dark:text-dark_text_2 text-gray-400 ${convo.unread > 0 ? 'text-green_1 dark:text-green_1 font-medium' : ''}`}>
            {convo.timestamp}
          </span>
          {convo.unread > 0 && (
            <span className="min-w-[20px] h-5 rounded-full bg-green_1 text-white text-[11px] font-semibold flex items-center justify-center px-1.5">
              {convo.unread}
            </span>
          )}
        </div>
      </div>
      <div className="ml-[60px] border-b dark:border-b-dark_border_1/50 border-b-gray-100" />
    </li>
  );
}
