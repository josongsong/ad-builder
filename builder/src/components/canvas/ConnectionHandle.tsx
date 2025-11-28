import React from 'react';
import { Handle, Position } from 'reactflow';
import { PRIMARY_COLOR } from '../../types';

interface ConnectionHandleProps {
    position: Position;
    isVisible: boolean;
}

export const ConnectionHandle: React.FC<ConnectionHandleProps> = ({ position, isVisible }) => {
    const getPositionStyles = () => {
        switch (position) {
            case Position.Top:
                return { top: '-8px', left: '50%', transform: 'translateX(-50%)' };
            case Position.Right:
                return { right: '-8px', top: '50%', transform: 'translateY(-50%)' };
            case Position.Bottom:
                return { bottom: '-8px', left: '50%', transform: 'translateX(-50%)' };
            case Position.Left:
                return { left: '-8px', top: '50%', transform: 'translateY(-50%)' };
            default:
                return {};
        }
    };

    return (
        <>
            <Handle
                type="source"
                position={position}
                className="nodrag"
                style={{
                    ...getPositionStyles(),
                    width: '12px',
                    height: '12px',
                    backgroundColor: PRIMARY_COLOR,
                    border: '2px solid white',
                    borderRadius: '50%',
                    opacity: isVisible ? 1 : 0,
                    transition: 'opacity 0.2s ease-in-out, transform 0.2s ease-in-out',
                    transform: isVisible ? 'scale(1)' : 'scale(0.5)',
                    cursor: 'crosshair',
                    zIndex: 10,
                }}
            />
            <Handle
                type="target"
                position={position}
                className="nodrag"
                style={{
                    ...getPositionStyles(),
                    width: '12px',
                    height: '12px',
                    backgroundColor: PRIMARY_COLOR,
                    border: '2px solid white',
                    borderRadius: '50%',
                    opacity: 0,
                    pointerEvents: 'none',
                }}
            />
        </>
    );
};
