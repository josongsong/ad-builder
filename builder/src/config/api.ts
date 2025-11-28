// API 설정
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001';

export const API_ENDPOINTS = {
  GENERATE: `${API_BASE_URL}/api/v1/photoshots/generate`,
  GENERATE_STREAM: `${API_BASE_URL}/api/v1/photoshots/generate-stream`,
  HEALTH: `${API_BASE_URL}/health`,
} as const;

