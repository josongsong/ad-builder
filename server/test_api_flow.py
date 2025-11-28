"""
API 전체 흐름 테스트 (페이로드 → 파이프라인 → 결과)
"""
import sys
import json
sys.path.insert(0, '/Users/josongmin/Documents/jo-codes/hackertone/core/server')

from src.infrastructure.schemas.canvas_input import CanvasInput
from src.infrastructure.schemas.photoshot import PhotoShotGenerateRequest
from src.service.pipeline.step0_preprocessor import PreprocessorService
# from src.service.pipeline.step2_prompt_director import PromptDirectorService
# from src.service.pipeline.step3_global_director import GlobalDirectorService


# RFC 예시 페이로드 (프론트엔드에서 전송할 데이터)
REQUEST_PAYLOAD = {
    "canvas": {
        "id": "canvas_001",
        "width": 1080,
        "height": 1920,
        "aspect_ratio": "9:16",
        "global_prompt": "summer luxury cosmetic hero image, tropical vibes, beach background",
        "negative_prompt": "low quality, distorted bottle, unreadable text, dark shadows, blur"
    },
    "objects": [
        {
            "id": "obj_product_main",
            "type": "image_subject",
            "role": "focus",
            "bbox": {"x": 120, "y": 500, "w": 840, "h": 1000},
            "z_index": 10,
            "prompt": "cosmetic serum bottle, clear glass, water droplets on surface",
            "subject_strength": 0.95
        },
        {
            "id": "obj_text_headline",
            "type": "text_block",
            "role": "headline",
            "bbox": {"x": 100, "y": 200, "w": 880, "h": 150},
            "z_index": 20,
            "prompt": "hydrating text, elegant serif font, gold foil texture",
            "content": "AQUA SERUM",
            "copy_fixed": True
        }
    ],
    "brand_profile": {
        "id": "brand_x",
        "tone": "luxury, minimalist",
        "primary_colors": ["#FFD700", "#FFFFFF"]
    }
}


def print_section(title):
    """섹션 구분선 출력"""
    print("\n" + "=" * 100)
    print(f"  {title}")
    print("=" * 100 + "\n")


def print_json(data, max_length=500):
    """JSON 데이터 예쁘게 출력"""
    json_str = json.dumps(data, indent=2, ensure_ascii=False)
    if len(json_str) > max_length:
        lines = json_str.split('\n')
        truncated = '\n'.join(lines[:20])
        print(truncated)
        print(f"\n... (총 {len(lines)}줄 중 20줄만 표시)")
    else:
        print(json_str)


def test_api_flow():
    """API 전체 흐름 테스트"""
    
    print_section("📋 REQUEST PAYLOAD (프론트엔드 → 서버)")
    print_json(REQUEST_PAYLOAD)
    
    # Step 0: CanvasInput 파싱
    print_section("🔍 Step 0: Request Validation & Normalization")
    
    try:
        canvas_input = CanvasInput(**REQUEST_PAYLOAD)
        print("✅ CanvasInput 스키마 검증 성공")
        print(f"\n📊 파싱된 데이터:")
        print(f"  - Canvas: {canvas_input.canvas.width}x{canvas_input.canvas.height} ({canvas_input.canvas.aspect_ratio})")
        print(f"  - Global Prompt: '{canvas_input.canvas.global_prompt[:50]}...'")
        print(f"  - Objects: {len(canvas_input.objects)}개")
        for obj in canvas_input.objects:
            print(f"    • {obj.id} ({obj.type}): {obj.bbox.w}x{obj.bbox.h}px @ ({obj.bbox.x}, {obj.bbox.y})")
        print(f"  - Brand: {canvas_input.brand_profile.tone}")
        
    except Exception as e:
        print(f"❌ 검증 실패: {e}")
        return
    
    # Step 0: Preprocessing
    print_section("⚙️  Step 0: Preprocessing & Validation")
    
    preprocessor = PreprocessorService()
    normalized = preprocessor.normalize_and_validate(canvas_input)
    
    print(f"✅ 정규화 완료")
    print(f"\n📐 정규화된 데이터:")
    print(f"  - Canvas ID: {normalized.canvas_id}")
    print(f"  - Aspect Ratio: {normalized.aspect_ratio}")
    print(f"  - Objects: {len(normalized.objects)}개\n")
    
    for obj in normalized.objects:
        bbox = obj['normalized_bbox']
        area_pct = bbox['w_norm'] * bbox['h_norm'] * 100
        print(f"  [{obj['id']}]")
        print(f"    원본:   ({bbox['x_px']:4d}, {bbox['y_px']:4d}) {bbox['w_px']:4d}x{bbox['h_px']:4d} px")
        print(f"    정규화: ({bbox['x_norm']:.3f}, {bbox['y_norm']:.3f}) {bbox['w_norm']:.3f}x{bbox['h_norm']:.3f}")
        print(f"    면적:   {area_pct:.1f}% of canvas")
        print()
    
    if normalized.warnings:
        print(f"⚠️  검증 경고 {len(normalized.warnings)}개:")
        for w in normalized.warnings:
            print(f"  - [{w.severity.upper()}] {w.object_id}: {w.message}")
    else:
        print("✅ 검증 경고 없음")
    
    # Step 2: Prompt Director (Mock - Gemini API 없이)
    print_section("✨ Step 2: Object Prompt Director (시뮬레이션)")
    
    print("📝 원본 프롬프트:")
    for obj in normalized.objects:
        print(f"  - {obj['id']}: '{obj['prompt']}'")
    
    print("\n🎨 확장된 프롬프트 (시뮬레이션):")
    directed_prompts_mock = [
        {
            "object_id": "obj_product_main",
            "final_prompt": "A hyper-realistic cosmetic serum bottle with crystal-clear glass material, "
                          "showcasing viscous liquid inside. Surface covered with realistic water droplets "
                          "reflecting soft tropical sunlight. Professional product photography style, "
                          "sharp focus on bottle details.",
            "importance_weight": 1.2
        },
        {
            "object_id": "obj_text_headline",
            "final_prompt": "Elegant serif typography reading 'AQUA SERUM' with luxurious gold foil embossing effect. "
                          "Letter spacing optimized for premium cosmetic branding. Subtle shadow for depth.",
            "importance_weight": 1.0
        }
    ]
    
    for dp in directed_prompts_mock:
        print(f"\n  [{dp['object_id']}] (weight: {dp['importance_weight']})")
        print(f"  {dp['final_prompt']}")
    
    # Step 3: Global Director (Mock)
    print_section("🎬 Step 3: Global Director & Layout Compiler (시뮬레이션)")
    
    final_scene_prompt = (
        "A cinematic commercial hero shot of a luxury cosmetic product. "
        "[Background]: Soft-focus tropical beach with blurred bokeh, warm golden hour lighting, "
        "turquoise ocean gradient backdrop creating a fresh summer atmosphere. "
        "[Main Subject]: A hyper-realistic cosmetic serum bottle with crystal-clear glass material "
        "at the center composition (40% of frame), showcasing viscous liquid inside, "
        "surface covered with realistic water droplets. "
        "[Text Element]: Elegant serif typography 'AQUA SERUM' with gold foil embossing at the top (6% of frame). "
        "Professional product photography, high-end commercial quality, sharp focus, studio lighting."
    )
    
    generation_spec_mock = {
        "model_version": "gemini-3-pro-image",
        "prompt": final_scene_prompt,
        "negative_prompt": "low quality, distorted bottle, unreadable text, dark shadows, blur, "
                          "unrealistic proportions, bad composition",
        "aspect_ratio": "9:16",
        "sample_count": 4,
        "reference_images": [],
        "text_prompts": [
            {"text": "AQUA SERUM", "weight": 1.0}
        ]
    }
    
    print("📋 Generation Spec:")
    print(f"\n  Model: {generation_spec_mock['model_version']}")
    print(f"  Aspect Ratio: {generation_spec_mock['aspect_ratio']}")
    print(f"  Sample Count: {generation_spec_mock['sample_count']}")
    
    print(f"\n  🎨 Final Scene Prompt:")
    prompt_lines = final_scene_prompt.split('. ')
    for line in prompt_lines:
        if line.strip():
            print(f"    {line.strip()}.")
    
    print(f"\n  🚫 Negative Prompt:")
    print(f"    {generation_spec_mock['negative_prompt']}")
    
    print(f"\n  📝 Text Prompts:")
    for tp in generation_spec_mock['text_prompts']:
        print(f"    - '{tp['text']}' (weight: {tp['weight']})")
    
    # Step 4: Generation (Mock)
    print_section("🖼️  Step 4: Image Generation (시뮬레이션)")
    
    print("🚀 Generation 설정:")
    print(f"  - Resolution: {normalized.width}x{normalized.height}")
    print(f"  - Guidance Scale: 7.5")
    print(f"  - Steps: 30")
    print(f"  - Samples: {generation_spec_mock['sample_count']}")
    
    print("\n⏳ 생성 중...")
    print("  [████████████████████████████████████] 100%")
    
    mock_results = {
        "generated_images": [
            "image_001.png (2.4MB)",
            "image_002.png (2.3MB)",
            "image_003.png (2.5MB)",
            "image_004.png (2.4MB)"
        ]
    }
    
    print(f"\n✅ 생성 완료!")
    print(f"  - 생성된 이미지: {len(mock_results['generated_images'])}개")
    for idx, img in enumerate(mock_results['generated_images'], 1):
        print(f"    {idx}. {img}")
    
    # Final Response
    print_section("📤 RESPONSE (서버 → 프론트엔드)")
    
    response = {
        "job_id": "550e8400-e29b-41d4-a716-446655440000",
        "status": "completed",
        "message": f"이미지 생성 완료. {len(mock_results['generated_images'])}개 생성됨.",
        "estimated_time": 0,
        "metadata": {
            "warnings": [w.model_dump() for w in normalized.warnings],
            "generation_spec": {
                "prompt_length": len(final_scene_prompt),
                "aspect_ratio": generation_spec_mock['aspect_ratio'],
                "sample_count": generation_spec_mock['sample_count']
            }
        }
    }
    
    print_json(response)
    
    # Summary
    print_section("📊 EXECUTION SUMMARY")
    
    print("✅ 파이프라인 실행 완료\n")
    print("처리된 단계:")
    print("  ✅ Step 0: Preprocessing & Validation")
    print("  ✅ Step 2: Object Prompt Director (시뮬레이션)")
    print("  ✅ Step 3: Global Director (시뮬레이션)")
    print("  ✅ Step 4: Image Generation (시뮬레이션)")
    print("\n구현 대기:")
    print("  ⏸️  Step 1: Vision Feature Extractor")
    print("  ⏸️  Step 5: Critic & Auto-Refinement")
    
    print("\n📈 통계:")
    print(f"  - 입력 오브젝트: {len(REQUEST_PAYLOAD['objects'])}개")
    print(f"  - 정규화된 오브젝트: {len(normalized.objects)}개")
    print(f"  - 검증 경고: {len(normalized.warnings)}개")
    print(f"  - 생성된 이미지: {len(mock_results['generated_images'])}개")
    print(f"  - 최종 프롬프트 길이: {len(final_scene_prompt)} chars")
    
    return response


if __name__ == "__main__":
    print("\n")
    print("╔" + "═" * 98 + "╗")
    print("║" + " " * 30 + "RFC PIPELINE API FLOW TEST" + " " * 42 + "║")
    print("╚" + "═" * 98 + "╝")
    
    result = test_api_flow()
    
    print("\n" + "=" * 100)
    print("  테스트 완료!")
    print("=" * 100 + "\n")

