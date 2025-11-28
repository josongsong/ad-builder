"""
Pipeline Orchestrator
RFC Section 2 System Architecture Flow 구현
"""
import asyncio
from typing import List, Dict, Any, Optional, Callable, Awaitable
from ...infrastructure.schemas.canvas_input import CanvasInput
from ...infrastructure.schemas.pipeline_schemas import (
    NormalizedCanvasData,
    DirectedPrompt,
    GenerationSpec
)
from .step0_preprocessor import PreprocessorService
from .step2_prompt_director import PromptDirectorService
from .step3_global_director import GlobalDirectorService
from .step4_generation_engine import GenerationEngineService


class PipelineOrchestrator:
    """
    이미지 생성 파이프라인 오케스트레이터
    
    RFC의 전체 플로우를 실행:
    Step 0: Normalization & Validation
    Step 1: Vision Feature Extractor (향후 구현)
    Step 2: Object Prompt Director
    Step 3: Global Director & Layout Compiler
    Step 4: Generation Engine
    Step 5: Critic & Auto-Refinement (향후 구현)
    """
    
    def __init__(self):
        self.preprocessor = PreprocessorService()
        self.prompt_director = PromptDirectorService()
        self.global_director = GlobalDirectorService()
        self.generation_engine = GenerationEngineService()
    
    async def _emit_event(
        self,
        event_callback: Optional[Callable[[Dict[str, Any]], Awaitable[None]]],
        event_type: str,
        step: str,
        data: Dict[str, Any]
    ):
        """이벤트 발생 시 콜백 호출"""
        if event_callback:
            event = {
                "type": event_type,
                "step": step,
                "timestamp": asyncio.get_event_loop().time(),
                **data
            }
            await event_callback(event)
    
    async def execute_pipeline(
        self,
        canvas_input: CanvasInput,
        draft_mode: bool = False,
        event_callback: Optional[Callable[[Dict[str, Any]], Awaitable[None]]] = None
    ) -> Dict[str, Any]:
        """
        전체 파이프라인 실행
        
        Args:
            canvas_input: 캔버스 입력 데이터
            draft_mode: True면 Draft 모드 (빠른 확인), False면 Final 모드
            event_callback: SSE 이벤트 콜백 함수 (선택적)
        
        Returns:
            생성 결과 (images, metadata 포함)
        """
        # Step 0: Preprocess & Validation
        await self._emit_event(event_callback, "step_started", "step0_preprocessing", {
            "message": "Preprocessing & Validation 시작"
        })
        print("\n⏳ Step 0: Preprocessing & Validation...")
        normalized_data: NormalizedCanvasData = self.preprocessor.normalize_and_validate(
            canvas_input
        )
        
        if normalized_data.warnings:
            print(f"   ⚠️  {len(normalized_data.warnings)}개 경고 발견")
            for warning in normalized_data.warnings:
                print(f"      - {warning.object_id}: {warning.message}")
        else:
            print("   ✅ 검증 완료")
        
        await self._emit_event(event_callback, "step_completed", "step0_preprocessing", {
            "message": "Preprocessing & Validation 완료",
            "canvas_size": f"{normalized_data.width}x{normalized_data.height}",
            "object_count": len(normalized_data.objects),
            "warnings": [w.model_dump() for w in normalized_data.warnings]
        })
        
        # Step 1: Vision Feature Extractor (TODO: 향후 구현)
        # reference_image_url이 있는 오브젝트에 대해 Vision 분석 실행
        vision_features = []  # 현재는 빈 리스트
        
        # Step 2: Object Prompt Director
        await self._emit_event(event_callback, "step_started", "step2_prompt_director", {
            "message": "Object Prompt Director 시작"
        })
        print("\n⏳ Step 2: Prompt Director (OpenAI GPT-4o-mini)...")
        brand_tone = None
        if canvas_input.brand_profile:
            brand_tone = canvas_input.brand_profile.tone
        
        directed_prompts: List[DirectedPrompt] = await self.prompt_director.direct_prompts(
            objects=normalized_data.objects,
            brand_tone=brand_tone,
            vision_features=vision_features
        )
        
        print(f"   ✅ {len(directed_prompts)}개 프롬프트 확장 완료")
        for dp in directed_prompts:
            print(f"      - {dp.object_id}: {dp.final_prompt[:60]}...")
        
        await self._emit_event(event_callback, "step_completed", "step2_prompt_director", {
            "message": "Object Prompt Director 완료",
            "directed_prompt_count": len(directed_prompts),
            "directed_prompts": [dp.model_dump() for dp in directed_prompts]
        })
        
        # Step 3: Global Director & Layout Compiler
        await self._emit_event(event_callback, "step_started", "step3_global_director", {
            "message": "Global Director 시작"
        })
        print("\n⏳ Step 3: Global Director (OpenAI GPT-4o)...")
        generation_spec: GenerationSpec = await self.global_director.compile_scene(
            directed_prompts=directed_prompts,
            canvas_width=normalized_data.width,
            canvas_height=normalized_data.height,
            global_prompt=canvas_input.canvas.global_prompt,
            negative_prompt=canvas_input.canvas.negative_prompt,
            objects=normalized_data.objects,
            aspect_ratio=normalized_data.aspect_ratio
        )
        
        print(f"   ✅ 장면 컴파일 완료")
        print(f"      프롬프트: {generation_spec.prompt[:80]}...")
        
        await self._emit_event(event_callback, "step_completed", "step3_global_director", {
            "message": "Global Director 완료",
            "final_prompt": generation_spec.prompt,
            "negative_prompt": generation_spec.negative_prompt,
            "sample_count": generation_spec.sample_count
        })
        
        # text_block 오브젝트 추출 (텍스트 오버레이용)
        # content가 명시적으로 있는 경우만 렌더링 (의도 파악 완료된 것만)
        text_objects = [
            obj for obj in normalized_data.objects 
            if obj.get("type") == "text_block" and obj.get("content")
        ]
        
        if text_objects:
            print(f"\n   📝 {len(text_objects)}개 텍스트 오브젝트 발견 (렌더링 예정)")
            for text_obj in text_objects:
                print(f"      - '{text_obj.get('content')}' ({text_obj.get('id')})")
        
        # Step 4: Generation Engine
        await self._emit_event(event_callback, "step_started", "step4_generation", {
            "message": "Image Generation 시작",
            "mode": "draft" if draft_mode else "final"
        })
        print("\n⏳ Step 4: Image Generation (Imagen)...")
        if draft_mode:
            images = await self.generation_engine.generate_draft(
                spec=generation_spec,
                width=512,
                height=512,
                text_objects=text_objects if text_objects else None
            )
            print(f"   ✅ Draft 이미지 {len(images)}개 생성 완료")
        else:
            images = await self.generation_engine.generate_final(
                spec=generation_spec,
                width=normalized_data.width,
                height=normalized_data.height,
                text_objects=text_objects if text_objects else None
            )
            print(f"   ✅ Final 이미지 {len(images)}개 생성 완료")
        
        await self._emit_event(event_callback, "step_completed", "step4_generation", {
            "message": "Image Generation 완료",
            "image_count": len(images),
            "mode": "draft" if draft_mode else "final"
        })
        
        # Step 5: Critic & Auto-Refinement (TODO: 향후 구현)
        # 현재는 생성된 이미지를 그대로 반환
        
        # 히스토리 데이터 구성
        history = {
            "step0_preprocessing": {
                "canvas_size": f"{normalized_data.width}x{normalized_data.height}",
                "aspect_ratio": normalized_data.aspect_ratio,
                "object_count": len(normalized_data.objects),
                "warnings": [w.model_dump() for w in normalized_data.warnings]
            },
            "step2_prompt_director": {
                "input_objects": [{"id": obj["id"], "prompt": obj["prompt"]} for obj in normalized_data.objects],
                "brand_tone": brand_tone,
                "directed_prompts": [dp.model_dump() for dp in directed_prompts]
            },
            "step3_global_director": {
                "generation_spec": generation_spec.model_dump(),
                "final_prompt": generation_spec.prompt,
                "negative_prompt": generation_spec.negative_prompt,
                "aspect_ratio": generation_spec.aspect_ratio,
                "sample_count": generation_spec.sample_count
            },
            "step4_generation": {
                "mode": "draft" if draft_mode else "final",
                "image_count": len(images),
                "width": 512 if draft_mode else normalized_data.width,
                "height": 512 if draft_mode else normalized_data.height
            }
        }
        
        result = {
            "images": images,
            "spec": generation_spec.model_dump(),
            "warnings": [w.model_dump() for w in normalized_data.warnings],
            "draft_mode": draft_mode,
            "history": history
        }
        
        await self._emit_event(event_callback, "pipeline_completed", "all", {
            "message": "파이프라인 완료",
            "image_count": len(images)
        })
        
        return result


# 전역 오케스트레이터 인스턴스
orchestrator = PipelineOrchestrator()

