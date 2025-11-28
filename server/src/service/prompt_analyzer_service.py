"""
프롬프트 분석 서비스
최종 프롬프트의 의도를 파악하여 적절한 이미지 생성 파라미터 추천
"""
from typing import Dict, Any
from .openai_service import openai_service


class PromptAnalyzerService:
    """프롬프트 분석 서비스"""
    
    SYSTEM_INSTRUCTION = """
You are an expert at analyzing image generation prompts and recommending optimal parameters for image generation models.

Your task is to analyze the given prompt and determine the appropriate generation parameters:
- guidance_scale: How closely the model should follow the prompt (7.0-9.0 range)
- complexity: Scene complexity level (simple, moderate, complex)
- scene_type: Type of scene (product, portrait, landscape, commercial, etc.)
- text_emphasis: Whether text is a major component (will be overlaid separately)

Guidelines:
- Complex scenes with multiple objects, people, or detailed compositions → higher guidance_scale (8.0-9.0)
- Simple product shots or minimal compositions → moderate guidance_scale (7.0-7.5)
- Scenes with many text elements (text will be overlaid) → lower guidance_scale (7.0-7.5)
- Portrait or human subjects → higher guidance_scale (8.0-8.5)
- Commercial/advertising photography → moderate-high guidance_scale (7.5-8.5)
- Detailed textures, materials, lighting → higher guidance_scale (8.0-9.0)

Output ONLY valid JSON matching the schema.
"""
    
    async def detect_media_type(self, prompt: str) -> str:
        """
        프롬프트 의도를 분석하여 미디어 타입 감지 (이미지 vs 동영상)
        
        Args:
            prompt: 프롬프트
        
        Returns:
            "image" 또는 "video"
        """
        detection_prompt = f"""
Analyze this prompt and determine if the user intends to create a VIDEO or an IMAGE.

Indicators for VIDEO:
- Motion/movement words: "moving", "walking", "running", "flowing", "animated"
- Temporal words: "sequence", "over time", "transition", "evolving"
- Video-specific terms: "video", "animation", "motion graphics", "cinematic"
- Action descriptions: "person dancing", "car driving", "waves crashing"

Indicators for IMAGE:
- Static scene descriptions
- Single moment captures
- Product photography
- Portraits without action
- "still", "static", "frozen"

[Prompt]:
{prompt}

Output ONLY "video" or "image" (lowercase, no quotes).
"""
        
        try:
            result = await openai_service.generate_with_flash(
                prompt=detection_prompt,
                system_instruction="You are an expert at analyzing prompts to detect if they describe static images or videos with motion."
            )
            
            media_type = result.strip().lower()
            if media_type not in ["image", "video"]:
                print(f"[PromptAnalyzer] 예상치 못한 미디어 타입: {media_type}, 기본값 'image' 사용")
                return "image"
            
            print(f"[PromptAnalyzer] 미디어 타입 감지: {media_type}")
            return media_type
            
        except Exception as e:
            print(f"[PromptAnalyzer] 미디어 타입 감지 실패, 기본값 'image' 사용: {e}")
            return "image"
    
    async def analyze_prompt(
        self,
        prompt: str,
        negative_prompt: str = None,
        has_text_overlay: bool = False
    ) -> Dict[str, Any]:
        """
        프롬프트를 분석하여 최적의 생성 파라미터 추천
        
        Args:
            prompt: 이미지 생성 프롬프트
            negative_prompt: 네거티브 프롬프트
            has_text_overlay: 텍스트 오버레이가 있는지 여부
        
        Returns:
            추천 파라미터 딕셔너리
        """
        user_prompt = f"""
Analyze this image generation prompt and recommend optimal parameters:

[Prompt]:
{prompt}

[Negative Prompt]:
{negative_prompt or "None"}

[Text Overlay]:
{"Yes - text will be overlaid separately" if has_text_overlay else "No - text should be generated in image"}

Output JSON:
{{
  "guidance_scale": 7.5,
  "complexity": "moderate",
  "scene_type": "commercial",
  "text_emphasis": false,
  "reasoning": "Brief explanation of the recommendation"
}}
"""
        
        try:
            result_text = await openai_service.generate_with_flash(
                prompt=user_prompt,
                system_instruction=self.SYSTEM_INSTRUCTION,
                response_mime_type="application/json"
            )
            
            import json
            analysis = json.loads(result_text)
            
            # 기본값 보장
            if "guidance_scale" not in analysis:
                analysis["guidance_scale"] = 7.5
            else:
                # 범위 제한 (7.0-9.0)
                analysis["guidance_scale"] = max(7.0, min(9.0, float(analysis["guidance_scale"])))
            
            if "complexity" not in analysis:
                analysis["complexity"] = "moderate"
            
            if "scene_type" not in analysis:
                analysis["scene_type"] = "commercial"
            
            print(f"[PromptAnalyzer] 분석 완료:")
            print(f"  - Guidance Scale: {analysis['guidance_scale']}")
            print(f"  - Complexity: {analysis['complexity']}")
            print(f"  - Scene Type: {analysis['scene_type']}")
            if analysis.get('reasoning'):
                print(f"  - Reasoning: {analysis['reasoning']}")
            
            return analysis
            
        except Exception as e:
            print(f"[PromptAnalyzer] 분석 실패, 기본값 사용: {e}")
            # 기본값 반환
            return {
                "guidance_scale": 7.5,
                "complexity": "moderate",
                "scene_type": "commercial",
                "text_emphasis": has_text_overlay,
                "reasoning": "Analysis failed, using defaults"
            }
    
    def get_recommended_steps(self, complexity: str, is_draft: bool = False) -> int:
        """
        복잡도에 따른 추천 inference steps 수
        
        Args:
            complexity: 복잡도 레벨 (simple, moderate, complex)
            is_draft: Draft 모드 여부
        
        Returns:
            추천 steps 수
        """
        if is_draft:
            # Draft는 항상 적은 steps
            return 20
        
        # Final 모드
        steps_map = {
            "simple": 25,
            "moderate": 30,
            "complex": 35
        }
        
        return steps_map.get(complexity.lower(), 30)


# 전역 프롬프트 분석 서비스 인스턴스
prompt_analyzer_service = PromptAnalyzerService()

