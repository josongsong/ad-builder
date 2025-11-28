import React, { useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useHistoryStore } from '../../stores/historyStore';
import { useUIStore } from '../../stores/uiStore';
import { useThemeColors } from '../../hooks/useThemeColors';
import { ImageViewerModal } from '../preview/ImageViewerModal';

export const HistoryBottomSheet: React.FC = () => {
  const colors = useThemeColors();
  const { items } = useHistoryStore();
  const { isHistoryOpen, setIsHistoryOpen } = useUIStore();
  const [viewerImageUrl, setViewerImageUrl] = useState<string | null>(null);

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (minutes < 1) return '방금 전';
    if (minutes < 60) return `${minutes}분 전`;
    if (hours < 24) return `${hours}시간 전`;
    if (days < 7) return `${days}일 전`;
    return date.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' });
  };

  return (
    <Sheet open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
      <SheetContent 
        side="bottom"
        className="h-auto max-h-[80vh] rounded-t-2xl"
        style={{
          backgroundColor: colors.bg.secondary,
          borderTop: `1px solid ${colors.border.primary}`,
          boxShadow: '0 -8px 40px rgba(0, 0, 0, 0.06), 0 -4px 16px rgba(0, 0, 0, 0.04)',
        }}
      >
        <SheetHeader>
          <SheetTitle style={{ color: colors.text.primary }}>
            작업 히스토리
          </SheetTitle>
        </SheetHeader>

        {/* Content */}
        <div className="overflow-y-auto mt-6" style={{ maxHeight: 'calc(80vh - 100px)' }}>
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16" style={{ color: colors.text.muted }}>
              <p className="text-sm">아직 작업 결과가 없습니다.</p>
              <p className="text-xs mt-2">이미지를 생성하면 여기에 표시됩니다.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="space-y-2 pb-4"
                  style={{ borderBottom: `1px solid ${colors.border.primary}40` }}
                >
                  {/* Time */}
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium whitespace-nowrap" style={{ color: colors.text.tertiary }}>
                      {formatTime(item.timestamp)}
                    </span>
                    <div className="flex-1 h-px" style={{ backgroundColor: `${colors.border.primary}40` }} />
                  </div>

                  {/* Images - Horizontal Scroll */}
                  <div className="overflow-x-auto pb-2">
                    <div className="flex gap-3" style={{ minWidth: 'max-content' }}>
                      {item.images.length === 0 ? (
                        <div
                          className="flex-shrink-0 w-32 h-32 rounded border-2 border-dashed flex items-center justify-center"
                          style={{
                            borderColor: colors.border.secondary,
                            color: colors.text.muted,
                          }}
                        >
                          <span className="text-xs">이미지 없음</span>
                        </div>
                      ) : (
                        item.images.map((imageUrl, idx) => (
                          <div
                            key={idx}
                            className="flex-shrink-0 w-32 h-32 rounded overflow-hidden border shadow-md cursor-pointer hover:opacity-80 transition"
                            style={{ borderColor: colors.border.secondary }}
                            onClick={() => setViewerImageUrl(imageUrl)}
                          >
                            <img
                              src={imageUrl}
                              alt={`Generated ${idx + 1}`}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.style.display = 'none';
                                const parent = target.parentElement;
                                if (parent) {
                                  parent.innerHTML = `
                                    <div class="w-full h-full flex items-center justify-center" style="color: ${colors.text.muted}; font-size: 0.75rem;">
                                      이미지 로드 실패
                                    </div>
                                  `;
                                }
                              }}
                            />
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Prompt Summary */}
                  <p className="text-xs leading-relaxed" style={{ color: colors.text.secondary }}>
                    "{item.promptSummary}"
                  </p>
                </div>
              ))}
            </div>
          )}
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
    </Sheet>
  );
};
