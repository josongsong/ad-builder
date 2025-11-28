import { useCallback } from 'react';
import { useAppStore } from '../stores/appStore';
import { useUIStore } from '../stores/uiStore';

export const useCanvasInteraction = () => {
  const {
    elements,
    updateElement,
    setSelectedId,
  } = useAppStore();
  
  // 캔버스 요소 가져오기
  const canvasElement = elements.find(el => el.type === 'canvas');

  const {
    tool,
    setTool,
    scale,
    setScale,
    pan,
    setPan,
    isDragging,
    setIsDragging,
    dragStart,
    setDragStart,
    dragTargetId,
    setDragTargetId,
    isResizing,
    setIsResizing,
    resizeDirection,
    setResizeDirection,
    initialRect,
    setInitialRect,
    clickedPosition,
    setClickedPosition,
  } = useUIStore();

  const handleResizeStart = useCallback((e: React.MouseEvent, direction: string, id: string) => {
    e.stopPropagation();
    setIsResizing(true);
    setResizeDirection(direction);
    setDragTargetId(id);
    setDragStart({ x: e.clientX, y: e.clientY });

    const el = elements.find(el => el.id === id);
    if (el) {
      setInitialRect({ x: el.x, y: el.y, width: el.width, height: el.height });
    }
  }, [elements, setDragStart, setDragTargetId, setIsResizing, setResizeDirection, setInitialRect]);

  const handleMouseDown = useCallback((e: React.MouseEvent, id?: string) => {
    if (tool === 'hand' || (e.button === 1)) {
      setTool('hand');
      setIsDragging(true);
      setDragStart({ x: e.clientX, y: e.clientY });
      return;
    }

    if (id && id !== 'canvas') {
      e.stopPropagation();
      setSelectedId(id);
      
      // 클릭 위치 저장 (캔버스 좌표계로 변환)
      // CanvasElement의 부모 컨테이너에서 좌표 계산
      const element = elements.find(el => el.id === id);
      if (element) {
        // 마우스 이벤트의 currentTarget은 CanvasElement이므로
        // 부모의 transform된 컨테이너를 찾아야 함
        const target = e.currentTarget as HTMLElement;
        const parent = target.parentElement;
        if (parent) {
          const rect = parent.getBoundingClientRect();
          const canvasX = (e.clientX - rect.left - pan.x) / scale;
          const canvasY = (e.clientY - rect.top - pan.y) / scale;
          setClickedPosition({ x: canvasX, y: canvasY });
        }
      }
      
      setDragTargetId(id);
      setIsDragging(true);
      setDragStart({ x: e.clientX, y: e.clientY });
      return;
    }
    
    setSelectedId('canvas');
    setClickedPosition(null);
  }, [tool, setTool, setIsDragging, setDragStart, setSelectedId, setDragTargetId, scale, pan, setClickedPosition, elements]);

  const handleTouchStart = useCallback((e: React.TouchEvent, id?: string) => {
    if (id && id !== 'canvas') {
      e.stopPropagation();
      setSelectedId(id);
      setDragTargetId(id);
      setIsDragging(true);
      const touch = e.touches[0];
      setDragStart({ x: touch.clientX, y: touch.clientY });
      return;
    }
    
    setSelectedId('canvas');
    setClickedPosition(null);
  }, [setSelectedId, setDragTargetId, setIsDragging, setDragStart, setClickedPosition]);


  const handleMouseMove = useCallback((e: React.MouseEvent) => {

    if (isResizing && dragTargetId) {
      const dx = (e.clientX - dragStart.x) / scale;
      const dy = (e.clientY - dragStart.y) / scale;

      let newW = initialRect.width;
      let newH = initialRect.height;
      let newX = initialRect.x;
      let newY = initialRect.y;

      if (resizeDirection?.includes('n')) {
        newY += dy;
        newH -= dy;
      }
      if (resizeDirection?.includes('s')) {
        newH += dy;
      }
      if (resizeDirection?.includes('w')) {
        newX += dx;
        newW -= dx;
      }
      if (resizeDirection?.includes('e')) {
        newW += dx;
      }

      if (newW < 50) newW = 50;
      if (newH < 50) newH = 50;

      updateElement(dragTargetId, { x: newX, y: newY, width: newW, height: newH });
      return;
    }

    if (tool === 'hand' && isDragging) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      setPan({ x: pan.x + dx, y: pan.y + dy });
      setDragStart({ x: e.clientX, y: e.clientY });
      return;
    }

    if (isDragging && dragTargetId && dragTargetId !== 'canvas' && !isResizing) {
      const dx = (e.clientX - dragStart.x) / scale;
      const dy = (e.clientY - dragStart.y) / scale;

      const el = elements.find(el => el.id === dragTargetId);
      if (el) {
        updateElement(dragTargetId, {
          x: el.x + dx,
          y: el.y + dy
        });
      }

      setDragStart({ x: e.clientX, y: e.clientY });
    }
  }, [
    isResizing, dragTargetId, dragStart, scale, initialRect, resizeDirection,
    tool, isDragging, pan, elements, updateElement, setPan, setDragStart
  ]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    setIsResizing(false);
    setDragTargetId(null);
    setResizeDirection(null);
    if (tool === 'hand') setTool('select');
  }, [tool, setTool, setIsDragging, setIsResizing, setDragTargetId, setResizeDirection]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (e.ctrlKey) {
      e.preventDefault();
      const zoomSensitivity = 0.001;
      const newScale = Math.min(Math.max(0.1, scale - e.deltaY * zoomSensitivity), 5);
      setScale(newScale);
    } else {
      setPan({ x: pan.x - e.deltaX, y: pan.y - e.deltaY });
    }
  }, [scale, pan, setScale, setPan]);

  return {
    handleResizeStart,
    handleMouseDown,
    handleTouchStart,
    handleMouseMove,
    handleMouseUp,
    handleWheel,
  };
};

