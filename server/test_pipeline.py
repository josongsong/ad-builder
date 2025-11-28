"""
RFC 파이프라인 테스트 스크립트
"""
import asyncio
import json
from src.infrastructure.schemas.canvas_input import CanvasInput
from src.service.pipeline.orchestrator import orchestrator


# RFC 예시 데이터
test_canvas_data = {
    "canvas": {
        "id": "canvas_001",
        "width": 1080,
        "height": 1920,
        "aspect_ratio": "9:16",
        "global_prompt": "summer luxury cosmetic hero image, tropical vibes",
        "negative_prompt": "low quality, distorted bottle, unreadable text, dark shadows"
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


async def test_pipeline():
    """파이프라인 전체 테스트"""
    print("=" * 80)
    print("RFC 파이프라인 테스트 시작")
    print("=" * 80)
    
    try:
        # CanvasInput 스키마로 변환
        canvas_input = CanvasInput(**test_canvas_data)
        print(f"\n✓ Canvas Input 파싱 성공")
        print(f"  - Canvas: {canvas_input.canvas.width}x{canvas_input.canvas.height}")
        print(f"  - Objects: {len(canvas_input.objects)}개")
        
        # Draft 모드로 파이프라인 실행
        print("\n" + "=" * 80)
        print("Draft 모드로 파이프라인 실행 중...")
        print("=" * 80)
        
        result = await orchestrator.execute_pipeline(
            canvas_input=canvas_input,
            draft_mode=True  # Draft 모드 (빠른 테스트)
        )
        
        print("\n" + "=" * 80)
        print("파이프라인 실행 완료!")
        print("=" * 80)
        
        # 결과 출력
        print(f"\n생성된 이미지 수: {len(result['images'])}")
        print(f"Draft 모드: {result['draft_mode']}")
        
        if result['warnings']:
            print(f"\n⚠ 경고 {len(result['warnings'])}개:")
            for w in result['warnings']:
                print(f"  - [{w['severity']}] {w['object_id']}: {w['message']}")
        
        print("\n최종 생성 스펙:")
        spec = result['spec']
        print(f"  - Model: {spec['model_version']}")
        print(f"  - Aspect Ratio: {spec['aspect_ratio']}")
        print(f"  - Sample Count: {spec['sample_count']}")
        print(f"\n  - Final Prompt:")
        print(f"    {spec['prompt'][:200]}...")
        
        if spec.get('text_prompts'):
            print(f"\n  - Text Prompts:")
            for tp in spec['text_prompts']:
                print(f"    '{tp['text']}' (weight: {tp['weight']})")
        
        print("\n" + "=" * 80)
        print("✓ 테스트 성공!")
        print("=" * 80)
        
        return result
        
    except Exception as e:
        print(f"\n✗ 테스트 실패: {str(e)}")
        import traceback
        traceback.print_exc()
        return None


async def test_preprocessing_only():
    """Step 0 전처리만 테스트"""
    print("\n" + "=" * 80)
    print("Step 0: Preprocessing 테스트")
    print("=" * 80)
    
    from src.service.pipeline.step0_preprocessor import PreprocessorService
    
    preprocessor = PreprocessorService()
    canvas_input = CanvasInput(**test_canvas_data)
    
    normalized = preprocessor.normalize_and_validate(canvas_input)
    
    print(f"\n정규화 완료:")
    print(f"  - Canvas: {normalized.width}x{normalized.height}")
    print(f"  - Aspect Ratio: {normalized.aspect_ratio}")
    print(f"  - Objects: {len(normalized.objects)}개")
    
    if normalized.warnings:
        print(f"\n경고 {len(normalized.warnings)}개:")
        for w in normalized.warnings:
            print(f"  - [{w.severity}] {w.object_id}: {w.message}")
    
    # 정규화된 bbox 확인
    print(f"\n정규화된 BBox:")
    for obj in normalized.objects:
        bbox = obj['normalized_bbox']
        print(f"  - {obj['id']}: ({bbox['x_norm']:.2f}, {bbox['y_norm']:.2f}) "
              f"w={bbox['w_norm']:.2f}, h={bbox['h_norm']:.2f}")
    
    return normalized


if __name__ == "__main__":
    import sys
    
    print("RFC 기반 이미지 생성 파이프라인 테스트\n")
    
    # 테스트 모드 선택
    mode = sys.argv[1] if len(sys.argv) > 1 else "full"
    
    if mode == "preprocess":
        asyncio.run(test_preprocessing_only())
    else:
        asyncio.run(test_pipeline())

