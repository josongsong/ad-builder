import React, { useState, useMemo } from 'react';
import { Layers, Image as ImageIcon, Type, Code, X, Copy, Check, ArrowLeft } from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import { useUIStore } from '../../stores/uiStore';
import { useThemeColors } from '../../hooks/useThemeColors';
import { CanvasLayerItem } from './CanvasLayerItem';
import { LayerItem } from './LayerItem';
import { buildGenerationRequest } from '../../utils/buildGenerationRequest';
import type { ElementType } from '../../types';

export const LayerList: React.FC = () => {
  const colors = useThemeColors();
  const { elements, selectedId, addElement: addElementToStore, moveLayer, setSelectedId, connections } = useAppStore();
  const { draggedLayerId, setDraggedLayerId, dragOverLayerId, setDragOverLayerId, showDataView, setShowDataView } = useUIStore();
  const [copied, setCopied] = useState(false);

  const generateId = () => Math.random().toString(36).substr(2, 9);

  const addElement = (type: ElementType) => {
    const canvasElement = elements.find(el => el.type === 'canvas');
    if (!canvasElement) return;

    const newId = generateId();
    const maxZ = elements.filter(el => el.type !== 'canvas').length > 0
      ? Math.max(...elements.filter(el => el.type !== 'canvas').map(e => e.zIndex))
      : 0;

    const newEl = {
      id: newId,
      type,
      title: type === 'image' ? 'Focus Object' : 'Text Layer',
      x: canvasElement.x + (canvasElement.width / 2) - 100,
      y: canvasElement.y + (canvasElement.height / 2) - 100,
      width: 200,
      height: 200,
      zIndex: maxZ + 1,
      isVisible: true,
      attributes: {
        prompt: "",
        negativePrompt: "",
        weight: 1.0,
        moodReferenceImage: undefined,
        ...(type === 'text' ? { content: "" } : {}), // 텍스트 요소에 content 추가
      }
    };
    addElementToStore(newEl);
    setSelectedId(newId);
  };

  const handleDragStart = (elementId: string) => (e: React.DragEvent) => {
    setDraggedLayerId(elementId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', elementId);
  };

  const handleDragOver = (elementId: string) => (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    setDragOverLayerId(elementId);
  };

  const handleDrop = (elementId: string) => (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverLayerId(null);
    const sourceId = e.dataTransfer.getData('text/plain');
    if (sourceId && sourceId !== elementId) {
      moveLayer(sourceId, elementId);
      setDraggedLayerId(null);
    }
  };

  const handleDragEnd = () => {
    setDraggedLayerId(null);
    setDragOverLayerId(null);
  };

  // elements나 connections가 변경될 때마다 최신 데이터로 업데이트
  const generationRequest = useMemo(() => {
    return buildGenerationRequest(elements, connections);
  }, [elements, connections]);

  const handleCopyJson = () => {
    if (!generationRequest) return;
    navigator.clipboard.writeText(JSON.stringify(generationRequest, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="w-[14.4rem] flex flex-col z-20 shadow-xl"
      style={{ backgroundColor: colors.bg.secondary, borderRight: `1px solid ${colors.border.primary}` }}
    >
      <div className="px-3 py-2 flex justify-between items-center" style={{ borderBottom: `1px solid ${colors.border.primary}40` }}>
        <h2 className="text-sm flex items-center gap-2" style={{ color: colors.text.secondary, opacity: 0.6 }}>
          <Layers size={18} style={{ color: colors.text.secondary, opacity: 0.6 }} /> Layers
        </h2>
        <span className="text-xs" style={{ color: colors.text.muted, opacity: 0.5 }}>Drag to reorder</span>
      </div>

      <CanvasLayerItem colors={colors} />

      <div className="flex-1 overflow-y-auto">
        {[...elements]
          .filter(el => el.type !== 'canvas') // 캔버스는 제외 (기존 CanvasLayerItem과 중복 방지)
          .sort((a, b) => b.zIndex - a.zIndex)
          .map(el => {
            const isSelected = selectedId === el.id;
            const isBeingDragged = draggedLayerId === el.id;
            const isDragOver = dragOverLayerId === el.id && draggedLayerId !== el.id;

            return (
              <LayerItem
                key={el.id}
                element={el}
                colors={colors}
                isSelected={isSelected}
                isBeingDragged={isBeingDragged}
                isDragOver={isDragOver}
                onDragStart={handleDragStart(el.id)}
                onDragOver={handleDragOver(el.id)}
                onDragLeave={() => setDragOverLayerId(null)}
                onDrop={handleDrop(el.id)}
                onDragEnd={handleDragEnd}
              />
            );
          })
        }
      </div>

      <div className="p-3 space-y-2" style={{ borderTop: `1px solid ${colors.border.primary}` }}>
        <div className="flex gap-2">
          <button
            onClick={() => addElement('image')}
            className="flex-1 flex items-center justify-center gap-2 text-xs py-2 rounded transition"
            style={{ 
              backgroundColor: colors.bg.hover,
              color: colors.text.secondary,
            }}
          >
            <ImageIcon size={14} style={{ color: colors.text.secondary }} /> Image
          </button>
          <button
            onClick={() => addElement('text')}
            className="flex-1 flex items-center justify-center gap-2 text-xs py-2 rounded transition"
            style={{ 
              backgroundColor: colors.bg.hover,
              color: colors.text.secondary,
            }}
          >
            <Type size={14} style={{ color: colors.text.secondary }} /> Text
          </button>
        </div>
        <button
          onClick={() => setShowDataView(!showDataView)}
          className="w-full flex items-center justify-center gap-2 text-xs py-2 rounded transition"
          style={{ 
            backgroundColor: showDataView ? colors.bg.active : colors.bg.hover,
            color: colors.text.secondary,
          }}
        >
          <Code size={14} style={{ color: colors.text.secondary }} />
          {showDataView ? 'Hide' : 'View'} Data
        </button>
      </div>

      {showDataView && generationRequest && (
        <div 
          className="absolute inset-0 z-50 flex flex-col"
          style={{ 
            backgroundColor: colors.bg.secondary,
            borderRight: `1px solid ${colors.border.primary}`,
          }}
        >
          <div className="px-3 py-2 flex items-center justify-between" style={{ borderBottom: `1px solid ${colors.border.primary}` }}>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowDataView(false)}
                className="p-1.5 rounded transition hover:opacity-80"
                style={{ 
                  backgroundColor: colors.bg.hover,
                  color: colors.text.secondary,
                }}
                title="Back to Canvas"
              >
                <ArrowLeft size={14} />
              </button>
              <h3 className="text-sm font-medium" style={{ color: colors.text.secondary }}>
                Generation Request Data
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyJson}
                className="p-1.5 rounded transition"
                style={{ 
                  backgroundColor: colors.bg.hover,
                  color: colors.text.secondary,
                }}
                title="Copy JSON"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
              </button>
              <button
                onClick={() => setShowDataView(false)}
                className="p-1.5 rounded transition"
                style={{ 
                  backgroundColor: colors.bg.hover,
                  color: colors.text.secondary,
                }}
                title="Close"
              >
                <X size={14} />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-auto p-3">
            <pre 
              className="text-xs"
              style={{ 
                color: colors.text.tertiary,
                fontFamily: 'monospace',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {JSON.stringify(generationRequest, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};

