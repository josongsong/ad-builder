import React, { useCallback, useMemo, useEffect } from 'react';
import ReactFlow, {
  Background,
  useNodesState,
  useEdgesState,
  ReactFlowProvider,
  useReactFlow,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useAppStore } from '../../stores/appStore';
import { useUIStore } from '../../stores/uiStore';
import { useThemeColors } from '../../hooks/useThemeColors';
import { useThemeStore } from '../../stores/themeStore';
import { PRIMARY_COLOR } from '../../types';
import { FlowNode } from './FlowNode';
import { CanvasNode } from './CanvasNode';
import { CanvasToolbar } from './CanvasToolbar';
import { ZoomControls } from './ZoomControls';
import { useCanvasInteraction } from '../../hooks/useCanvasInteraction';
import { AIFloatingButton } from './AIFloatingButton';

// 타입 직접 정의 (react-flow에서 export되지 않는 타입들)
interface Connection {
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
}

interface Node {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: any;
  selected?: boolean;
}

interface Edge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
  type?: string;
  style?: any;
  animated?: boolean;
}

type NodeTypes = Record<string, React.ComponentType<any>>;

const nodeTypes: NodeTypes = {
  element: FlowNode,
  canvas: CanvasNode,
};

const FlowCanvasInner: React.FC = () => {
  const colors = useThemeColors();
  const { theme } = useThemeStore();
  const { elements, connections, addConnection, setSelectedId, updateElement, selectedId } = useAppStore();
  const reactFlowInstance = useReactFlow();
  const canvasRef = React.useRef<HTMLDivElement>(null);

  // 캔버스 요소 가져오기
  const canvasElement = elements.find(el => el.type === 'canvas');
  const { scale, pan, setScale, setPan, isResizing, resizeDirection, dragStart, initialRect, dragTargetId } = useUIStore();
  const { handleResizeStart, handleMouseDown, handleTouchStart, handleMouseMove, handleMouseUp } = useCanvasInteraction();

  // 초기 로드 시에만 캔버스로 포커스 맞추기 (줌 100%)
  const [isInitialized, setIsInitialized] = React.useState(false);
  useEffect(() => {
    if (canvasElement && reactFlowInstance && !isInitialized && canvasRef.current) {
      // React Flow가 완전히 렌더링된 후 실행
      const initializeViewport = () => {
        const containerRect = canvasRef.current?.getBoundingClientRect();
        if (!containerRect || containerRect.width === 0 || containerRect.height === 0) {
          // 컨테이너가 아직 렌더링되지 않았으면 다음 프레임에 재시도
          requestAnimationFrame(initializeViewport);
          return;
        }

        // 캔버스 중심 좌표
        const canvasCenterX = canvasElement.x + canvasElement.width / 2;
        const canvasCenterY = canvasElement.y + canvasElement.height / 2;
        
        // 컨테이너 크기
        const containerWidth = containerRect.width;
        const containerHeight = containerRect.height;
        
        // 캔버스 중심이 화면 중심에 오도록 패닝 계산
        const newPanX = containerWidth / 2 - canvasCenterX;
        const newPanY = containerHeight / 2 - canvasCenterY;
        
        // 초기 로드 시 애니메이션 없이 즉시 적용
        reactFlowInstance.setViewport({ x: newPanX, y: newPanY, zoom: 1.0 }, { duration: 0 });
        setPan({ x: newPanX, y: newPanY });
        setScale(1.0);
        setIsInitialized(true);
        
        // 캔버스에 키보드 포커스 맞추기
        requestAnimationFrame(() => {
          if (canvasRef.current) {
            const reactFlowPane = canvasRef.current.querySelector('.react-flow__pane') as HTMLElement;
            if (reactFlowPane) {
              reactFlowPane.focus();
            } else {
              canvasRef.current.focus();
            }
          }
        });
      };

      // 초기화 시작
      requestAnimationFrame(initializeViewport);
    }
  }, [canvasElement, reactFlowInstance, setPan, setScale, isInitialized]);

  // 전역 마우스 이벤트 리스너 추가 (리사이즈용)
  useEffect(() => {
    if (isResizing) {
      const handleGlobalMouseMove = (e: MouseEvent) => {
        // React.MouseEvent로 변환하기 위해 synthetic event 생성
        const syntheticEvent = {
          ...e,
          currentTarget: document.body,
          target: e.target,
          clientX: e.clientX,
          clientY: e.clientY,
          preventDefault: () => e.preventDefault(),
          stopPropagation: () => e.stopPropagation(),
        } as any;
        handleMouseMove(syntheticEvent);
      };
      const handleGlobalMouseUp = () => {
        handleMouseUp();
      };

      window.addEventListener('mousemove', handleGlobalMouseMove);
      window.addEventListener('mouseup', handleGlobalMouseUp);

      return () => {
        window.removeEventListener('mousemove', handleGlobalMouseMove);
        window.removeEventListener('mouseup', handleGlobalMouseUp);
      };
    }
  }, [isResizing, handleMouseMove, handleMouseUp]);

  // 리사이즈 핸들러 (먼저 정의)
  const handleResize = useCallback(
    (e: React.MouseEvent, direction: string, id: string) => {
      handleResizeStart(e, direction, id);
    },
    [handleResizeStart]
  );


  // React Flow 노드로 변환
  const initialNodes: Node[] = useMemo(
    () =>
      elements
        .filter((el) => el.isVisible)
        .sort((a, b) => a.zIndex - b.zIndex) // zIndex 순서로 정렬 (캔버스가 가장 앞)
        .map((el) => ({
          id: el.id,
          type: el.type === 'canvas' ? 'canvas' : 'element',
          position: { x: el.x, y: el.y },
          data: {
            ...el,
            onResizeStart: handleResize,
          },
          selected: selectedId === el.id,
        })),
    [elements, handleResize, selectedId]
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
        type: 'default', // bezier 곡선
        style: {
          stroke: PRIMARY_COLOR,
          strokeWidth: 1,
          strokeDasharray: '4 4',
          opacity: 0.4,
        },
        animated: false,
      })),
    [connections]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // 노드 업데이트
  useEffect(() => {
    setNodes(
      elements
        .filter((el) => el.isVisible)
        .sort((a, b) => a.zIndex - b.zIndex) // zIndex 순서로 정렬 (캔버스가 가장 앞)
        .map((el) => ({
          id: el.id,
          type: el.type === 'canvas' ? 'canvas' : 'element',
          position: { x: el.x, y: el.y },
          data: {
            ...el,
            onResizeStart: handleResize,
          },
          selected: selectedId === el.id,
        }))
    );
  }, [elements, setNodes, handleResize, selectedId]);

  // 엣지 업데이트
  useEffect(() => {
    setEdges(
      connections.map((conn) => ({
        id: conn.id,
        source: conn.fromId,
        target: conn.toId,
        sourceHandle: 'source',
        targetHandle: 'target',
        type: 'default', // bezier 곡선
        style: {
          stroke: PRIMARY_COLOR,
          strokeWidth: 1,
          strokeDasharray: '4 4',
          opacity: 0.4,
        },
        animated: false,
      }))
    );
  }, [connections, setEdges]);

  // 리사이즈 처리 (마우스 이동 시)
  useEffect(() => {
    if (isResizing && dragTargetId && dragTargetId !== 'canvas') {
      const element = elements.find(el => el.id === dragTargetId);
      if (element && resizeDirection && initialRect) {
        // 리사이즈 로직은 useCanvasInteraction의 handleMouseMove에서 처리됨
        // 여기서는 노드 상태만 업데이트
        setNodes((nds) =>
          nds.map((n) => {
            if (n.id === dragTargetId) {
              return {
                ...n,
                data: {
                  ...n.data,
                  width: element.width,
                  height: element.height,
                },
              };
            }
            return n;
          })
        );
      }
    }
  }, [elements, isResizing, dragTargetId, resizeDirection, initialRect, setNodes]);

  // 노드 위치 변경 시 AppStore 업데이트
  const onNodeDrag = useCallback(
    (_: React.MouseEvent, node: Node) => {
      // 리사이즈 중이면 위치 업데이트 안 함
      if (!isResizing) {
        const element = elements.find(el => el.id === node.id);
        // 캔버스는 항상 zIndex 0 유지
        const updates: any = { x: node.position.x, y: node.position.y };
        if (element?.type === 'canvas') {
          updates.zIndex = 0;
        }
        updateElement(node.id, updates);
        // 노드 선택 상태도 업데이트
        setNodes((nds) =>
          nds.map((n) => ({
            ...n,
            selected: n.id === node.id,
          }))
        );
      }
    },
    [updateElement, isResizing, setNodes, elements]
  );

  const onNodeDragStop = useCallback(
    (_: React.MouseEvent, node: Node) => {
      if (!isResizing) {
        const element = elements.find(el => el.id === node.id);
        // 캔버스는 항상 zIndex 0 유지
        const updates: any = { x: node.position.x, y: node.position.y };
        if (element?.type === 'canvas') {
          updates.zIndex = 0;
        }
        updateElement(node.id, updates);
      }
    },
    [updateElement, isResizing, elements]
  );

  // 노드 선택 시
  const onNodeClick = useCallback(
    (event: React.MouseEvent, node: Node) => {
      event.stopPropagation(); // onPaneClick과 충돌 방지
      setSelectedId(node.id);
    },
    [setSelectedId]
  );

  // 연결 생성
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

  // 줌/패닝 변경 시 UIStore 업데이트
  const onMove = useCallback(
    (_: React.MouseEvent, viewport: { x: number; y: number; zoom: number }) => {
      setPan({ x: viewport.x, y: viewport.y });
      setScale(viewport.zoom);
    },
    [setPan, setScale]
  );

  // 캔버스 영역 외부 클릭 시 모든 선택 해제
  const onPaneClick = useCallback(
    (event: React.MouseEvent) => {
      // 노드를 클릭한 경우는 각각의 핸들러에서 처리됨
      const target = event.target as HTMLElement;

      // 노드를 클릭한 경우 무시 (각각의 핸들러에서 처리)
      if (target.closest('.react-flow__node')) {
        return;
      }

      // 캔버스 외부 영역 클릭 - 모든 선택 해제
      setSelectedId(null);
    },
    [setSelectedId]
  );

  return (
    <div ref={canvasRef} className="flex-1 relative overflow-hidden" style={{ backgroundColor: colors.bg.primary }} tabIndex={0}>
      <CanvasToolbar />
      <ZoomControls />

      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeDrag={onNodeDrag}
        onNodeDragStop={onNodeDragStop}
        onNodeClick={onNodeClick}
        onMove={onMove}
        onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        viewport={{ x: pan.x, y: pan.y, zoom: scale }}
        fitView={false}
        style={{ background: colors.bg.primary }}
        connectionLineStyle={{
          stroke: PRIMARY_COLOR,
          strokeWidth: 1,
          strokeDasharray: '4 4',
          opacity: 0.4,
        }}
        connectionLineType="default"
        nodesConnectable={false}
        nodesDraggable={!isResizing} // 리사이즈 중에는 드래그 비활성화
        elementsSelectable={true}
        elevateNodesOnSelect={false} // 선택된 노드를 앞으로 가져오지 않음
        connectionMode="loose"
        deleteKeyCode={null}
        multiSelectionKeyCode={null}
      >
        <Background
          color={theme === 'dark' ? '#555' : '#ccc'}
          gap={20}
          size={1}
          style={{ opacity: 0.2 }}
        />

        {/* 캔버스 외부 영역 비활성화 오버레이 - 도트 패턴 */}
        {/* 캔버스가 선택되지 않았을 때만 표시 */}
        {/* React Flow의 viewport transform을 직접 적용 */}
        {/* 오버레이는 캔버스 위, 오브젝트 아래 (zIndex: 1) */}
        {/* clipPath로 캔버스 영역을 제외하여 시각적으로만 표시 */}
        {canvasElement && selectedId !== 'canvas' && (
          <div
            className="absolute origin-top-left"
            style={{
              left: -100000,
              top: -100000,
              width: 200000,
              height: 200000,
              zIndex: 1,
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
              backgroundImage: `radial-gradient(circle, ${theme === 'dark' ? '#666' : '#999'} 1px, transparent 1px)`,
              backgroundSize: '8px 8px',
              opacity: 0.3,
              clipPath: `polygon(
                0% 0%,
                0% 100%,
                ${(canvasElement.x + 100000) / 200000 * 100}% 100%,
                ${(canvasElement.x + 100000) / 200000 * 100}% ${(canvasElement.y + 100000) / 200000 * 100}%,
                ${(canvasElement.x + canvasElement.width + 100000) / 200000 * 100}% ${(canvasElement.y + 100000) / 200000 * 100}%,
                ${(canvasElement.x + canvasElement.width + 100000) / 200000 * 100}% ${(canvasElement.y + canvasElement.height + 100000) / 200000 * 100}%,
                ${(canvasElement.x + 100000) / 200000 * 100}% ${(canvasElement.y + canvasElement.height + 100000) / 200000 * 100}%,
                ${(canvasElement.x + 100000) / 200000 * 100}% 100%,
                100% 100%,
                100% 0%
              )`,
              pointerEvents: 'auto',
            }}
            onMouseDown={(e) => {
              // 캔버스 영역이 아닌 곳 클릭 시 이벤트 차단 및 모든 선택 해제
              e.stopPropagation();
              setSelectedId(null);
            }}
          />
        )}

      </ReactFlow>

      <AIFloatingButton />
    </div>
  );
};

export const FlowCanvas: React.FC = () => {
  return (
    <ReactFlowProvider>
      <FlowCanvasInner />
    </ReactFlowProvider>
  );
};

