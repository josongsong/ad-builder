import React from 'react';
import { Layout } from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import { PRIMARY_COLOR } from '../../types';
import type { ThemeColors } from '../../types';

interface CanvasLayerItemProps {
  colors: ThemeColors;
}

export const CanvasLayerItem: React.FC<CanvasLayerItemProps> = ({ colors }) => {
  const { selectedId, setSelectedId } = useAppStore();
  const isSelected = selectedId === 'canvas';

  return (
    <div 
      onClick={() => setSelectedId('canvas')}
      className={`flex items-center px-3 py-2 text-sm cursor-pointer transition-all ${
        isSelected ? 'border-l-4 pl-[8px]' : ''
      }`}
      style={{ 
        ...(isSelected ? { borderLeftColor: PRIMARY_COLOR } : {}),
        borderBottom: `1px solid ${colors.border.element}40`, // 40 = 약 25% opacity
        color: colors.text.secondary,
        backgroundColor: 'transparent'
      }}
    >
      <div className="mr-5" style={{ color: colors.text.tertiary, opacity: 0.6 }}>
        <Layout size={14} />
      </div>
      <span className="flex-1 truncate select-none">Main Canvas</span>
    </div>
  );
};

