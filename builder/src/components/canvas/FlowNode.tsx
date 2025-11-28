import React, { useCallback } from 'react';
import { Image as ImageIcon, Type, AlertTriangle } from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import { useThemeColors } from '../../hooks/useThemeColors';
import { PRIMARY_COLOR } from '../../types';
import { ResizeHandle } from './ResizeHandle';
import { isElementInsideCanvas } from '../../utils/canvasBounds';
import type { FocusElement } from '../../stores/appStore';

interface FlowNodeData extends FocusElement {
  onResizeStart?: (e: React.MouseEvent, direction: string, id: string) => void;
}

interface FlowNodeProps {
  data: FlowNodeData;
  selected?: boolean;
  id: string;
  xPos?: number;
  yPos?: number;
}

export const FlowNode: React.FC<FlowNodeProps> = ({ data, selected }) => {
  const colors = useThemeColors();
  const { setSelectedId, elements } = useAppStore();
  const canvasElement = elements.find(el => el.type === 'canvas');
  const isInsideCanvas = canvasElement ? isElementInsideCanvas(data, canvasElement) : true;

  const handleClick = useCallback(() => {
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
      className={`relative border rounded shadow-lg transition-all duration-200 ${
        selected ? 'ring-2' : ''
      }`}
      style={{
        width: data.width,
        height: data.height,
        backgroundColor: colors.bg.element,
        borderColor: !isInsideCanvas ? '#f59e0b' : (selected ? PRIMARY_COLOR : colors.border.element),
        borderWidth: !isInsideCanvas ? 2 : undefined,
        borderStyle: !isInsideCanvas ? 'dashed' : undefined,
        overflow: 'visible', // 리사이즈 핸들이 외부에 보이도록
        ...(selected ? { ringColor: PRIMARY_COLOR } : {}),
      }}
    >

      {/* 헤더 */}
      <div
        className="px-2 py-1 text-xs flex items-center gap-1 overflow-hidden"
        style={{ backgroundColor: colors.bg.hover, color: colors.text.secondary }}
      >
        {data.type === 'image' && <ImageIcon size={10} />}
        {data.type === 'text' && <Type size={10} />}
        <span className="truncate">{data.title}</span>
        {!isInsideCanvas && (
          <AlertTriangle 
            size={12} 
            style={{ color: '#f59e0b', marginLeft: 'auto', flexShrink: 0 }}
            title="Element is outside canvas bounds"
          />
        )}
      </div>

      {/* 콘텐츠 */}
      <div className="p-2 text-xs break-words leading-tight overflow-hidden" style={{ color: colors.text.muted }}>
        {data.attributes.prompt || (
          <span className="italic opacity-50">No prompt set...</span>
        )}
      </div>

      {/* 리사이즈 핸들 - nodrag 클래스로 react-flow 드래그 방지 */}
      {selected && (
        <>
          <div className="nodrag">
            <ResizeHandle
              cursor="nwse-resize"
              direction="nw"
              onMouseDown={(e) => handleResize(e, 'nw')}
            />
          </div>
          <div className="nodrag">
            <ResizeHandle
              cursor="nesw-resize"
              direction="ne"
              onMouseDown={(e) => handleResize(e, 'ne')}
            />
          </div>
          <div className="nodrag">
            <ResizeHandle
              cursor="nesw-resize"
              direction="sw"
              onMouseDown={(e) => handleResize(e, 'sw')}
            />
          </div>
          <div className="nodrag">
            <ResizeHandle
              cursor="nwse-resize"
              direction="se"
              onMouseDown={(e) => handleResize(e, 'se')}
            />
          </div>
        </>
      )}
    </div>
  );
};

