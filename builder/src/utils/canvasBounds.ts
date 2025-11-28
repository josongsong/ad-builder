import type { FocusElement } from '../stores/appStore';

/**
 * 요소가 캔버스 내부에 완전히 포함되어 있는지 확인
 */
export const isElementInsideCanvas = (
  element: FocusElement,
  canvasElement: FocusElement
): boolean => {
  const elementLeft = element.x;
  const elementRight = element.x + element.width;
  const elementTop = element.y;
  const elementBottom = element.y + element.height;

  const canvasLeft = canvasElement.x;
  const canvasRight = canvasElement.x + canvasElement.width;
  const canvasTop = canvasElement.y;
  const canvasBottom = canvasElement.y + canvasElement.height;

  return (
    elementLeft >= canvasLeft &&
    elementRight <= canvasRight &&
    elementTop >= canvasTop &&
    elementBottom <= canvasBottom
  );
};

/**
 * 요소가 캔버스와 겹치는지 확인 (일부라도 겹치면 true)
 */
export const isElementOverlappingCanvas = (
  element: FocusElement,
  canvasElement: FocusElement
): boolean => {
  const elementLeft = element.x;
  const elementRight = element.x + element.width;
  const elementTop = element.y;
  const elementBottom = element.y + element.height;

  const canvasLeft = canvasElement.x;
  const canvasRight = canvasElement.x + canvasElement.width;
  const canvasTop = canvasElement.y;
  const canvasBottom = canvasElement.y + canvasElement.height;

  return !(
    elementRight < canvasLeft ||
    elementLeft > canvasRight ||
    elementBottom < canvasTop ||
    elementTop > canvasBottom
  );
};

