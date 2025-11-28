#!/usr/bin/env python3
"""
샘플 페이로드를 사용한 PhotoShot API 테스트 스크립트
test_samples/api_payloads.json의 샘플들을 순차적으로 테스트
"""
import json
import asyncio
import sys
from pathlib import Path
from typing import Dict, Any, List

# 프로젝트 루트를 sys.path에 추가
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))

from src.infrastructure.schemas.photoshot import PhotoShotGenerateRequest, PhotoShotGenerateResponse
from src.infrastructure.schemas.canvas_input import CanvasInput
from src.service.pipeline.orchestrator import orchestrator
from src.infrastructure.storage.image_storage import image_storage
import uuid
import base64


def load_sample_payloads() -> List[Dict[str, Any]]:
    """scripts/payloads/api_payloads.json에서 샘플 페이로드 로드"""
    samples_path = Path(__file__).parent / "payloads" / "api_payloads.json"
    
    if not samples_path.exists():
        raise FileNotFoundError(f"샘플 파일을 찾을 수 없습니다: {samples_path}")
    
    with open(samples_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    
    return data.get("samples", [])


async def test_single_sample(sample: Dict[str, Any], index: int) -> Dict[str, Any]:
    """단일 샘플 페이로드 테스트"""
    print(f"\n{'='*80}")
    print(f"테스트 #{index + 1}: {sample.get('name', 'Unknown')}")
    print(f"설명: {sample.get('description', 'N/A')}")
    print(f"{'='*80}\n")
    
    payload = sample.get("payload", {})
    
    try:
        # 1. PhotoShotGenerateRequest로 검증
        print(f"[1/5] 요청 스키마 검증 중...")
        request = PhotoShotGenerateRequest(**payload)
        print(f"✅ 요청 스키마 검증 성공")
        print(f"   - Client Request ID: {request.client_request_id}")
        
        # canvas와 objects는 확장 필드로 접근
        canvas_data = payload.get("canvas", {})
        objects_data = payload.get("objects", [])
        print(f"   - Canvas: {canvas_data.get('width')}x{canvas_data.get('height')}")
        print(f"   - Objects: {len(objects_data)}개")
        
        # 2. 서버 작업 ID 생성
        print(f"\n[2/5] 서버 작업 ID 생성 중...")
        server_task_id = str(uuid.uuid4())
        print(f"✅ Server Task ID: {server_task_id}")
        
        # 3. CanvasInput으로 변환
        print(f"\n[3/5] CanvasInput 변환 중...")
        canvas_input = CanvasInput(**payload)
        print(f"✅ CanvasInput 변환 성공")
        print(f"   - Canvas ID: {canvas_input.canvas.id}")
        print(f"   - Aspect Ratio: {canvas_input.canvas.aspect_ratio}")
        print(f"   - Global Prompt: {canvas_input.canvas.global_prompt[:50]}...")
        
        # 4. 파이프라인 실행
        print(f"\n[4/5] RFC 파이프라인 실행 중...")
        print(f"   → Step 0: Normalization & Validation")
        print(f"   → Step 2: Object Prompt Director (Gemini 2.5 Flash)")
        print(f"   → Step 3: Global Director (Gemini 2.5 Pro)")
        print(f"   → Step 4: Generation Engine")
        
        result = await orchestrator.execute_pipeline(
            canvas_input=canvas_input,
            draft_mode=False
        )
        
        print(f"✅ 파이프라인 실행 완료")
        print(f"   - 생성된 이미지: {len(result['images'])}개")
        print(f"   - 경고: {len(result['warnings'])}개")
        if result['warnings']:
            for warning in result['warnings']:
                print(f"     ⚠️  {warning}")
        
        # 5. 이미지 저장
        print(f"\n[5/5] 이미지 저장 중...")
        saved_paths = image_storage.save_images(
            images=result["images"],
            job_id=server_task_id,
            metadata={
                "sample_name": sample.get("name"),
                "sample_description": sample.get("description"),
                "client_request_id": request.client_request_id,
                "server_task_id": server_task_id,
                "canvas_id": canvas_input.canvas.id,
                "canvas_size": f"{canvas_input.canvas.width}x{canvas_input.canvas.height}",
                "object_count": len(canvas_input.objects),
                "generation_spec": result["spec"],
                "warnings": result["warnings"],
                "history": result.get("history", {})
            }
        )
        
        print(f"✅ 이미지 저장 완료: {len(saved_paths)}개")
        for i, path in enumerate(saved_paths, 1):
            print(f"   [{i}] {path}")
        
        return {
            "status": "success",
            "sample_name": sample.get("name"),
            "server_task_id": server_task_id,
            "saved_paths": saved_paths,
            "image_count": len(result["images"]),
            "warnings": result["warnings"]
        }
        
    except Exception as e:
        print(f"❌ 테스트 실패: {str(e)}")
        import traceback
        traceback.print_exc()
        
        return {
            "status": "failed",
            "sample_name": sample.get("name"),
            "error": str(e)
        }


async def run_all_tests():
    """모든 샘플 테스트 실행"""
    print("\n" + "="*80)
    print("샘플 페이로드 테스트 시작")
    print("="*80)
    
    print("\n📦 샘플 페이로드 로드 중...")
    samples = load_sample_payloads()
    print(f"✅ {len(samples)}개 샘플 로드 완료")
    
    for i, sample in enumerate(samples):
        print(f"   [{i}] {sample.get('name')}")
    
    print(f"\n총 {len(samples)}개 샘플을 순차적으로 테스트합니다.\n")
    
    results = []
    
    for i, sample in enumerate(samples):
        result = await test_single_sample(sample, i)
        results.append(result)
        
        # 테스트 간 짧은 대기
        if i < len(samples) - 1:
            print(f"\n⏸️  다음 테스트까지 1초 대기 중...")
            await asyncio.sleep(1)
    
    # 최종 결과 요약
    print(f"\n{'='*80}")
    print("테스트 결과 요약")
    print(f"{'='*80}\n")
    
    success_count = sum(1 for r in results if r["status"] == "success")
    failed_count = sum(1 for r in results if r["status"] == "failed")
    
    print(f"총 테스트: {len(results)}개")
    print(f"✅ 성공: {success_count}개")
    print(f"❌ 실패: {failed_count}개\n")
    
    if success_count > 0:
        print("성공한 테스트:")
        for r in results:
            if r["status"] == "success":
                print(f"  - {r['sample_name']}: {r['image_count']}개 이미지 생성")
    
    if failed_count > 0:
        print("\n실패한 테스트:")
        for r in results:
            if r["status"] == "failed":
                print(f"  - {r['sample_name']}: {r['error']}")
    
    return results


async def run_single_test(sample_index: int):
    """특정 샘플만 테스트"""
    print("\n" + "="*80)
    print("단일 샘플 테스트")
    print("="*80)
    
    print(f"\n📦 샘플 페이로드 로드 중...")
    samples = load_sample_payloads()
    print(f"✅ {len(samples)}개 샘플 로드 완료")
    
    if sample_index < 0 or sample_index >= len(samples):
        print(f"\n❌ 잘못된 인덱스: {sample_index} (0-{len(samples)-1} 범위)")
        return
    
    print(f"\n선택된 샘플: [{sample_index}] {samples[sample_index].get('name')}\n")
    
    result = await test_single_sample(samples[sample_index], sample_index)
    return result


def main():
    """메인 실행 함수"""
    import argparse
    
    parser = argparse.ArgumentParser(description="샘플 페이로드로 PhotoShot API 테스트")
    parser.add_argument(
        "--index",
        type=int,
        help="특정 샘플 인덱스만 테스트 (0부터 시작)",
        default=None
    )
    parser.add_argument(
        "--list",
        action="store_true",
        help="사용 가능한 샘플 목록 표시"
    )
    
    args = parser.parse_args()
    
    if args.list:
        samples = load_sample_payloads()
        print(f"\n사용 가능한 샘플 ({len(samples)}개):\n")
        for i, sample in enumerate(samples):
            print(f"  [{i}] {sample.get('name')}")
            print(f"      {sample.get('description')}")
            print()
        return
    
    if args.index is not None:
        print(f"단일 샘플 테스트 (인덱스: {args.index})")
        asyncio.run(run_single_test(args.index))
    else:
        print("모든 샘플 테스트 실행")
        asyncio.run(run_all_tests())


if __name__ == "__main__":
    main()

