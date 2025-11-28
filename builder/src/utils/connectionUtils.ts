import type { ConnectionSide } from '../types';
import type { FocusElement } from '../stores/appStore';

/**
 * 클릭 위치와 가장 가까운 면을 찾는 함수
 * @param element 오브젝트 정보
 * @param clickX 클릭한 X 좌표 (오브젝트 기준 상대 좌표)
 * @param clickY 클릭한 Y 좌표 (오브젝트 기준 상대 좌표)
 * @returns 가장 가까운 면
 */
export const getClosestSide = (
  element: FocusElement,
  clickX: number,
  clickY: number
): ConnectionSide => {
  // 오브젝트 내부 상대 좌표로 변환
  const relX = clickX - element.x;
  const relY = clickY - element.y;

  // 각 면까지의 거리 계산
  const distToTop = relY;
  const distToBottom = element.height - relY;
  const distToLeft = relX;
  const distToRight = element.width - relX;

  // 최소 거리 찾기
  const minDist = Math.min(distToTop, distToBottom, distToLeft, distToRight);

  if (minDist === distToTop) return 'top';
  if (minDist === distToBottom) return 'bottom';
  if (minDist === distToLeft) return 'left';
  return 'right';
};

/**
 * 면의 중앙 좌표를 반환하는 함수
 */
export const getSideCenter = (
  element: FocusElement,
  side: ConnectionSide
): { x: number; y: number } => {
  switch (side) {
    case 'top':
      return { x: element.x + element.width / 2, y: element.y };
    case 'bottom':
      return { x: element.x + element.width / 2, y: element.y + element.height };
    case 'left':
      return { x: element.x, y: element.y + element.height / 2 };
    case 'right':
      return { x: element.x + element.width, y: element.y + element.height / 2 };
  }
};

/**
 * 호버된 오브젝트의 가장 가까운 면 찾기
 */
export const getClosestSideForHover = (
  element: FocusElement,
  hoverX: number,
  hoverY: number
): ConnectionSide => {
  return getClosestSide(element, hoverX, hoverY);
};

/**
 * 연결 아이콘의 위치를 반환하는 함수
 */
export const getConnectionIconPosition = (
  element: FocusElement,
  side: ConnectionSide
): { x: number; y: number; width: number; height: number } => {
  const iconSize = 20;
  const offset = 24; // ConnectionIcon의 offset과 동일
  
  switch (side) {
    case 'top':
      return {
        x: element.x + element.width / 2 - iconSize / 2,
        y: element.y - offset - iconSize / 2,
        width: iconSize,
        height: iconSize,
      };
    case 'bottom':
      return {
        x: element.x + element.width / 2 - iconSize / 2,
        y: element.y + element.height + offset - iconSize / 2,
        width: iconSize,
        height: iconSize,
      };
    case 'left':
      return {
        x: element.x - offset - iconSize / 2,
        y: element.y + element.height / 2 - iconSize / 2,
        width: iconSize,
        height: iconSize,
      };
    case 'right':
      return {
        x: element.x + element.width + offset - iconSize / 2,
        y: element.y + element.height / 2 - iconSize / 2,
        width: iconSize,
        height: iconSize,
      };
  }
};

/**
 * 좌표가 연결 아이콘 영역 안에 있는지 확인
 */
export const isPointInConnectionIcon = (
  element: FocusElement,
  side: ConnectionSide,
  x: number,
  y: number
): boolean => {
  const iconPos = getConnectionIconPosition(element, side);
  return (
    x >= iconPos.x &&
    x <= iconPos.x + iconPos.width &&
    y >= iconPos.y &&
    y <= iconPos.y + iconPos.height
  );
};

