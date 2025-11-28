import { create } from 'zustand';
import { temporal } from 'zundo';
import type { Connection } from '../types';

type ElementType = 'image' | 'text' | 'canvas';

export interface FocusElement {
  id: string;
  type: ElementType;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  isVisible: boolean;
  attributes: {
    prompt: string;
    negativePrompt: string;
    weight: number;
    stylePreset?: string;
    moodReferenceImage?: string; // 이미지 URL 또는 base64 문자열
    brand?: string;
    modelEthnicity?: string;
    mood?: string;
    content?: string; // 텍스트 요소의 실제 텍스트 내용
  };
}

interface CanvasConfig {
  x: number;
  y: number;
  width: number;
  height: number;
  prompt: string;
  negativePrompt: string;
  weight: number;

}

interface AppStore {
  // Project
  projectName: string;
  setProjectName: (name: string) => void;

  // Canvas
  canvasConfig: CanvasConfig;
  setCanvasConfig: (config: Partial<CanvasConfig>) => void;

  // Elements
  elements: FocusElement[];
  addElement: (element: FocusElement) => void;
  updateElement: (id: string, updates: Partial<FocusElement>) => void;
  updateAttribute: (id: string, attrKey: string, value: any) => void;
  removeElement: (id: string) => void;
  setElements: (elements: FocusElement[]) => void;

  // Selection
  selectedId: string | null;
  setSelectedId: (id: string | null) => void;

  // Layer operations
  moveLayer: (fromId: string, toId: string) => void;
  changeLayerOrder: (id: string, direction: 'forward' | 'backward') => void;

  // Generation
  isGenerating: boolean;
  setIsGenerating: (generating: boolean) => void;

  // Connections
  connections: Connection[];
  addConnection: (connection: Connection) => void;
  removeConnection: (id: string) => void;
  removeConnectionsByElement: (elementId: string) => void;
}

export const useAppStore = create<AppStore>()(
  temporal(
    (set, get) => ({
      // Project
      projectName: "New Cosmetic Ad Project",
      setProjectName: (name) => set({ projectName: name }),

      // Canvas
      canvasConfig: {
        x: 0,
        y: 0,
        width: 400,
        height: 400,
        prompt: "high quality realistic background, studio lighting, neutral colors",
        negativePrompt: "low quality, blurry, distorted, watermark, text, signature, busy background, cluttered pattern, garish colors, low quality texture",
        weight: 1.0,
      },
      setCanvasConfig: (config) => set((state) => ({
        canvasConfig: { ...state.canvasConfig, ...config }
      })),

      // Elements (캔버스는 특수 오브젝트로 항상 가장 뒤에 위치)
      elements: [
        {
          id: 'canvas',
          type: 'canvas',
          title: 'Canvas',
          x: 0,
          y: 0,
          width: 400,
          height: 400,
          zIndex: 0,
          isVisible: true,
          attributes: {
            prompt: "high quality realistic background, studio lighting, neutral colors",
            negativePrompt: "low quality, blurry, distorted, watermark, text, signature, busy background, cluttered pattern, garish colors, low quality texture",
            weight: 1.0,
          }
        },
        {
          id: 'obj-product-1',
          type: 'image',
          title: '화장품 본품 (Focus)',
          x: 300,
          y: 180,
          width: 200,
          height: 250,
          zIndex: 1,
          isVisible: true,
          attributes: {
            prompt: "cosmetic bottle, serum, glass texture, water droplets",
            negativePrompt: "",
            weight: 1.2,
            moodReferenceImage: undefined,
          }
        },
        {
          id: 'obj-text-1',
          type: 'text',
          title: '광고 카피',
          x: 250,
          y: 450,
          width: 300,
          height: 80,
          zIndex: 2,
          isVisible: true,
          attributes: {
            prompt: "elegant serif font, gold foil finish, subtle shadow, minimal gradient background, soft blur effect, sophisticated typography",
            negativePrompt: "blur, low resolution, busy background, cluttered pattern, low quality texture",
            weight: 1.0,
            moodReferenceImage: undefined,
            content: "Luxury Serum", // 텍스트 실제 내용
          }
        }
      ],
      addElement: (element) => set((state) => ({
        elements: [...state.elements, element]
      })),
      updateElement: (id, updates) => set((state) => ({
        elements: state.elements.map(el => {
          if (el.id === id) {
            const updated = { ...el, ...updates };
            // 캔버스는 항상 zIndex 0으로 유지
            if (el.type === 'canvas') {
              updated.zIndex = 0;
            }
            return updated;
          }
          return el;
        })
      })),
      updateAttribute: (id, attrKey, value) => set((state) => ({
        elements: state.elements.map(el => {
          if (el.id === id) {
            return {
              ...el,
              attributes: { ...el.attributes, [attrKey]: value }
            };
          }
          return el;
        })
      })),
      removeElement: (id) => set((state) => ({
        elements: state.elements.filter(el => el.id !== id),
        connections: state.connections.filter(conn => conn.fromId !== id && conn.toId !== id)
      })),
      setElements: (elements) => set({ elements }),

      // Selection
      selectedId: 'canvas',
      setSelectedId: (id) => set({ selectedId: id }),

      // Layer operations
      moveLayer: (fromId, toId) => {
        if (fromId === toId) return;
        const state = get();
        // 캔버스는 이동 불가능
        if (fromId === 'canvas' || toId === 'canvas') return;
        const sorted = [...state.elements]
          .filter(el => el.type !== 'canvas') // 캔버스 제외
          .sort((a, b) => b.zIndex - a.zIndex);
        const fromIndex = sorted.findIndex(el => el.id === fromId);
        const toIndex = sorted.findIndex(el => el.id === toId);
        if (fromIndex === -1 || toIndex === -1) return;
        const [movedItem] = sorted.splice(fromIndex, 1);
        sorted.splice(toIndex, 0, movedItem);
        const reordered = sorted.reverse().map((el, index) => ({
          ...el,
          zIndex: index + 1
        }));
        // 캔버스 추가 (항상 zIndex 0)
        const canvas = state.elements.find(el => el.type === 'canvas');
        if (canvas) {
          reordered.unshift({ ...canvas, zIndex: 0 });
        }
        set({ elements: reordered });
      },
      changeLayerOrder: (id, direction) => {
        const state = get();
        // 캔버스는 순서 변경 불가능
        if (id === 'canvas') return;
        const canvas = state.elements.find(el => el.type === 'canvas');
        const otherElements = state.elements.filter(el => el.type !== 'canvas');
        const sorted = [...otherElements].sort((a, b) => a.zIndex - b.zIndex);
        const index = sorted.findIndex(el => el.id === id);
        if (index === -1) return;
        if (direction === 'backward' && index === 0) return;
        if (direction === 'forward' && index === sorted.length - 1) return;
        const swapIndex = direction === 'forward' ? index + 1 : index - 1;
        const tempZ = sorted[index].zIndex;
        sorted[index].zIndex = sorted[swapIndex].zIndex;
        sorted[swapIndex].zIndex = tempZ;
        // 캔버스 추가 (항상 zIndex 0)
        if (canvas) {
          sorted.unshift({ ...canvas, zIndex: 0 });
        }
        set({ elements: [...sorted] });
      },

      // Generation
      isGenerating: false,
      setIsGenerating: (generating) => set({ isGenerating: generating }),

      // Connections
      connections: [],
      addConnection: (connection) => set((state) => ({
        connections: [...state.connections, connection]
      })),
      removeConnection: (id) => set((state) => ({
        connections: state.connections.filter(conn => conn.id !== id)
      })),
      removeConnectionsByElement: (elementId) => set((state) => ({
        connections: state.connections.filter(conn => conn.fromId !== elementId && conn.toId !== elementId)
      })),
    }),
    {
      partialize: (state) => ({
        elements: state.elements,
        connections: state.connections,
        canvasConfig: state.canvasConfig,
      }),
      limit: 100, // Undo history limit
    }
  )
);
