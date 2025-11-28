import React from 'react';
import { Image as ImageIcon, Type } from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import { useUIStore } from '../../stores/uiStore';
import { useThemeColors } from '../../hooks/useThemeColors';
import { PRIMARY_COLOR } from '../../types';
import { ResizeHandle } from './ResizeHandle';
import { ConnectionIcon } from './ConnectionIcon';
import type { FocusElement } from '../../stores/appStore';
import type { ConnectionSide } from '../../types';

interface CanvasElementProps {
  element: FocusElement;
  onMouseDown: (e: React.MouseEvent, id: string) => void;
  onResizeStart: (e: React.MouseEvent, direction: string, id: string) => void;
  onConnectionIconClick: (elementId: string, side: ConnectionSide) => void;
  onConnectionIconMouseDown: (elementId: string, side: ConnectionSide, e: React.MouseEvent) => void;
}

export const CanvasElement: React.FC<CanvasElementProps> = ({ 
  element, 
  onMouseDown, 
  onResizeStart,
  onConnectionIconClick,
  onConnectionIconMouseDown
}) => {
  const colors = useThemeColors();
  const { selectedId, connections } = useAppStore();
  const { hoveredElementId, isConnecting } = useUIStore();
  const isSelected = selectedId === element.id;
  const isHovered = hoveredElementId === element.id;

  // 항상 오른쪽 면에만 표시
  const connectionSide: ConnectionSide = 'right';

  // 이 오브젝트가 연결되어 있는지 확인
  const connectedSides = new Set<ConnectionSide>();
  connections.forEach(conn => {
    if (conn.fromId === element.id) connectedSides.add(conn.fromSide);
    if (conn.toId === element.id) connectedSides.add(conn.toSide);
  });

  return (
    <div
      onMouseDown={(e) => onMouseDown(e, element.id)}
      className="absolute group select-none"
      style={{
        left: element.x,
        top: element.y,
        width: element.width,
        height: element.height,
        zIndex: element.zIndex,
      }}
    >
      <div 
        className={`w-full h-full relative transition-all duration-200 border rounded shadow-lg overflow-hidden
          ${isSelected ? 'ring-2' : ''}
        `}
        style={{ 
          backgroundColor: colors.bg.element,
          borderColor: isSelected ? PRIMARY_COLOR : colors.border.element,
          ...(isSelected ? { ringColor: PRIMARY_COLOR } : {})
        }}
      >
        <div className={`px-2 py-1 text-xs flex items-center gap-1`} style={{ backgroundColor: colors.bg.hover, color: colors.text.secondary }}>
          {element.type === 'image' && <ImageIcon size={10} />}
          {element.type === 'text' && <Type size={10} />}
          <span className="truncate">{element.title}</span>
        </div>
        <div className="p-2 text-xs break-words leading-tight" style={{ color: colors.text.muted }}>
          {element.attributes.prompt || <span className="italic opacity-50">No prompt set...</span>}
        </div>
      </div>

      {isSelected && (
        <>
          <ResizeHandle cursor="nwse-resize" direction="nw" onMouseDown={(e) => onResizeStart(e, 'nw', element.id)} />
          <ResizeHandle cursor="nesw-resize" direction="ne" onMouseDown={(e) => onResizeStart(e, 'ne', element.id)} />
          <ResizeHandle cursor="nesw-resize" direction="sw" onMouseDown={(e) => onResizeStart(e, 'sw', element.id)} />
          <ResizeHandle cursor="nwse-resize" direction="se" onMouseDown={(e) => onResizeStart(e, 'se', element.id)} />
        </>
      )}
      
      {/* 연결 아이콘 - 선택되었거나 연결 모드일 때 표시 */}
      {(isSelected || isConnecting) && element.type !== 'canvas' && (
        <ConnectionIcon
          element={element}
          side={connectionSide}
          onClick={() => onConnectionIconClick(element.id, connectionSide)}
          onMouseDown={(e) => onConnectionIconMouseDown(element.id, connectionSide, e)}
          isConnected={connectedSides.has(connectionSide)}
        />
      )}
    </div>
  );
};

