import React from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';
import { useUIStore } from '../../stores/uiStore';
import { useThemeColors } from '../../hooks/useThemeColors';

export const ZoomControls: React.FC = () => {
  const colors = useThemeColors();
  const { scale, setScale } = useUIStore();

  return (
    <div 
      className="absolute bottom-4 left-4 rounded flex flex-row items-center gap-0.5 px-1 py-0.5 z-30"
      style={{ backgroundColor: colors.bg.tertiary, border: `1px solid ${colors.border.secondary}` }}
    >
      <button 
        className="p-1" 
        style={{ color: colors.text.tertiary }} 
        onClick={() => setScale(scale + 0.1)}
      >
        <ZoomIn size={14} />
      </button>
      <button 
        className="p-1" 
        style={{ color: colors.text.tertiary }} 
        onClick={() => setScale(Math.max(0.1, scale - 0.1))}
      >
        <ZoomOut size={14} />
      </button>
      <button 
        className="p-1" 
        style={{ color: colors.text.tertiary }} 
        onClick={() => setScale(1)}
      >
        <span className="text-[10px]">{Math.round(scale * 100)}%</span>
      </button>
    </div>
  );
};

