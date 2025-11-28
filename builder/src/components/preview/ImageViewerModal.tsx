import React, { useState, useEffect } from 'react';
import { ZoomIn, ZoomOut, X, RotateCcw, Video } from 'lucide-react';
import { PRIMARY_COLOR } from '../../types';

interface ImageViewerModalProps {
  imageUrl: string;
  isOpen: boolean;
  onClose: () => void;
}

export const ImageViewerModal: React.FC<ImageViewerModalProps> = ({
  imageUrl,
  isOpen,
  onClose,
}) => {
  const [zoom, setZoom] = useState(1);
  const [videoNotReady, setVideoNotReady] = useState(false);

  const handleGenerateVideo = () => {
    setVideoNotReady(true);
    setTimeout(() => {
      alert('틱톡 영상 생성 기능은 아직 준비되지 않았습니다. ver2를 기다려주세요.');
    }, 100);
  };

  useEffect(() => {
    if (isOpen) {
      setZoom(1);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      setZoom((prev) => Math.max(0.5, Math.min(5, prev + delta)));
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKeyDown, true); // capture phase에서 등록

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isOpen, onClose]);

  const handleZoomIn = () => {
    setZoom((prev) => Math.min(5, prev + 0.25));
  };

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(0.5, prev - 0.25));
  };

  const handleReset = () => {
    setZoom(1);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-auto"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.85)' }}
      onClick={onClose}
    >
      <div
        className="relative flex items-center justify-center min-h-full min-w-full p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={imageUrl}
          alt="Preview"
          className="object-contain"
          style={{
            transform: `scale(${zoom})`,
            transition: 'transform 0.1s ease-out',
            maxWidth: '90vw',
            maxHeight: '90vh',
          }}
        />
      </div>

      {/* Toolbar */}
      <div
        className="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex items-center gap-2 px-4 py-2 rounded-lg"
        style={{
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(8px)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={handleZoomOut}
          className="p-2 rounded hover:bg-white/10 transition"
          style={{ color: 'white' }}
          title="축소"
        >
          <ZoomOut size={20} />
        </button>

        <button
          onClick={handleReset}
          className="px-3 py-2 rounded hover:bg-white/10 transition text-sm font-medium"
          style={{ color: 'white' }}
          title="리셋"
        >
          {Math.round(zoom * 100)}%
        </button>

        <button
          onClick={handleZoomIn}
          className="p-2 rounded hover:bg-white/10 transition"
          style={{ color: 'white' }}
          title="확대"
        >
          <ZoomIn size={20} />
        </button>

        <div className="w-px h-6 mx-2" style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }} />

        <button
          onClick={handleReset}
          className="p-2 rounded hover:bg-white/10 transition"
          style={{ color: 'white' }}
          title="리셋"
        >
          <RotateCcw size={20} />
        </button>

        <div className="w-px h-6 mx-2" style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }} />

        <button
          onClick={handleGenerateVideo}
          className="flex items-center gap-2 px-4 py-2 rounded hover:bg-white/10 transition"
          style={{ 
            color: 'white',
            backgroundColor: videoNotReady ? 'rgba(255, 0, 0, 0.3)' : 'transparent',
          }}
          title="쇼츠용 영상 만들기"
        >
          <Video size={18} />
          <span className="text-sm font-medium">쇼츠 영상</span>
          {videoNotReady && (
            <span className="text-xs opacity-75">(준비 안됨)</span>
          )}
        </button>
      </div>

      {/* Close Button */}
      <button
        onClick={onClose}
        className="absolute top-8 right-8 p-2 rounded-full hover:bg-white/10 transition"
        style={{ color: 'white' }}
        title="닫기"
      >
        <X size={24} />
      </button>
    </div>
  );
};

