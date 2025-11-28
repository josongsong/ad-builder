import React, { useState, useRef, useEffect } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '../ui/sheet';
import { useUIStore } from '../../stores/uiStore';
import { useThemeColors } from '../../hooks/useThemeColors';
import { PRIMARY_COLOR } from '../../types';
import { Download, Share2, ArrowUp, Sparkles, X } from 'lucide-react';
import { ImageViewerModal } from './ImageViewerModal';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export const PreviewBottomSheet: React.FC = () => {
  const colors = useThemeColors();
  const { 
    isPreviewOpen, 
    setIsPreviewOpen, 
    previewImages,
  } = useUIStore();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [viewerImageUrl, setViewerImageUrl] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Images have been generated! What would you like to adjust? For example, you can request "make it brighter", "change the background", "add water droplets effect", etc.',
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (isPreviewOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isPreviewOpen]);

  const handleDownload = (imageUrl: string) => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `generated-image-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleShare = async (imageUrl: string) => {
    if (navigator.share) {
      try {
        const response = await fetch(imageUrl);
        const blob = await response.blob();
        const file = new File([blob], 'generated-image.png', { type: 'image/png' });
        await navigator.share({
          title: 'Generated Image',
          files: [file],
        });
      } catch (error) {
        console.error('Error sharing:', error);
      }
    } else {
      // Fallback: copy to clipboard
      try {
        const response = await fetch(imageUrl);
        const blob = await response.blob();
        await navigator.clipboard.write([
          new ClipboardItem({ [blob.type]: blob }),
        ]);
        alert('Image copied to clipboard.');
      } catch (error) {
        console.error('Error copying to clipboard:', error);
      }
    }
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');

    // AI 응답 시뮬레이션 (실제 API 호출로 교체 필요)
    setTimeout(() => {
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'I will regenerate the image reflecting your request. Please wait a moment.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    }, 500);
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <Sheet open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
      <SheetContent 
        side="bottom"
        className="h-auto max-h-[90vh] rounded-t-2xl p-0 flex flex-col [&>button]:hidden"
        style={{
          backgroundColor: colors.bg.secondary,
          borderTop: `1px solid ${colors.border.primary}`,
          boxShadow: '0 -8px 40px rgba(0, 0, 0, 0.06), 0 -4px 16px rgba(0, 0, 0, 0.04)',
        }}
      >
        {/* Custom Close Button */}
        <button
          onClick={() => setIsPreviewOpen(false)}
          className="absolute right-4 top-4 z-50 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:pointer-events-none"
          style={{
            color: colors.text.primary,
            width: '28px',
            height: '28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          title="Close"
        >
          <X size={24} />
        </button>

        <SheetHeader className="px-6 pt-6 pb-4 shrink-0">
          <SheetTitle style={{ color: colors.text.primary }}>
            Generation Preview
          </SheetTitle>
        </SheetHeader>

        {/* Main Preview Area - 상단 이미지 */}
        <div className="relative flex-1 overflow-hidden" style={{ borderBottom: `1px solid ${colors.border.primary}`, minHeight: '200px', maxHeight: '40%' }}>
          {/* Image Display - 가로 스크롤 */}
          <div className="relative w-full h-full overflow-x-auto overflow-y-hidden">
            <div className="flex items-center gap-4 px-6 py-6 h-full" style={{ minWidth: 'max-content' }}>
              {previewImages.length === 0 ? (
                <div className="flex items-center justify-center w-full h-full">
                  <div className="text-center">
                    <p className="text-sm" style={{ color: colors.text.secondary }}>
                      이미지를 불러오는 중...
                    </p>
                  </div>
                </div>
              ) : (
                previewImages.map((imageUrl, idx) => (
                <div
                  key={idx}
                  className="relative flex-shrink-0 flex flex-col items-center gap-3 transition-all"
                  style={{
                    padding: '8px',
                  }}
                  onClick={() => setSelectedIndex(idx)}
                >
                  <div
                    className="relative rounded-lg shadow-2xl overflow-hidden"
                    style={{
                      border: `2px solid ${colors.border.primary}`,
                      maxHeight: 'calc(50vh - 120px)',
                      cursor: 'pointer',
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setViewerImageUrl(imageUrl);
                    }}
                  >
                    <img
                      src={imageUrl}
                      alt={`Generated image ${idx + 1}`}
                      className="block"
                      style={{
                        maxHeight: 'calc(50vh - 120px)',
                        width: 'auto',
                        height: 'auto',
                        objectFit: 'contain',
                      }}
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        const parent = target.parentElement;
                        if (parent) {
                          parent.innerHTML = `
                            <div class="flex flex-col items-center justify-center w-64 h-64" style="color: ${colors.text.muted};">
                              <p class="text-sm mb-2">Failed to load image</p>
                              <p class="text-xs">${imageUrl}</p>
                            </div>
                          `;
                        }
                      }}
                    />
                  </div>
                  
                  {/* Action Buttons for each image */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDownload(imageUrl);
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded transition hover:opacity-80"
                      style={{
                        backgroundColor: colors.bg.hover,
                        color: colors.text.secondary,
                      }}
                      title="Download"
                    >
                      <Download size={14} />
                      <span className="text-xs">Download</span>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleShare(imageUrl);
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded transition hover:opacity-80"
                      style={{
                        backgroundColor: colors.bg.hover,
                        color: colors.text.secondary,
                      }}
                      title="Share"
                    >
                      <Share2 size={14} />
                      <span className="text-xs">Share</span>
                    </button>
                  </div>
                </div>
                ))
              )}
            </div>
          </div>

          {/* Image Counter */}
          {previewImages.length > 1 && (
            <div className="absolute top-6 right-6 px-3 py-1.5 rounded text-xs z-10"
              style={{
                backgroundColor: 'rgba(0, 0, 0, 0.6)',
                color: 'white',
              }}
            >
              {selectedIndex + 1} / {previewImages.length}
            </div>
          )}
        </div>

        {/* AI Chat Area - 하단 채팅 */}
        <div className="flex flex-col flex-1 overflow-hidden" style={{ borderTop: `1px solid ${colors.border.primary}`, minHeight: '300px' }}>
          {/* Chat Header */}
          <div className="px-6 py-3 flex items-center gap-2 shrink-0" style={{ borderBottom: `1px solid ${colors.border.primary}` }}>
            <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: colors.bg.hover }}>
              <Sparkles size={16} style={{ color: PRIMARY_COLOR }} />
            </div>
            <div>
              <div className="text-sm font-medium" style={{ color: colors.text.primary }}>AI Assistant</div>
              <div className="text-xs" style={{ color: colors.text.tertiary }}>Helps fine-tune your images</div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {message.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: colors.bg.hover }}>
                    <Sparkles size={14} style={{ color: PRIMARY_COLOR }} />
                  </div>
                )}
                <div
                  className={`max-w-[70%] rounded-lg px-4 py-2 ${
                    message.role === 'user'
                      ? 'rounded-tr-sm'
                      : 'rounded-tl-sm'
                  }`}
                  style={{
                    backgroundColor: message.role === 'user' ? PRIMARY_COLOR : colors.bg.hover,
                    color: message.role === 'user' ? 'white' : colors.text.primary,
                  }}
                >
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                </div>
                {message.role === 'user' && (
                  <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: colors.bg.hover }}>
                    <span className="text-xs" style={{ color: colors.text.secondary }}>You</span>
                  </div>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="px-6 py-4 shrink-0" style={{ borderTop: `1px solid ${colors.border.primary}` }}>
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="e.g., make it brighter, change the background, add water droplets effect..."
                className="flex-1 px-4 py-2 rounded-lg text-sm outline-none transition"
                style={{
                  backgroundColor: colors.bg.primary,
                  borderColor: colors.border.primary,
                  color: colors.text.primary,
                  border: `1px solid ${colors.border.primary}`,
                }}
              />
              <button
                onClick={handleSendMessage}
                disabled={!inputValue.trim()}
                className="p-2 rounded-lg transition disabled:opacity-50"
                style={{
                  backgroundColor: inputValue.trim() ? PRIMARY_COLOR : colors.bg.hover,
                  color: inputValue.trim() ? 'white' : colors.text.tertiary,
                }}
                title="Send"
              >
                <ArrowUp size={18} />
              </button>
            </div>
          </div>
        </div>
      </SheetContent>

      {/* Image Viewer Modal */}
      {viewerImageUrl && (
        <ImageViewerModal
          imageUrl={viewerImageUrl}
          isOpen={!!viewerImageUrl}
          onClose={() => setViewerImageUrl(null)}
        />
      )}
      
      <style>{`
        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </Sheet>
  );
};

