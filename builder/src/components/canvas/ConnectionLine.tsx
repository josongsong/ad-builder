import React from 'react';
import { PRIMARY_COLOR } from '../../types';
import type { Connection, ConnectionSide } from '../../types';
import type { FocusElement } from '../../stores/appStore';
import { getConnectionIconPosition } from '../../utils/connectionUtils';

interface ConnectionLineProps {
  connection: Connection;
  fromElement: FocusElement;
  toElement: FocusElement;
  scale: number;
}

interface TempConnectionLineProps {
  start: { x: number; y: number };
  end: { x: number; y: number };
  scale: number;
}

/**
 * 곡선 경로 생성 (베지어 곡선)
 */
const createCurvedPath = (
  x1: number,
  y1: number,
  x2: number,
  y2: number
): string => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  
  // 곡선의 방향에 따라 제어점 조정
  const controlPoint1X = x1 + dx * 0.5;
  const controlPoint1Y = y1;
  const controlPoint2X = x2 - dx * 0.5;
  const controlPoint2Y = y2;

  return `M ${x1} ${y1} C ${controlPoint1X} ${controlPoint1Y}, ${controlPoint2X} ${controlPoint2Y}, ${x2} ${y2}`;
};

export const ConnectionLine: React.FC<ConnectionLineProps> = ({
  connection,
  fromElement,
  toElement,
  scale,
}) => {
  // 연결 아이콘의 중심 위치 사용
  const fromIconPos = getConnectionIconPosition(fromElement, connection.fromSide);
  const toIconPos = getConnectionIconPosition(toElement, connection.toSide);
  const fromPos = {
    x: fromIconPos.x + fromIconPos.width / 2,
    y: fromIconPos.y + fromIconPos.height / 2,
  };
  const toPos = {
    x: toIconPos.x + toIconPos.width / 2,
    y: toIconPos.y + toIconPos.height / 2,
  };
  const path = createCurvedPath(fromPos.x, fromPos.y, toPos.x, toPos.y);

  // 화살표 끝 방향 계산
  const angle = Math.atan2(toPos.y - fromPos.y, toPos.x - fromPos.x);
  const arrowLength = 8;
  const arrowX = toPos.x - arrowLength * Math.cos(angle);
  const arrowY = toPos.y - arrowLength * Math.sin(angle);

  return (
    <g>
      <path
        d={path}
        fill="none"
        stroke={PRIMARY_COLOR}
        strokeWidth={2 / scale}
        opacity={0.7}
        style={{ pointerEvents: 'stroke' }}
      />
      {/* 화살표 끝 */}
      <polygon
        points={`${toPos.x},${toPos.y} ${arrowX - 5 * Math.cos(angle - Math.PI / 6)},${arrowY - 5 * Math.sin(angle - Math.PI / 6)} ${arrowX - 5 * Math.cos(angle + Math.PI / 6)},${arrowY - 5 * Math.sin(angle + Math.PI / 6)}`}
        fill={PRIMARY_COLOR}
        opacity={0.7}
      />
    </g>
  );
};

export const TempConnectionLine: React.FC<TempConnectionLineProps> = ({
  start,
  end,
  scale,
}) => {
  const path = createCurvedPath(start.x, start.y, end.x, end.y);

  // 화살표 끝 방향 계산
  const angle = Math.atan2(end.y - start.y, end.x - start.x);
  const arrowLength = 8;
  const arrowX = end.x - arrowLength * Math.cos(angle);
  const arrowY = end.y - arrowLength * Math.sin(angle);

  return (
    <g opacity={0.5}>
      <path
        d={path}
        fill="none"
        stroke={PRIMARY_COLOR}
        strokeWidth={2 / scale}
        strokeDasharray="4,4"
        style={{ pointerEvents: 'stroke' }}
      />
      {/* 화살표 끝 */}
      <polygon
        points={`${end.x},${end.y} ${arrowX - 5 * Math.cos(angle - Math.PI / 6)},${arrowY - 5 * Math.sin(angle - Math.PI / 6)} ${arrowX - 5 * Math.cos(angle + Math.PI / 6)},${arrowY - 5 * Math.sin(angle + Math.PI / 6)}`}
        fill={PRIMARY_COLOR}
      />
    </g>
  );
};

