import React from 'react';
import { LogOut, Download, Share2, Sun, Moon, History, Wand2, Undo2, Redo2 } from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import { useThemeStore } from '../../stores/themeStore';
import { useUIStore } from '../../stores/uiStore';
import { useThemeColors } from '../../hooks/useThemeColors';
import { useHistoryStore } from '../../stores/historyStore';
import { generateImagesWithSSE } from '../../utils/generation';
import { buildGenerationRequest } from '../../utils/buildGenerationRequest';

export const Header: React.FC = () => {
  const colors = useThemeColors();
  const { projectName, setProjectName, elements, isGenerating, setIsGenerating, connections } = useAppStore();
  const { theme, toggleTheme } = useThemeStore();
  const { setIsHistoryOpen, setShowDataView, isHistoryOpen, showDataView, setIsPreviewOpen, setPreviewImages, isPreviewOpen, setGenerationProgressMessage, setGenerationProgressPercent } = useUIStore();
  const { addHistoryItem } = useHistoryStore();

  const canvasElement = elements.find(el => el.type === 'canvas');

  const handleGenerate = async () => {
    if (!canvasElement) return;
    
    // 캔버스와 요소 정보 구조화 (서버 전송용)
    const generationRequest = buildGenerationRequest(elements, connections);
    if (!generationRequest) return;

    setIsGenerating(true);
    setGenerationProgressMessage(null);
    setGenerationProgressPercent(0);
    
    try {
      // SSE API 호출
      const response = await generateImagesWithSSE(
        generationRequest,
        (event) => {
          // 단계별 경과 메시지 및 진행률 업데이트
          let progressText = '';
          let progressPercent = 0;
          
          // 진행률 계산 (단계별)
          const getProgressPercent = (step: string, isCompleted: boolean): number => {
            const stepProgress: Record<string, { start: number; end: number }> = {
              'step0_preprocessing': { start: 0, end: 15 },
              'step2_prompt_director': { start: 15, end: 35 },
              'step3_global_director': { start: 35, end: 60 },
              'step4_generation': { start: 60, end: 100 },
            };
            
            const stepRange = stepProgress[step];
            if (!stepRange) return 0;
            
            return isCompleted ? stepRange.end : stepRange.start;
          };
          
          // 사용자 친화적인 메시지 변환
          const getUserFriendlyMessage = (step: string, type: string): string => {
            const messages: Record<string, Record<string, string>> = {
              'step0_preprocessing': {
                'step_started': '캔버스 검증 중...',
                'step_completed': '캔버스 검증 완료',
              },
              'step2_prompt_director': {
                'step_started': 'AI가 프롬프트를 분석 중...',
                'step_completed': '프롬프트 분석 완료',
              },
              'step3_global_director': {
                'step_started': '광고 장면 구성 중...',
                'step_completed': '장면 구성 완료',
              },
              'step4_generation': {
                'step_started': '이미지 생성 중...',
                'step_completed': '이미지 생성 완료',
              },
            };
            
            return messages[step]?.[type] || event.message || '';
          };
          
          if (event.type === 'pipeline_started') {
            progressText = '이미지 생성 준비 중...';
            progressPercent = 0;
          } else if (event.type === 'step_started') {
            progressText = getUserFriendlyMessage(event.step, 'step_started');
            progressPercent = getProgressPercent(event.step, false);
          } else if (event.type === 'step_completed') {
            progressText = getUserFriendlyMessage(event.step, 'step_completed');
            progressPercent = getProgressPercent(event.step, true);
            
            // 추가 정보 표시
            if (event.step === 'step4_generation' && event.image_count) {
              progressText += ` (${event.image_count}개)`;
            }
          } else if (event.type === 'pipeline_completed') {
            progressText = '이미지 저장 중...';
            progressPercent = 100;
          } else if (event.type === 'pipeline_failed' || event.type === 'error') {
            progressText = event.message || '오류가 발생했습니다';
            progressPercent = 0;
          } else if (event.message) {
            progressText = event.message;
          }
          
          if (progressText) {
            setGenerationProgressMessage(progressText);
          }
          setGenerationProgressPercent(progressPercent);
        }
      );
      
      if (response.status === 'completed') {
        // 이미지 URL 생성 (서버의 output 디렉토리에서 가져오기)
        const imageBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001';
        // 서버 응답에서 이미지 개수 사용, 없으면 기본값 5개
        const imageCount = response.image_count || 5;
        const generatedImages = Array.from({ length: imageCount }, (_, i) => 
          `${imageBaseUrl}/api/v1/photoshots/${response.server_task_id}/images/${i + 1}`
        );

        // 히스토리에 추가
        const promptSummary = canvasElement.attributes.prompt
          ? (canvasElement.attributes.prompt.length > 50 ? canvasElement.attributes.prompt.substring(0, 50) + '...' : canvasElement.attributes.prompt)
          : 'No prompt';

        addHistoryItem({
          promptSummary,
          images: generatedImages,
        });

        // 미리보기 화면 열기
        setPreviewImages(generatedImages);
        setIsPreviewOpen(true);
      } else if (response.status === 'failed') {
        console.error('이미지 생성 실패:', response.message);
        alert(`Image generation failed: ${response.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('이미지 생성 오류:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      // 서버 연결 오류인 경우 더 자세한 안내 제공
      if (errorMessage.includes('서버에 연결할 수 없습니다')) {
        alert(
          `서버 연결 오류\n\n${errorMessage}\n\n` +
          `해결 방법:\n` +
          `1. 서버 디렉토리로 이동: cd server\n` +
          `2. 서버 실행: just dev\n` +
          `3. 서버가 http://localhost:8000 에서 실행되는지 확인\n` +
          `4. 브라우저를 새로고침하고 다시 시도`
        );
      } else {
        alert(`이미지 생성 중 오류가 발생했습니다:\n\n${errorMessage}`);
      }
    } finally {
      setIsGenerating(false);
      setGenerationProgressMessage(null);
      setGenerationProgressPercent(0);
    }
  };

  return (
    <header
      className="h-12 flex items-center justify-between px-3 z-50 shrink-0"
      style={{ backgroundColor: colors.bg.secondary, borderBottom: `1px solid ${colors.border.primary}` }}
    >
      <div className="flex items-center gap-4">
        <button
          className="p-1.5 rounded transition-colors"
          style={{ color: colors.text.tertiary }}
          title="Back to Canvas"
          onClick={() => {
            if (isPreviewOpen) {
              setIsPreviewOpen(false);
            } else if (isHistoryOpen) {
              setIsHistoryOpen(false);
            } else if (showDataView) {
              setShowDataView(false);
            }
          }}
        >
          <LogOut size={18} className="transform rotate-180" />
        </button>

        <div className="flex flex-col">
          <input
            type="text"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            className="bg-transparent border-none text-sm font-bold outline-none"
            style={{ color: colors.text.secondary }}
          />

        </div>
      </div>


      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1 mr-2 border-r pr-2" style={{ borderColor: colors.border.primary }}>
          <button
            onClick={() => useAppStore.temporal.getState().undo()}
            disabled={useAppStore.temporal.getState().pastStates.length === 0}
            className="p-2 rounded transition disabled:opacity-30"
            style={{ color: colors.text.tertiary }}
            title="Undo (Cmd+Z)"
          >
            <Undo2 size={18} />
          </button>
          <button
            onClick={() => useAppStore.temporal.getState().redo()}
            disabled={useAppStore.temporal.getState().futureStates.length === 0}
            className="p-2 rounded transition disabled:opacity-30"
            style={{ color: colors.text.tertiary }}
            title="Redo (Cmd+Shift+Z)"
          >
            <Redo2 size={18} />
          </button>
        </div>
        <button
          onClick={handleGenerate}
          disabled={isGenerating}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded hover:opacity-90 transition-opacity disabled:opacity-50"
          style={{
            backgroundColor: '#1a1a1a',
            color: '#ffffff',
          }}
        >
          <Wand2 size={14} />
          {isGenerating ? 'Generating...' : 'Generate'}
        </button>
        <button
          onClick={() => setIsHistoryOpen(true)}
          className="p-2 rounded transition"
          style={{ color: colors.text.tertiary }}
          title="작업 히스토리"
        >
          <History size={18} />
        </button>
        <button
          onClick={toggleTheme}
          className="p-2 rounded transition"
          style={{ color: colors.text.tertiary }}
          title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button className="p-2 rounded transition" style={{ color: colors.text.tertiary }} title="Export">
          <Download size={18} />
        </button>
        <button className="p-2 rounded transition" style={{ color: colors.text.tertiary }} title="Share">
          <Share2 size={18} />
        </button>
      </div>
    </header>
  );
};

