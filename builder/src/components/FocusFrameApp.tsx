import { useEffect } from 'react';
import { useThemeStore } from '../stores/themeStore';
import { useAppStore } from '../stores/appStore';
import { useUIStore } from '../stores/uiStore';
import { Header } from './common/Header';
import { LayerList } from './layers/LayerList';
import { FlowCanvas } from './canvas/FlowCanvas';
import { PropertiesPanel } from './properties/PropertiesPanel';
import { HistoryBottomSheet } from './history/HistoryBottomSheet';
import { PreviewBottomSheet } from './preview/PreviewBottomSheet';
import { LoadingOverlay } from './common/LoadingOverlay';
import { GenerationProgressBottomSheet } from './common/GenerationProgressBottomSheet';
import { useThemeColors } from '../hooks/useThemeColors';

const FocusFrameApp = () => {
  const { theme } = useThemeStore();
  const { elements, updateElement, isGenerating, selectedId, removeElement, setSelectedId } = useAppStore();
  const { generationProgressMessage, generationProgressPercent, isPreviewOpen } = useUIStore();
  const colors = useThemeColors();

  // Initialize canvas size from URL parameters
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const width = params.get('width');
    const height = params.get('height');

    if (width || height) {
      const canvasElement = elements.find(el => el.type === 'canvas');
      if (canvasElement) {
        updateElement('canvas', {
          width: width ? parseInt(width, 10) : 400,
          height: height ? parseInt(height, 10) : 400,
        });
      }
    }
  }, [elements, updateElement]);

  // Apply theme to document
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.classList.toggle('light', theme === 'light');
  }, [theme]);

  // Keyboard shortcuts for Undo/Redo and Delete
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Undo/Redo
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        if (e.shiftKey) {
          useAppStore.temporal.getState().redo();
        } else {
          useAppStore.temporal.getState().undo();
        }
        return;
      }

      // Delete selected object with Backspace
      if (e.key === 'Backspace' || e.key === 'Delete') {
        // 입력 필드에 포커스가 있으면 삭제하지 않음
        const activeElement = document.activeElement;
        if (
          activeElement &&
          (activeElement.tagName === 'INPUT' ||
            activeElement.tagName === 'TEXTAREA' ||
            activeElement.isContentEditable)
        ) {
          return;
        }

        // 선택된 오브젝트가 있고 캔버스가 아니면 삭제
        if (selectedId && selectedId !== 'canvas') {
          e.preventDefault();
          removeElement(selectedId);
          setSelectedId(null);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId, removeElement, setSelectedId]);

  return (
    <div className="flex flex-col h-screen w-full overflow-hidden font-sans">
      <Header />

      <div className="flex flex-1 overflow-hidden">
        <LayerList />
        <FlowCanvas />
        <PropertiesPanel />
      </div>

      <HistoryBottomSheet />
      <GenerationProgressBottomSheet />
      <PreviewBottomSheet />
      
      <LoadingOverlay 
        isVisible={isGenerating} 
        message="이미지 생성 중..." 
        progressMessage={generationProgressMessage || undefined}
        progressPercent={generationProgressPercent}
      />
    </div>
  );
};

export default FocusFrameApp;
