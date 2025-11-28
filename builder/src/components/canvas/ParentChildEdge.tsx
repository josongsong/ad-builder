import React from 'react';
import {
    BaseEdge,
    EdgeLabelRenderer,
    getBezierPath,
    type EdgeProps,
} from 'reactflow';

export const ParentChildEdge: React.FC<EdgeProps> = ({
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    style = {},
    markerEnd,
}) => {
    const [edgePath, labelX, labelY] = getBezierPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
    });

    // Calculate positions for parent and child labels
    const dx = targetX - sourceX;
    const dy = targetY - sourceY;
    const angle = Math.atan2(dy, dx);

    // Parent label near source
    const parentDistance = 30;
    const parentX = sourceX + Math.cos(angle) * parentDistance;
    const parentY = sourceY + Math.sin(angle) * parentDistance;

    // Child label near target
    const childDistance = 30;
    const childX = targetX - Math.cos(angle) * childDistance;
    const childY = targetY - Math.sin(angle) * childDistance;

    return (
        <>
            <BaseEdge path={edgePath} markerEnd={markerEnd} style={style} />
            <EdgeLabelRenderer>
                <div
                    style={{
                        position: 'absolute',
                        transform: `translate(-50%, -50%) translate(${parentX}px, ${parentY}px)`,
                        fontSize: 9,
                        fontWeight: 500,
                        color: '#9ca3af',
                        opacity: 0.5,
                        pointerEvents: 'all',
                        userSelect: 'none',
                    }}
                    className="nodrag nopan"
                >
                    Parent
                </div>
                <div
                    style={{
                        position: 'absolute',
                        transform: `translate(-50%, -50%) translate(${childX}px, ${childY}px)`,
                        fontSize: 9,
                        fontWeight: 500,
                        color: '#9ca3af',
                        opacity: 0.5,
                        pointerEvents: 'all',
                        userSelect: 'none',
                    }}
                    className="nodrag nopan"
                >
                    Child
                </div>
            </EdgeLabelRenderer>
        </>
    );
};
