import React from 'react';
import { Link2 } from 'lucide-react';
import { useThemeColors } from '../../hooks/useThemeColors';
import { PRIMARY_COLOR } from '../../types';
import type { ConnectionSide } from '../../types';
import { getSideCenter } from '../../utils/connectionUtils';
import type { FocusElement } from '../../stores/appStore';

interface ConnectionIconProps {
  element: FocusElement;
  side: ConnectionSide;
  onClick: (e: React.MouseEvent) => void;
  onMouseDown?: (e: React.MouseEvent) => void;
  isConnected?: boolean;
}

export const ConnectionIcon: React.FC<ConnectionIconProps> = ({
  element,
  side,
  onClick,
  onMouseDown,
  isConnected = false,
}) => {
  const colors = useThemeColors();
  const iconSize = 20;
  const offset = 24; // 면에서 떨어진 거리 (오브젝트와 거리 두기)

  // 면에 따른 위치 계산 (CanvasElement 기준 상대 좌표)
  const getPosition = () => {
    switch (side) {
      case 'top':
        return {
          left: element.width / 2 - iconSize / 2,
          top: -offset - iconSize / 2,
        };
      case 'bottom':
        return {
          left: element.width / 2 - iconSize / 2,
          top: element.height + offset - iconSize / 2,
        };
      case 'left':
        return {
          left: -offset - iconSize / 2,
          top: element.height / 2 - iconSize / 2,
        };
      case 'right':
        return {
          left: element.width + offset - iconSize / 2,
          top: element.height / 2 - iconSize / 2,
        };
    }
  };

  const position = getPosition();

  return (
    <div
      className="absolute cursor-pointer z-[1001] transition-all hover:scale-110"
      style={{
        ...position,
        width: `${iconSize}px`,
        height: `${iconSize}px`,
      }}
      onMouseDown={(e) => {
        e.stopPropagation();
        e.preventDefault();
        if (onMouseDown) {
          onMouseDown(e);
        }
      }}
      onClick={(e) => {
        e.stopPropagation();
        onClick(e);
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'scale(1.2)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'scale(1)';
      }}
    >
      <div
        className="w-full h-full rounded-full flex items-center justify-center transition-all shadow-md"
        style={{
          backgroundColor: isConnected ? PRIMARY_COLOR : colors.bg.secondary,
          border: `2px solid ${isConnected ? PRIMARY_COLOR : PRIMARY_COLOR}`,
          color: isConnected ? '#fff' : PRIMARY_COLOR,
          boxShadow: isConnected ? `0 0 8px ${PRIMARY_COLOR}80` : `0 2px 4px rgba(0,0,0,0.1)`,
        }}
      >
        <Link2 size={12} />
      </div>
    </div>
  );
};

