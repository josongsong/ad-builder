import type { FocusElement, Connection } from '../stores/appStore';

export interface GenerationRequest {
  canvas: {
    id: string;
    name: string;
    width: number;
    height: number;
    x: number;
    y: number;
    prompt: string;
    negative_prompt: string;
    brand?: string;
    model_ethnicity?: string;
    mood?: string;
  };
  elements: Array<{
    id: string;
    type: string;
    title: string;
    offset: { x: number; y: number };
    size: { width: number; height: number };
    z_index: number;
    is_visible: boolean;
    attributes: {
      prompt: string;
      negative_prompt: string;
      style_preset?: string;
      mood_reference_image?: string;
      content?: string; // 텍스트 요소의 실제 텍스트 내용
    };
  }>;
  connections: Array<{
    id: string;
    from_id: string;
    to_id: string;
    from_side: string;
    to_side: string;
  }>;
  metadata: {
    timestamp: string;
    element_count: number;
    connection_count: number;
  };
}

export const buildGenerationRequest = (
  elements: FocusElement[],
  connections: Connection[]
): GenerationRequest | null => {
  const canvasElement = elements.find(el => el.type === 'canvas');
  if (!canvasElement) return null;

  return {
    canvas: {
      id: canvasElement.id,
      name: canvasElement.title,
      width: Math.round(canvasElement.width),
      height: Math.round(canvasElement.height),
      x: Math.round(canvasElement.x),
      y: Math.round(canvasElement.y),
      prompt: canvasElement.attributes.prompt || '',
      negative_prompt: canvasElement.attributes.negativePrompt || '',
      brand: canvasElement.attributes.brand,
      model_ethnicity: canvasElement.attributes.modelEthnicity,
      mood: canvasElement.attributes.mood,
    },
    elements: elements
      .filter(el => el.type !== 'canvas')
      .sort((a, b) => a.zIndex - b.zIndex)
      .map(el => ({
        id: el.id,
        type: el.type,
        title: el.title,
        offset: {
          x: Math.round(el.x - canvasElement.x),
          y: Math.round(el.y - canvasElement.y),
        },
        size: {
          width: Math.round(el.width),
          height: Math.round(el.height),
        },
        z_index: el.zIndex,
        is_visible: el.isVisible,
        attributes: {
          prompt: el.attributes.prompt || '',
          negative_prompt: el.attributes.negativePrompt || '',
          style_preset: el.attributes.stylePreset,
          mood_reference_image: el.attributes.moodReferenceImage,
          ...(el.type === 'text' ? { content: el.attributes.content || el.attributes.prompt || '' } : {}), // 텍스트 요소에 content 추가
        },
      })),
    connections: connections.map(conn => ({
      id: conn.id,
      from_id: conn.fromId,
      to_id: conn.toId,
      from_side: conn.fromSide,
      to_side: conn.toSide,
    })),
    metadata: {
      timestamp: new Date().toISOString(),
      element_count: elements.filter(el => el.type !== 'canvas').length,
      connection_count: connections.length,
    },
  };
};

