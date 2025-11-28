"""
Step 4: Generation Engine
RFC Section 4 - Step 4 구현
이미지: Gemini 3 Image Native
동영상: Vertex AI Veo
"""
from typing import List, Optional, Dict, Any, Union
from ...infrastructure.schemas.pipeline_schemas import GenerationSpec
from ..image_service import image_service
from ..video_service import video_service
from ..text_overlay_service import text_overlay_service
from ..prompt_analyzer_service import prompt_analyzer_service


class GenerationEngineService:
    """미디어 생성 엔진 서비스 (이미지 & 동영상)"""
    
    def __init__(self):
        self.draft_sample_count = 2
        self.final_sample_count = 4
    
    async def generate_draft(
        self,
        spec: GenerationSpec,
        width: int = 512,
        height: int = 512,
        text_objects: Optional[List[Dict[str, Any]]] = None
    ) -> List[bytes]:
        """
        Draft 이미지 생성 (빠른 확인용)
        
        Args:
            spec: 생성 스펙
            width: 이미지 너비 (Draft용 작게)
            height: 이미지 높이
            text_objects: text_block 오브젝트 리스트 (텍스트 오버레이용)
        
        Returns:
            생성된 이미지 바이트 리스트
        """
        # 프롬프트 분석하여 최적 파라미터 추천
        has_text_overlay = bool(text_objects)
        analysis = await prompt_analyzer_service.analyze_prompt(
            prompt=spec.prompt,
            negative_prompt=spec.negative_prompt,
            has_text_overlay=has_text_overlay
        )
        
        # Draft는 항상 빠른 생성을 위해 steps 제한
        recommended_steps = 20
        
        # Reference images가 있으면 프롬프트에 반영
        enhanced_prompt = spec.prompt
        if spec.reference_images:
            reference_context = "\n\nReference Images: Use the provided reference images as style and mood guides."
            enhanced_prompt = spec.prompt + reference_context
        
        # Draft는 sample_count를 줄여서 빠르게 생성
        images = await image_service.generate(
            prompt=enhanced_prompt,
            negative_prompt=spec.negative_prompt,
            width=width,
            height=height,
            num_images=self.draft_sample_count,
            guidance_scale=analysis["guidance_scale"],
            num_inference_steps=recommended_steps,
            reference_images=spec.reference_images if spec.reference_images else None,
        )
        
        # 텍스트 오버레이 적용
        if text_objects:
            images = text_overlay_service.overlay_text_on_images(
                images=images,
                text_objects=text_objects,
                canvas_width=width,
                canvas_height=height
            )
        
        return images
    
    async def generate_final(
        self,
        spec: GenerationSpec,
        width: int,
        height: int,
        seed: Optional[int] = None,
        text_objects: Optional[List[Dict[str, Any]]] = None
    ) -> Union[List[bytes], Dict[str, Any]]:
        """
        Final 고품질 미디어 생성 (이미지 또는 동영상)
        
        Args:
            spec: 생성 스펙
            width: 최종 미디어 너비
            height: 최종 미디어 높이
            seed: 시드 (재현성)
            text_objects: text_block 오브젝트 리스트 (텍스트 오버레이용)
        
        Returns:
            이미지: 생성된 이미지 바이트 리스트
            동영상: {"type": "video", "data": bytes, "format": "mp4"}
        """
        # 미디어 타입 감지
        media_type = await prompt_analyzer_service.detect_media_type(spec.prompt)
        
        # 동영상 생성
        if media_type == "video":
            return await self._generate_video(
                spec=spec,
                width=width,
                height=height,
                seed=seed
            )
        
        # 이미지 생성 (기존 로직)
        # 프롬프트 분석하여 최적 파라미터 추천
        has_text_overlay = bool(text_objects)
        analysis = await prompt_analyzer_service.analyze_prompt(
            prompt=spec.prompt,
            negative_prompt=spec.negative_prompt,
            has_text_overlay=has_text_overlay
        )
        
        # 복잡도에 따른 추천 steps 수
        recommended_steps = prompt_analyzer_service.get_recommended_steps(
            complexity=analysis["complexity"],
            is_draft=False
        )
        
        print(f"\n[GenerationEngine] 최적화된 파라미터 적용:")
        print(f"  - Media Type: IMAGE")
        print(f"  - Guidance Scale: {analysis['guidance_scale']} (분석 기반)")
        print(f"  - Inference Steps: {recommended_steps} (복잡도: {analysis['complexity']})")
        
        # Reference images가 있으면 프롬프트에 반영
        enhanced_prompt = spec.prompt
        if spec.reference_images:
            reference_context = "\n\nReference Images: Use the provided reference images as style and mood guides. Match the lighting, composition, and aesthetic from the references while maintaining the described scene."
            enhanced_prompt = spec.prompt + reference_context
            print(f"\n[GenerationEngine] {len(spec.reference_images)}개 reference image 사용")
            for ref_img in spec.reference_images:
                print(f"  - Reference ID {ref_img.reference_id}: {ref_img.reference_type} (strength: {ref_img.strength})")
        
        # Vertex AI 최대 샘플 개수 제한 (최대 4개)
        sample_count = min(spec.sample_count, 4)
        if spec.sample_count > 4:
            print(f"[GenerationEngine] Warning: sample_count가 {spec.sample_count}개로 설정되었지만, Vertex AI 최대 제한은 4개입니다. 4개로 제한합니다.")
        
        images = await image_service.generate(
            prompt=enhanced_prompt,
            negative_prompt=spec.negative_prompt,
            width=width,
            height=height,
            num_images=sample_count,
            guidance_scale=analysis["guidance_scale"],
            num_inference_steps=recommended_steps,
            seed=seed,
            reference_images=spec.reference_images if spec.reference_images else None,
        )
        
        # 텍스트 오버레이 적용
        if text_objects:
            images = text_overlay_service.overlay_text_on_images(
                images=images,
                text_objects=text_objects,
                canvas_width=width,
                canvas_height=height
            )
        
        return images
    
    async def _generate_video(
        self,
        spec: GenerationSpec,
        width: int,
        height: int,
        seed: Optional[int] = None
    ) -> Dict[str, Any]:
        """
        동영상 생성
        
        Args:
            spec: 생성 스펙
            width: 동영상 너비
            height: 동영상 높이
            seed: 시드
        
        Returns:
            동영상 정보 딕셔너리
        """
        print(f"\n[GenerationEngine] 동영상 생성 시작:")
        print(f"  - Media Type: VIDEO")
        print(f"  - Resolution: {width}x{height}")
        print(f"  - Prompt: {spec.prompt[:100]}...")
        
        # 동영상 생성 (기본 5초)
        video_bytes = await video_service.generate(
            prompt=spec.prompt,
            negative_prompt=spec.negative_prompt,
            width=width,
            height=height,
            seed=seed
        )
        
        return {
            "type": "video",
            "data": video_bytes,
            "format": "mp4"
        }

