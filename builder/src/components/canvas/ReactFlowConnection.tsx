import React, { useCallback, useMemo } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  Handle,
  Position,
  Connection,
  Edge,
  Node,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useAppStore } from '../../stores/appStore';
import { useThemeColors } from '../../hooks/useThemeColors';
import { PRIMARY_COLOR } from '../../types';
import type { FocusElement } from '../../stores/appStore';

// 커스텀 노드 컴포넌트
const CustomNode: React.FC<{ data: FocusElement }> = ({ data }) => {
  const colors = useThemeColors();
  const { selectedId } = useAppStore();
  const isSelected = selectedId === data.id;

  return (
    <div
      className={`relative border rounded shadow-lg overflow-hidden ${
        isSelected ? 'ring-2' : ''
      }`}
      style={{
        width: data.width,
        height: data.height,
        backgroundColor: colors.bg.element,
        borderColor: isSelected ? PRIMARY_COLOR : colors.border.element,
        ...(isSelected ? { ringColor: PRIMARY_COLOR } : {}),
      }}
    >
      {/* 오른쪽 면에 핸들 */}
      <Handle
        type="source"
        position={Position.Right}
        style={{
          right: -6,
          top: '50%',
          width: 12,
          height: 12,
          background: PRIMARY_COLOR,
          border: `2px solid ${colors.bg.secondary}`,
          borderRadius: '50%',
        }}
      />
      <Handle
        type="target"
        position={Position.Right}
        style={{
          right: -6,
          top: '50%',
          width: 12,
          height: 12,
          background: PRIMARY_COLOR,
          border: `2px solid ${colors.bg.secondary}`,
          borderRadius: '50%',
        }}
      />
      
      <div
        className="px-2 py-1 text-xs flex items-center gap-1"
        style={{ backgroundColor: colors.bg.hover, color: colors.text.secondary }}
      >
        <span className="truncate">{data.title}</span>
      </div>
      <div className="p-2 text-xs break-words leading-tight" style={{ color: colors.text.muted }}>
        {data.attributes.prompt || (
          <span className="italic opacity-50">No prompt set...</span>
        )}
      </div>
    </div>
  );
};

const nodeTypes = {
  custom: CustomNode,
};

export const ReactFlowConnection: React.FC = () => {
  const colors = useThemeColors();
  const { elements, connections, addConnection } = useAppStore();

  // React Flow 노드로 변환
  const initialNodes: Node[] = useMemo(
    () =>
      elements
        .filter((el) => el.isVisible)
        .map((el) => ({
          id: el.id,
          type: 'custom',
          position: { x: el.x, y: el.y },
          data: el,
        })),
    [elements]
  );

  // React Flow 엣지로 변환
  const initialEdges: Edge[] = useMemo(
    () =>
      connections.map((conn) => ({
        id: conn.id,
        source: conn.fromId,
        target: conn.toId,
        sourceHandle: 'source',
        targetHandle: 'target',
        type: 'smoothstep',
        style: { stroke: PRIMARY_COLOR, strokeWidth: 2 },
        animated: false,
      })),
    [connections]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // 노드 업데이트
  React.useEffect(() => {
    setNodes(
      elements
        .filter((el) => el.isVisible)
        .map((el) => ({
          id: el.id,
          type: 'custom',
          position: { x: el.x, y: el.y },
          data: el,
        }))
    );
  }, [elements, setNodes]);

  // 엣지 업데이트
  React.useEffect(() => {
    setEdges(
      connections.map((conn) => ({
        id: conn.id,
        source: conn.fromId,
        target: conn.toId,
        sourceHandle: 'source',
        targetHandle: 'target',
        type: 'smoothstep',
        style: { stroke: PRIMARY_COLOR, strokeWidth: 2 },
        animated: false,
      }))
    );
  }, [connections, setEdges]);

  // 연결 생성 핸들러
  const onConnect = useCallback(
    (params: Connection) => {
      if (params.source && params.target) {
        const connection = {
          id: `conn-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          fromId: params.source,
          toId: params.target,
          fromSide: 'right' as const,
          toSide: 'right' as const,
        };
        addConnection(connection);
      }
    },
    [addConnection]
  );

  return (
    <div style={{ width: '100%', height: '100%', background: colors.bg.primary }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        fitView
        style={{ background: colors.bg.primary }}
      >
        <Background />
      </ReactFlow>
    </div>
  );
};

