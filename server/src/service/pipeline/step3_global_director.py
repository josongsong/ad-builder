"""
Step 3: Global Director & Layout Compiler
RFC Section 4 - Step 3 구현
"""
import json
from typing import List, Dict, Any
from ...infrastructure.schemas.pipeline_schemas import (
    DirectedPrompt,
    GenerationSpec,
    ReferenceImage,
    TextPrompt
)
from ..openai_service import openai_service


class GlobalDirectorService:
    """전역 디렉터 및 레이아웃 컴파일러 (OpenAI GPT-4o)"""
    
    SYSTEM_INSTRUCTION = """
You are a master art director for commercial beauty advertising.
Your task is to combine individual object prompts with their spatial positions into a structured, professional scene description.

CRITICAL REQUIREMENTS:
1. Structure the final prompt into clear sections: [Scene Setup], [Model], [Product], [Brand Text (Primary)], [Headline Text (Secondary)], [Lighting Details], [Composition Rules], [Quality]
2. Use the global prompt as the base for [Scene Setup]
3. Categorize objects by type and role:
   - image_subject with role "model" → [Model] section
   - image_subject with role "product" or highest z_index → [Product] section
   - text_block with higher weight/importance → [Brand Text (Primary)]
   - text_block with lower weight → [Headline Text (Secondary)]
4. Extract lighting information from prompts → [Lighting Details]
5. Convert spatial positions to composition rules → [Composition Rules]
6. Always include [Quality] section with professional standards
7. Use bullet points (-) for each item within sections
8. Maintain spatial hierarchy: lower z_index = background, higher z_index = foreground

Position Guidelines:
- Objects with lower y values are positioned higher/top of image
- Objects with higher y values are positioned lower/bottom of image
- Objects with lower x values are positioned left
- Objects with higher x values are positioned right
- z_index determines layering (lower = behind, higher = in front)

Output ONLY valid JSON matching the schema. The prompt field should contain the structured prompt with all sections.
"""
    
    async def compile_scene(
        self,
        directed_prompts: List[DirectedPrompt],
        canvas_width: int,
        canvas_height: int,
        global_prompt: str,
        negative_prompt: str,
        objects: List[Dict[str, Any]],
        aspect_ratio: str
    ) -> GenerationSpec:
        """
        개별 프롬프트를 하나의 장면으로 통합
        
        Args:
            directed_prompts: 확장된 오브젝트 프롬프트
            canvas_width: 캔버스 너비
            canvas_height: 캔버스 높이
            global_prompt: 전역 프롬프트
            negative_prompt: 네거티브 프롬프트
            objects: 정규화된 오브젝트 리스트
            aspect_ratio: 종횡비
        
        Returns:
            최종 생성 스펙
        """
        # 오브젝트를 z_index로 정렬 (낮은 것이 뒤)
        sorted_objects = sorted(objects, key=lambda x: x["z_index"])
        
        # Directed prompts를 dict로 변환
        prompt_map = {dp.object_id: dp for dp in directed_prompts}
        
        # 위치 정보를 포함한 객체 리스트 구성
        positioned_objects = []
        reference_images = []
        text_prompts = []
        
        for obj in sorted_objects:
            obj_id = obj["id"]
            obj_type = obj["type"]
            directed = prompt_map.get(obj_id)
            
            if not directed:
                continue
            
            # 위치 정보 추출
            bbox = obj.get("bbox", {})
            normalized_bbox = obj.get("normalized_bbox", {})
            
            # 정규화된 좌표 사용 (0.0 ~ 1.0)
            x_norm = normalized_bbox.get("x_norm", bbox.get("x", 0) / canvas_width)
            y_norm = normalized_bbox.get("y_norm", bbox.get("y", 0) / canvas_height)
            w_norm = normalized_bbox.get("w_norm", bbox.get("w", 0) / canvas_width)
            h_norm = normalized_bbox.get("h_norm", bbox.get("h", 0) / canvas_height)
            
            # 위치 설명 생성
            position_desc = self._describe_position(x_norm, y_norm, w_norm, h_norm, canvas_width, canvas_height)
            
            positioned_objects.append({
                "id": obj_id,
                "type": obj_type,
                "role": obj.get("role", ""),
                "position": position_desc,
                "z_index": obj["z_index"],
                "prompt": directed.final_prompt,
                "original_prompt": obj.get("prompt", ""),  # 클라이언트 원본 프롬프트
                "x_norm": x_norm,
                "y_norm": y_norm,
                "w_norm": w_norm,
                "h_norm": h_norm,
            })
            
            if obj_type == "image_subject":
                # Reference image 추가
                if obj.get("reference_image_url"):
                    reference_images.append(ReferenceImage(
                        input_image=obj["reference_image_url"],
                        reference_type="subject",
                        reference_id=len(reference_images) + 1,
                        strength=obj.get("subject_strength", 0.8)
                    ))
            
            elif obj_type == "text_block":
                # Text prompt 추가
                if obj.get("content"):
                    text_prompts.append(TextPrompt(
                        text=obj["content"],
                        weight=directed.importance_weight
                    ))
        
        # 객체들을 role과 type에 따라 분류
        model_objects = []
        product_objects = []
        brand_texts = []
        headline_texts = []
        other_objects = []
        
        for obj in positioned_objects:
            obj_role = (obj.get("role") or "").lower()
            obj_type = obj.get("type", "")
            
            if obj_type == "text_block":
                # 텍스트 블록: weight나 위치에 따라 Primary/Secondary 구분
                weight = next((dp.importance_weight for dp in directed_prompts if dp.object_id == obj["id"]), 1.0)
                y_norm = obj.get("y_norm", 0.5)
                
                # 상단에 있고 weight가 높으면 Primary, 그 외는 Secondary
                if y_norm < 0.4 and weight >= 1.0:
                    brand_texts.append(obj)
                else:
                    headline_texts.append(obj)
            elif obj_role == "model" or "model" in (obj.get("prompt") or "").lower():
                model_objects.append(obj)
            elif obj_type == "image_subject":
                # Product: role이 "product"이거나 가장 높은 z_index를 가진 image_subject
                image_subjects = [o for o in positioned_objects if o["type"] == "image_subject" and o["id"] != obj["id"]]
                max_z = max((o["z_index"] for o in image_subjects), default=0) if image_subjects else 0
                if obj_role == "product" or obj["z_index"] >= max_z:
                    product_objects.append(obj)
                else:
                    other_objects.append(obj)
            else:
                other_objects.append(obj)
        
        # 구조화된 객체 설명 생성
        scene_setup = global_prompt
        model_description = "\n".join([
            f"- {obj['prompt']}\n- Position: {obj['position']}"
            for obj in model_objects
        ]) if model_objects else "- (No model specified)"
        
        product_description = "\n".join([
            f"- {obj['prompt']}\n- Position: {obj['position']}"
            for obj in product_objects
        ]) if product_objects else "- (No product specified)"
        
        brand_text_description = "\n".join([
            f"- Content: \"{next((o.get('content', '') for o in objects if o['id'] == obj['id']), '')}\"\n- Style: {obj['prompt']}\n- Position: {obj['position']}\n- Background: elegant, minimal, sophisticated (subtle gradient, soft blur, or minimal solid)"
            for obj in brand_texts
        ]) if brand_texts else "- (No brand text specified)"
        
        headline_text_description = "\n".join([
            f"- Content: \"{next((o.get('content', '') for o in objects if o['id'] == obj['id']), '')}\"\n- Style: {obj['prompt']}\n- Position: {obj['position']}\n- Background: refined, minimal, complementary (subtle texture, soft overlay, or elegant transparency)"
            for obj in headline_texts
        ]) if headline_texts else "- (No headline text specified)"
        
        user_prompt = f"""
Create a structured commercial beauty photograph description following this exact format:

[Scene Setup]
{scene_setup}

[Model]
{model_description}

[Product]
{product_description}

[Brand Text (Primary)]
{brand_text_description}
- Ensure text backgrounds are sophisticated and minimal: subtle gradients, soft blur effects, elegant textures, or refined solid colors
- Avoid busy patterns, cluttered backgrounds, or low-quality textures
- Background should complement text, not compete with it

[Headline Text (Secondary)]
{headline_text_description}
- Maintain elegant, minimal background styling consistent with brand text
- Use sophisticated color palettes: muted tones, monochrome, elegant pastels
- Ensure visual hierarchy: background subtle, text prominent

[Lighting Details]
- Extract lighting information from the scene setup and object prompts
- Describe key light, fill light, rim light, and overall lighting mood
- Include beauty lighting specifics if mentioned
- Ensure text areas have appropriate lighting for readability and sophistication

[Composition Rules]
- Model position: {model_objects[0]['position'] if model_objects else 'Not specified'}
- Product position: {product_objects[0]['position'] if product_objects else 'Not specified'}
- Text zones: {', '.join([obj['position'] for obj in brand_texts + headline_texts]) if brand_texts or headline_texts else 'Not specified'}
- Maintain spatial hierarchy based on z_index
- Ensure non-overlapping text zones
- Maintain negative space around brand name
- Text backgrounds should integrate seamlessly with overall scene composition

[Quality]
- Ultra high-resolution
- Editorial beauty grade
- Realistic textures, clean skin, premium product shine
- Professional commercial beauty advertisement look

Requirements:
- Follow the exact section structure shown above
- Use bullet points (-) for each item within sections
- Integrate all elements naturally into one cohesive photograph
- Ensure the main product is prominent and not occluded
- Maintain professional beauty advertising aesthetic

Output JSON:
{{
  "model_version": "gemini-3-pro-image",
  "prompt": "[Scene Setup]\\n...\\n[Model]\\n...\\n[Product]\\n...\\n[Brand Text (Primary)]\\n...\\n[Headline Text (Secondary)]\\n...\\n[Lighting Details]\\n...\\n[Composition Rules]\\n...\\n[Quality]\\n...",
  "negative_prompt": "{negative_prompt}",
  "aspect_ratio": "{aspect_ratio}",
  "sample_count": 5
}}
"""
        
        result_text = await openai_service.generate_with_pro(
            prompt=user_prompt,
            system_instruction=self.SYSTEM_INSTRUCTION,
            response_mime_type="application/json"
        )
        
        # JSON 파싱 및 추가 필드 삽입
        spec_dict = json.loads(result_text)
        spec_dict["reference_images"] = [ri.model_dump() for ri in reference_images]
        spec_dict["text_prompts"] = [tp.model_dump() for tp in text_prompts]
        
        return GenerationSpec(**spec_dict)
    
    def _describe_position(self, x_norm: float, y_norm: float, w_norm: float, h_norm: float, 
                          canvas_width: int, canvas_height: int) -> str:
        """
        정규화된 좌표를 기반으로 위치 설명 생성
        
        Args:
            x_norm: 정규화된 x 좌표 (0.0 ~ 1.0)
            y_norm: 정규화된 y 좌표 (0.0 ~ 1.0)
            w_norm: 정규화된 너비 (0.0 ~ 1.0)
            h_norm: 정규화된 높이 (0.0 ~ 1.0)
            canvas_width: 캔버스 너비
            canvas_height: 캔버스 높이
        
        Returns:
            위치 설명 문자열
        """
        # 수평 위치
        if x_norm < 0.3:
            h_pos = "left"
        elif x_norm > 0.7:
            h_pos = "right"
        else:
            h_pos = "center"
        
        # 수직 위치
        if y_norm < 0.3:
            v_pos = "top"
        elif y_norm > 0.7:
            v_pos = "bottom"
        else:
            v_pos = "center"
        
        # 크기
        area = w_norm * h_norm
        if area > 0.3:
            size_desc = "large"
        elif area < 0.1:
            size_desc = "small"
        else:
            size_desc = "medium"
        
        # z_index는 별도로 전달되므로 여기서는 위치만
        if h_pos == "center" and v_pos == "center":
            return f"centered, {size_desc} size"
        elif h_pos == "center":
            return f"{v_pos} center, {size_desc} size"
        elif v_pos == "center":
            return f"{h_pos} side, {size_desc} size"
        else:
            return f"{v_pos} {h_pos}, {size_desc} size"

