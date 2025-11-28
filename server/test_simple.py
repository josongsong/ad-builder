"""
간단한 전처리 테스트 (의존성 최소화)
"""
import sys
sys.path.insert(0, '/Users/josongmin/Documents/jo-codes/hackertone/core/server')

from src.infrastructure.schemas.canvas_input import CanvasInput, Canvas, CanvasObject, BBox, BrandProfile
from src.service.pipeline.step0_preprocessor import PreprocessorService


# 테스트 데이터
test_data = {
    "canvas": {
        "id": "canvas_001",
        "width": 1080,
        "height": 1920,
        "aspect_ratio": "9:16",
        "global_prompt": "summer luxury cosmetic hero image, tropical vibes",
        "negative_prompt": "low quality, distorted bottle"
    },
    "objects": [
        {
            "id": "obj_product_main",
            "type": "image_subject",
            "role": "focus",
            "bbox": {"x": 120, "y": 500, "w": 840, "h": 1000},
            "z_index": 10,
            "prompt": "cosmetic serum bottle, clear glass, water droplets",
            "subject_strength": 0.95
        },
        {
            "id": "obj_text_headline",
            "type": "text_block",
            "role": "headline",
            "bbox": {"x": 100, "y": 200, "w": 880, "h": 150},
            "z_index": 20,
            "prompt": "elegant serif font, gold foil",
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


def test_preprocessing():
    """Step 0 전처리 테스트"""
    print("=" * 80)
    print("RFC 파이프라인 - Step 0: Preprocessing 테스트")
    print("=" * 80)
    
    try:
        # 1. CanvasInput 파싱
        print("\n[1] CanvasInput 스키마 파싱...")
        canvas_input = CanvasInput(**test_data)
        print(f"✓ 파싱 성공")
        print(f"  - Canvas: {canvas_input.canvas.width}x{canvas_input.canvas.height}")
        print(f"  - Objects: {len(canvas_input.objects)}개")
        print(f"  - Brand: {canvas_input.brand_profile.tone if canvas_input.brand_profile else 'N/A'}")
        
        # 2. 전처리 실행
        print("\n[2] 정규화 및 검증 실행...")
        preprocessor = PreprocessorService()
        normalized = preprocessor.normalize_and_validate(canvas_input)
        
        print(f"✓ 정규화 완료")
        print(f"  - Canvas ID: {normalized.canvas_id}")
        print(f"  - Aspect Ratio: {normalized.aspect_ratio}")
        print(f"  - Objects: {len(normalized.objects)}개")
        
        # 3. 경고 확인
        if normalized.warnings:
            print(f"\n[3] 검증 경고 {len(normalized.warnings)}개:")
            for w in normalized.warnings:
                severity_emoji = {"low": "ℹ️", "medium": "⚠️", "high": "🔴"}
                print(f"  {severity_emoji.get(w.severity, '•')} [{w.severity.upper()}] {w.object_id}")
                print(f"     Type: {w.type}")
                print(f"     Message: {w.message}")
        else:
            print(f"\n[3] 검증 경고: 없음 ✓")
        
        # 4. 정규화된 BBox 출력
        print(f"\n[4] 정규화된 BBox (0.0~1.0 좌표):")
        for obj in normalized.objects:
            bbox = obj['normalized_bbox']
            print(f"  - {obj['id']}")
            print(f"    Original: ({bbox['x_px']}, {bbox['y_px']}) {bbox['w_px']}x{bbox['h_px']} px")
            print(f"    Normalized: ({bbox['x_norm']:.3f}, {bbox['y_norm']:.3f}) "
                  f"w={bbox['w_norm']:.3f}, h={bbox['h_norm']:.3f}")
            
            # 면적 비율 계산
            area_ratio = bbox['w_norm'] * bbox['h_norm']
            print(f"    Area: {area_ratio:.1%} of canvas")
        
        print("\n" + "=" * 80)
        print("✓ Step 0 테스트 성공!")
        print("=" * 80)
        
        return normalized
        
    except Exception as e:
        print(f"\n✗ 테스트 실패: {str(e)}")
        import traceback
        traceback.print_exc()
        return None


if __name__ == "__main__":
    result = test_preprocessing()
    
    if result:
        print("\n다음 단계:")
        print("  - Step 2: Prompt Director (Gemini 2.5 Flash)")
        print("  - Step 3: Global Director (Gemini 2.5 Pro)")
        print("  - Step 4: Generation Engine")

