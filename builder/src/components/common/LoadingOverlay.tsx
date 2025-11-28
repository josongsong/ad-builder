import React, { useEffect, useState, useRef } from 'react';
import { useThemeColors } from '../../hooks/useThemeColors';
import { useThemeStore } from '../../stores/themeStore';
import { PRIMARY_COLOR, PRIMARY_COLOR_LIGHT } from '../../types';

interface LoadingOverlayProps {
  isVisible: boolean;
  message?: string;
  progressMessage?: string;
  progressPercent?: number;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({ 
  isVisible, 
  message = '이미지 생성 중...',
  progressMessage,
  progressPercent = 0
}) => {
  const colors = useThemeColors();
  const { theme } = useThemeStore();
  const [mounted, setMounted] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const animationFrameRef = useRef<number>();
  
  // Phase별 애니메이션 타입 결정
  const getPhase = (percent: number): number => {
    if (percent < 15) return 1; // step0_preprocessing
    if (percent < 35) return 2; // step2_prompt_director
    if (percent < 60) return 3; // step3_global_director
    return 4; // step4_generation
  };
  
  // Hex를 rgba로 변환하는 헬퍼 함수
  const hexToRgba = (hex: string, alpha: number): string => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };
  
  const currentPhase = getPhase(progressPercent);

  useEffect(() => {
    if (isVisible) {
      setMounted(true);
      requestAnimationFrame(() => {
        setIsAnimating(true);
      });
    } else {
      setIsAnimating(false);
      const timer = setTimeout(() => {
        setMounted(false);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isVisible]);

  // 배경 애니메이션 - Phase별로 다르게
  useEffect(() => {
    if (!mounted || !isAnimating) return;

    const canvas = document.createElement('canvas');
    canvas.style.position = 'fixed';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '9998';
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    let time = 0;
    const animate = () => {
      if (!isAnimating) return;
      time += 0.01;
      
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      const phase = getPhase(progressPercent);
      
      // Phase별 배경 효과
      if (phase === 1) {
        // Phase 1: 검증 단계 - 부드러운 펄스 원형
        canvas.style.opacity = '0.3';
        for (let i = 0; i < 2; i++) {
          const offsetX = Math.sin(time * 0.5 + i * Math.PI) * (canvas.width * 0.1);
          const offsetY = Math.cos(time * 0.5 + i * Math.PI) * (canvas.height * 0.1);
          const radius = 150 + Math.sin(time * 0.3 + i) * 30;
          
          const gradient = ctx.createRadialGradient(
            centerX + offsetX, centerY + offsetY, 0,
            centerX + offsetX, centerY + offsetY, radius
          );
          
          const opacity = 0.04 + Math.sin(time * 0.5 + i) * 0.02;
          gradient.addColorStop(0, hexToRgba(PRIMARY_COLOR, opacity));
          gradient.addColorStop(0.5, hexToRgba(PRIMARY_COLOR, opacity * 0.5));
          gradient.addColorStop(1, 'transparent');
          
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.arc(centerX + offsetX, centerY + offsetY, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (phase === 2) {
        // Phase 2: 프롬프트 분석 - 회전하는 원형 + 선
        canvas.style.opacity = '0.5';
        for (let i = 0; i < 4; i++) {
          const angle = (time * 0.8 + i * Math.PI / 2) % (Math.PI * 2);
          const offsetX = Math.cos(angle) * (canvas.width * 0.2);
          const offsetY = Math.sin(angle) * (canvas.height * 0.2);
          const radius = 180 + Math.sin(time * 0.6 + i) * 40;
          
          const gradient = ctx.createRadialGradient(
            centerX + offsetX, centerY + offsetY, 0,
            centerX + offsetX, centerY + offsetY, radius
          );
          
          const opacity = 0.06 + Math.sin(time * 0.7 + i) * 0.03;
          gradient.addColorStop(0, hexToRgba(PRIMARY_COLOR, opacity));
          gradient.addColorStop(1, 'transparent');
          
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.arc(centerX + offsetX, centerY + offsetY, radius, 0, Math.PI * 2);
          ctx.fill();
        }
        
        // 회전하는 선들
        ctx.strokeStyle = hexToRgba(PRIMARY_COLOR, 0.04 + Math.sin(time * 0.5) * 0.02);
        ctx.lineWidth = 2;
        for (let i = 0; i < 12; i++) {
          const angle = (time * 0.3 + i * Math.PI / 6) % (Math.PI * 2);
          const startX = centerX + Math.cos(angle) * 150;
          const startY = centerY + Math.sin(angle) * 150;
          const endX = centerX + Math.cos(angle) * 500;
          const endY = centerY + Math.sin(angle) * 500;
          
          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.lineTo(endX, endY);
          ctx.stroke();
        }
      } else if (phase === 3) {
        // Phase 3: 장면 구성 - 확장하는 원형 + 파티클
        canvas.style.opacity = '0.6';
        for (let i = 0; i < 6; i++) {
          const angle = (time * 0.4 + i * Math.PI / 3) % (Math.PI * 2);
          const offsetX = Math.cos(angle) * (canvas.width * 0.25);
          const offsetY = Math.sin(angle) * (canvas.height * 0.25);
          const radius = 200 + Math.sin(time * 0.8 + i) * 60;
          
          const gradient = ctx.createRadialGradient(
            centerX + offsetX, centerY + offsetY, 0,
            centerX + offsetX, centerY + offsetY, radius
          );
          
          const opacity = 0.08 + Math.sin(time * 0.9 + i) * 0.04;
          gradient.addColorStop(0, hexToRgba(PRIMARY_COLOR_LIGHT, opacity));
          gradient.addColorStop(0.3, hexToRgba(PRIMARY_COLOR_LIGHT, opacity * 0.7));
          gradient.addColorStop(1, 'transparent');
          
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.arc(centerX + offsetX, centerY + offsetY, radius, 0, Math.PI * 2);
          ctx.fill();
        }
        
        // 확장하는 선들
        ctx.strokeStyle = hexToRgba(PRIMARY_COLOR_LIGHT, 0.06 + Math.sin(time * 0.7) * 0.03);
        ctx.lineWidth = 2.5;
        for (let i = 0; i < 16; i++) {
          const angle = (time * 0.4 + i * Math.PI / 8) % (Math.PI * 2);
          const scale = 1 + Math.sin(time * 0.6 + i * 0.2) * 0.3;
          const startX = centerX + Math.cos(angle) * 100 * scale;
          const startY = centerY + Math.sin(angle) * 100 * scale;
          const endX = centerX + Math.cos(angle) * 600 * scale;
          const endY = centerY + Math.sin(angle) * 600 * scale;
          
          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.lineTo(endX, endY);
          ctx.stroke();
        }
      } else if (phase === 4) {
        // Phase 4: 이미지 생성 - 강렬한 글로우 + 파티클 폭발
        canvas.style.opacity = '0.8';
        for (let i = 0; i < 8; i++) {
          const angle = (time * 1.2 + i * Math.PI / 4) % (Math.PI * 2);
          const offsetX = Math.cos(angle) * (canvas.width * 0.3);
          const offsetY = Math.sin(angle) * (canvas.height * 0.3);
          const radius = 250 + Math.sin(time * 1.0 + i) * 80;
          
          const gradient = ctx.createRadialGradient(
            centerX + offsetX, centerY + offsetY, 0,
            centerX + offsetX, centerY + offsetY, radius
          );
          
          const opacity = 0.12 + Math.sin(time * 1.1 + i) * 0.06;
          gradient.addColorStop(0, hexToRgba(PRIMARY_COLOR_LIGHT, opacity));
          gradient.addColorStop(0.2, hexToRgba(PRIMARY_COLOR_LIGHT, opacity * 0.8));
          gradient.addColorStop(0.5, hexToRgba(PRIMARY_COLOR_LIGHT, opacity * 0.4));
          gradient.addColorStop(1, 'transparent');
          
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.arc(centerX + offsetX, centerY + offsetY, radius, 0, Math.PI * 2);
          ctx.fill();
        }
        
        // 강렬한 회전 선들
        ctx.strokeStyle = hexToRgba(PRIMARY_COLOR_LIGHT, 0.1 + Math.sin(time * 0.9) * 0.05);
        ctx.lineWidth = 3;
        ctx.shadowBlur = 20;
        ctx.shadowColor = PRIMARY_COLOR;
        for (let i = 0; i < 24; i++) {
          const angle = (time * 0.6 + i * Math.PI / 12) % (Math.PI * 2);
          const scale = 1 + Math.sin(time * 0.8 + i * 0.15) * 0.5;
          const startX = centerX + Math.cos(angle) * 80 * scale;
          const startY = centerY + Math.sin(angle) * 80 * scale;
          const endX = centerX + Math.cos(angle) * 700 * scale;
          const endY = centerY + Math.sin(angle) * 700 * scale;
          
          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.lineTo(endX, endY);
          ctx.stroke();
        }
        ctx.shadowBlur = 0;
        
        // 파티클 효과
        for (let i = 0; i < 30; i++) {
          const angle = (time * 1.5 + i * Math.PI / 15) % (Math.PI * 2);
          const distance = 200 + Math.sin(time * 0.7 + i * 0.3) * 150;
          const x = centerX + Math.cos(angle) * distance;
          const y = centerY + Math.sin(angle) * distance;
          const size = 2 + Math.sin(time * 1.2 + i) * 1.5;
          
          ctx.fillStyle = hexToRgba(PRIMARY_COLOR_LIGHT, 0.6 + Math.sin(time + i) * 0.3);
          ctx.beginPath();
          ctx.arc(x, y, size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      
      animationFrameRef.current = requestAnimationFrame(animate);
    };
    
    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
    };
  }, [mounted, isAnimating, theme, progressPercent]);

  if (!mounted) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center"
      style={{
        backgroundColor: colors.bg.primary,
        opacity: isAnimating ? 1 : 0,
        transition: 'opacity 0.2s ease-out',
        pointerEvents: isAnimating ? 'auto' : 'none',
      }}
    >
      {/* Phase별 Grid Background */}
      <div 
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(${theme === 'dark' ? '#555' : '#ccc'} 1px, transparent 1px)`,
          backgroundSize: currentPhase === 1 ? '20px 20px' : currentPhase === 2 ? '25px 25px' : currentPhase === 3 ? '30px 30px' : '35px 35px',
          opacity: currentPhase === 1 ? 0.1 : currentPhase === 2 ? 0.15 : currentPhase === 3 ? 0.2 : 0.25,
          transition: 'background-size 0.5s ease, opacity 0.5s ease',
        }}
      />
      
      {/* Phase별 움직이는 그리드 */}
      <div 
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(${theme === 'dark' ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.02)'} 1px, transparent 1px),
            linear-gradient(90deg, ${theme === 'dark' ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.02)'} 1px, transparent 1px)
          `,
          backgroundSize: currentPhase === 1 ? '40px 40px' : currentPhase === 2 ? '35px 35px' : currentPhase === 3 ? '30px 30px' : '25px 25px',
          animation: currentPhase === 1 ? 'gridMove 20s linear infinite' : 
                     currentPhase === 2 ? 'gridMoveFast 15s linear infinite' :
                     currentPhase === 3 ? 'gridMoveFaster 10s linear infinite' :
                     'gridMoveFastest 5s linear infinite',
          opacity: currentPhase === 1 ? 0.3 : currentPhase === 2 ? 0.4 : currentPhase === 3 ? 0.5 : 0.6,
          transition: 'opacity 0.5s ease',
        }}
      />
      
      {/* Phase별 추가 글로우 배경 */}
      {currentPhase >= 2 && (
        <div 
          className="absolute inset-0 pointer-events-none"
          style={{
            background: currentPhase === 2 
              ? `radial-gradient(circle at 50% 50%, ${hexToRgba(PRIMARY_COLOR, 0.08)} 0%, transparent 50%)`
              : currentPhase === 3
              ? `radial-gradient(circle at 50% 50%, ${hexToRgba(PRIMARY_COLOR_LIGHT, 0.12)} 0%, transparent 60%)`
              : `radial-gradient(circle at 50% 50%, ${hexToRgba(PRIMARY_COLOR_LIGHT, 0.18)} 0%, transparent 70%)`,
            animation: currentPhase === 2 ? 'phase2Glow 3s ease-in-out infinite' :
                       currentPhase === 3 ? 'phase3Glow 2s ease-in-out infinite' :
                       'phase4Glow 1s ease-in-out infinite',
            opacity: currentPhase === 2 ? 0.4 : currentPhase === 3 ? 0.5 : 0.6,
          }}
        />
      )}
      
      {/* Phase 3, 4: 회전하는 그라데이션 원 */}
      {currentPhase >= 3 && (
        <>
          <div 
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `conic-gradient(from ${(Date.now() / 20) % 360}deg, transparent 0deg, ${hexToRgba(PRIMARY_COLOR_LIGHT, 0.12)} 90deg, transparent 180deg, ${hexToRgba(PRIMARY_COLOR_LIGHT, 0.12)} 270deg, transparent 360deg)`,
              animation: currentPhase === 3 ? 'phase3Rotate 8s linear infinite' : 'phase4RotateBg 4s linear infinite',
              opacity: currentPhase === 3 ? 0.3 : 0.4,
            }}
          />
          <div 
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `conic-gradient(from ${(Date.now() / 30) % 360}deg, transparent 0deg, ${hexToRgba(PRIMARY_COLOR, 0.08)} 120deg, transparent 240deg, ${hexToRgba(PRIMARY_COLOR, 0.08)} 360deg)`,
              animation: currentPhase === 3 ? 'phase3RotateReverse 10s linear infinite' : 'phase4RotateBgReverse 6s linear infinite',
              opacity: currentPhase === 3 ? 0.2 : 0.3,
            }}
          />
        </>
      )}

      {/* 메인 컨텐츠 */}
      <div 
        className="flex flex-col items-center gap-6 relative"
        style={{
          opacity: isAnimating ? 1 : 0,
          transform: isAnimating ? 'translateY(0)' : 'translateY(10px)',
          transition: 'opacity 0.3s ease-out, transform 0.3s ease-out',
        }}
      >
        {/* Phase별 각진 로딩 애니메이션 */}
        <div className="relative w-20 h-20">
          {/* Phase 1: 검증 단계 - 펄스 중심 */}
          {currentPhase === 1 && (
            <>
              <div
                className="absolute inset-0"
                style={{
                  transform: 'rotate(45deg)',
                  animation: 'phase1Pulse 1.2s ease-in-out infinite',
                }}
              >
                <div
                  className="w-full h-full"
                  style={{
                    border: `3px solid ${PRIMARY_COLOR}`,
                    opacity: 0.4,
                  }}
                />
              </div>
              <div
                className="absolute inset-4"
                style={{
                  transform: 'rotate(45deg)',
                  animation: 'phase1PulseInner 0.8s ease-in-out infinite',
                }}
              >
                <div
                  className="w-full h-full"
                  style={{
                    backgroundColor: PRIMARY_COLOR,
                    opacity: 0.6,
                    boxShadow: `0 0 30px ${PRIMARY_COLOR}`,
                  }}
                />
              </div>
            </>
          )}
          
          {/* Phase 2: 프롬프트 분석 - 회전 강화 */}
          {currentPhase === 2 && (
            <>
              <div
                className="absolute inset-0"
                style={{
                  transform: 'rotate(45deg)',
                  animation: 'phase2Rotate 1.5s linear infinite',
                }}
              >
                <div
                  className="w-full h-full"
                  style={{
                    border: `3px solid ${PRIMARY_COLOR}`,
                    opacity: 0.5,
                  }}
                />
              </div>
              <div
                className="absolute inset-2"
                style={{
                  transform: 'rotate(45deg)',
                  animation: 'phase2RotateReverse 1s linear infinite',
                }}
              >
                <div
                  className="w-full h-full"
                  style={{
                    border: `2px solid ${PRIMARY_COLOR_LIGHT}`,
                    opacity: 0.7,
                  }}
                />
              </div>
              <div
                className="absolute inset-4"
                style={{
                  transform: 'rotate(45deg)',
                  animation: 'phase2Pulse 0.6s ease-in-out infinite',
                }}
              >
                <div
                  className="w-full h-full"
                  style={{
                    backgroundColor: PRIMARY_COLOR,
                    opacity: 0.9,
                    boxShadow: `0 0 40px ${PRIMARY_COLOR}`,
                  }}
                />
              </div>
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <div
                  key={i}
                  className="absolute top-1/2 left-1/2"
                  style={{
                    width: '2px',
                    height: '50px',
                    backgroundColor: PRIMARY_COLOR,
                    transformOrigin: 'center bottom',
                    transform: `translate(-50%, -100%) rotate(${i * 45}deg)`,
                    opacity: 0.5,
                    animation: `phase2Beam${i} 1.5s linear infinite`,
                    animationDelay: `${i * 0.1}s`,
                    boxShadow: `0 0 10px ${PRIMARY_COLOR}`,
                  }}
                />
              ))}
            </>
          )}
          
          {/* Phase 3: 장면 구성 - 확장 효과 */}
          {currentPhase === 3 && (
            <>
              <div
                className="absolute inset-0"
                style={{
                  transform: 'rotate(45deg)',
                  animation: 'phase3Expand 1.8s ease-in-out infinite',
                }}
              >
                <div
                  className="w-full h-full"
                  style={{
                    border: `4px solid ${PRIMARY_COLOR}`,
                    opacity: 0.6,
                  }}
                />
              </div>
              <div
                className="absolute inset-2"
                style={{
                  transform: 'rotate(45deg)',
                  animation: 'phase3ExpandInner 1.2s ease-in-out infinite',
                }}
              >
                <div
                  className="w-full h-full"
                  style={{
                    border: `3px solid ${PRIMARY_COLOR_LIGHT}`,
                    opacity: 0.8,
                  }}
                />
              </div>
              <div
                className="absolute inset-4"
                style={{
                  transform: 'rotate(45deg)',
                  animation: 'phase3Pulse 0.5s ease-in-out infinite',
                }}
              >
                <div
                  className="w-full h-full"
                  style={{
                    backgroundColor: PRIMARY_COLOR,
                    opacity: 1,
                    boxShadow: `0 0 50px ${PRIMARY_COLOR}, 0 0 100px ${PRIMARY_COLOR}`,
                  }}
                />
              </div>
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="absolute top-1/2 left-1/2"
                  style={{
                    width: '3px',
                    height: '60px',
                    backgroundColor: PRIMARY_COLOR_LIGHT,
                    transformOrigin: 'center bottom',
                    transform: `translate(-50%, -100%) rotate(${i * 90}deg)`,
                    opacity: 0.7,
                    animation: `phase3Beam${i} 1s ease-in-out infinite`,
                    animationDelay: `${i * 0.2}s`,
                    boxShadow: `0 0 15px ${PRIMARY_COLOR}`,
                  }}
                />
              ))}
            </>
          )}
          
          {/* Phase 4: 이미지 생성 - 글로우/파티클 효과 */}
          {currentPhase === 4 && (
            <>
              <div
                className="absolute inset-0"
                style={{
                  transform: 'rotate(45deg)',
                  animation: 'phase4Rotate 1s linear infinite',
                }}
              >
                <div
                  className="w-full h-full"
                  style={{
                    border: `4px solid ${PRIMARY_COLOR}`,
                    opacity: 0.7,
                    boxShadow: `0 0 30px ${PRIMARY_COLOR}`,
                  }}
                />
              </div>
              <div
                className="absolute inset-1"
                style={{
                  transform: 'rotate(45deg)',
                  animation: 'phase4RotateReverse 0.8s linear infinite',
                }}
              >
                <div
                  className="w-full h-full"
                  style={{
                    border: `3px solid ${PRIMARY_COLOR_LIGHT}`,
                    opacity: 0.9,
                    boxShadow: `0 0 40px ${PRIMARY_COLOR_LIGHT}`,
                  }}
                />
              </div>
              <div
                className="absolute inset-3"
                style={{
                  transform: 'rotate(45deg)',
                  animation: 'phase4IntensePulse 0.4s ease-in-out infinite',
                }}
              >
                <div
                  className="w-full h-full"
                  style={{
                    backgroundColor: PRIMARY_COLOR_LIGHT,
                    opacity: 1,
                    boxShadow: `0 0 60px ${PRIMARY_COLOR}, 0 0 120px ${PRIMARY_COLOR}, 0 0 180px ${PRIMARY_COLOR}`,
                  }}
                />
              </div>
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <div
                  key={i}
                  className="absolute top-1/2 left-1/2"
                  style={{
                    width: '3px',
                    height: '70px',
                    background: `linear-gradient(to top, ${PRIMARY_COLOR_LIGHT}, transparent)`,
                    transformOrigin: 'center bottom',
                    transform: `translate(-50%, -100%) rotate(${i * 45}deg)`,
                    opacity: 0.8,
                    animation: `phase4Beam${i} 0.8s ease-in-out infinite`,
                    animationDelay: `${i * 0.08}s`,
                    boxShadow: `0 0 20px ${PRIMARY_COLOR}`,
                  }}
                />
              ))}
            </>
          )}
          
          {/* 중심 점 - 모든 Phase 공통 */}
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
            style={{
              width: currentPhase >= 3 ? '8px' : '6px',
              height: currentPhase >= 3 ? '8px' : '6px',
              backgroundColor: PRIMARY_COLOR_LIGHT,
              transform: 'rotate(45deg)',
              animation: currentPhase === 4 ? 'phase4CenterPulse 0.3s ease-in-out infinite' : 'pulseCenter 0.8s ease-in-out infinite',
              boxShadow: `0 0 ${currentPhase * 4 + 12}px ${PRIMARY_COLOR}, 0 0 ${currentPhase * 8 + 24}px ${PRIMARY_COLOR}`,
            }}
          />
        </div>

        {/* 텍스트 - 그라데이션 효과 */}
        <div className="relative">
          <p 
            className="text-xl font-semibold tracking-tight relative z-10"
            style={{ 
              background: `linear-gradient(135deg, ${PRIMARY_COLOR} 0%, ${PRIMARY_COLOR_LIGHT} 100%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              letterSpacing: '0.02em',
            }}
          >
            {message}
          </p>
          {/* 텍스트 글로우 효과 */}
          <p 
            className="text-xl font-semibold tracking-tight absolute inset-0 blur-sm opacity-50"
            style={{ 
              background: `linear-gradient(135deg, ${PRIMARY_COLOR} 0%, ${PRIMARY_COLOR_LIGHT} 100%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              letterSpacing: '0.02em',
            }}
          >
            {message}
          </p>
        </div>

        {/* 경과 메시지 */}
        {progressMessage && (
          <div className="relative mt-2">
            <p 
              className="text-sm font-medium tracking-tight relative z-10"
              style={{ 
                color: theme === 'dark' ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.7)',
                letterSpacing: '0.01em',
              }}
            >
              {progressMessage}
            </p>
          </div>
        )}

        {/* 진행률 표시 */}
        {progressMessage && (
          <div className="relative mt-1">
            <p 
              className="text-xs font-medium tracking-tight relative z-10"
              style={{ 
                color: theme === 'dark' ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
                letterSpacing: '0.01em',
              }}
            >
              {Math.round(progressPercent)}%
            </p>
          </div>
        )}
        
        {/* 진행 바 - 각진 형태 */}
        <div className="w-48 h-1 overflow-hidden mt-2" style={{ backgroundColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' }}>
          <div
            className="h-full transition-all duration-300 ease-out"
            style={{
              width: `${Math.max(0, Math.min(100, progressPercent))}%`,
              background: `linear-gradient(90deg, ${PRIMARY_COLOR} 0%, ${PRIMARY_COLOR_LIGHT} 50%, ${PRIMARY_COLOR} 100%)`,
              backgroundSize: '200% 100%',
              animation: progressPercent < 100 ? 'progressBar 1.5s ease-in-out infinite' : 'none',
              boxShadow: `0 0 10px ${PRIMARY_COLOR}`,
            }}
          />
        </div>
      </div>

      <style>{`
        @keyframes gridMove {
          0% {
            backgroundPosition: 0 0;
          }
          100% {
            backgroundPosition: 40px 40px;
          }
        }
        
        @keyframes gridMoveFast {
          0% {
            backgroundPosition: 0 0;
          }
          100% {
            backgroundPosition: 35px 35px;
          }
        }
        
        @keyframes gridMoveFaster {
          0% {
            backgroundPosition: 0 0;
          }
          100% {
            backgroundPosition: 30px 30px;
          }
        }
        
        @keyframes gridMoveFastest {
          0% {
            backgroundPosition: 0 0;
          }
          100% {
            backgroundPosition: 25px 25px;
          }
        }
        
        @keyframes phase2Glow {
          0%, 100% {
            opacity: 0.3;
            transform: scale(1);
          }
          50% {
            opacity: 0.5;
            transform: scale(1.1);
          }
        }
        
        @keyframes phase3Glow {
          0%, 100% {
            opacity: 0.4;
            transform: scale(1);
          }
          50% {
            opacity: 0.6;
            transform: scale(1.15);
          }
        }
        
        @keyframes phase4Glow {
          0%, 100% {
            opacity: 0.5;
            transform: scale(1);
          }
          50% {
            opacity: 0.7;
            transform: scale(1.2);
          }
        }
        
        @keyframes phase3Rotate {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
        
        @keyframes phase3RotateReverse {
          from {
            transform: rotate(360deg);
          }
          to {
            transform: rotate(0deg);
          }
        }
        
        @keyframes phase4RotateBg {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
        
        @keyframes phase4RotateBgReverse {
          from {
            transform: rotate(360deg);
          }
          to {
            transform: rotate(0deg);
          }
        }
        
        @keyframes rotateDiamond {
          from {
            transform: rotate(45deg);
          }
          to {
            transform: rotate(405deg);
          }
        }
        
        @keyframes rotateDiamondReverse {
          from {
            transform: rotate(45deg);
          }
          to {
            transform: rotate(-315deg);
          }
        }
        
        @keyframes pulseDiamond {
          0%, 100% {
            transform: rotate(45deg) scale(1);
            opacity: 0.8;
          }
          50% {
            transform: rotate(45deg) scale(1.1);
            opacity: 1;
          }
        }
        
        @keyframes pulseCenter {
          0%, 100% {
            transform: translate(-50%, -50%) rotate(45deg) scale(1);
            opacity: 1;
          }
          50% {
            transform: translate(-50%, -50%) rotate(45deg) scale(1.5);
            opacity: 0.7;
          }
        }
        
        @keyframes rotateBeam0 {
          from {
            transform: translate(-50%, -100%) rotate(0deg);
            opacity: 0.4;
          }
          50% {
            opacity: 0.8;
          }
          to {
            transform: translate(-50%, -100%) rotate(360deg);
            opacity: 0.4;
          }
        }
        
        @keyframes rotateBeam1 {
          from {
            transform: translate(-50%, -100%) rotate(90deg);
            opacity: 0.4;
          }
          50% {
            opacity: 0.8;
          }
          to {
            transform: translate(-50%, -100%) rotate(450deg);
            opacity: 0.4;
          }
        }
        
        @keyframes rotateBeam2 {
          from {
            transform: translate(-50%, -100%) rotate(180deg);
            opacity: 0.4;
          }
          50% {
            opacity: 0.8;
          }
          to {
            transform: translate(-50%, -100%) rotate(540deg);
            opacity: 0.4;
          }
        }
        
        @keyframes rotateBeam3 {
          from {
            transform: translate(-50%, -100%) rotate(270deg);
            opacity: 0.4;
          }
          50% {
            opacity: 0.8;
          }
          to {
            transform: translate(-50%, -100%) rotate(630deg);
            opacity: 0.4;
          }
        }
        
        @keyframes progressBar {
          0% {
            background-position: -200% 0;
          }
          100% {
            background-position: 200% 0;
          }
        }
        
        /* Phase 1 애니메이션 */
        @keyframes phase1Pulse {
          0%, 100% {
            transform: rotate(45deg) scale(1);
            opacity: 0.4;
          }
          50% {
            transform: rotate(45deg) scale(1.1);
            opacity: 0.6;
          }
        }
        
        @keyframes phase1PulseInner {
          0%, 100% {
            transform: rotate(45deg) scale(1);
            opacity: 0.6;
          }
          50% {
            transform: rotate(45deg) scale(1.2);
            opacity: 0.9;
          }
        }
        
        /* Phase 2 애니메이션 */
        @keyframes phase2Rotate {
          from {
            transform: rotate(45deg);
          }
          to {
            transform: rotate(405deg);
          }
        }
        
        @keyframes phase2RotateReverse {
          from {
            transform: rotate(45deg);
          }
          to {
            transform: rotate(-315deg);
          }
        }
        
        @keyframes phase2Pulse {
          0%, 100% {
            transform: rotate(45deg) scale(1);
            opacity: 0.9;
          }
          50% {
            transform: rotate(45deg) scale(1.15);
            opacity: 1;
          }
        }
        
        ${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `
          @keyframes phase2Beam${i} {
            from {
              transform: translate(-50%, -100%) rotate(${i * 45}deg);
              opacity: 0.3;
            }
            50% {
              opacity: 0.8;
            }
            to {
              transform: translate(-50%, -100%) rotate(${i * 45 + 360}deg);
              opacity: 0.3;
            }
          }
        `).join('')}
        
        /* Phase 3 애니메이션 */
        @keyframes phase3Expand {
          0%, 100% {
            transform: rotate(45deg) scale(1);
            opacity: 0.6;
          }
          50% {
            transform: rotate(45deg) scale(1.2);
            opacity: 0.8;
          }
        }
        
        @keyframes phase3ExpandInner {
          0%, 100% {
            transform: rotate(45deg) scale(1);
            opacity: 0.8;
          }
          50% {
            transform: rotate(45deg) scale(1.1);
            opacity: 1;
          }
        }
        
        @keyframes phase3Pulse {
          0%, 100% {
            transform: rotate(45deg) scale(1);
            opacity: 1;
          }
          50% {
            transform: rotate(45deg) scale(1.2);
            opacity: 1;
          }
        }
        
        ${[0, 1, 2, 3].map(i => `
          @keyframes phase3Beam${i} {
            0%, 100% {
              transform: translate(-50%, -100%) rotate(${i * 90}deg) scaleY(1);
              opacity: 0.5;
            }
            50% {
              transform: translate(-50%, -100%) rotate(${i * 90}deg) scaleY(1.3);
              opacity: 0.9;
            }
          }
        `).join('')}
        
        /* Phase 4 애니메이션 */
        @keyframes phase4Rotate {
          from {
            transform: rotate(45deg);
          }
          to {
            transform: rotate(405deg);
          }
        }
        
        @keyframes phase4RotateReverse {
          from {
            transform: rotate(45deg);
          }
          to {
            transform: rotate(-315deg);
          }
        }
        
        @keyframes phase4IntensePulse {
          0%, 100% {
            transform: rotate(45deg) scale(1);
            opacity: 1;
          }
          50% {
            transform: rotate(45deg) scale(1.3);
            opacity: 1;
          }
        }
        
        @keyframes phase4CenterPulse {
          0%, 100% {
            transform: translate(-50%, -50%) rotate(45deg) scale(1);
            opacity: 1;
          }
          50% {
            transform: translate(-50%, -50%) rotate(45deg) scale(2);
            opacity: 0.8;
          }
        }
        
        ${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `
          @keyframes phase4Beam${i} {
            0%, 100% {
              transform: translate(-50%, -100%) rotate(${i * 45}deg) scaleY(1);
              opacity: 0.6;
            }
            50% {
              transform: translate(-50%, -100%) rotate(${i * 45}deg) scaleY(1.5);
              opacity: 1;
            }
          }
        `).join('')}
      `}</style>
    </div>
  );
};

