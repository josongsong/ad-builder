import React from 'react';
import { GripVertical, Eye, EyeOff, Image as ImageIcon, Type, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import { PRIMARY_COLOR, PRIMARY_COLOR_LIGHT } from '../../types';
import { isElementInsideCanvas } from '../../utils/canvasBounds';
import type { FocusElement } from '../../stores/appStore';
import type { ThemeColors } from '../../types';

interface LayerItemProps {
  element: FocusElement;
  colors: ThemeColors;
  isSelected: boolean;
  isBeingDragged: boolean;
  isDragOver: boolean;
  onDragStart: (e: React.DragEvent) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
  onDragEnd: () => void;
}

export const LayerItem: React.FC<LayerItemProps> = ({
  element,
  colors,
  isSelected,
  isBeingDragged,
  isDragOver,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragEnd,
}) => {
  const { setSelectedId, updateElement, elements } = useAppStore();
  const canvasElement = elements.find(el => el.type === 'canvas');
  const isInsideCanvas = canvasElement ? isElementInsideCanvas(element, canvasElement) : true;

  return (
    <div 
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      onClick={() => setSelectedId(element.id)}
      className={`flex items-center px-3 py-2 text-sm cursor-pointer transition-all
        ${isSelected ? 'border-l-4 pl-[8px]' : ''}
        ${isBeingDragged ? 'opacity-40 border-dashed' : ''}
        ${isDragOver ? 'border-t-2' : ''}
      `}
      style={{
        ...(isSelected ? { borderLeftColor: PRIMARY_COLOR } : {}),
        ...(isDragOver ? { borderTopColor: PRIMARY_COLOR_LIGHT } : {}),
        borderBottom: `1px solid ${colors.border.element}40`, // 40 = 약 25% opacity
        color: colors.text.secondary,
        backgroundColor: 'transparent'
      }}
    >
      <div className="mr-2 cursor-grab active:cursor-grabbing" style={{ color: colors.text.muted, opacity: 0.5 }}>
        <GripVertical size={14} />
      </div>
      <div className="mr-3" style={{ color: colors.text.tertiary, opacity: 0.6 }}>
        {element.type === 'image' && <ImageIcon size={14} />}
        {element.type === 'text' && <Type size={14} />}
      </div>
      <span className="flex-1 truncate select-none">{element.title}</span>
      <div className="flex gap-1 items-center" style={{ color: colors.text.muted }}>
        {!isInsideCanvas && (
          <div 
            className="flex items-center"
            title="Element is outside canvas bounds"
            style={{ color: '#f59e0b' }}
          >
            <AlertCircle size={14} />
          </div>
        )}
        {isInsideCanvas && (
          <div 
            className="flex items-center"
            title="Element is inside canvas"
            style={{ color: '#10b981', opacity: 0.6 }}
          >
            <CheckCircle2 size={14} />
          </div>
        )}
        <button 
          onClick={(e) => { 
            e.stopPropagation(); 
            updateElement(element.id, { isVisible: !element.isVisible }); 
          }}
        >
          {element.isVisible ? <Eye size={14} /> : <EyeOff size={14} />}
        </button>
      </div>
    </div>
  );
};

