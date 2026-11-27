import React, { useState } from 'react';
import dayjs from 'dayjs';
// ASPHALON: Import from shared package
import { FileDisplay, MessageDisplay } from '@asphalon/shared';
import { DownloadIcon } from '../../../svg';
import ImageLightbox from './ImageLightbox';

type FileMessageProps = {
  fileData: FileDisplay;
  message: MessageDisplay;
  me: boolean;
};

// Format file size to human readable format
const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};

// Get file extension from filename
const getFileExtension = (filename: string): string => {
  const ext = filename.split('.').pop()?.toUpperCase() || '';
  return ext.length <= 5 ? ext : ext.substring(0, 4);
};

// Get color based on file type
const getFileTypeColor = (filename: string): string => {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  const colors: Record<string, string> = {
    pdf: 'bg-red-500',
    doc: 'bg-blue-600',
    docx: 'bg-blue-600',
    xls: 'bg-green-600',
    xlsx: 'bg-green-600',
    ppt: 'bg-orange-500',
    pptx: 'bg-orange-500',
    zip: 'bg-yellow-600',
    rar: 'bg-yellow-600',
    txt: 'bg-gray-500',
    mp3: 'bg-purple-500',
    wav: 'bg-purple-500',
  };
  return colors[ext] || 'bg-gray-600';
};

export default function FileMessage({ fileData, message, me }: FileMessageProps) {
  const isImage = fileData.type === 'IMAGE';
  const isVideo = fileData.type === 'VIDEO';
  const isAudio = fileData.type === 'AUDIO';
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // ASPHALON: Debug - log image URLs
  if (isImage) {
    console.log('FileMessage rendering image:', {
      url: fileData.file.url,
      name: fileData.file.name,
      size: fileData.file.size,
    });
  }

  // IMAGE MESSAGE - WhatsApp style with overlay timestamp
  if (isImage && fileData.file.url) {
    return (
      <>
        <div className={`w-full flex mt-2 ${me ? 'justify-end' : 'justify-start'}`}>
          <div className={`group relative max-w-[280px] sm:max-w-[320px] rounded-lg overflow-hidden shadow-lg ${
            me ? 'rounded-tr-none' : 'rounded-tl-none'
          }`}>
            {/* Loading placeholder */}
            {!imageLoaded && !imageError && (
              <div className={`w-[280px] h-[200px] flex items-center justify-center ${
                me ? 'bg-green_3' : 'dark:bg-dark_bg_2'
              }`}>
                <div className="w-8 h-8 border-2 border-t-transparent border-white rounded-full animate-spin" />
              </div>
            )}
            {/* Error state */}
            {imageError && (
              <div className={`w-[280px] h-[100px] flex flex-col items-center justify-center gap-2 ${
                me ? 'bg-green_3' : 'dark:bg-dark_bg_2'
              }`}>
                <span className="text-2xl">🖼️</span>
                <span className="text-xs dark:text-dark_text_2">Failed to load image</span>
              </div>
            )}
            {/* Image - clickable to open lightbox */}
            <button
              onClick={() => {
                console.log('ASPHALON: Image clicked, opening lightbox');
                setLightboxOpen(true);
              }}
              className={imageLoaded ? 'block w-full' : 'hidden'}
            >
              <img
                src={fileData.file.url}
                alt={fileData.file.name}
                className="w-full h-auto max-h-[400px] object-cover cursor-pointer hover:opacity-95 transition-opacity"
                onLoad={() => {
                  console.log('Image loaded successfully:', fileData.file.url);
                  setImageLoaded(true);
                }}
                onError={(e) => {
                  console.error('Image failed to load:', fileData.file.url, e);
                  setImageError(true);
                }}
              />
            </button>
            {/* Download button overlay - appears on hover */}
            {imageLoaded && (
              <a
                href={fileData.file.url}
                download={fileData.file.name}
                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/60 hover:bg-black/80 rounded-full p-2 cursor-pointer z-10"
                onClick={(e) => e.stopPropagation()}
                title="Download image"
              >
                <DownloadIcon className="w-5 h-5 fill-white" />
              </a>
            )}
            {/* Timestamp overlay - WhatsApp style */}
            <div className="absolute bottom-0 right-0 left-0 bg-gradient-to-t from-black/50 to-transparent p-2 pt-6 pointer-events-none">
              <div className="flex justify-end">
                <span className="text-[11px] text-white/90 drop-shadow-sm">
                  {dayjs(message.createdAt).format('HH:mm')}
                </span>
              </div>
            </div>
          </div>
        </div>
        {/* Lightbox modal */}
        {lightboxOpen && (
          <>
            {console.log('ASPHALON: Rendering lightbox for:', fileData.file.name)}
            <ImageLightbox
              imageUrl={fileData.file.url}
              imageName={fileData.file.name}
              onClose={() => setLightboxOpen(false)}
            />
          </>
        )}
      </>
    );
  }

  // VIDEO MESSAGE - WhatsApp style with play button overlay
  if (isVideo && fileData.file.url) {
    return (
      <div className={`w-full flex mt-2 ${me ? 'justify-end' : 'justify-start'}`}>
        <div className={`relative max-w-[280px] sm:max-w-[320px] rounded-lg overflow-hidden shadow-lg ${
          me ? 'rounded-tr-none' : 'rounded-tl-none'
        }`}>
          <video
            src={fileData.file.url}
            controls
            className="w-full h-auto max-h-[400px] object-cover"
            preload="metadata"
          />
          {/* Timestamp overlay */}
          <div className="absolute bottom-12 right-2">
            <span className="text-[11px] text-white bg-black/40 px-1.5 py-0.5 rounded">
              {dayjs(message.createdAt).format('HH:mm')}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // AUDIO MESSAGE - Telegram style
  if (isAudio && fileData.file.url) {
    return (
      <div className={`w-full flex mt-2 ${me ? 'justify-end' : 'justify-start'}`}>
        <div className={`relative min-w-[200px] max-w-[280px] rounded-lg overflow-hidden p-3 ${
          me ? 'bg-green_3 rounded-tr-none' : 'dark:bg-dark_bg_2 rounded-tl-none'
        }`}>
          <audio
            src={fileData.file.url}
            controls
            className="w-full h-8"
            style={{ filter: 'invert(1)' }}
          />
          <div className="flex justify-between items-center mt-1">
            <span className="text-[11px] dark:text-dark_text_2 truncate max-w-[180px]">
              {fileData.file.name}
            </span>
            <span className="text-[11px] text-dark_text_5">
              {dayjs(message.createdAt).format('HH:mm')}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // DOCUMENT/FILE MESSAGE - Modern card style
  return (
    <div className={`w-full flex mt-2 ${me ? 'justify-end' : 'justify-start'}`}>
      <a
        href={fileData.file.url}
        target="_blank"
        rel="noopener noreferrer"
        download={fileData.file.name}
        className={`group relative min-w-[220px] max-w-[280px] rounded-lg overflow-hidden p-3 hover:opacity-90 transition-opacity ${
          me ? 'bg-green_3 rounded-tr-none' : 'dark:bg-dark_bg_2 rounded-tl-none'
        }`}
      >
        <div className="flex items-center gap-3">
          {/* File type icon with colored background */}
          <div className={`relative w-11 h-14 rounded-lg ${getFileTypeColor(fileData.file.name)} flex items-center justify-center flex-shrink-0 shadow-sm`}>
            {/* Folded corner effect */}
            <div className="absolute top-0 right-0 w-3 h-3 bg-white/20 rounded-bl-lg" />
            {/* Extension text */}
            <span className="text-white text-[10px] font-bold tracking-wide">
              {getFileExtension(fileData.file.name)}
            </span>
          </div>

          {/* File info */}
          <div className="flex-1 min-w-0">
            <p className="text-sm dark:text-dark_text_1 font-medium truncate leading-tight">
              {fileData.file.name}
            </p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[11px] dark:text-dark_text_2">
                {formatFileSize(fileData.file.size)}
              </span>
              <span className="text-[11px] dark:text-dark_text_2">•</span>
              <span className="text-[11px] dark:text-dark_text_2">
                {getFileExtension(fileData.file.name)}
              </span>
            </div>
          </div>

          {/* Download indicator */}
          <div className="flex-shrink-0 opacity-50 group-hover:opacity-100 transition-opacity">
            <DownloadIcon className="w-5 h-5 dark:fill-dark_svg_1" />
          </div>
        </div>

        {/* Timestamp */}
        <div className="flex justify-end mt-2">
          <span className="text-[11px] text-dark_text_5">
            {dayjs(message.createdAt).format('HH:mm')}
          </span>
        </div>
      </a>
    </div>
  );
}
