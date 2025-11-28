import React from 'react';

import { useAppStore } from '../../stores/appStore';
import { useThemeStore } from '../../stores/themeStore';
import { useThemeColors } from '../../hooks/useThemeColors';
import { PRIMARY_COLOR, PRIMARY_COLOR_LIGHT, PRIMARY_COLOR_DARK } from '../../types';

export const CanvasProperties: React.FC = () => {
  const colors = useThemeColors();
  const { theme } = useThemeStore();
  const { elements, updateElement, updateAttribute } = useAppStore();

  const canvasElement = elements.find(el => el.type === 'canvas');
  if (!canvasElement) return null;

  return (
    <div className="p-4 space-y-4 overflow-y-auto flex-1">
      <div className="space-y-2">
        <label className="text-[10px] font-bold uppercase" style={{ color: colors.text.tertiary }}>
          Output Size
        </label>
        <div className="flex gap-2">
          <div className="flex-1">
            <span className="text-[9px] block mb-1" style={{ color: colors.text.muted }}>Width</span>
            <input
              type="number"
              value={Math.round(canvasElement.width)}
              onChange={(e) => updateElement('canvas', { width: parseInt(e.target.value) })}
              className="w-full border rounded px-2 py-1 text-xs outline-none"
              style={{
                backgroundColor: colors.bg.primary,
                borderColor: colors.border.primary,
                color: colors.text.primary
              }}
              onFocus={(e) => e.target.style.borderColor = PRIMARY_COLOR}
              onBlur={(e) => e.target.style.borderColor = colors.border.primary}
            />
          </div>
          <div className="flex-1">
            <span className="text-[9px] block mb-1" style={{ color: colors.text.muted }}>Height</span>
            <input
              type="number"
              value={Math.round(canvasElement.height)}
              onChange={(e) => updateElement('canvas', { height: parseInt(e.target.value) })}
              className="w-full border rounded px-2 py-1 text-xs outline-none"
              style={{
                backgroundColor: colors.bg.primary,
                borderColor: colors.border.primary,
                color: colors.text.primary
              }}
              onFocus={(e) => e.target.style.borderColor = PRIMARY_COLOR}
              onBlur={(e) => e.target.style.borderColor = colors.border.primary}
            />
          </div>
        </div>
      </div>

      <div className="h-px my-2" style={{ backgroundColor: colors.border.primary }} />

      <div className="space-y-2">
        <label className="text-[10px] font-bold uppercase" style={{ color: colors.text.tertiary }}>
          Brand Style
        </label>
        <input
          type="text"
          value={canvasElement.attributes.brand || ''}
          onChange={(e) => updateAttribute('canvas', 'brand', e.target.value)}
          placeholder="e.g., luxury, modern, youthful"
          className="w-full border rounded px-2 py-1.5 text-xs outline-none"
          style={{
            backgroundColor: colors.bg.primary,
            borderColor: colors.border.primary,
            color: colors.text.primary
          }}
          onFocus={(e) => e.target.style.borderColor = PRIMARY_COLOR}
          onBlur={(e) => e.target.style.borderColor = colors.border.primary}
        />
      </div>

      <div className="space-y-2">
        <label className="text-[10px] font-bold uppercase" style={{ color: colors.text.tertiary }}>
          Model Ethnicity
        </label>
        <input
          type="text"
          value={canvasElement.attributes.modelEthnicity || ''}
          onChange={(e) => updateAttribute('canvas', 'modelEthnicity', e.target.value)}
          placeholder="e.g., asian, caucasian, diverse, mixed"
          className="w-full border rounded px-2 py-1.5 text-xs outline-none"
          style={{
            backgroundColor: colors.bg.primary,
            borderColor: colors.border.primary,
            color: colors.text.primary
          }}
          onFocus={(e) => e.target.style.borderColor = PRIMARY_COLOR}
          onBlur={(e) => e.target.style.borderColor = colors.border.primary}
        />
      </div>

      <div className="space-y-2">
        <label className="text-[10px] font-bold uppercase" style={{ color: colors.text.tertiary }}>
          Mood / Feeling
        </label>
        <input
          type="text"
          value={canvasElement.attributes.mood || ''}
          onChange={(e) => updateAttribute('canvas', 'mood', e.target.value)}
          placeholder="e.g., elegant, energetic, trustworthy, engaging"
          className="w-full border rounded px-2 py-1.5 text-xs outline-none"
          style={{
            backgroundColor: colors.bg.primary,
            borderColor: colors.border.primary,
            color: colors.text.primary
          }}
          onFocus={(e) => e.target.style.borderColor = PRIMARY_COLOR}
          onBlur={(e) => e.target.style.borderColor = colors.border.primary}
        />
      </div>

      <div className="h-px my-2" style={{ backgroundColor: colors.border.primary }} />

      <div className="space-y-2">
        <label className="text-[10px] font-bold uppercase flex justify-between" style={{ color: colors.text.tertiary }}>
          Positive Prompt
          <span
            className="text-[9px] px-1 rounded"
            style={{
              backgroundColor: theme === 'dark' ? `${PRIMARY_COLOR}33` : `${PRIMARY_COLOR}20`,
              color: theme === 'dark' ? PRIMARY_COLOR_LIGHT : PRIMARY_COLOR_DARK
            }}
          >
            Global
          </span>
        </label>
        <textarea
          value={canvasElement.attributes.prompt}
          onChange={(e) => updateAttribute('canvas', 'prompt', e.target.value)}
          rows={4}
          placeholder="Describe the overall scene..."
          className="w-full border rounded px-2 py-1.5 text-xs outline-none resize-none"
          style={{
            backgroundColor: colors.bg.primary,
            borderColor: colors.border.primary,
            color: colors.text.primary
          }}
          onFocus={(e) => e.target.style.borderColor = PRIMARY_COLOR}
          onBlur={(e) => e.target.style.borderColor = colors.border.primary}
        />
      </div>

      <div className="space-y-2">
        <label className="text-[10px] font-bold uppercase flex justify-between" style={{ color: colors.text.tertiary }}>
          Negative Prompt
          <span className={`text-[9px] px-1 rounded ${theme === 'dark' ? 'bg-red-900/50 text-red-200' : 'bg-red-100 text-red-700'}`}>
            Exclusion
          </span>
        </label>
        <textarea
          value={canvasElement.attributes.negativePrompt}
          onChange={(e) => updateAttribute('canvas', 'negativePrompt', e.target.value)}
          rows={3}
          placeholder="Low quality, blurry, text..."
          className="w-full border rounded px-2 py-1.5 text-xs focus:border-red-500 outline-none resize-none"
          style={{ backgroundColor: colors.bg.primary, borderColor: colors.border.primary, color: colors.text.primary }}
        />
      </div>

      <div className="h-px my-2" style={{ backgroundColor: colors.border.primary }} />


    </div>
  );
};

