import React, { useRef } from 'react';
import { useThemeStore } from '../../stores/themeStore';
import { useAppStore } from '../../stores/appStore';
import { useUIStore } from '../../stores/uiStore';
import { useThemeColors } from '../../hooks/useThemeColors';
import { useCanvasInteraction } from '../../hooks/useCanvasInteraction';
import { CanvasArtboard } from './CanvasArtboard';
import { CanvasElement } from './CanvasElement';
import { CanvasToolbar } from './CanvasToolbar';
import { ZoomControls } from './ZoomControls';
import { ConnectionLine, TempConnectionLine } from './ConnectionLine';

export const Canvas: React.FC = () => {
  const colors = useThemeColors();
  const { theme } = useThemeStore();
  const { elements, connections } = useAppStore();
  const { tool, scale, pan, isDragging, isResizing, isConnecting, connectionStart, connectionEnd } = useUIStore();
  const canvasRef = useRef<HTMLDivElement>(null);
  
  const {
    handleResizeStart,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    handleWheel,
    handleConnectionStart,
  } = useCanvasInteraction();

  return (
    <div className="flex-1 relative overflow-hidden" style={{ backgroundColor: colors.bg.primary }}>
      <CanvasToolbar />
      <ZoomControls />
      
      <div 
        ref={canvasRef}
        data-canvas-container
        className={`w-full h-full ${(tool === 'hand' || (isDragging && !isResizing)) ? 'cursor-grab' : 'cursor-default'}`}
        onMouseDown={(e) => handleMouseDown(e)}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      >
        <div 
          className="absolute origin-top-left transition-transform duration-75 ease-out"
          style={{ 
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
          }}
        >
          {/* Infinite Grid Background */}
          <div 
            className="absolute top-[-5000px] left-[-5000px] w-[10000px] h-[10000px] opacity-20 pointer-events-none"
            style={{
              backgroundImage: `radial-gradient(${theme === 'dark' ? '#555' : '#ccc'} 1px, transparent 1px)`,
              backgroundSize: '20px 20px'
            }}
          />

          {/* Canvas Artboard */}
          <CanvasArtboard 
            onMouseDown={handleMouseDown}
            onResizeStart={handleResizeStart}
          />

          {/* Render Connection Lines */}
          <svg
            className="absolute top-0 left-0 pointer-events-none"
            style={{ width: '100%', height: '100%', zIndex: 100 }}
          >
            {connections.map(conn => {
              const fromEl = elements.find(el => el.id === conn.fromId);
              const toEl = elements.find(el => el.id === conn.toId);
              if (!fromEl || !toEl) return null;
              return (
                <ConnectionLine
                  key={conn.id}
                  connection={conn}
                  fromElement={fromEl}
                  toElement={toEl}
                  scale={scale}
                />
              );
            })}
            {isConnecting && connectionStart && connectionEnd && (
              <TempConnectionLine
                start={{ x: connectionStart.x, y: connectionStart.y }}
                end={connectionEnd}
                scale={scale}
              />
            )}
          </svg>

          {/* Render Elements */}
          {elements
            .filter(el => el.isVisible)
            .sort((a, b) => a.zIndex - b.zIndex)
            .map(el => (
              <CanvasElement
                key={el.id}
                element={el}
                onMouseDown={handleMouseDown}
                onResizeStart={handleResizeStart}
                onConnectionIconClick={handleConnectionStart}
                onConnectionIconMouseDown={handleConnectionStart}
              />
            ))}
        </div>
      </div>
    </div>
  );
};

