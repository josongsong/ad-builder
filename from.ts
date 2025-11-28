import React, { useState, useRef } from 'react';
import { 
  Layers, 
  Type, 
  Image as ImageIcon, 
  Move, 
  MousePointer2, 
  Eye, 
  EyeOff, 
  Trash2,
  Wand2,
  ZoomIn,
  ZoomOut,
  Settings,
  GripVertical,
  Layout,
  Sliders,
  LogOut,
  Save,
  Download,
  Share2
} from 'lucide-react';

/**
 * Types & Interfaces
 */
type ElementType = 'image' | 'text';

interface FocusElement {
  id: string;
  type: ElementType;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  isVisible: boolean;
  attributes: {
    prompt: string;
    negativePrompt: string; // Made required for simplicity in UI
    weight: number; // 0.1 to 1.0 influence
    stylePreset?: string;
    // Advanced Settings per object
    seed: number;
    steps: number;
    guidanceScale: number;
  };
}

/**
 * Mock AI Generation Logic
 */
const simulateGeneration = (elements: FocusElement[], canvasConfig: any) => {
  console.log("Generating Scene with Config:", {
    resolution: `${canvasConfig.width}x${canvasConfig.height}`,
    global: {
      prompt: canvasConfig.prompt,
      negative: canvasConfig.negativePrompt,
      seed: canvasConfig.seed
    },
    elements: elements.map(el => ({
      id: el.id,
      rect: { x: el.x, y: el.y, w: el.width, h: el.height },
      params: el.attributes
    }))
  });
  return new Promise((resolve) => setTimeout(resolve, 2000));
};

const FocusFrameApp = () => {
  // --- State ---
  
  // Project Meta
  const [projectName, setProjectName] = useState("New Cosmetic Ad Project");

  // 1. Canvas Configuration (The Artboard)
  const [canvasConfig, setCanvasConfig] = useState({
    x: 0,
    y: 0,
    width: 800,
    height: 600,
    // Generation Props
    prompt: "high quality realistic background, studio lighting, neutral colors",
    negativePrompt: "low quality, blurry, distorted, watermark, text, signature",
    weight: 1.0,
    seed: -1,
    steps: 30,
    guidanceScale: 7.5
  });

  // 2. Elements
  const [elements, setElements] = useState<FocusElement[]>([
    {
      id: 'obj-product-1',
      type: 'image',
      title: '화장품 본품 (Focus)',
      x: 300,
      y: 180,
      width: 200,
      height: 250,
      zIndex: 1,
      isVisible: true,
      attributes: {
        prompt: "cosmetic bottle, serum, glass texture, water droplets",
        negativePrompt: "",
        weight: 1.2,
        seed: -1,
        steps: 30,
        guidanceScale: 7.5
      }
    },
    {
      id: 'obj-text-1',
      type: 'text',
      title: '광고 카피',
      x: 250,
      y: 450,
      width: 300,
      height: 80,
      zIndex: 2,
      isVisible: true,
      attributes: {
        prompt: "Luxury Serum text, elegant serif font, gold color",
        negativePrompt: "blur, low resolution",
        weight: 1.0,
        seed: -1,
        steps: 30,
        guidanceScale: 7.5
      }
    }
  ]);

  const [selectedId, setSelectedId] = useState<string | null>('canvas'); // Default select canvas
  const [scale, setScale] = useState(0.8);
  const [pan, setPan] = useState({ x: 100, y: 50 }); // Initial Offset
  const [isGenerating, setIsGenerating] = useState(false);
  const [tool, setTool] = useState<'select' | 'hand'>('select');
  
  // Dragging State (Canvas)
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [dragTargetId, setDragTargetId] = useState<string | null>(null);

  // Dragging State (Layer List)
  const [draggedLayerId, setDraggedLayerId] = useState<string | null>(null);
  const [dragOverLayerId, setDragOverLayerId] = useState<string | null>(null);

  // Resizing State
  const [isResizing, setIsResizing] = useState(false);
  const [resizeDirection, setResizeDirection] = useState<string | null>(null);
  const [initialRect, setInitialRect] = useState({ x: 0, y: 0, width: 0, height: 0 });

  // Refs for canvas interaction
  const canvasRef = useRef<HTMLDivElement>(null);

  // --- Helpers ---
  const generateId = () => Math.random().toString(36).substr(2, 9);

  const addElement = (type: ElementType) => {
    const newId = generateId();
    const maxZ = elements.length > 0 ? Math.max(...elements.map(e => e.zIndex)) : 0;
    
    const newEl: FocusElement = {
      id: newId,
      type,
      title: type === 'image' ? 'Focus Object' : 'Text Layer',
      // Center in current view approx relative to canvas position
      x: canvasConfig.x + (canvasConfig.width / 2) - 100,
      y: canvasConfig.y + (canvasConfig.height / 2) - 100,
      width: 200,
      height: 200,
      zIndex: maxZ + 1,
      isVisible: true,
      attributes: {
        prompt: "",
        negativePrompt: "",
        weight: 1.0,
        seed: -1,
        steps: 30,
        guidanceScale: 7.5
      }
    };
    setElements([...elements, newEl]);
    setSelectedId(newId);
  };

  const updateElement = (id: string, updates: Partial<FocusElement>) => {
    setElements(prev => prev.map(el => el.id === id ? { ...el, ...updates } : el));
  };

  const updateAttribute = (id: string, attrKey: string, value: any) => {
    setElements(prev => prev.map(el => {
      if (el.id === id) {
        return {
          ...el,
          attributes: { ...el.attributes, [attrKey]: value }
        };
      }
      return el;
    }));
  };

  // --- Layer Reordering Logic ---
  const moveLayer = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    const sorted = [...elements].sort((a, b) => b.zIndex - a.zIndex);
    const fromIndex = sorted.findIndex(el => el.id === fromId);
    const toIndex = sorted.findIndex(el => el.id === toId);
    if (fromIndex === -1 || toIndex === -1) return;
    const [movedItem] = sorted.splice(fromIndex, 1);
    sorted.splice(toIndex, 0, movedItem);
    const reordered = sorted.reverse().map((el, index) => ({
      ...el,
      zIndex: index + 1
    }));
    setElements(reordered);
  };

  const changeLayerOrder = (id: string, direction: 'forward' | 'backward') => {
    const sorted = [...elements].sort((a, b) => a.zIndex - b.zIndex);
    const index = sorted.findIndex(el => el.id === id);
    if (index === -1) return;
    if (direction === 'backward' && index === 0) return;
    if (direction === 'forward' && index === sorted.length - 1) return;
    const swapIndex = direction === 'forward' ? index + 1 : index - 1;
    const tempZ = sorted[index].zIndex;
    sorted[index].zIndex = sorted[swapIndex].zIndex;
    sorted[swapIndex].zIndex = tempZ;
    setElements([...sorted]);
  };

  // --- Interaction Handlers ---

  const handleResizeStart = (e: React.MouseEvent, direction: string, id: string) => {
    e.stopPropagation();
    setIsResizing(true);
    setResizeDirection(direction);
    setDragTargetId(id); // Can be 'canvas' or element ID
    setDragStart({ x: e.clientX, y: e.clientY });

    if (id === 'canvas') {
      setInitialRect({ x: canvasConfig.x, y: canvasConfig.y, width: canvasConfig.width, height: canvasConfig.height });
    } else {
      const el = elements.find(el => el.id === id);
      if (el) {
        setInitialRect({ x: el.x, y: el.y, width: el.width, height: el.height });
      }
    }
  };

  const handleMouseDown = (e: React.MouseEvent, id?: string) => {
    // 1. Pan Tool or Middle Click
    if (tool === 'hand' || (e.button === 1)) {
      setTool('hand');
      setIsDragging(true);
      setDragStart({ x: e.clientX, y: e.clientY });
      return;
    }

    // 2. Clicked on an Element
    if (id && id !== 'canvas') {
      e.stopPropagation();
      setSelectedId(id);
      setDragTargetId(id);
      setIsDragging(true);
      setDragStart({ x: e.clientX, y: e.clientY });
      return;
    } 
    
    // 3. Clicked on Background (Canvas)
    // We treat the "Background" click as selecting the Canvas Artboard
    setSelectedId('canvas');
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    // 1. Handle Resizing
    if (isResizing && dragTargetId) {
      const dx = (e.clientX - dragStart.x) / scale;
      const dy = (e.clientY - dragStart.y) / scale;

      let newW = initialRect.width;
      let newH = initialRect.height;
      let newX = initialRect.x;
      let newY = initialRect.y;

      // Direction logic - now applies to both elements AND canvas
      if (resizeDirection?.includes('n')) {
        newY += dy;
        newH -= dy;
      }
      if (resizeDirection?.includes('s')) {
        newH += dy;
      }
      if (resizeDirection?.includes('w')) {
        newX += dx;
        newW -= dx;
      }
      if (resizeDirection?.includes('e')) {
        newW += dx;
      }

      // Constraints
      if (newW < 50) newW = 50;
      if (newH < 50) newH = 50;

      // Apply Updates
      if (dragTargetId === 'canvas') {
        setCanvasConfig(prev => ({ ...prev, x: newX, y: newY, width: newW, height: newH }));
      } else {
        updateElement(dragTargetId, { x: newX, y: newY, width: newW, height: newH });
      }
      return;
    }

    // 2. Handle Panning
    if (tool === 'hand' && isDragging) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      setPan(prev => ({ x: prev.x + dx, y: prev.y + dy }));
      setDragStart({ x: e.clientX, y: e.clientY });
      return;
    }

    // 3. Handle Dragging Elements (Move)
    if (isDragging && dragTargetId && dragTargetId !== 'canvas' && !isResizing) {
      const dx = (e.clientX - dragStart.x) / scale;
      const dy = (e.clientY - dragStart.y) / scale;

      updateElement(dragTargetId, {
        x: elements.find(el => el.id === dragTargetId)!.x + dx,
        y: elements.find(el => el.id === dragTargetId)!.y + dy
      });

      setDragStart({ x: e.clientX, y: e.clientY });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setIsResizing(false);
    setDragTargetId(null);
    setResizeDirection(null);
    if (tool === 'hand') setTool('select');
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey) {
      e.preventDefault();
      const zoomSensitivity = 0.001;
      const newScale = Math.min(Math.max(0.1, scale - e.deltaY * zoomSensitivity), 5);
      setScale(newScale);
    } else {
      setPan(prev => ({ x: prev.x - e.deltaX, y: prev.y - e.deltaY }));
    }
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    await simulateGeneration(elements, canvasConfig);
    setIsGenerating(false);
    alert("이미지 생성 시뮬레이션 완료! (콘솔 확인)");
  };

  // --- Components ---

  // Common Resize Handle
  const ResizeHandle = ({ cursor, direction, onMouseDown, visible = true }: any) => (
    <div 
      onMouseDown={(e) => visible && onMouseDown(e, direction)}
      className={`absolute w-3.5 h-3.5 bg-white border-2 border-blue-500 rounded-full z-50 transition-transform hover:scale-125 hover:bg-blue-100 ${visible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
      style={{ cursor: visible ? cursor : 'default', ...getHandlePosition(direction) }}
    />
  );

  const getHandlePosition = (dir: string) => {
    const offset = -6; // Half of width approx to center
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

  return (
    <div className="flex flex-col h-screen w-full bg-[#1e1e1e] text-white overflow-hidden font-sans">
      
      {/* --- GNB (Global Navigation Bar) --- */}
      <header className="h-12 bg-[#252526] border-b border-[#333] flex items-center justify-between px-4 z-50 shrink-0">
        {/* Left: Exit & Project Name */}
        <div className="flex items-center gap-4">
          <button 
            className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-[#333] rounded transition-colors"
            title="Exit Project"
            onClick={() => alert("Exit Clicked")}
          >
            <LogOut size={18} className="transform rotate-180" />
          </button>
          
          <div className="flex flex-col">
            <input 
              type="text" 
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="bg-transparent border-none text-sm font-bold text-gray-200 outline-none hover:text-white focus:text-white"
            />
            <span className="text-[10px] text-gray-500 -mt-0.5">FocusFrame AI Beta</span>
          </div>
        </div>

        {/* Right: Controls (Hamburger menu removed) */}
        <div className="flex items-center gap-2">
           <button className="p-2 text-gray-400 hover:text-white hover:bg-[#333] rounded transition" title="Save">
             <Save size={18} />
           </button>
           <button className="p-2 text-gray-400 hover:text-white hover:bg-[#333] rounded transition" title="Export">
             <Download size={18} />
           </button>
           <button className="p-2 text-gray-400 hover:text-white hover:bg-[#333] rounded transition" title="Share">
             <Share2 size={18} />
           </button>
        </div>
      </header>

      {/* --- Main Workspace (Flex Row) --- */}
      <div className="flex flex-1 overflow-hidden">
        
        {/* --- Left Sidebar: Layer List --- */}
        <div className="w-64 bg-[#252526] border-r border-[#333] flex flex-col z-20 shadow-xl">
          <div className="p-4 border-b border-[#333] flex justify-between items-center">
            <h2 className="font-bold flex items-center gap-2">
              <Layers size={18} className="text-blue-400" /> Layers
            </h2>
            <span className="text-xs text-gray-500">Drag to reorder</span>
          </div>
          
          {/* Special Layer for Canvas */}
          <div 
            onClick={() => setSelectedId('canvas')}
            className={`flex items-center px-4 py-2 text-sm cursor-pointer border-b border-gray-800 transition-all
              ${selectedId === 'canvas' ? 'bg-blue-900/50 border-l-4 border-l-blue-500 pl-[12px]' : 'hover:bg-gray-800'}
            `}
          >
            <div className="mr-5 text-gray-400"><Layout size={14} /></div>
            <span className="flex-1 truncate select-none text-gray-200">Main Canvas</span>
          </div>

          <div className="flex-1 overflow-y-auto">
            {[...elements]
              .sort((a, b) => b.zIndex - a.zIndex)
              .map(el => {
                const isSelected = selectedId === el.id;
                const isBeingDragged = draggedLayerId === el.id;
                const isDragOver = dragOverLayerId === el.id && draggedLayerId !== el.id;
                
                return (
                  <div 
                    key={el.id}
                    draggable
                    onDragStart={(e) => {
                      setDraggedLayerId(el.id);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', el.id);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault(); e.stopPropagation();
                      e.dataTransfer.dropEffect = 'move';
                      setDragOverLayerId(el.id);
                    }}
                    onDragLeave={() => setDragOverLayerId(null)}
                    onDrop={(e) => {
                      e.preventDefault(); e.stopPropagation();
                      setDragOverLayerId(null);
                      const sourceId = e.dataTransfer.getData('text/plain');
                      if (sourceId && sourceId !== el.id) {
                        moveLayer(sourceId, el.id);
                        setDraggedLayerId(null);
                      }
                    }}
                    onDragEnd={() => { setDraggedLayerId(null); setDragOverLayerId(null); }}
                    onClick={() => setSelectedId(el.id)}
                    
                    className={`flex items-center px-4 py-2 text-sm cursor-pointer border-b border-gray-800 transition-all
                      ${isSelected ? 'bg-blue-900/50 border-l-4 border-l-blue-500 pl-[12px]' : ''}
                      ${isBeingDragged ? 'opacity-40 bg-gray-700 border-dashed border-gray-500' : 'hover:bg-gray-800'}
                      ${isDragOver ? 'border-t-2 border-t-blue-400' : ''}
                    `}
                  >
                    <div className="mr-2 text-gray-500 cursor-grab active:cursor-grabbing">
                      <GripVertical size={14} />
                    </div>
                    <div className="mr-3 text-gray-400">
                      {el.type === 'image' && <ImageIcon size={14} />}
                      {el.type === 'text' && <Type size={14} />}
                    </div>
                    <span className="flex-1 truncate select-none text-gray-200">{el.title}</span>
                    <div className="flex gap-1 text-gray-500">
                      <button onClick={(e) => { e.stopPropagation(); updateElement(el.id, { isVisible: !el.isVisible }); }}>
                        {el.isVisible ? <Eye size={14} /> : <EyeOff size={14} />}
                      </button>
                    </div>
                  </div>
                );
              })
            }
          </div>

          <div className="p-3 border-t border-[#333]">
            <div className="flex gap-2">
              <button onClick={() => addElement('image')} className="flex-1 flex items-center justify-center gap-2 bg-[#333] hover:bg-[#444] text-xs py-2 rounded transition">
                <ImageIcon size={14} /> Image
              </button>
              <button onClick={() => addElement('text')} className="flex-1 flex items-center justify-center gap-2 bg-[#333] hover:bg-[#444] text-xs py-2 rounded transition">
                <Type size={14} /> Text
              </button>
            </div>
          </div>
        </div>

        {/* --- Center: Canvas --- */}
        <div className="flex-1 relative overflow-hidden bg-[#1e1e1e]">
          {/* Toolbar - Compact & Preview */}
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-[#2d2d2d] rounded-lg shadow-lg flex items-center p-1 gap-1 z-30 border border-[#444]">
            <button 
              className={`p-1.5 rounded ${tool === 'select' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-[#3e3e3e]'}`}
              onClick={() => setTool('select')}
              title="Select Tool (V)"
            >
              <MousePointer2 size={16} />
            </button>
            <button 
              className={`p-1.5 rounded ${tool === 'hand' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-[#3e3e3e]'}`}
              onClick={() => setTool('hand')}
              title="Hand Tool (H)"
            >
              <Move size={16} />
            </button>
            <div className="w-px h-4 bg-gray-600 mx-1"></div>
            <button 
              onClick={handleGenerate}
              disabled={isGenerating}
              className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              <Wand2 size={14} /> 
              {isGenerating ? 'Previewing...' : 'Preview'}
            </button>
          </div>

          {/* Zoom */}
          <div className="absolute bottom-4 left-4 bg-[#2d2d2d] rounded flex flex-col p-1 z-30 border border-[#444]">
            <button className="p-1.5 text-gray-400 hover:text-white" onClick={() => setScale(s => s + 0.1)}><ZoomIn size={16} /></button>
            <button className="p-1.5 text-gray-400 hover:text-white" onClick={() => setScale(1)}><span className="text-xs">{Math.round(scale * 100)}%</span></button>
            <button className="p-1.5 text-gray-400 hover:text-white" onClick={() => setScale(s => Math.max(0.1, s - 0.1))}><ZoomOut size={16} /></button>
          </div>

          {/* --- Infinite Canvas Area --- */}
          <div 
            ref={canvasRef}
            className={`w-full h-full cursor-${tool === 'hand' || (isDragging && !isResizing && tool === 'hand') ? 'grab' : 'default'}`}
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
              {/* 1. Infinite Grid Background */}
              <div 
                  className="absolute top-[-5000px] left-[-5000px] w-[10000px] h-[10000px] opacity-20 pointer-events-none"
                  style={{
                    backgroundImage: 'radial-gradient(#555 1px, transparent 1px)',
                    backgroundSize: '20px 20px'
                  }}
              />

              {/* 2. The Main "Artboard" Canvas */}
              <div 
                  className="absolute shadow-2xl transition-all duration-75"
                  onMouseDown={(e) => handleMouseDown(e, 'canvas')}
                  style={{
                    left: canvasConfig.x, 
                    top: canvasConfig.y,
                    width: canvasConfig.width,
                    height: canvasConfig.height,
                    // New transparent dark style
                    backgroundColor: 'rgba(0, 0, 0, 0.4)',
                    backdropFilter: 'blur(0px)', // removed blur to keep grid visible but dark
                    zIndex: 0,
                    outline: selectedId === 'canvas' ? '2px solid #3b82f6' : '1px solid #444'
                  }}
              >
                  {/* Artboard Label */}
                  <div className="absolute -top-6 left-0 text-xs text-gray-400 font-mono">
                    Canvas ({Math.round(canvasConfig.width)} x {Math.round(canvasConfig.height)})
                  </div>

                  {/* Canvas Resize Handles (All 8 directions) */}
                  {selectedId === 'canvas' && (
                    <>
                      <ResizeHandle cursor="nwse-resize" direction="nw" onMouseDown={(e:any) => handleResizeStart(e, 'nw', 'canvas')} />
                      <ResizeHandle cursor="ns-resize" direction="n" onMouseDown={(e:any) => handleResizeStart(e, 'n', 'canvas')} />
                      <ResizeHandle cursor="nesw-resize" direction="ne" onMouseDown={(e:any) => handleResizeStart(e, 'ne', 'canvas')} />
                      <ResizeHandle cursor="ew-resize" direction="w" onMouseDown={(e:any) => handleResizeStart(e, 'w', 'canvas')} />
                      <ResizeHandle cursor="ew-resize" direction="e" onMouseDown={(e:any) => handleResizeStart(e, 'e', 'canvas')} />
                      <ResizeHandle cursor="nesw-resize" direction="sw" onMouseDown={(e:any) => handleResizeStart(e, 'sw', 'canvas')} />
                      <ResizeHandle cursor="ns-resize" direction="s" onMouseDown={(e:any) => handleResizeStart(e, 's', 'canvas')} />
                      <ResizeHandle cursor="nwse-resize" direction="se" onMouseDown={(e:any) => handleResizeStart(e, 'se', 'canvas')} />
                    </>
                  )}
              </div>

              {/* 3. Render Elements */}
              {elements
                  .filter(el => el.isVisible)
                  .sort((a, b) => a.zIndex - b.zIndex)
                  .map(el => {
                    const isSelected = selectedId === el.id;
                    
                    return (
                      <div
                        key={el.id}
                        onMouseDown={(e) => handleMouseDown(e, el.id)}
                        className={`absolute group select-none ${isSelected ? 'z-[1000]' : ''}`}
                        style={{
                          left: el.x,
                          top: el.y,
                          width: el.width,
                          height: el.height,
                          zIndex: el.zIndex,
                        }}
                      >
                        <div className={`w-full h-full relative transition-all duration-200 bg-[#2a2a2a] border border-gray-600 rounded shadow-lg overflow-hidden
                          ${isSelected ? 'ring-2 ring-blue-500 border-blue-500' : ''}
                        `}>
                          <div className={`px-2 py-1 text-xs flex items-center gap-1 bg-[#333] text-gray-200`}>
                            <ImageIcon size={10} />
                            <span className="truncate">{el.title}</span>
                          </div>
                          <div className="p-2 text-xs text-gray-500 break-words leading-tight">
                              {el.attributes.prompt || <span className="italic opacity-50">No prompt set...</span>}
                          </div>
                        </div>

                        {isSelected && (
                          <>
                            <ResizeHandle cursor="nwse-resize" direction="nw" onMouseDown={(e:any) => handleResizeStart(e, 'nw', el.id)} />
                            <ResizeHandle cursor="nesw-resize" direction="ne" onMouseDown={(e:any) => handleResizeStart(e, 'ne', el.id)} />
                            <ResizeHandle cursor="nesw-resize" direction="sw" onMouseDown={(e:any) => handleResizeStart(e, 'sw', el.id)} />
                            <ResizeHandle cursor="nwse-resize" direction="se" onMouseDown={(e:any) => handleResizeStart(e, 'se', el.id)} />
                          </>
                        )}
                      </div>
                    );
              })}
            </div>
          </div>
        </div>

        {/* --- Right Sidebar: Properties --- */}
        <div className="w-72 bg-[#252526] border-l border-[#333] flex flex-col z-20 shadow-xl">
          <div className="p-4 border-b border-[#333]">
            <h2 className="font-bold flex items-center gap-2">
              <Settings size={18} className="text-blue-400" /> Properties
            </h2>
          </div>

          {selectedId === 'canvas' ? (
            /* CANVAS PROPERTIES */
            <div className="p-4 space-y-6 overflow-y-auto flex-1">
              <div className="flex items-center gap-2 text-sm text-blue-400 font-bold mb-4">
                  <Layout size={16} /> Canvas Generation
              </div>

              <div className="space-y-3">
                  <label className="text-xs font-bold text-gray-400 uppercase">Output Size</label>
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <span className="text-[10px] text-gray-500 block mb-1">Width</span>
                      <input 
                        type="number" 
                        value={Math.round(canvasConfig.width)}
                        onChange={(e) => setCanvasConfig({...canvasConfig, width: parseInt(e.target.value)})}
                        className="w-full bg-[#1e1e1e] border border-[#333] rounded px-2 py-1.5 text-sm focus:border-blue-500 outline-none"
                      />
                    </div>
                    <div className="flex-1">
                      <span className="text-[10px] text-gray-500 block mb-1">Height</span>
                      <input 
                        type="number" 
                        value={Math.round(canvasConfig.height)}
                        onChange={(e) => setCanvasConfig({...canvasConfig, height: parseInt(e.target.value)})}
                        className="w-full bg-[#1e1e1e] border border-[#333] rounded px-2 py-1.5 text-sm focus:border-blue-500 outline-none"
                      />
                    </div>
                  </div>
              </div>

              <div className="h-px bg-[#333] my-2" />
              
              {/* POSITIVE PROMPT */}
              <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase flex justify-between">
                    Positive Prompt
                    <span className="text-[10px] bg-blue-900/50 px-1.5 rounded text-blue-200">Global</span>
                  </label>
                  <textarea 
                    value={canvasConfig.prompt}
                    onChange={(e) => setCanvasConfig({...canvasConfig, prompt: e.target.value})}
                    rows={4}
                    placeholder="Describe the overall scene..."
                    className="w-full bg-[#1e1e1e] border border-[#333] rounded px-2 py-2 text-sm focus:border-blue-500 outline-none resize-none"
                  />
              </div>

              {/* NEGATIVE PROMPT */}
              <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase flex justify-between">
                    Negative Prompt
                    <span className="text-[10px] bg-red-900/50 px-1.5 rounded text-red-200">Exclusion</span>
                  </label>
                  <textarea 
                    value={canvasConfig.negativePrompt}
                    onChange={(e) => setCanvasConfig({...canvasConfig, negativePrompt: e.target.value})}
                    rows={3}
                    placeholder="Low quality, blurry, text..."
                    className="w-full bg-[#1e1e1e] border border-[#333] rounded px-2 py-2 text-sm focus:border-red-500 outline-none resize-none"
                  />
              </div>

              <div className="h-px bg-[#333] my-2" />

              {/* ADVANCED SETTINGS */}
              <div className="space-y-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase">
                    <Sliders size={12} /> Generation Settings
                  </div>

                  {/* Seed */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-gray-400">
                      <span>Seed (-1 for random)</span>
                    </div>
                    <input 
                        type="number" 
                        value={canvasConfig.seed}
                        onChange={(e) => setCanvasConfig({...canvasConfig, seed: parseInt(e.target.value)})}
                        className="w-full bg-[#1e1e1e] border border-[#333] rounded px-2 py-1.5 text-sm focus:border-blue-500 outline-none"
                    />
                  </div>

                  {/* Steps */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-gray-400">
                      <span>Steps</span>
                      <span>{canvasConfig.steps}</span>
                    </div>
                    <input 
                      type="range" 
                      min="10" 
                      max="100" 
                      step="1"
                      value={canvasConfig.steps}
                      onChange={(e) => setCanvasConfig({...canvasConfig, steps: parseInt(e.target.value)})}
                      className="w-full accent-blue-500 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>

                  {/* Guidance Scale */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-gray-400">
                      <span>Guidance Scale (CFG)</span>
                      <span>{canvasConfig.guidanceScale}</span>
                    </div>
                    <input 
                      type="range" 
                      min="1.0" 
                      max="20.0" 
                      step="0.5"
                      value={canvasConfig.guidanceScale}
                      onChange={(e) => setCanvasConfig({...canvasConfig, guidanceScale: parseFloat(e.target.value)})}
                      className="w-full accent-blue-500 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>
              </div>

            </div>
          ) : selectedId && elements.find(el => el.id === selectedId) ? (
            /* ELEMENT PROPERTIES */
            (() => {
              const selected = elements.find(el => el.id === selectedId)!;
              return (
                <div className="p-4 space-y-6 overflow-y-auto flex-1">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-400 uppercase">Name</label>
                    <input 
                      type="text" 
                      value={selected.title}
                      onChange={(e) => updateElement(selected.id, { title: e.target.value })}
                      className="w-full bg-[#1e1e1e] border border-[#333] rounded px-2 py-1.5 text-sm focus:border-blue-500 outline-none transition"
                    />
                  </div>

                  <div className="space-y-3">
                    <label className="text-xs font-bold text-gray-400 uppercase flex justify-between">
                      Generation Prompt
                    </label>
                    <textarea 
                      value={selected.attributes.prompt}
                      onChange={(e) => updateAttribute(selected.id, 'prompt', e.target.value)}
                      rows={4}
                      placeholder="Describe what you want to appear in this specific area..."
                      className="w-full bg-[#1e1e1e] border border-[#333] rounded px-2 py-2 text-sm focus:border-blue-500 outline-none resize-none"
                    />

                    {/* ELEMENT NEGATIVE PROMPT (NEW) */}
                    <label className="text-xs font-bold text-gray-400 uppercase flex justify-between pt-2">
                      Negative Prompt
                      <span className="text-[10px] bg-red-900/50 px-1.5 rounded text-red-200">Local Exclusion</span>
                    </label>
                    <textarea 
                      value={selected.attributes.negativePrompt}
                      onChange={(e) => updateAttribute(selected.id, 'negativePrompt', e.target.value)}
                      rows={3}
                      placeholder="Exclude from this area..."
                      className="w-full bg-[#1e1e1e] border border-[#333] rounded px-2 py-2 text-sm focus:border-red-500 outline-none resize-none"
                    />

                    <div className="space-y-1 pt-2">
                      <div className="flex justify-between text-xs text-gray-400">
                        <span>Weight</span>
                        <span>{selected.attributes.weight}</span>
                      </div>
                      <input 
                        type="range" 
                        min="0.1" 
                        max="2.0" 
                        step="0.1"
                        value={selected.attributes.weight}
                        onChange={(e) => updateAttribute(selected.id, 'weight', parseFloat(e.target.value))}
                        className="w-full accent-blue-500 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* ELEMENT ADVANCED SETTINGS (NEW) */}
                  <div className="h-px bg-[#333] my-2" />
                  
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase">
                      <Sliders size={12} /> Local Settings
                    </div>

                    {/* Seed */}
                    <div className="space-y-1">
                        <div className="flex justify-between text-xs text-gray-400">
                          <span>Seed (-1 for random)</span>
                        </div>
                        <input 
                          type="number" 
                          value={selected.attributes.seed}
                          onChange={(e) => updateAttribute(selected.id, 'seed', parseInt(e.target.value))}
                          className="w-full bg-[#1e1e1e] border border-[#333] rounded px-2 py-1.5 text-sm focus:border-blue-500 outline-none"
                        />
                    </div>

                    {/* Steps */}
                    <div className="space-y-1">
                        <div className="flex justify-between text-xs text-gray-400">
                          <span>Steps</span>
                          <span>{selected.attributes.steps}</span>
                        </div>
                        <input 
                          type="range" 
                          min="10" 
                          max="100" 
                          step="1"
                          value={selected.attributes.steps}
                          onChange={(e) => updateAttribute(selected.id, 'steps', parseInt(e.target.value))}
                          className="w-full accent-blue-500 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                        />
                    </div>

                    {/* Guidance Scale */}
                    <div className="space-y-1">
                        <div className="flex justify-between text-xs text-gray-400">
                          <span>Guidance Scale (CFG)</span>
                          <span>{selected.attributes.guidanceScale}</span>
                        </div>
                        <input 
                          type="range" 
                          min="1.0" 
                          max="20.0" 
                          step="0.5"
                          value={selected.attributes.guidanceScale}
                          onChange={(e) => updateAttribute(selected.id, 'guidanceScale', parseFloat(e.target.value))}
                          className="w-full accent-blue-500 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                        />
                    </div>
                  </div>

                  <div className="h-px bg-[#333] my-2" />

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-400 uppercase">Layer Order</label>
                    <div className="flex gap-2">
                      <button onClick={() => changeLayerOrder(selected.id, 'forward')} className="flex-1 bg-[#333] hover:bg-[#444] py-1 text-xs rounded">Bring Forward</button>
                      <button onClick={() => changeLayerOrder(selected.id, 'backward')} className="flex-1 bg-[#333] hover:bg-[#444] py-1 text-xs rounded">Send Backward</button>
                    </div>
                    <div className="text-center text-xs text-gray-500">Current Z: {selected.zIndex}</div>
                  </div>

                  <div className="mt-8">
                    <button 
                        onClick={() => {
                          const confirm = window.confirm("Delete this object?");
                          if(confirm) {
                            setElements(prev => prev.filter(el => el.id !== selected.id));
                            setSelectedId(null);
                          }
                        }}
                        className="w-full flex items-center justify-center gap-2 text-red-400 hover:bg-red-900/20 py-2 rounded text-xs transition"
                    >
                      <Trash2 size={14} /> Delete Object
                    </button>
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-500 p-8 text-center">
              <MousePointer2 size={32} className="mb-4 opacity-50" />
              <p className="text-sm">Select an object or canvas to edit properties.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FocusFrameApp;