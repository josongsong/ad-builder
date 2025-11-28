import React from 'react';
import { MousePointer2, Move } from 'lucide-react';
import { useUIStore } from '../../stores/uiStore';
import { useThemeColors } from '../../hooks/useThemeColors';
import { PRIMARY_COLOR } from '../../types';

export const CanvasToolbar: React.FC = () => {
  const colors = useThemeColors();
  const { tool, setTool } = useUIStore();

  return (
    <div 
      className="absolute top-4 right-4 rounded-lg shadow-lg flex items-center p-1 gap-1 z-30"
      style={{ backgroundColor: colors.bg.tertiary, border: `1px solid ${colors.border.secondary}` }}
    >
      <button 
        className="p-1.5 rounded"
        style={{ 
          backgroundColor: tool === 'select' ? PRIMARY_COLOR : 'transparent',
          color: tool === 'select' ? 'white' : colors.text.tertiary 
        }}
        onClick={() => setTool('select')}
        title="Select Tool (V)"
      >
        <MousePointer2 size={16} />
      </button>
      <button 
        className="p-1.5 rounded"
        style={{ 
          backgroundColor: tool === 'hand' ? PRIMARY_COLOR : 'transparent',
          color: tool === 'hand' ? 'white' : colors.text.tertiary 
        }}
        onClick={() => setTool('hand')}
        title="Hand Tool (H)"
      >
        <Move size={16} />
      </button>
    </div>
  );
};

