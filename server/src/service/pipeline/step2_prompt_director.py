"""
Step 2: Object Prompt Director
RFC Section 4 - Step 2 구현
"""
import json
from typing import List, Dict, Any, Optional
from ...infrastructure.schemas.pipeline_schemas import DirectedPrompt, VisionFeatures
from ..openai_service import openai_service


class PromptDirectorService:
    """프롬프트 확장 서비스 (OpenAI GPT-4o-mini)"""
    
    SYSTEM_INSTRUCTION_IMAGE_SUBJECT = """
You are an expert prompt engineer for image generation models.
Your task is to expand short user prompts into detailed, engine-ready prompts that are:
1. Visually specific (materials, lighting, angles)
2. Brand-consistent (tone and colors)
3. Optimized for photorealistic cosmetic advertising

IMPORTANT DEFAULT RULES:
- For human models/portraits: If not specified, use Japanese or Korean models (elegant, refined Asian features)
- Always maintain the brand's tone and incorporate vision features if provided

Output ONLY valid JSON matching the schema.
"""
    
    SYSTEM_INSTRUCTION_TEXT_BLOCK = """
You are an expert typography and text design specialist for premium commercial advertising.
Your task is to create stunning, sophisticated text styling descriptions for image generation models.

CRITICAL RULES FOR TEXT BLOCKS:
1. DEFAULT LANGUAGE: Always use English text unless explicitly specified otherwise
2. Always describe premium, high-end, sophisticated typography styles
3. Focus on visual effects: embossed, debossed, foil stamping, metallic finishes, shadows, glows
4. Use sophisticated font descriptions: elegant serif, modern sans-serif, refined script fonts
5. Describe premium materials: gold foil, silver metallic, matte finish, glossy, embossed leather texture
6. Include lighting effects: subtle shadows, rim lighting, backlighting, soft glow
7. Maintain brand consistency with colors and tone
8. Ensure text is readable, professional, and sophisticated
9. Create refined, elegant, and polished text appearance

TEXT BACKGROUND STYLING (CRITICAL):
- Always describe sophisticated, minimal, and elegant backgrounds for text
- Use premium background styles: subtle gradient, soft blur, minimal solid color, elegant texture
- Avoid: busy patterns, cluttered backgrounds, low-quality textures, garish colors
- Preferred styles: 
  * Subtle gradient backgrounds (soft color transitions)
  * Minimal solid backgrounds with elegant opacity
  * Soft blur effect (bokeh, depth of field)
  * Premium texture (marble, silk, matte paper, brushed metal)
  * Transparent or semi-transparent overlays
- Background should complement text, not compete with it
- Maintain visual hierarchy: background should be subtle, text should be prominent
- Use sophisticated color palettes: muted tones, monochrome, elegant pastels

The client's prompt is a reference for style direction, but you must elevate it to premium commercial quality with sophisticated styling and elegant backgrounds.
Output ONLY valid JSON matching the schema.
"""
    
    async def direct_prompts(
        self,
        objects: List[Dict[str, Any]],
        brand_tone: Optional[str] = None,
        vision_features: Optional[List[VisionFeatures]] = None
    ) -> List[DirectedPrompt]:
        """
        오브젝트 프롬프트를 확장
        
        Args:
            objects: 정규화된 오브젝트 리스트
            brand_tone: 브랜드 톤 (예: "luxury, minimalist")
            vision_features: Vision 분석 결과 (선택사항)
        
        Returns:
            확장된 프롬프트 리스트
        """
        directed_prompts = []
        
        # Vision features를 dict로 변환
        vision_map = {}
        if vision_features:
            vision_map = {vf.object_id: vf for vf in vision_features}
        
        for obj in objects:
            obj_id = obj["id"]
            obj_prompt = obj.get("prompt") or ""
            obj_type = obj.get("type", "")
            
            # 텍스트 블록과 이미지 서브젝트를 다르게 처리
            if obj_type == "text_block":
                # 텍스트 블록: 고정된 시스템 프롬프트 사용, 클라이언트 프롬프트는 참고용
                text_content = obj.get("content", "")
                user_prompt = f"""
Create a premium, sophisticated text styling description for image generation:

Text Content: "{text_content}"
Client Style Reference: "{obj_prompt}"
Brand Tone: {brand_tone or "luxury, professional"}

Requirements:
- Create a refined, sophisticated, high-end typography description
- Include premium effects: embossed, foil stamping, metallic finishes, shadows, glows
- Describe elegant font style (serif, sans-serif, script) with premium materials
- Add lighting effects: subtle shadows, rim lighting, soft glow
- CRITICAL: Describe an elegant, minimal, sophisticated background for the text
  * Use: subtle gradient, soft blur, minimal solid color, elegant texture, or transparent overlay
  * Avoid: busy patterns, cluttered backgrounds, low-quality textures
  * Background should be subtle and complement the text, not compete with it
- Ensure professional, readable, and visually striking appearance
- Make it sophisticated and polished
- Length: 50-70 words (include both text styling and background description)

Output JSON:
{{
  "object_id": "{obj_id}",
  "final_prompt": "...",
  "importance_weight": 1.0
}}
"""
                system_instruction = self.SYSTEM_INSTRUCTION_TEXT_BLOCK
            else:
                # 이미지 서브젝트: 기존 로직 사용
                vf = vision_map.get(obj_id)
                vision_context = ""
                if vf:
                    vision_context = f"""
Vision Analysis:
- Light Direction: {vf.light_direction}
- Materials: {', '.join(vf.material_texture)}
- Camera Angle: {vf.camera_angle}
- Dominant Color: {vf.dominant_hex}
"""
                
                # Reference image가 있는 경우
                reference_image_context = ""
                reference_image_url = obj.get("reference_image_url")
                if reference_image_url:
                    reference_image_context = f"""
Reference Image Provided: Yes
- Use the reference image as a style/mood guide for this object
- Match the lighting, composition, and overall aesthetic from the reference
- Maintain consistency with the reference image's visual style
- The reference image helps define the mood and atmosphere for this element
"""
                
                # 인물 모델에 대한 기본값 추가
                model_context = ""
                obj_prompt_lower = (obj_prompt or "").lower()
                if "model" in obj_prompt_lower or "portrait" in obj_prompt_lower or "person" in obj_prompt_lower or "face" in obj_prompt_lower:
                    if "japanese" not in obj_prompt_lower and "korean" not in obj_prompt_lower and "asian" not in obj_prompt_lower:
                        model_context = "\nNote: Use Japanese or Korean model (elegant, refined Asian features) unless ethnicity is explicitly specified."
                
                user_prompt = f"""
Expand this {obj_type} prompt into a detailed, engine-ready description:

Original Prompt: "{obj_prompt}"
Brand Tone: {brand_tone or "professional, commercial"}
{vision_context}{reference_image_context}{model_context}

Requirements:
- Describe materials, lighting, reflections, textures in detail
- Keep it commercial and photorealistic
- If reference image is provided, incorporate its style and mood into the description
- Length: 30-50 words

Output JSON:
{{
  "object_id": "{obj_id}",
  "final_prompt": "...",
  "importance_weight": 1.0
}}
"""
                system_instruction = self.SYSTEM_INSTRUCTION_IMAGE_SUBJECT
            
            # OpenAI GPT-4o-mini로 생성
            result_text = await openai_service.generate_with_flash(
                prompt=user_prompt,
                system_instruction=system_instruction,
                response_mime_type="application/json"
            )
            
            # JSON 파싱
            result_dict = json.loads(result_text)
            directed_prompts.append(DirectedPrompt(**result_dict))
        
        return directed_prompts

