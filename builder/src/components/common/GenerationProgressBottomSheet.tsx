import React from 'react';
import { Sheet, SheetContent } from '../ui/sheet';
import { useUIStore } from '../../stores/uiStore';
import { useAppStore } from '../../stores/appStore';
import { useThemeColors } from '../../hooks/useThemeColors';

export const GenerationProgressBottomSheet: React.FC = () => {
  const colors = useThemeColors();
  const { generationProgressMessage, generationProgressPercent } = useUIStore();
  const { isGenerating } = useAppStore();

  if (!isGenerating) {
    return null;
  }

  return (
    <Sheet open={isGenerating}>
      <SheetContent 
        side="bottom"
        className="h-auto max-h-[120px] rounded-t-2xl p-0 flex items-center"
        style={{
          backgroundColor: colors.bg.secondary,
          borderTop: `1px solid ${colors.border.primary}`,
          boxShadow: '0 -8px 40px rgba(0, 0, 0, 0.06), 0 -4px 16px rgba(0, 0, 0, 0.04)',
        }}
      >
        <div className="w-full flex items-center gap-6 px-6 py-4">
          {/* 왼쪽: 진행 메시지 */}
          <div className="flex-1 min-w-0">
            <div 
              className="text-sm font-medium truncate"
              style={{ color: colors.text.primary }}
            >
              {generationProgressMessage || '이미지 생성 중...'}
            </div>
          </div>

          {/* 오른쪽: 진행률 */}
          <div className="flex items-center gap-3 shrink-0">
            {/* 진행률 바 */}
            <div 
              className="w-32 h-2 rounded-full overflow-hidden"
              style={{ backgroundColor: colors.bg.hover }}
            >
              <div
                className="h-full rounded-full transition-all duration-300 ease-out"
                style={{
                  width: `${generationProgressPercent}%`,
                  backgroundColor: '#1a1a1a',
                }}
              />
            </div>
            
            {/* 진행률 텍스트 */}
            <div 
              className="text-sm font-medium tabular-nums min-w-[3rem] text-right"
              style={{ color: colors.text.secondary }}
            >
              {generationProgressPercent}%
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

