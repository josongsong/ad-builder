"""
API 샘플 페이로드 테스트
실제 POST /api/v1/photoshots/generate 엔드포인트 호출 테스트
"""
import json
import requests
import time
from pathlib import Path


# 서버 URL
API_BASE_URL = "http://localhost:8001"
GENERATE_ENDPOINT = f"{API_BASE_URL}/api/v1/photoshots/generate"


def load_samples():
    """샘플 페이로드 로드"""
    # 여러 가능한 경로 시도
    possible_paths = [
        Path(__file__).parent / "test_samples" / "api_payloads.json",
        Path(__file__).parent / "scripts" / "payloads" / "api_payloads.json",
    ]
    
    for samples_file in possible_paths:
        if samples_file.exists():
            with open(samples_file, 'r', encoding='utf-8') as f:
                data = json.load(f)
            return data['samples']
    
    raise FileNotFoundError(f"샘플 파일을 찾을 수 없습니다. 시도한 경로: {possible_paths}")


def test_single_sample(sample_idx: int = 0):
    """단일 샘플 테스트"""
    samples = load_samples()
    
    if sample_idx >= len(samples):
        print(f"❌ 샘플 인덱스 {sample_idx}가 범위를 벗어났습니다. (0-{len(samples)-1})")
        return
    
    sample = samples[sample_idx]
    
    print("=" * 100)
    print(f"  API 테스트: {sample['name']}")
    print("=" * 100)
    print(f"\n📋 설명: {sample['description']}")
    
    payload = sample['payload']
    
    # 페이로드 정보 출력
    print(f"\n📦 페이로드 정보:")
    print(f"  - Client Request ID: {payload.get('client_request_id')}")
    print(f"  - Canvas: {payload['canvas']['width']}x{payload['canvas']['height']} ({payload['canvas']['aspect_ratio']})")
    print(f"  - Objects: {len(payload['objects'])}개")
    for obj in payload['objects']:
        print(f"    • {obj['id']} ({obj['type']}): {obj['bbox']['w']}x{obj['bbox']['h']}px")
    
    print(f"\n🎨 Global Prompt:")
    print(f"  {payload['canvas']['global_prompt'][:100]}...")
    
    # API 호출
    print(f"\n🚀 API 호출 중...")
    print(f"   POST {GENERATE_ENDPOINT}")
    
    try:
        start_time = time.time()
        response = requests.post(
            GENERATE_ENDPOINT,
            json=payload,
            headers={"Content-Type": "application/json"},
            timeout=300  # 5분 타임아웃
        )
        elapsed_time = time.time() - start_time
        
        print(f"\n📡 응답 수신 ({elapsed_time:.2f}초 소요)")
        print(f"   Status Code: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            print(f"\n✅ 성공!")
            print(f"\n응답 데이터:")
            print(json.dumps(result, indent=2, ensure_ascii=False))
            
            if result.get('server_task_id'):
                print(f"\n💾 저장 위치:")
                print(f"   server/output/{result['server_task_id']}/")
            
        else:
            print(f"\n❌ 실패!")
            print(f"응답:")
            print(response.text)
            
    except requests.exceptions.Timeout:
        print(f"\n⏱️  타임아웃 (300초 초과)")
    except requests.exceptions.ConnectionError:
        print(f"\n❌ 연결 실패!")
        print(f"   서버가 실행 중인지 확인하세요: {API_BASE_URL}")
    except Exception as e:
        print(f"\n❌ 오류 발생: {str(e)}")
    
    print("\n" + "=" * 100)


def test_all_samples():
    """모든 샘플 순차 테스트"""
    samples = load_samples()
    
    print("\n")
    print("╔" + "═" * 98 + "╗")
    print("║" + " " * 30 + "API SAMPLES TEST - ALL" + " " * 36 + "║")
    print("╚" + "═" * 98 + "╝")
    
    print(f"\n총 {len(samples)}개 샘플 테스트\n")
    
    results = []
    
    for idx, sample in enumerate(samples):
        print(f"\n{'=' * 100}")
        print(f"  [{idx + 1}/{len(samples)}] {sample['name']}")
        print(f"{'=' * 100}")
        
        try:
            test_single_sample(idx)
            results.append({
                "name": sample['name'],
                "success": True
            })
        except Exception as e:
            print(f"\n❌ 테스트 실패: {str(e)}")
            results.append({
                "name": sample['name'],
                "success": False,
                "error": str(e)
            })
        
        # 샘플 간 간격
        if idx < len(samples) - 1:
            print(f"\n⏳ 다음 테스트까지 3초 대기...")
            time.sleep(3)
    
    # 결과 요약
    print("\n" + "=" * 100)
    print("  테스트 결과 요약")
    print("=" * 100)
    
    success_count = sum(1 for r in results if r.get('success'))
    print(f"\n성공: {success_count}/{len(results)}")
    
    for idx, result in enumerate(results, 1):
        status = "✅" if result.get('success') else "❌"
        print(f"  {status} [{idx}] {result['name']}")
        if not result.get('success') and result.get('error'):
            print(f"      오류: {result['error']}")
    
    print("\n" + "=" * 100)


def list_samples():
    """사용 가능한 샘플 목록 출력"""
    samples = load_samples()
    
    print("\n사용 가능한 샘플 페이로드:")
    print("=" * 100)
    
    for idx, sample in enumerate(samples):
        print(f"\n[{idx}] {sample['name']}")
        print(f"    {sample['description']}")
        print(f"    - Canvas: {sample['payload']['canvas']['width']}x{sample['payload']['canvas']['height']}")
        print(f"    - Objects: {len(sample['payload']['objects'])}개")
    
    print("\n" + "=" * 100)
    print("\n사용법:")
    print("  - 단일 테스트: python test_api_samples.py [번호]")
    print("  - 전체 테스트: python test_api_samples.py all")
    print("  - 샘플 목록: python test_api_samples.py list")
    print()


if __name__ == "__main__":
    import sys
    
    if len(sys.argv) < 2:
        print("\n사용법:")
        print("  python test_api_samples.py [번호]  - 특정 샘플 테스트 (0-4)")
        print("  python test_api_samples.py all     - 모든 샘플 테스트")
        print("  python test_api_samples.py list    - 샘플 목록 보기")
        print()
        list_samples()
    
    elif sys.argv[1] == 'list':
        list_samples()
    
    elif sys.argv[1] == 'all':
        test_all_samples()
    
    else:
        try:
            sample_idx = int(sys.argv[1])
            test_single_sample(sample_idx)
        except ValueError:
            print(f"❌ 잘못된 입력: '{sys.argv[1]}'")
            print("   숫자(0-4), 'all', 또는 'list'를 입력하세요.")

