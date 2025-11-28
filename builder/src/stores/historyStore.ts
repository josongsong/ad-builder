import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface HistoryItem {
  id: string;
  timestamp: Date;
  promptSummary: string;
  images: string[]; // 이미지 URL 배열
}

interface HistoryStore {
  items: HistoryItem[];
  addHistoryItem: (item: Omit<HistoryItem, 'id' | 'timestamp'>) => void;
  clearHistory: () => void;
}

// StateStorage 타입 정의
interface StateStorage {
  getItem: (name: string) => string | null | Promise<string | null>;
  setItem: (name: string, value: string) => void | Promise<void>;
  removeItem: (name: string) => void | Promise<void>;
}

// Date 객체를 처리하는 커스텀 storage
const historyStorage: StateStorage = {
  getItem: (name: string): string | null => {
    try {
      const value = localStorage.getItem(name);
      if (!value) return null;
      
      const parsed = JSON.parse(value);
      // timestamp를 Date 객체로 변환
      if (parsed.state?.items && Array.isArray(parsed.state.items)) {
        parsed.state.items = parsed.state.items.map((item: any) => ({
          ...item,
          timestamp: new Date(item.timestamp),
        }));
      }
      return JSON.stringify(parsed);
    } catch (error) {
      console.error('히스토리 로드 오류:', error);
      return null;
    }
  },
  setItem: (name: string, value: string): void => {
    try {
      const parsed = JSON.parse(value);
      // timestamp를 ISO 문자열로 변환
      if (parsed.state?.items && Array.isArray(parsed.state.items)) {
        parsed.state.items = parsed.state.items.map((item: HistoryItem) => ({
          ...item,
          timestamp: item.timestamp instanceof Date ? item.timestamp.toISOString() : item.timestamp,
        }));
      }
      localStorage.setItem(name, JSON.stringify(parsed));
    } catch (error) {
      console.error('히스토리 저장 오류:', error);
    }
  },
  removeItem: (name: string): void => {
    localStorage.removeItem(name);
  },
};

export const useHistoryStore = create<HistoryStore>()(
  persist(
    (set) => ({
      items: [],
      addHistoryItem: (item) => set((state) => ({
        items: [
          {
            ...item,
            id: Math.random().toString(36).substr(2, 9),
            timestamp: new Date(),
          },
          ...state.items,
        ],
      })),
      clearHistory: () => set({ items: [] }),
    }),
    {
      name: 'history-storage',
      storage: historyStorage,
    }
  )
);

