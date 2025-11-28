import React, { useState, useEffect, useRef } from 'react';
import {
    Sparkles,
    Languages,
    Search,
    CheckCircle2,
    ArrowUp,
    Paperclip,
    Globe,
    Maximize2,
    Minimize2,
    X,
    ExternalLink,
    Layout
} from 'lucide-react';
import { useThemeColors } from '../../hooks/useThemeColors';
import { useThemeStore } from '../../stores/themeStore';
import { useAppStore, type FocusElement } from '../../stores/appStore';

interface AIChatPopoverProps {
    isOpen: boolean;
    onClose: () => void;
}

interface CanvasTemplate {
    id: string;
    name: string;
    width: number;
    height: number;
    icon: string;
    brand?: string;
    modelEthnicity?: string;
    mood?: string;
}

const CANVAS_TEMPLATES: CanvasTemplate[] = [
    {
        id: 'tiktok',
        name: 'TikTok',
        width: 1080,
        height: 1920,
        icon: '📱',
        brand: 'aesop',
        modelEthnicity: 'asian',
        mood: 'sophisticated'
    },
    {
        id: 'marketplace',
        name: 'Marketplace',
        width: 1200,
        height: 1200,
        icon: '🛒',
        brand: 'clean_beauty',
        modelEthnicity: 'asian',
        mood: 'trustworthy'
    },
    {
        id: 'youtube',
        name: '영상 썸네일',
        width: 1280,
        height: 720,
        icon: '🎬',
        brand: 'modern',
        modelEthnicity: 'caucasian',
        mood: 'engaging'
    },
    {
        id: 'thumbnail',
        name: 'High Quality Thumbnail',
        width: 1920,
        height: 1080,
        icon: '🖼️',
        brand: 'luxury',
        modelEthnicity: 'mixed',
        mood: 'elegant'
    }
];

export const AIChatPopover: React.FC<AIChatPopoverProps> = ({ isOpen, onClose }) => {
    const colors = useThemeColors();
    const { theme } = useThemeStore();
    const { elements, setCanvasConfig, updateElement, updateAttribute, setElements, setSelectedId } = useAppStore();
    const [inputValue, setInputValue] = useState('');
    const inputRef = useRef<HTMLInputElement>(null);
    const popoverRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (isOpen && inputRef.current) {
            inputRef.current.focus();
        }
    }, [isOpen]);

    // Close when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
                // Don't close if clicking on the toggle button (handled by parent)
                const target = event.target as HTMLElement;
                if (!target.closest('button[aria-label="AI Assistant"]')) {
                    onClose();
                }
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen, onClose]);

    const generateId = () => Math.random().toString(36).substr(2, 9);

    const handleTemplateSelect = (template: CanvasTemplate) => {
        const canvasElement = elements.find(el => el.type === 'canvas');
        if (!canvasElement) return;

        // 템플릿 속성을 prompt에 반영
        const brandText = template.brand ? `, ${template.brand} brand style` : '';
        const ethnicityText = template.modelEthnicity ? `, ${template.modelEthnicity} model` : '';
        const moodText = template.mood ? `, ${template.mood} mood` : '';
        
        // TikTok 템플릿 특별 처리: Aesop 화장품 광고 스타일
        let templatePrompt = '';
        if (template.id === 'tiktok') {
            templatePrompt = `Aesop cosmetics advertisement, Aesop skincare products visible, Aesop cosmetic bottles displayed, Aesop beauty products featured, sophisticated minimalist aesthetic, Japanese or Korean model with flawless pale white skin holding Aesop products, chic and aloof expression, refined beauty photography, vertical format, elegant studio lighting, muted neutral color palette, luxury skincare brand atmosphere, editorial quality, clean composition${brandText}${moodText}`;
        } else {
            templatePrompt = `high quality realistic background, studio lighting, neutral colors${brandText}${ethnicityText}${moodText}`;
        }

        // Canvas 크기 업데이트
        updateElement('canvas', {
            width: template.width,
            height: template.height,
        });

        // Canvas 프로퍼티 자동 채우기
        if (template.brand) {
            updateAttribute('canvas', 'brand', template.brand);
        }
        if (template.modelEthnicity) {
            updateAttribute('canvas', 'modelEthnicity', template.modelEthnicity);
        }
        if (template.mood) {
            updateAttribute('canvas', 'mood', template.mood);
        }
        updateAttribute('canvas', 'prompt', templatePrompt);

        // Canvas element 업데이트 (오브젝트 생성용)
        const updatedCanvas = {
            ...canvasElement,
            width: template.width,
            height: template.height,
            attributes: {
                ...canvasElement.attributes,
                prompt: templatePrompt,
                brand: template.brand,
                modelEthnicity: template.modelEthnicity,
                mood: template.mood,
            }
        };

        // 템플릿별 오브젝트 생성
        let newElements: FocusElement[] = [updatedCanvas];
        
        if (template.id === 'tiktok') {
            // TikTok: Aesop 화장품 광고 - 일본/한국 모델, 시크하고 도도한 느낌
            newElements.push(
                {
                    id: 'obj-product-1',
                    type: 'image',
                    title: 'Aesop Product (Focus)',
                    x: template.width / 2 - 200,
                    y: template.height * 0.15,
                    width: 400,
                    height: 500,
                    zIndex: 1,
                    isVisible: true,
                    attributes: {
                        prompt: "Aesop cosmetics product, Aesop skincare bottles, Aesop beauty products clearly visible, Japanese or Korean model with pale white flawless skin holding Aesop products, chic sophisticated expression, aloof and elegant pose, minimalist luxury aesthetic, refined beauty photography, vertical format, muted colors, editorial quality, Aesop brand products prominently featured",
                        negativePrompt: "low quality, blurry, distorted, watermark, dark skin, male model, cheerful expression, vibrant colors",
                        weight: 1.2,
                        moodReferenceImage: undefined,
                    }
                },
                {
                    id: 'obj-text-1',
                    type: 'text',
                    title: 'Aesop Ad Copy',
                    x: template.width / 2 - 300,
                    y: template.height * 0.75,
                    width: 600,
                    height: 120,
                    zIndex: 2,
                    isVisible: true,
                    attributes: {
                        prompt: "Aesop brand typography, elegant minimalist serif font, sophisticated muted colors, luxury beauty brand text style, refined and understated, editorial quality typography",
                        negativePrompt: "blur, low resolution, unreadable text, small font, bold vibrant colors, trendy fonts",
                        weight: 1.0,
                        moodReferenceImage: undefined,
                        content: "Aesop", // 텍스트 실제 내용
                    }
                },
                {
                    id: 'obj-text-2',
                    type: 'text',
                    title: 'Clean Beauty Description',
                    x: template.width / 2 - 300,
                    y: template.height * 0.75 + 140,
                    width: 600,
                    height: 100,
                    zIndex: 2,
                    isVisible: true,
                    attributes: {
                        prompt: "Clean beauty typography, natural organic text style, minimalist sans-serif font, eco-friendly aesthetic, sustainable beauty messaging, white ivory color text, bright clean white text, refined clean beauty brand text, natural ingredients emphasis, pure and simple typography, wellness-focused text design, clean beauty movement typography",
                        negativePrompt: "blur, low resolution, unreadable text, small font, bold vibrant colors, artificial fonts, chemical-looking text, dark text, black text",
                        weight: 1.0,
                        moodReferenceImage: undefined,
                        content: "Natural ingredients, sustainable beauty", // 텍스트 실제 내용
                    }
                }
            );
        } else if (template.id === 'marketplace') {
            // Marketplace: 정사각형, 제품 중앙, 텍스트 하단
            newElements.push(
                {
                    id: 'obj-product-1',
                    type: 'image',
                    title: 'Product (Focus)',
                    x: template.width / 2 - 250,
                    y: template.height * 0.2,
                    width: 500,
                    height: 500,
                    zIndex: 1,
                    isVisible: true,
                    attributes: {
                        prompt: "cosmetic product, professional product photography, white background, clean composition",
                        negativePrompt: "",
                        weight: 1.2,
                        moodReferenceImage: undefined,
                    }
                },
                {
                    id: 'obj-text-1',
                    type: 'text',
                    title: 'Product Name',
                    x: template.width / 2 - 300,
                    y: template.height * 0.8,
                    width: 600,
                    height: 100,
                    zIndex: 2,
                    isVisible: true,
                    attributes: {
                        prompt: "Product name text, clean serif font, elegant typography",
                        negativePrompt: "blur, low resolution",
                        weight: 1.0,
                        moodReferenceImage: undefined,
                        content: "Product Name", // 텍스트 실제 내용
                    }
                }
            );
        } else if (template.id === 'youtube') {
            // YouTube Thumbnail: 가로형, 제품 왼쪽, 텍스트 오른쪽
            newElements.push(
                {
                    id: 'obj-product-1',
                    type: 'image',
                    title: 'Product (Focus)',
                    x: template.width * 0.1,
                    y: template.height / 2 - 200,
                    width: 400,
                    height: 400,
                    zIndex: 1,
                    isVisible: true,
                    attributes: {
                        prompt: "cosmetic product, eye-catching composition, vibrant colors, YouTube thumbnail style",
                        negativePrompt: "",
                        weight: 1.2,
                        moodReferenceImage: undefined,
                    }
                },
                {
                    id: 'obj-text-1',
                    type: 'text',
                    title: 'Thumbnail Text',
                    x: template.width * 0.55,
                    y: template.height / 2 - 80,
                    width: 500,
                    height: 160,
                    zIndex: 2,
                    isVisible: true,
                    attributes: {
                        prompt: "Bold thumbnail text, large impact font, high contrast, YouTube style",
                        negativePrompt: "blur, low resolution",
                        weight: 1.0,
                        moodReferenceImage: undefined,
                    }
                }
            );
        } else if (template.id === 'thumbnail') {
            // High Quality Thumbnail: 가로형, 제품 중앙, 텍스트 상단/하단
            newElements.push(
                {
                    id: 'obj-product-1',
                    type: 'image',
                    title: 'Product (Focus)',
                    x: template.width / 2 - 300,
                    y: template.height / 2 - 250,
                    width: 600,
                    height: 500,
                    zIndex: 1,
                    isVisible: true,
                    attributes: {
                        prompt: "premium cosmetic product, luxury photography, high quality, professional lighting",
                        negativePrompt: "",
                        weight: 1.2,
                        moodReferenceImage: undefined,
                    }
                },
                {
                    id: 'obj-text-1',
                    type: 'text',
                    title: 'Headline',
                    x: template.width / 2 - 400,
                    y: template.height * 0.1,
                    width: 800,
                    height: 100,
                    zIndex: 2,
                    isVisible: true,
                    attributes: {
                        prompt: "Premium headline text, elegant serif font, luxury typography",
                        negativePrompt: "blur, low resolution",
                        weight: 1.0,
                        moodReferenceImage: undefined,
                    }
                },
                {
                    id: 'obj-text-2',
                    type: 'text',
                    title: 'Subheadline',
                    x: template.width / 2 - 300,
                    y: template.height * 0.85,
                    width: 600,
                    height: 80,
                    zIndex: 2,
                    isVisible: true,
                    attributes: {
                        prompt: "Subheadline text, clean sans-serif font, subtle colors",
                        negativePrompt: "blur, low resolution",
                        weight: 1.0,
                        moodReferenceImage: undefined,
                    }
                }
            );
        }

        // Elements 업데이트
        setElements(newElements);

        // 템플릿 속성을 prompt에 반영한 버전으로 canvas config 업데이트
        setCanvasConfig({
            width: template.width,
            height: template.height,
            prompt: templatePrompt,
        });

        // 캔버스 선택하여 프로퍼티 패널에 표시
        setSelectedId('canvas');

        // 팝오버 닫기
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div
            ref={popoverRef}
            className="absolute bottom-20 right-6 w-[320px] rounded-xl shadow-2xl overflow-hidden flex flex-col animate-in slide-in-from-bottom-5 fade-in duration-200 z-50"
            style={{
                maxHeight: 'calc(100vh - 100px)',
                backgroundColor: colors.bg.element,
                border: `1px solid ${colors.border.primary}`,
            }}
        >
            {/* Header */}
            <div
                className="flex items-center justify-between px-3 py-2"
                style={{ borderBottom: `1px solid ${colors.border.primary}` }}
            >
                <div className="flex items-center gap-1.5 font-medium text-xs" style={{ color: colors.text.secondary }}>
                    <span>Need a help?</span>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={onClose}
                        className="transition-colors hover:opacity-70"
                        style={{ color: colors.text.tertiary }}
                    >
                        <Minimize2 size={12} />
                    </button>
                </div>
            </div>

            {/* Content */}
            <div className="p-4 flex flex-col gap-4 overflow-y-auto max-h-[400px]">
                {/* Avatar & Greeting */}
                <div className="flex flex-col gap-2.5">
                    <div
                        className="w-9 h-9 rounded-full border flex items-center justify-center shadow-sm relative"
                        style={{
                            backgroundColor: colors.bg.secondary,
                            borderColor: colors.border.secondary,
                        }}
                    >
                        <span className="text-lg">💄</span>
                        <div className="absolute -top-0.5 -right-0.5">
                            <Sparkles className="w-3 h-3 text-fuchsia-500 fill-fuchsia-500" />
                        </div>
                    </div>
                    <h2 className="text-base font-semibold" style={{ color: colors.text.primary }}>
                        영상 썸네일
                    </h2>
                </div>

                {/* Options List */}
                <div className="flex flex-col gap-0.5">
                    <button
                        className="flex items-center gap-2 p-1.5 rounded-lg transition-colors text-left group"
                        style={{
                            color: colors.text.secondary,
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = colors.bg.hover;
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent';
                        }}
                    >
                        <div className="text-fuchsia-500">
                            <span className="text-base">✨</span>
                        </div>
                        <span className="text-sm flex-1" style={{ color: colors.text.secondary }}>Generate product image</span>
                        <span
                            className="text-[9px] font-bold px-1 py-0.5 rounded"
                            style={{
                                color: theme === 'dark' ? '#f0abfc' : '#a21caf',
                                backgroundColor: theme === 'dark' ? 'rgba(217, 70, 239, 0.2)' : 'rgba(217, 70, 239, 0.1)',
                            }}
                        >
                            New
                        </span>
                    </button>

                    <button
                        className="flex items-center gap-2 p-1.5 rounded-lg transition-colors text-left group"
                        style={{ color: colors.text.secondary }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = colors.bg.hover;
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent';
                        }}
                    >
                        <Search className="w-4 h-4" style={{ color: colors.text.tertiary }} />
                        <span className="text-sm" style={{ color: colors.text.secondary }}>Remove background</span>
                    </button>

                    <button
                        className="flex items-center gap-2 p-1.5 rounded-lg transition-colors text-left group"
                        style={{ color: colors.text.secondary }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = colors.bg.hover;
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent';
                        }}
                    >
                        <CheckCircle2 className="w-4 h-4" style={{ color: colors.text.tertiary }} />
                        <span className="text-sm flex-1" style={{ color: colors.text.secondary }}>Add water droplets</span>
                        <span
                            className="text-[9px] font-bold px-1 py-0.5 rounded"
                            style={{
                                color: theme === 'dark' ? '#f0abfc' : '#a21caf',
                                backgroundColor: theme === 'dark' ? 'rgba(217, 70, 239, 0.2)' : 'rgba(217, 70, 239, 0.1)',
                            }}
                        >
                            New
                        </span>
                    </button>

                    <button
                        className="flex items-center gap-2 p-1.5 rounded-lg transition-colors text-left group"
                        style={{ color: colors.text.secondary }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = colors.bg.hover;
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent';
                        }}
                    >
                        <Languages className="w-4 h-4" style={{ color: colors.text.tertiary }} />
                        <span className="text-sm" style={{ color: colors.text.secondary }}>Change lighting</span>
                    </button>
                </div>

                {/* Canvas Templates Section */}
                <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2 px-1">
                        <Layout className="w-3.5 h-3.5" style={{ color: colors.text.tertiary }} />
                        <span className="text-xs font-medium" style={{ color: colors.text.tertiary }}>
                            Canvas Templates
                        </span>
                    </div>
                    <div className="flex flex-col gap-1">
                        {CANVAS_TEMPLATES.map((template) => (
                            <button
                                key={template.id}
                                onClick={() => handleTemplateSelect(template)}
                                className="flex items-center gap-2 p-1.5 rounded-lg transition-colors text-left group"
                                style={{ color: colors.text.secondary }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.backgroundColor = colors.bg.hover;
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.backgroundColor = 'transparent';
                                }}
                            >
                                <span className="text-base">{template.icon}</span>
                                <span className="text-sm flex-1" style={{ color: colors.text.secondary }}>
                                    {template.name}
                                </span>
                                <span className="text-[10px] font-medium opacity-60" style={{ color: colors.text.tertiary }}>
                                    {template.width}×{template.height}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Input Area */}
            <div
                className="p-3"
                style={{
                    borderTop: `1px solid ${colors.border.primary}`,
                    backgroundColor: colors.bg.element,
                }}
            >
                <div
                    className="flex flex-col gap-1.5 rounded-lg p-2 shadow-sm transition-all"
                    style={{
                        backgroundColor: colors.bg.secondary,
                        border: `1px solid ${colors.border.secondary}`,
                    }}
                    onFocus={(e) => {
                        e.currentTarget.style.borderColor = '#d946ef';
                        e.currentTarget.style.boxShadow = '0 0 0 2px rgba(217, 70, 239, 0.2)';
                    }}
                    onBlur={(e) => {
                        e.currentTarget.style.borderColor = colors.border.secondary;
                        e.currentTarget.style.boxShadow = 'none';
                    }}
                >
                    <div className="flex items-center gap-1.5 mb-0.5">
                        <div
                            className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium"
                            style={{
                                backgroundColor: colors.bg.tertiary,
                                color: colors.text.tertiary,
                            }}
                        >
                            <span>@</span>
                            <span>Cosmetic AI</span>
                        </div>
                    </div>
                    <input
                        ref={inputRef}
                        type="text"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        placeholder="Describe the cosmetic image you want..."
                        className="w-full bg-transparent border-none outline-none text-xs placeholder:opacity-60"
                        style={{
                            color: colors.text.primary,
                        }}
                        onFocus={(e) => {
                            const container = e.currentTarget.closest('div[class*="flex flex-col"]');
                            if (container) {
                                (container as HTMLElement).style.borderColor = '#d946ef';
                                (container as HTMLElement).style.boxShadow = '0 0 0 2px rgba(217, 70, 239, 0.2)';
                            }
                        }}
                        onBlur={(e) => {
                            const container = e.currentTarget.closest('div[class*="flex flex-col"]');
                            if (container) {
                                (container as HTMLElement).style.borderColor = colors.border.secondary;
                                (container as HTMLElement).style.boxShadow = 'none';
                            }
                        }}
                    />
                    <div className="flex items-center justify-between mt-1">
                        <div className="flex items-center gap-2">
                            <button
                                className="transition-colors flex items-center gap-0.5 text-[10px] font-medium hover:opacity-70"
                                style={{ color: colors.text.tertiary }}
                            >
                                <Paperclip size={11} />
                                <span>Image</span>
                            </button>
                        </div>
                        <div className="flex items-center gap-2">
                            <label className="flex items-center gap-1 cursor-pointer">
                                <div className="relative inline-flex items-center">
                                    <input type="checkbox" className="sr-only peer" defaultChecked />
                                    <div
                                        className="w-2.5 h-2.5 rounded-[2px] peer-checked:bg-fuchsia-600"
                                        style={{ backgroundColor: '#d946ef' }}
                                    ></div>
                                    <div className="absolute inset-0 flex items-center justify-center text-white pointer-events-none opacity-0 peer-checked:opacity-100">
                                        <svg width="6" height="5" viewBox="0 0 8 6" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M1 3L3 5L7 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                    </div>
                                </div>
                                <span className="text-[10px] font-medium" style={{ color: '#d946ef' }}>High Quality</span>
                            </label>
                            <button
                                className="w-6 h-6 rounded-full flex items-center justify-center transition-colors"
                                style={{
                                    backgroundColor: inputValue ? '#d946ef' : colors.bg.tertiary,
                                    color: inputValue ? '#ffffff' : colors.text.tertiary,
                                }}
                            >
                                <ArrowUp size={13} strokeWidth={2.5} />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
