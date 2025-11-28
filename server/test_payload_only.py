"""
API 페이로드만 테스트 (서버 실행 없이)
샘플 페이로드가 RFC 스펙에 맞는지 검증
"""
import sys
import json
from pathlib import Path
sys.path.insert(0, '/Users/josongmin/Documents/jo-codes/hackertone/core/server')

from src.infrastructure.schemas.canvas_input import CanvasInput
from src.service.pipeline.step0_preprocessor import PreprocessorService


def load_sample_payload(idx: int):
    """샘플 페이로드 로드"""
    samples_file = Path('/Users/josongmin/Documents/jo-codes/hackertone/core/server/test_samples/api_payloads.json')
    with open(samples_file, 'r', encoding='utf-8') as f:
        data = json.load(f)
    return data['samples'][idx]


def test_payload(sample_idx: int):
    """페이로드 검증 및 전처리 테스트"""
    sample = load_sample_payload(sample_idx)
    
    print("=" * 100)
    print(f"  📦 샘플 페이로드 테스트: {sample['name']}")
    print("=" * 100)
    print(f"\n📋 설명: {sample['description']}\n")
    
    payload = sample['payload']
    
    # 1. 페이로드 출력
    print("🔍 REQUEST PAYLOAD:")
    print("-" * 100)
    print(f"\n📌 Client Request ID: {payload.get('client_request_id')}")
    print(f"\n📐 Canvas:")
    print(f"  - ID: {payload['canvas']['id']}")
    print(f"  - Size: {payload['canvas']['width']}x{payload['canvas']['height']} ({payload['canvas']['aspect_ratio']})")
    print(f"  - Global Prompt:")
    print(f"    '{payload['canvas']['global_prompt']}'")
    print(f"  - Negative Prompt:")
    print(f"    '{payload['canvas']['negative_prompt']}'")
    
    print(f"\n🎨 Objects ({len(payload['objects'])}개):")
    for idx, obj in enumerate(payload['objects'], 1):
        print(f"\n  [{idx}] {obj['id']} ({obj['type']})")
        print(f"      Role: {obj.get('role', 'N/A')}")
        print(f"      BBox: ({obj['bbox']['x']}, {obj['bbox']['y']}) {obj['bbox']['w']}x{obj['bbox']['h']}px")
        print(f"      Z-Index: {obj['z_index']}")
        print(f"      Prompt: '{obj['prompt']}'")
        if obj.get('content'):
            print(f"      Content: '{obj['content']}'")
        if obj.get('subject_strength'):
            print(f"      Subject Strength: {obj['subject_strength']}")
    
    if payload.get('brand_profile'):
        print(f"\n🏷️  Brand Profile:")
        print(f"  - ID: {payload['brand_profile']['id']}")
        print(f"  - Tone: {payload['brand_profile']['tone']}")
        print(f"  - Primary Colors: {', '.join(payload['brand_profile']['primary_colors'])}")
    
    # 2. 스키마 검증
    print("\n" + "=" * 100)
    print("  ✅ RFC SCHEMA VALIDATION")
    print("=" * 100)
    
    try:
        canvas_input = CanvasInput(**payload)
        print("\n✓ CanvasInput 스키마 검증 성공")
        print(f"  - Canvas: {canvas_input.canvas.width}x{canvas_input.canvas.height}")
        print(f"  - Objects: {len(canvas_input.objects)}개")
        print(f"  - Brand: {canvas_input.brand_profile.tone if canvas_input.brand_profile else 'N/A'}")
    except Exception as e:
        print(f"\n✗ 스키마 검증 실패: {str(e)}")
        return None
    
    # 3. 전처리 실행
    print("\n" + "=" * 100)
    print("  ⚙️  STEP 0: PREPROCESSING & VALIDATION")
    print("=" * 100)
    
    preprocessor = PreprocessorService()
    normalized = preprocessor.normalize_and_validate(canvas_input)
    
    print(f"\n✓ 정규화 완료")
    print(f"  - Canvas ID: {normalized.canvas_id}")
    print(f"  - Aspect Ratio: {normalized.aspect_ratio}")
    
    print(f"\n📐 정규화된 BBox:")
    total_area = 0
    for obj in normalized.objects:
        bbox = obj['normalized_bbox']
        area_pct = bbox['w_norm'] * bbox['h_norm'] * 100
        total_area += area_pct
        print(f"\n  {obj['id']}:")
        print(f"    원본:   ({bbox['x_px']:4d}, {bbox['y_px']:4d}) {bbox['w_px']:4d}x{bbox['h_px']:4d} px")
        print(f"    정규화: ({bbox['x_norm']:.3f}, {bbox['y_norm']:.3f}) {bbox['w_norm']:.3f}x{bbox['h_norm']:.3f}")
        print(f"    면적:   {area_pct:.1f}% of canvas")
    
    print(f"\n  📊 총 오브젝트 면적: {total_area:.1f}% of canvas")
    
    if normalized.warnings:
        print(f"\n⚠️  검증 경고 {len(normalized.warnings)}개:")
        for w in normalized.warnings:
            severity_map = {"low": "ℹ️", "medium": "⚠️", "high": "🔴"}
            print(f"  {severity_map.get(w.severity, '•')} [{w.severity.upper()}] {w.object_id}")
            print(f"     Type: {w.type}")
            print(f"     Message: {w.message}")
    else:
        print(f"\n✅ 검증 경고 없음")
    
    # 4. 예상 처리 흐름
    print("\n" + "=" * 100)
    print("  📋 예상 파이프라인 처리 흐름")
    print("=" * 100)
    
    print(f"\n✓ Step 0: Preprocessing - 완료")
    print(f"  └─ {len(normalized.objects)}개 오브젝트 정규화")
    
    print(f"\n⏳ Step 2: Object Prompt Director (Gemini 2.5 Flash)")
    print(f"  └─ {len(normalized.objects)}개 프롬프트 확장 예정")
    for obj in normalized.objects:
        print(f"     - {obj['id']}: '{obj['prompt'][:50]}...'")
    
    print(f"\n⏳ Step 3: Global Director (Gemini 2.5 Pro)")
    print(f"  └─ 전체 장면 통합 및 Generation Spec 생성")
    
    print(f"\n⏳ Step 4: Image Generation (Google Imagen)")
    print(f"  └─ {normalized.width}x{normalized.height} 이미지 생성")
    print(f"     Sample Count: 4개")
    
    print(f"\n💾 최종 저장 위치:")
    print(f"  └─ server/output/{{server_task_id}}/")
    print(f"     - image_01_*.png")
    print(f"     - image_02_*.png")
    print(f"     - image_03_*.png")
    print(f"     - image_04_*.png")
    print(f"     - metadata_*.json")
    
    print("\n" + "=" * 100)
    print("  ✅ 페이로드 검증 및 전처리 성공!")
    print("=" * 100)
    
    return normalized


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("\n사용법: python3 test_payload_only.py [0-4]")
        print("\n샘플:")
        print("  0: 럭셔리 세럼 광고 (여름 컨셉)")
        print("  1: 미니멀 크림 광고")
        print("  2: 고급 립스틱 광고")
        print("  3: 자연주의 아이크림")
        print("  4: 프리미엄 앰플 세트")
        print()
        sys.exit(1)
    
    idx = int(sys.argv[1])
    test_payload(idx)

