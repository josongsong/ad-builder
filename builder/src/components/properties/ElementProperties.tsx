import React, { useRef } from 'react';
import { Trash2, AlertTriangle, Image as ImageIcon, X } from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import { useThemeStore } from '../../stores/themeStore';
import { useThemeColors } from '../../hooks/useThemeColors';
import { PRIMARY_COLOR } from '../../types';
import { isElementInsideCanvas } from '../../utils/canvasBounds';
import type { FocusElement } from '../../stores/appStore';

interface ElementPropertiesProps {
  element: FocusElement;
}

export const ElementProperties: React.FC<ElementPropertiesProps> = ({ element }) => {
  const colors = useThemeColors();
  const { theme } = useThemeStore();
  const { updateElement, updateAttribute, removeElement, setSelectedId, changeLayerOrder, elements } = useAppStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const canvasElement = elements.find(el => el.type === 'canvas');
  const isInsideCanvas = canvasElement ? isElementInsideCanvas(element, canvasElement) : true;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 이미지 파일인지 확인
    if (!file.type.startsWith('image/')) {
      alert('Only image files can be uploaded.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result === 'string') {
        updateAttribute(element.id, 'moodReferenceImage', result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    updateAttribute(element.id, 'moodReferenceImage', undefined);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="p-4 space-y-4 overflow-y-auto flex-1">
      {!isInsideCanvas && (
        <div 
          className="flex items-start gap-2 p-3 rounded"
          style={{ 
            backgroundColor: theme === 'dark' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(245, 158, 11, 0.15)',
            border: `1px solid ${theme === 'dark' ? 'rgba(245, 158, 11, 0.3)' : 'rgba(245, 158, 11, 0.4)'}`,
          }}
        >
          <AlertTriangle size={16} style={{ color: '#f59e0b', flexShrink: 0, marginTop: '2px' }} />
          <div className="flex-1">
            <div className="text-xs font-medium mb-1" style={{ color: '#f59e0b' }}>
              Element Outside Canvas
            </div>
            <div className="text-[10px]" style={{ color: colors.text.tertiary }}>
              This element is outside the canvas bounds. Move it inside the canvas for proper generation.
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <label className="text-[10px] font-bold uppercase" style={{ color: colors.text.tertiary }}>Name</label>
        <input
          type="text"
          value={element.title}
          onChange={(e) => updateElement(element.id, { title: e.target.value })}
          className="w-full border rounded px-2 py-1 text-xs outline-none transition"
          style={{ backgroundColor: colors.bg.primary, borderColor: colors.border.primary, color: colors.text.primary }}
          onFocus={(e) => e.target.style.borderColor = PRIMARY_COLOR}
          onBlur={(e) => e.target.style.borderColor = colors.border.primary}
        />
      </div>

      <div className="space-y-2">
        <label className="text-[10px] font-bold uppercase flex justify-between" style={{ color: colors.text.tertiary }}>
          Generation Prompt
        </label>
        <textarea
          value={element.attributes.prompt}
          onChange={(e) => updateAttribute(element.id, 'prompt', e.target.value)}
          rows={4}
          placeholder="Describe what you want to appear in this specific area..."
          className="w-full border rounded px-2 py-1.5 text-xs outline-none resize-none"
          style={{
            backgroundColor: colors.bg.primary,
            borderColor: colors.border.primary,
            color: colors.text.primary
          }}
          onFocus={(e) => e.target.style.borderColor = PRIMARY_COLOR}
          onBlur={(e) => e.target.style.borderColor = colors.border.primary}
        />

        <label className="text-[10px] font-bold uppercase flex justify-between pt-2" style={{ color: colors.text.tertiary }}>
          Negative Prompt
          <span className={`text-[9px] px-1 rounded ${theme === 'dark' ? 'bg-red-900/50 text-red-200' : 'bg-red-100 text-red-700'}`}>
            Local Exclusion
          </span>
        </label>
        <textarea
          value={element.attributes.negativePrompt}
          onChange={(e) => updateAttribute(element.id, 'negativePrompt', e.target.value)}
          rows={3}
          placeholder="Exclude from this area..."
          className="w-full border rounded px-2 py-1.5 text-xs focus:border-red-500 outline-none resize-none"
          style={{ backgroundColor: colors.bg.primary, borderColor: colors.border.primary, color: colors.text.primary }}
        />
      </div>

      {element.type === 'text' && (
        <div className="space-y-2">
          <label className="text-[10px] font-bold uppercase flex justify-between" style={{ color: colors.text.tertiary }}>
            Text Content
            <span className={`text-[9px] px-1 rounded ${theme === 'dark' ? 'bg-blue-900/50 text-blue-200' : 'bg-blue-100 text-blue-700'}`}>
              실제 렌더링될 텍스트
            </span>
          </label>
          <textarea
            value={element.attributes.content || ''}
            onChange={(e) => updateAttribute(element.id, 'content', e.target.value)}
            rows={3}
            placeholder="실제로 표시될 텍스트 내용을 입력하세요..."
            className="w-full border rounded px-2 py-1.5 text-xs outline-none resize-none"
            style={{
              backgroundColor: colors.bg.primary,
              borderColor: colors.border.primary,
              color: colors.text.primary
            }}
            onFocus={(e) => e.target.style.borderColor = PRIMARY_COLOR}
            onBlur={(e) => e.target.style.borderColor = colors.border.primary}
          />
          <div className="text-[9px]" style={{ color: colors.text.muted }}>
            이 텍스트가 이미지에 실제로 렌더링됩니다. 비어있으면 Generation Prompt가 사용됩니다.
          </div>
        </div>
      )}

      {element.type === 'image' && (
        <>
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase" style={{ color: colors.text.tertiary }}>
              Mood Reference Image
            </label>
            {element.attributes.moodReferenceImage ? (
              <div className="relative">
                <img
                  src={element.attributes.moodReferenceImage}
                  alt="Mood reference"
                  className="w-full rounded border"
                  style={{ borderColor: colors.border.primary, maxHeight: '200px', objectFit: 'contain' }}
                />
                <button
                  onClick={handleRemoveImage}
                  className="absolute top-1 right-1 p-1 rounded"
                  style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)', color: 'white' }}
                  title="이미지 제거"
                >
                  <X size={12} />
                </button>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="w-full border-2 border-dashed rounded p-4 flex flex-col items-center justify-center cursor-pointer transition hover:opacity-80"
                style={{
                  borderColor: colors.border.primary,
                  backgroundColor: colors.bg.hover,
                  minHeight: '100px',
                }}
              >
                <ImageIcon size={24} style={{ color: colors.text.tertiary, marginBottom: '8px' }} />
                <span className="text-[10px]" style={{ color: colors.text.tertiary }}>
                  Upload Image
                </span>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
          </div>

          <div className="h-px my-2" style={{ backgroundColor: colors.border.primary }} />
        </>
      )}

      {element.type !== 'image' && (
        <div className="h-px my-2" style={{ backgroundColor: colors.border.primary }} />
      )}

      <div className="space-y-2">
        <label className="text-[10px] font-bold uppercase" style={{ color: colors.text.tertiary }}>Layer Order</label>
        <div className="flex gap-2">
          <button
            onClick={() => changeLayerOrder(element.id, 'forward')}
            className="flex-1 py-1 text-[10px] rounded"
            style={{ backgroundColor: colors.bg.hover }}
          >
            Bring Forward
          </button>
          <button
            onClick={() => changeLayerOrder(element.id, 'backward')}
            className="flex-1 py-1 text-[10px] rounded"
            style={{ backgroundColor: colors.bg.hover }}
          >
            Send Backward
          </button>
        </div>
        <div className="text-center text-[10px]" style={{ color: colors.text.muted }}>Current Z: {element.zIndex}</div>
      </div>

      <div className="mt-8">
        <button
          onClick={() => {
            const confirm = window.confirm("Delete this object?");
            if (confirm) {
              removeElement(element.id);
              setSelectedId(null);
            }
          }}
          className="w-full flex items-center justify-center gap-2 text-red-400 hover:bg-red-900/20 py-2 rounded text-xs transition"
        >
          <Trash2 size={14} /> Delete Object
        </button>
      </div>
    </div>
  );
};

