import React from 'react';
import { PRIMARY_COLOR } from '../../types';

interface ResizeHandleProps {
  cursor: string;
  direction: string;
  onMouseDown: (e: React.MouseEvent, direction: string) => void;
  visible?: boolean;
}

const getHandlePosition = (dir: string) => {
  const offset = -6;
  switch(dir) {
    case 'nw': return { top: offset, left: offset };
    case 'n':  return { top: offset, left: '50%', transform: 'translateX(-50%)' };
    case 'ne': return { top: offset, right: offset };
    case 'w':  return { top: '50%', left: offset, transform: 'translateY(-50%)' };
    case 'e':  return { top: '50%', right: offset, transform: 'translateY(-50%)' };
    case 'sw': return { bottom: offset, left: offset };
    case 's':  return { bottom: offset, left: '50%', transform: 'translateX(-50%)' };
    case 'se': return { bottom: offset, right: offset };
    default: return {};
  }
};

export const ResizeHandle: React.FC<ResizeHandleProps> = ({ cursor, direction, onMouseDown, visible = true }) => (
  <div 
    onMouseDown={(e) => {
      e.stopPropagation();
      e.preventDefault();
      if (visible) {
        onMouseDown(e, direction);
      }
    }}
    className={`absolute w-3.5 h-3.5 bg-white rounded-full z-[100] transition-transform hover:scale-125 nodrag ${visible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
    style={{ 
      border: `2px solid ${PRIMARY_COLOR}`, 
      backgroundColor: visible ? 'white' : 'transparent',
      cursor: visible ? cursor : 'default', 
      pointerEvents: visible ? 'auto' : 'none',
      ...getHandlePosition(direction) 
    }}
  />
);

