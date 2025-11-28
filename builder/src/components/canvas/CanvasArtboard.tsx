import React from 'react';
import { useAppStore } from '../../stores/appStore';
import { useThemeStore } from '../../stores/themeStore';
import { useThemeColors } from '../../hooks/useThemeColors';
import { PRIMARY_COLOR } from '../../types';
import { ResizeHandle } from './ResizeHandle';

interface CanvasArtboardProps {
  onMouseDown: (e: React.MouseEvent, id: string) => void;
  onTouchStart?: (e: React.TouchEvent, id: string) => void;
  onResizeStart: (e: React.MouseEvent, direction: string, id: string) => void;
}

export const CanvasArtboard: React.FC<CanvasArtboardProps> = ({ onMouseDown, onTouchStart, onResizeStart }) => {
  const colors = useThemeColors();
  const { theme } = useThemeStore();
  const { canvasConfig, selectedId, setSelectedId } = useAppStore();

  const handleMouseDownLocal = (e: React.MouseEvent) => {
    e.stopPropagation(); // React Flow의 onPaneClick과 충돌 방지
    setSelectedId('canvas'); // 캔버스 선택
    if (onMouseDown) {
      onMouseDown(e, 'canvas');
    }
  };

  const handleTouchStartLocal = (e: React.TouchEvent) => {
    e.stopPropagation(); // React Flow의 onPaneClick과 충돌 방지
    setSelectedId('canvas'); // 캔버스 선택
    if (onTouchStart) {
      onTouchStart(e, 'canvas');
    }
  };

  return (
    <div 
      className="relative shadow-2xl transition-all duration-75 w-full h-full"
      onMouseDown={handleMouseDownLocal}
      onTouchStart={handleTouchStartLocal}
      style={{
        backgroundColor: theme === 'dark' ? 'rgba(0, 0, 0, 0.4)' : 'rgba(255, 255, 255, 0.8)',
        backdropFilter: 'blur(0px)',
        outline: selectedId === 'canvas' ? `2px solid ${PRIMARY_COLOR}` : `1px solid ${colors.border.secondary}`
      }}
    >
      <div className="absolute -top-6 left-0 text-xs font-mono" style={{ color: colors.text.tertiary }}>
        Canvas ({Math.round(canvasConfig.width)} x {Math.round(canvasConfig.height)})
      </div>

      {selectedId === 'canvas' && (
        <>
          <ResizeHandle cursor="nwse-resize" direction="nw" onMouseDown={(e) => onResizeStart(e, 'nw', 'canvas')} />
          <ResizeHandle cursor="ns-resize" direction="n" onMouseDown={(e) => onResizeStart(e, 'n', 'canvas')} />
          <ResizeHandle cursor="nesw-resize" direction="ne" onMouseDown={(e) => onResizeStart(e, 'ne', 'canvas')} />
          <ResizeHandle cursor="ew-resize" direction="w" onMouseDown={(e) => onResizeStart(e, 'w', 'canvas')} />
          <ResizeHandle cursor="ew-resize" direction="e" onMouseDown={(e) => onResizeStart(e, 'e', 'canvas')} />
          <ResizeHandle cursor="nesw-resize" direction="sw" onMouseDown={(e) => onResizeStart(e, 'sw', 'canvas')} />
          <ResizeHandle cursor="ns-resize" direction="s" onMouseDown={(e) => onResizeStart(e, 's', 'canvas')} />
          <ResizeHandle cursor="nwse-resize" direction="se" onMouseDown={(e) => onResizeStart(e, 'se', 'canvas')} />
        </>
      )}
    </div>
  );
};

