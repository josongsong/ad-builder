import type { FocusElement } from '../stores/appStore';
import type { GenerationRequest } from './buildGenerationRequest';
import { API_ENDPOINTS } from '../config/api';

export interface GenerationResponse {
  client_request_id: string | null;
  server_task_id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  message?: string;
  estimated_time?: number;
  image_count?: number;
}

export interface SSEEvent {
  type: string;
  step: string;
  message?: string;
  server_task_id?: string;
  client_request_id?: string;
  status?: string;
  image_count?: number;
  saved_paths?: string[];
  [key: string]: any;
}

export const simulateGeneration = (elements: FocusElement[], canvasElement: FocusElement) => {
  console.log("Generating Scene with Config:", {
    resolution: `${canvasElement.width}x${canvasElement.height}`,
    global: {
      prompt: canvasElement.attributes.prompt,
      negative: canvasElement.attributes.negativePrompt
    },
    elements: elements
      .filter(el => el.type !== 'canvas')
      .map(el => ({
        id: el.id,
        rect: { x: el.x, y: el.y, w: el.width, h: el.height },
        params: el.attributes
      }))
  });
  // 실제 API 호출 시뮬레이션 (실제 작업 시간에 맞춰 조정)
  // 실제 API가 연결되면 이 부분을 실제 API 호출로 교체하면 됨
  const startTime = Date.now();
  
  // 시뮬레이션: 실제 이미지 생성 시간은 보통 2-4초 정도
  const simulatedDuration = 2000 + Math.random() * 2000; // 2-4초 랜덤
  
  return new Promise((resolve) => {
    setTimeout(() => {
      const actualDuration = Date.now() - startTime;
      console.log(`Generation completed in ${actualDuration}ms`);
      resolve(undefined);
    }, simulatedDuration);
  });
};

/**
 * 실제 API를 호출하여 이미지 생성
 */
export const generateImages = async (
  generationRequest: GenerationRequest
): Promise<GenerationResponse> => {
  const clientRequestId = crypto.randomUUID();
  
  const requestBody = {
    client_request_id: clientRequestId,
    canvas: generationRequest.canvas,
    elements: generationRequest.elements,
    connections: generationRequest.connections,
    metadata: generationRequest.metadata,
  };

  console.log('API 호출:', API_ENDPOINTS.GENERATE);
  console.log('요청 데이터:', JSON.stringify(requestBody, null, 2));

  try {
    // 서버 연결 확인 (타임아웃 설정)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5초 타임아웃
    
    let healthCheck: Response | null = null;
    try {
      healthCheck = await fetch(API_ENDPOINTS.HEALTH, {
        method: 'GET',
        signal: controller.signal,
      });
    } catch (healthError) {
      // Health check 실패는 무시하고 계속 진행 (서버가 실행 중이 아닐 수 있음)
      console.warn('서버 health check 실패:', healthError);
    } finally {
      clearTimeout(timeoutId);
    }

    if (healthCheck && !healthCheck.ok) {
      throw new Error(
        `서버에 연결할 수 없습니다. 서버가 실행 중인지 확인하세요.\n` +
        `서버 URL: ${API_ENDPOINTS.HEALTH}\n` +
        `API URL: ${API_ENDPOINTS.GENERATE}`
      );
    }

    // 실제 API 호출
    const apiController = new AbortController();
    const apiTimeoutId = setTimeout(() => apiController.abort(), 300000); // 5분 타임아웃
    
    let response: Response;
    try {
      response = await fetch(API_ENDPOINTS.GENERATE, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
        signal: apiController.signal,
      });
    } finally {
      clearTimeout(apiTimeoutId);
    }

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API 호출 실패 (${response.status}): ${errorText}`);
    }

    const data: GenerationResponse = await response.json();
    console.log('API 응답:', data);
    
    return data;
  } catch (error) {
    if (error instanceof Error) {
      if (error.name === 'AbortError' || error.message.includes('aborted')) {
        throw new Error(
          '요청 시간이 초과되었습니다. 서버가 응답하지 않습니다.\n' +
          `서버 URL: ${API_ENDPOINTS.GENERATE}\n` +
          '이미지 생성은 시간이 걸릴 수 있습니다. 잠시 후 다시 시도해주세요.'
        );
      }
      if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
        throw new Error(
          `서버에 연결할 수 없습니다.\n\n` +
          `가능한 원인:\n` +
          `1. 서버가 실행 중인지 확인하세요\n` +
          `   - 서버 URL: ${API_ENDPOINTS.HEALTH}\n` +
          `   - API URL: ${API_ENDPOINTS.GENERATE}\n` +
          `2. 서버 포트가 올바른지 확인하세요 (기본값: 8000)\n` +
          `3. CORS 설정을 확인하세요\n` +
          `4. 방화벽이나 네트워크 설정을 확인하세요\n\n` +
          `원본 오류: ${error.message}`
        );
      }
      throw error;
    }
    console.error('이미지 생성 API 호출 오류:', error);
    throw new Error(`알 수 없는 오류가 발생했습니다: ${String(error)}`);
  }
};

/**
 * SSE를 사용하여 이미지 생성 (경과 업데이트 포함)
 */
export const generateImagesWithSSE = async (
  generationRequest: GenerationRequest,
  onEvent: (event: SSEEvent) => void
): Promise<GenerationResponse> => {
  const clientRequestId = crypto.randomUUID();
  
  const requestBody = {
    client_request_id: clientRequestId,
    canvas: generationRequest.canvas,
    elements: generationRequest.elements,
    connections: generationRequest.connections,
    metadata: generationRequest.metadata,
  };

  console.log('SSE API 호출:', API_ENDPOINTS.GENERATE_STREAM);
  console.log('요청 데이터:', JSON.stringify(requestBody, null, 2));

  return new Promise((resolve, reject) => {
    // EventSource는 GET만 지원하므로 fetch + ReadableStream 사용
    let serverTaskId: string | null = null;
    let isResolved = false;

    fetch(API_ENDPOINTS.GENERATE_STREAM, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    })
      .then(async (response) => {
        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`API 호출 실패 (${response.status}): ${errorText}`);
        }

        if (!response.body) {
          throw new Error('응답 본문이 없습니다.');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        const processStream = async () => {
          try {
            while (true) {
              const { done, value } = await reader.read();
              
              if (done) {
                break;
              }

              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split('\n');
              buffer = lines.pop() || '';

              for (const line of lines) {
                if (line.startsWith('data: ')) {
                  try {
                    const eventData = JSON.parse(line.slice(6)) as SSEEvent;
                    
                    // 이벤트 콜백 호출
                    onEvent(eventData);

                    // 서버 작업 ID 저장
                    if (eventData.server_task_id) {
                      serverTaskId = eventData.server_task_id;
                    }

                    // 파이프라인 완료 처리
                    if (eventData.type === 'pipeline_completed') {
                      if (!isResolved) {
                        isResolved = true;
                        resolve({
                          client_request_id: clientRequestId,
                          server_task_id: serverTaskId || '',
                          status: 'completed',
                          message: eventData.message || '이미지 생성 완료',
                          image_count: eventData.image_count || 0,
                        });
                      }
                      return;
                    }

                    // 파이프라인 실패 처리
                    if (eventData.type === 'pipeline_failed' || eventData.type === 'error') {
                      if (!isResolved) {
                        isResolved = true;
                        reject(new Error(eventData.message || '이미지 생성 실패'));
                      }
                      return;
                    }
                  } catch (parseError) {
                    console.warn('이벤트 파싱 오류:', parseError, line);
                  }
                }
              }
            }

            // 스트림이 끝났지만 완료 이벤트가 없는 경우
            if (!isResolved) {
              isResolved = true;
              reject(new Error('스트림이 예기치 않게 종료되었습니다.'));
            }
          } catch (streamError) {
            if (!isResolved) {
              isResolved = true;
              reject(streamError);
            }
          }
        };

        processStream().catch((error) => {
          if (!isResolved) {
            isResolved = true;
            reject(error);
          }
        });
      })
      .catch((error) => {
        if (error instanceof Error) {
          if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
            reject(new Error(
              `서버에 연결할 수 없습니다.\n\n` +
              `가능한 원인:\n` +
              `1. 서버가 실행 중인지 확인하세요\n` +
              `   - 서버 URL: ${API_ENDPOINTS.HEALTH}\n` +
              `   - API URL: ${API_ENDPOINTS.GENERATE_STREAM}\n` +
              `2. 서버 포트가 올바른지 확인하세요 (기본값: 8001)\n` +
              `3. CORS 설정을 확인하세요\n` +
              `4. 방화벽이나 네트워크 설정을 확인하세요\n\n` +
              `원본 오류: ${error.message}`
            ));
          } else {
            reject(error);
          }
        } else {
          reject(new Error(`알 수 없는 오류가 발생했습니다: ${String(error)}`));
        }
      });
  });
};

