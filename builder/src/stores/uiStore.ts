import { create } from 'zustand';
import type { ConnectionSide } from '../types';

type Tool = 'select' | 'hand';

interface UIStore {
  // Tool
  tool: Tool;
  setTool: (tool: Tool) => void;

  // Zoom & Pan
  scale: number;
  setScale: (scale: number) => void;
  pan: { x: number; y: number };
  setPan: (pan: { x: number; y: number }) => void;

  // Dragging
  isDragging: boolean;
  setIsDragging: (dragging: boolean) => void;
  dragStart: { x: number; y: number };
  setDragStart: (pos: { x: number; y: number }) => void;
  dragTargetId: string | null;
  setDragTargetId: (id: string | null) => void;

  // Layer dragging
  draggedLayerId: string | null;
  setDraggedLayerId: (id: string | null) => void;
  dragOverLayerId: string | null;
  setDragOverLayerId: (id: string | null) => void;

  // Resizing
  isResizing: boolean;
  setIsResizing: (resizing: boolean) => void;
  resizeDirection: string | null;
  setResizeDirection: (direction: string | null) => void;
  initialRect: { x: number; y: number; width: number; height: number };
  setInitialRect: (rect: { x: number; y: number; width: number; height: number }) => void;
  resizingRect: { x: number; y: number; width: number; height: number } | null;
  setResizingRect: (rect: { x: number; y: number; width: number; height: number } | null) => void;

  // History Bottom Sheet
  isHistoryOpen: boolean;
  setIsHistoryOpen: (open: boolean) => void;

  // Preview Bottom Sheet
  isPreviewOpen: boolean;
  setIsPreviewOpen: (open: boolean) => void;
  previewImages: string[];
  setPreviewImages: (images: string[]) => void;

  // Data View
  showDataView: boolean;
  setShowDataView: (show: boolean) => void;

  // Generation Progress
  generationProgressMessage: string | null;
  setGenerationProgressMessage: (message: string | null) => void;
  generationProgressPercent: number;
  setGenerationProgressPercent: (percent: number) => void;

  // Connection mode
  isConnecting: boolean;
  setIsConnecting: (connecting: boolean) => void;
  connectionStart: { elementId: string; side: ConnectionSide; x: number; y: number } | null;
  setConnectionStart: (start: { elementId: string; side: ConnectionSide; x: number; y: number } | null) => void;
  connectionEnd: { x: number; y: number } | null;
  setConnectionEnd: (end: { x: number; y: number } | null) => void;
  hoveredElementId: string | null;
  setHoveredElementId: (id: string | null) => void;
  clickedPosition: { x: number; y: number } | null;
  setClickedPosition: (pos: { x: number; y: number } | null) => void;

  // Video Generation
  isVideoGenerating: boolean;
  setIsVideoGenerating: (generating: boolean) => void;
  generatedVideoUrl: string | null;
  setGeneratedVideoUrl: (url: string | null) => void;
  videoGenerationProgress: number;
  setVideoGenerationProgress: (progress: number) => void;
}

export const useUIStore = create<UIStore>((set) => ({
  // Tool
  tool: 'select',
  setTool: (tool) => set({ tool }),

  // Zoom & Pan
  scale: 1.0,
  setScale: (scale) => set({ scale }),
  pan: { x: 100, y: 50 },
  setPan: (pan) => set({ pan }),

  // Dragging
  isDragging: false,
  setIsDragging: (dragging) => set({ isDragging: dragging }),
  dragStart: { x: 0, y: 0 },
  setDragStart: (pos) => set({ dragStart: pos }),
  dragTargetId: null,
  setDragTargetId: (id) => set({ dragTargetId: id }),

  // Layer dragging
  draggedLayerId: null,
  setDraggedLayerId: (id) => set({ draggedLayerId: id }),
  dragOverLayerId: null,
  setDragOverLayerId: (id) => set({ dragOverLayerId: id }),

  // Resizing
  isResizing: false,
  setIsResizing: (resizing) => set({ isResizing: resizing }),
  resizeDirection: null,
  setResizeDirection: (direction) => set({ resizeDirection: direction }),
  initialRect: { x: 0, y: 0, width: 0, height: 0 },
  setInitialRect: (rect) => set({ initialRect: rect }),
  resizingRect: null,
  setResizingRect: (rect) => set({ resizingRect: rect }),

  // History Bottom Sheet
  isHistoryOpen: false,
  setIsHistoryOpen: (open) => set({ isHistoryOpen: open }),

  // Preview Bottom Sheet
  isPreviewOpen: false,
  setIsPreviewOpen: (open) => set({ isPreviewOpen: open }),
  previewImages: [],
  setPreviewImages: (images) => set({ previewImages: images }),

  // Data View
  showDataView: false,
  setShowDataView: (show) => set({ showDataView: show }),

  // Generation Progress
  generationProgressMessage: null,
  setGenerationProgressMessage: (message) => set({ generationProgressMessage: message }),
  generationProgressPercent: 0,
  setGenerationProgressPercent: (percent) => set({ generationProgressPercent: percent }),

  // Connection mode
  isConnecting: false,
  setIsConnecting: (connecting) => set({ isConnecting: connecting }),
  connectionStart: null,
  setConnectionStart: (start) => set({ connectionStart: start }),
  connectionEnd: null,
  setConnectionEnd: (end) => set({ connectionEnd: end }),
  hoveredElementId: null,
  setHoveredElementId: (id) => set({ hoveredElementId: id }),
  clickedPosition: null,
  setClickedPosition: (pos) => set({ clickedPosition: pos }),

  // Video Generation
  isVideoGenerating: false,
  setIsVideoGenerating: (generating) => set({ isVideoGenerating: generating }),
  generatedVideoUrl: null,
  setGeneratedVideoUrl: (url) => set({ generatedVideoUrl: url }),
  videoGenerationProgress: 0,
  setVideoGenerationProgress: (progress) => set({ videoGenerationProgress: progress }),
}));
