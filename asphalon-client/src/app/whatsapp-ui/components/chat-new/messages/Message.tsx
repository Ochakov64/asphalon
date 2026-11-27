import React, { useState } from 'react';
import dayjs from 'dayjs';
import { TraingleIcon, FileIcon, DownloadIcon } from '../../../svg';
// ASPHALON: Import from shared package
import { MessageDisplay, FileDisplay } from '@asphalon/shared';
import { useTranslation } from '../../../i18n/useTranslation';

type MessageProps = {
  message: MessageDisplay;
  me: boolean;
  isGroup: boolean;
};

// ASPHALON: Render file attachments
function FileAttachment({ file, me }: { file: FileDisplay; me: boolean }) {
  const { t } = useTranslation();
  const [imageError, setImageError] = useState(false);

  if (file.type === 'IMAGE' && !imageError) {
    return (
      <div className="mb-1">
        <img
          src={file.file.url}
          alt={file.file.name}
          className="max-w-full rounded-xl cursor-pointer hover:opacity-95 transition-opacity duration-150"
          style={{ maxHeight: '300px' }}
          onClick={() => window.open(file.file.url, '_blank')}
          onError={() => setImageError(true)}
        />
      </div>
    );
  }

  if (file.type === 'VIDEO') {
    return (
      <div className="mb-1">
        <video
          src={file.file.url}
          controls
          className="max-w-full rounded-xl"
          style={{ maxHeight: '300px' }}
        />
      </div>
    );
  }

  if (file.type === 'AUDIO') {
    return (
      <div className="mb-1 w-full min-w-[200px]">
        <audio
          src={file.file.url}
          controls
          className="w-full"
          style={{ height: '40px' }}
        />
      </div>
    );
  }

  // Generic file download
  return (
    <a
      href={file.file.url}
      download={file.file.name}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex items-center gap-3 p-3 rounded-xl mb-1 transition-opacity duration-150 hover:opacity-90 ${
        me ? 'bg-green_4' : 'dark:bg-dark_bg_3 bg-gray-100'
      }`}
    >
      <FileIcon className="w-8 h-8 dark:fill-dark_svg_1 fill-gray-500" />
      <div className="flex-1 min-w-0">
        <p className="text-sm truncate dark:text-dark_text_1 text-gray-800">{file.file.name}</p>
        <p className="text-xs dark:text-dark_text_2 text-gray-500">
          {file.file.size ? `${Math.round(file.file.size / 1024)} KB` : t('file.fallback')}
        </p>
      </div>
      <DownloadIcon className="w-5 h-5 dark:fill-dark_svg_1 fill-gray-400" />
    </a>
  );
}

export default function Message({ message, me, isGroup }: MessageProps) {
  const hasFiles = message.files && message.files.length > 0;
  const hasText = message.message && message.message.trim().length > 0;

  return (
    <div
      className={`w-full flex mt-1.5 space-x-3 max-w-md ${
        me ? 'ml-auto justify-end' : ''
      }`}
    >
      <div className="relative">
        {/* Sender avatar for group messages */}
        {!me && isGroup && (
          <div className="absolute top-0.5 left-[-37px]">
            {message.sender.picture ? (
              <img
                src={message.sender.picture}
                alt=""
                className="w-8 h-8 rounded-full"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green_1 to-green_2 flex items-center justify-center text-white text-xs font-semibold">
                {message.sender.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
        )}
        <div
          className={`relative h-full dark:text-dark_text_1 text-gray-900 px-3 py-2 shadow-message dark:shadow-message-dark ${
            me
              ? 'bg-green_3 rounded-2xl rounded-tr-md'
              : 'dark:bg-dark_bg_2 bg-white rounded-2xl rounded-tl-md'
          }`}
        >
          {/* Sender name in groups */}
          {!me && isGroup && (
            <p className="text-xs text-green_1 font-semibold mb-1">
              {message.sender.name}
            </p>
          )}
          {/* ASPHALON: File attachments */}
          {hasFiles && (
            <div className="mb-1">
              {message.files.map((file, index) => (
                <FileAttachment key={index} file={file} me={me} />
              ))}
            </div>
          )}
          {/* Message text - only show if there's actual text content */}
          {hasText && (
            <p className={`float-left h-full text-[14.5px] leading-relaxed ${hasFiles ? 'pt-1' : ''} pb-4 pr-8`}>
              {message.message}
            </p>
          )}
          {/* Empty space for timestamp if no text */}
          {!hasText && <div className="h-4 pr-8" />}
          {/* Timestamp */}
          <span className={`absolute right-2 bottom-1.5 text-[11px] leading-none ${me ? 'text-white/50' : 'dark:text-dark_text_2 text-gray-400'}`}>
            {dayjs(message.createdAt).format('HH:mm')}
          </span>
          {/* Triangle tail for received messages */}
          {!me && (
            <span>
              <TraingleIcon className="dark:fill-dark_bg_2 fill-white rotate-[60deg] absolute top-[-5px] -left-1.5" />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
