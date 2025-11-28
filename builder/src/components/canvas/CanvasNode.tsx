import React, { useCallback } from 'react';
import { useAppStore } from '../../stores/appStore';
import { useThemeStore } from '../../stores/themeStore';
import { useThemeColors } from '../../hooks/useThemeColors';
import { PRIMARY_COLOR } from '../../types';
import { ResizeHandle } from './ResizeHandle';
import type { FocusElement } from '../../stores/appStore';

interface CanvasNodeData extends FocusElement {
  onResizeStart?: (e: React.MouseEvent, direction: string, id: string) => void;
}

interface CanvasNodeProps {
  data: CanvasNodeData;
  selected?: boolean;
  id: string;
}

export const CanvasNode: React.FC<CanvasNodeProps> = ({ data, selected }) => {
  const colors = useThemeColors();
  const { theme } = useThemeStore();
  const { setSelectedId } = useAppStore();

  const handleClick = useCallback(() => {
    setSelectedId(data.id);
  }, [data.id, setSelectedId]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    e.stopPropagation();
    setSelectedId(data.id);
  }, [data.id, setSelectedId]);

  const handleResize = useCallback((e: React.MouseEvent, direction: string) => {
    e.stopPropagation();
    e.preventDefault();
    if (data.onResizeStart) {
      data.onResizeStart(e, direction, data.id);
    }
  }, [data]);

  return (
    <div
      onClick={handleClick}
      onTouchStart={handleTouchStart}
      className={`relative shadow-2xl transition-all duration-200 ${
        selected ? 'ring-2' : ''
      }`}
      style={{
        width: data.width,
        height: data.height,
        backgroundColor: theme === 'dark' ? 'rgba(0, 0, 0, 0.4)' : 'rgba(255, 255, 255, 0.8)',
        backdropFilter: 'blur(0px)',
        outline: selected ? `2px solid ${PRIMARY_COLOR}` : `1px solid ${colors.border.secondary}`,
        overflow: 'visible',
        ...(selected ? { ringColor: PRIMARY_COLOR } : {}),
      }}
    >
      <div className="absolute -top-6 left-0 text-xs font-mono" style={{ color: colors.text.tertiary }}>
        Canvas ({Math.round(data.width)} x {Math.round(data.height)})
      </div>

      {/* 리사이즈 핸들 - nodrag 클래스로 react-flow 드래그 방지 */}
      {selected && (
        <>
          <div className="nodrag">
            <ResizeHandle cursor="nwse-resize" direction="nw" onMouseDown={(e) => handleResize(e, 'nw')} />
          </div>
          <div className="nodrag">
            <ResizeHandle cursor="ns-resize" direction="n" onMouseDown={(e) => handleResize(e, 'n')} />
          </div>
          <div className="nodrag">
            <ResizeHandle cursor="nesw-resize" direction="ne" onMouseDown={(e) => handleResize(e, 'ne')} />
          </div>
          <div className="nodrag">
            <ResizeHandle cursor="ew-resize" direction="w" onMouseDown={(e) => handleResize(e, 'w')} />
          </div>
          <div className="nodrag">
            <ResizeHandle cursor="ew-resize" direction="e" onMouseDown={(e) => handleResize(e, 'e')} />
          </div>
          <div className="nodrag">
            <ResizeHandle cursor="nesw-resize" direction="sw" onMouseDown={(e) => handleResize(e, 'sw')} />
          </div>
          <div className="nodrag">
            <ResizeHandle cursor="ns-resize" direction="s" onMouseDown={(e) => handleResize(e, 's')} />
          </div>
          <div className="nodrag">
            <ResizeHandle cursor="nwse-resize" direction="se" onMouseDown={(e) => handleResize(e, 'se')} />
          </div>
        </>
      )}
    </div>
  );
};

