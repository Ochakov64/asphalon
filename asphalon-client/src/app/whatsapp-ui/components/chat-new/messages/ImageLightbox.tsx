import React, { useEffect } from 'react';
import { CloseIcon, DownloadIcon } from '../../../svg';
import { useMatrixClient } from '../../../../hooks/useMatrixClient';

type ImageLightboxProps = {
  imageUrl: string;
  imageName: string;
  onClose: () => void;
};

export default function ImageLightbox({ imageUrl, imageName, onClose }: ImageLightboxProps) {
  const mx = useMatrixClient();

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const token = mx.getAccessToken();
    const res = await fetch(imageUrl, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = imageName;
    a.click();
    URL.revokeObjectURL(blobUrl);
  };

  // Close on Escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  // Prevent body scroll when lightbox is open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-[9999] bg-black/95 flex items-center justify-center"
      onClick={onClose}
    >
      {/* Top bar with buttons */}
      <div className="absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-black/80 to-transparent flex items-center justify-between px-4 z-10">
        <div className="flex items-center gap-2">
          <span className="text-white text-sm font-medium truncate max-w-[300px]">
            {imageName}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {/* Download button */}
          <button
            onClick={handleDownload}
            className="p-2 rounded-full hover:bg-white/10 transition-colors"
            title="Download image"
          >
            <DownloadIcon className="w-6 h-6 fill-white" />
          </button>
          {/* Close button */}
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10 transition-colors"
            title="Close (Esc)"
          >
            <CloseIcon className="w-6 h-6 fill-white" />
          </button>
        </div>
      </div>

      {/* Image container - click on image itself won't close */}
      <div
        className="relative max-w-[90vw] max-h-[90vh] flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={imageUrl}
          alt={imageName}
          className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
        />
      </div>

      {/* Bottom instructions */}
      <div className="absolute bottom-4 left-0 right-0 flex justify-center">
        <span className="text-white/60 text-sm">
          Click outside or press ESC to close
        </span>
      </div>
    </div>
  );
}
