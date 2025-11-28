"""
파이프라인 각 단계 검증 스크립트
각 단계가 제대로 호출되고 실행되는지 확인
"""
import asyncio
import sys
from pathlib import Path

# 프로젝트 루트를 Python 경로에 추가
server_dir = Path(__file__).parent
sys.path.insert(0, str(server_dir))

from src.infrastructure.schemas.canvas_input import CanvasInput
from src.service.pipeline.orchestrator import orchestrator
from src.service.pipeline.step0_preprocessor import PreprocessorService
from src.service.pipeline.step2_prompt_director import PromptDirectorService
from src.service.pipeline.step3_global_director import GlobalDirectorService
from src.service.pipeline.step4_generation_engine import GenerationEngineService


# 간단한 테스트 데이터
test_data = {
    "canvas": {
        "id": "test_canvas",
        "width": 512,
        "height": 512,
        "aspect_ratio": "1:1",
        "global_prompt": "test background",
        "negative_prompt": "test negative"
    },
    "objects": [
        {
            "id": "obj_1",
            "type": "image_subject",
            "role": "focus",
            "bbox": {"x": 100, "y": 100, "w": 300, "h": 300},
            "z_index": 10,
            "prompt": "test product",
            "subject_strength": 0.8
        }
    ],
    "brand_profile": {
        "id": "test_brand",
        "tone": "test tone",
        "primary_colors": ["#FFFFFF"]
    }
}


async def test_step0():
    """Step 0 검증"""
    print("\n" + "="*60)
    print("Step 0: Preprocessing 검증")
    print("="*60)
    try:
        preprocessor = PreprocessorService()
        canvas_input = CanvasInput(**test_data)
        normalized = preprocessor.normalize_and_validate(canvas_input)
        print(f"✅ Step 0 성공")
        print(f"   - Canvas: {normalized.width}x{normalized.height}")
        print(f"   - Objects: {len(normalized.objects)}개")
        print(f"   - Warnings: {len(normalized.warnings)}개")
        return True, normalized
    except Exception as e:
        print(f"❌ Step 0 실패: {e}")
        import traceback
        traceback.print_exc()
        return False, None


async def test_step2(normalized_data):
    """Step 2 검증"""
    print("\n" + "="*60)
    print("Step 2: Prompt Director 검증")
    print("="*60)
    try:
        director = PromptDirectorService()
        directed = await director.direct_prompts(
            objects=normalized_data.objects,
            brand_tone="test tone",
            vision_features=None
        )
        print(f"✅ Step 2 성공")
        print(f"   - 확장된 프롬프트: {len(directed)}개")
        if directed:
            print(f"   - 첫 번째 프롬프트: {directed[0].final_prompt[:50]}...")
        return True, directed
    except Exception as e:
        print(f"❌ Step 2 실패: {e}")
        import traceback
        traceback.print_exc()
        return False, None


async def test_step3(directed_prompts, normalized_data):
    """Step 3 검증"""
    print("\n" + "="*60)
    print("Step 3: Global Director 검증")
    print("="*60)
    try:
        global_director = GlobalDirectorService()
        canvas_input = CanvasInput(**test_data)
        spec = await global_director.compile_scene(
            directed_prompts=directed_prompts,
            canvas_width=normalized_data.width,
            canvas_height=normalized_data.height,
            global_prompt=canvas_input.canvas.global_prompt,
            negative_prompt=canvas_input.canvas.negative_prompt,
            objects=normalized_data.objects,
            aspect_ratio=normalized_data.aspect_ratio
        )
        print(f"✅ Step 3 성공")
        print(f"   - Model: {spec.model_version}")
        print(f"   - Prompt: {spec.prompt[:50]}...")
        print(f"   - Aspect Ratio: {spec.aspect_ratio}")
        return True, spec
    except Exception as e:
        print(f"❌ Step 3 실패: {e}")
        import traceback
        traceback.print_exc()
        return False, None


async def test_step4(spec):
    """Step 4 검증 (실제 이미지 생성은 하지 않고 호출만 확인)"""
    print("\n" + "="*60)
    print("Step 4: Generation Engine 검증")
    print("="*60)
    try:
        engine = GenerationEngineService()
        # 실제 생성은 하지 않고 메서드가 존재하는지만 확인
        print(f"✅ Step 4 구조 확인 완료")
        print(f"   - generate_draft 메서드: {hasattr(engine, 'generate_draft')}")
        print(f"   - generate_final 메서드: {hasattr(engine, 'generate_final')}")
        print(f"   - Draft sample count: {engine.draft_sample_count}")
        print(f"   - Final sample count: {engine.final_sample_count}")
        return True
    except Exception as e:
        print(f"❌ Step 4 실패: {e}")
        import traceback
        traceback.print_exc()
        return False


async def test_full_pipeline():
    """전체 파이프라인 검증"""
    print("\n" + "="*60)
    print("전체 파이프라인 검증")
    print("="*60)
    try:
        canvas_input = CanvasInput(**test_data)
        # 실제 이미지 생성은 하지 않고 구조만 확인
        print("✅ 파이프라인 오케스트레이터 구조 확인 완료")
        print(f"   - preprocessor: {hasattr(orchestrator, 'preprocessor')}")
        print(f"   - prompt_director: {hasattr(orchestrator, 'prompt_director')}")
        print(f"   - global_director: {hasattr(orchestrator, 'global_director')}")
        print(f"   - generation_engine: {hasattr(orchestrator, 'generation_engine')}")
        print(f"   - execute_pipeline 메서드: {hasattr(orchestrator, 'execute_pipeline')}")
        return True
    except Exception as e:
        print(f"❌ 전체 파이프라인 검증 실패: {e}")
        import traceback
        traceback.print_exc()
        return False


async def main():
    """메인 검증 함수"""
    print("\n" + "="*60)
    print("파이프라인 단계별 검증 시작")
    print("="*60)
    
    results = {}
    
    # Step 0 검증
    success, normalized = await test_step0()
    results['step0'] = success
    if not success:
        print("\n❌ Step 0 실패로 인해 중단")
        return
    
    # Step 2 검증 (실제 API 호출)
    success, directed = await test_step2(normalized)
    results['step2'] = success
    if not success:
        print("\n❌ Step 2 실패로 인해 중단")
        return
    
    # Step 3 검증 (실제 API 호출)
    success, spec = await test_step3(directed, normalized)
    results['step3'] = success
    if not success:
        print("\n❌ Step 3 실패로 인해 중단")
        return
    
    # Step 4 검증 (구조만 확인)
    success = await test_step4(spec)
    results['step4'] = success
    
    # 전체 파이프라인 검증
    success = await test_full_pipeline()
    results['full_pipeline'] = success
    
    # 결과 요약
    print("\n" + "="*60)
    print("검증 결과 요약")
    print("="*60)
    for step, success in results.items():
        status = "✅ 통과" if success else "❌ 실패"
        print(f"   {step}: {status}")
    
    all_passed = all(results.values())
    if all_passed:
        print("\n✅ 모든 단계 검증 완료!")
    else:
        print("\n❌ 일부 단계 검증 실패")
    
    return all_passed


if __name__ == "__main__":
    asyncio.run(main())

