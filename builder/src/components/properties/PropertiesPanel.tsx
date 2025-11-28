import React from 'react';
import { Settings, MousePointer2 } from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import { useThemeColors } from '../../hooks/useThemeColors';
import { CanvasProperties } from './CanvasProperties';
import { ElementProperties } from './ElementProperties';

export const PropertiesPanel: React.FC = () => {
  const colors = useThemeColors();
  const { selectedId, elements } = useAppStore();

  const selectedElement = selectedId && selectedId !== 'canvas'
    ? elements.find(el => el.id === selectedId)
    : null;

  return (
    <div
      className="w-[18rem] flex flex-col z-20 shadow-xl"
      style={{ backgroundColor: colors.bg.secondary, borderLeft: `1px solid ${colors.border.primary}` }}
    >
      <div className="px-4 py-2" style={{ borderBottom: `1px solid ${colors.border.primary}` }}>
        <h2 className="text-sm flex items-center gap-2" style={{ color: colors.text.secondary, opacity: 0.6 }}>
          <Settings size={18} style={{ color: colors.text.secondary, opacity: 0.6 }} /> Properties
        </h2>
      </div>

      {selectedId === 'canvas' ? (
        <CanvasProperties />
      ) : selectedElement ? (
        <ElementProperties element={selectedElement} />
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center" style={{ color: colors.text.muted }}>
          <MousePointer2 size={32} className="mb-4 opacity-50" />
          <p className="text-sm">Select an object or canvas to edit properties.</p>
        </div>
      )}
    </div>
  );
};

