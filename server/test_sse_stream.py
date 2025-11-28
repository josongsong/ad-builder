"""
SSE 스트리밍 API 테스트
POST /api/v1/photoshots/generate-stream 엔드포인트 호출 테스트
"""
import json
import requests
import time
from pathlib import Path
from typing import Dict, Any


# 서버 URL
API_BASE_URL = "http://localhost:8001"
SSE_ENDPOINT = f"{API_BASE_URL}/api/v1/photoshots/generate-stream"


def load_samples():
    """샘플 페이로드 로드"""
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


def parse_sse_line(line: str) -> Dict[str, Any]:
    """SSE 라인 파싱"""
    line = line.strip()
    if line.startswith("data: "):
        data_str = line[6:]  # "data: " 제거
        try:
            return json.loads(data_str)
        except json.JSONDecodeError:
            return {"raw": data_str}
    return None


def test_sse_stream(sample_idx: int = 0):
    """SSE 스트리밍 테스트"""
    samples = load_samples()
    
    if sample_idx >= len(samples):
        print(f"❌ 샘플 인덱스 {sample_idx}가 범위를 벗어났습니다. (0-{len(samples)-1})")
        return
    
    sample = samples[sample_idx]
    payload = sample['payload']
    
    # 클라이언트 형식으로 변환 (canvas, elements)
    client_payload = {
        "client_request_id": payload.get("client_request_id"),
        "canvas": {
            "id": payload["canvas"]["id"],
            "width": payload["canvas"]["width"],
            "height": payload["canvas"]["height"],
            "prompt": payload["canvas"]["global_prompt"],
            "negative_prompt": payload["canvas"].get("negative_prompt", "")
        },
        "elements": []
    }
    
    # objects를 elements로 변환
    for obj in payload.get("objects", []):
        element = {
            "id": obj["id"],
            "type": "image" if obj["type"] == "image_subject" else "text",
            "offset": {"x": obj["bbox"]["x"], "y": obj["bbox"]["y"]},
            "size": {"width": obj["bbox"]["w"], "height": obj["bbox"]["h"]},
            "z_index": obj.get("z_index", 0),
            "attributes": {
                "prompt": obj.get("prompt", "")
            }
        }
        
        if obj["type"] == "text_block" and obj.get("content"):
            element["attributes"]["content"] = obj["content"]
        
        client_payload["elements"].append(element)
    
    print("=" * 100)
    print(f"  SSE 스트리밍 테스트: {sample['name']}")
    print("=" * 100)
    print(f"\n📋 설명: {sample['description']}")
    print(f"\n📦 페이로드 정보:")
    print(f"  - Client Request ID: {client_payload.get('client_request_id')}")
    print(f"  - Canvas: {client_payload['canvas']['width']}x{client_payload['canvas']['height']}")
    print(f"  - Elements: {len(client_payload['elements'])}개")
    
    print(f"\n🚀 SSE 스트리밍 시작...")
    print(f"   POST {SSE_ENDPOINT}")
    print(f"\n{'─' * 100}")
    
    try:
        start_time = time.time()
        
        # SSE 스트리밍 요청
        response = requests.post(
            SSE_ENDPOINT,
            json=client_payload,
            headers={"Content-Type": "application/json"},
            stream=True,
            timeout=600  # 10분 타임아웃
        )
        
        if response.status_code != 200:
            print(f"\n❌ HTTP 오류: {response.status_code}")
            print(response.text)
            return
        
        print(f"✅ 연결 성공 (Status: {response.status_code})\n")
        
        # 이벤트 수신
        event_count = 0
        step_events = {}
        
        for line in response.iter_lines(decode_unicode=True):
            if not line:
                continue
            
            event_data = parse_sse_line(line)
            if not event_data:
                continue
            
            event_count += 1
            event_type = event_data.get("type", "unknown")
            step = event_data.get("step", "unknown")
            message = event_data.get("message", "")
            
            # 이벤트 타입별 출력
            if event_type == "pipeline_started":
                print(f"🚀 [{event_count}] 파이프라인 시작")
                print(f"   Server Task ID: {event_data.get('server_task_id')}")
                print(f"   Client Request ID: {event_data.get('client_request_id')}")
            
            elif event_type == "step_started":
                step_name = step.replace("step", "Step ").replace("_", " ").title()
                print(f"\n⏳ [{event_count}] {step_name} 시작")
                if message:
                    print(f"   {message}")
                step_events[step] = {"started": True}
            
            elif event_type == "step_completed":
                step_name = step.replace("step", "Step ").replace("_", " ").title()
                elapsed = time.time() - start_time
                print(f"✅ [{event_count}] {step_name} 완료 ({elapsed:.1f}초)")
                if message:
                    print(f"   {message}")
                
                # 단계별 상세 정보 출력
                if step == "step0_preprocessing":
                    if event_data.get("canvas_size"):
                        print(f"   Canvas Size: {event_data['canvas_size']}")
                    if event_data.get("object_count"):
                        print(f"   Object Count: {event_data['object_count']}")
                    if event_data.get("warnings"):
                        warnings = event_data["warnings"]
                        if warnings:
                            print(f"   ⚠️  경고: {len(warnings)}개")
                
                elif step == "step2_prompt_director":
                    if event_data.get("directed_prompt_count"):
                        print(f"   Directed Prompts: {event_data['directed_prompt_count']}개")
                
                elif step == "step3_global_director":
                    if event_data.get("final_prompt"):
                        prompt_preview = event_data["final_prompt"][:80]
                        print(f"   Final Prompt: {prompt_preview}...")
                    if event_data.get("sample_count"):
                        print(f"   Sample Count: {event_data['sample_count']}")
                
                elif step == "step4_generation":
                    if event_data.get("image_count"):
                        print(f"   Generated Images: {event_data['image_count']}개")
                    if event_data.get("mode"):
                        print(f"   Mode: {event_data['mode']}")
                
                step_events[step] = step_events.get(step, {})
                step_events[step]["completed"] = True
            
            elif event_type == "pipeline_completed":
                elapsed = time.time() - start_time
                print(f"\n🎉 [{event_count}] 파이프라인 완료! ({elapsed:.1f}초 소요)")
                if event_data.get("image_count"):
                    print(f"   생성된 이미지: {event_data['image_count']}개")
                if event_data.get("server_task_id"):
                    print(f"   Server Task ID: {event_data['server_task_id']}")
                if event_data.get("saved_paths"):
                    print(f"\n💾 저장된 경로:")
                    for path in event_data["saved_paths"][:3]:  # 처음 3개만 표시
                        print(f"   - {path}")
                    if len(event_data["saved_paths"]) > 3:
                        print(f"   ... 외 {len(event_data['saved_paths']) - 3}개")
            
            elif event_type == "pipeline_failed":
                elapsed = time.time() - start_time
                print(f"\n❌ [{event_count}] 파이프라인 실패 ({elapsed:.1f}초)")
                if message:
                    print(f"   오류: {message}")
            
            elif event_type == "error":
                print(f"\n❌ [{event_count}] 오류 발생")
                print(f"   Step: {step}")
                if message:
                    print(f"   Message: {message}")
            
            else:
                print(f"\n📨 [{event_count}] {event_type}")
                if message:
                    print(f"   {message}")
        
        total_elapsed = time.time() - start_time
        
        print(f"\n{'─' * 100}")
        print(f"\n📊 요약:")
        print(f"   총 이벤트 수: {event_count}개")
        print(f"   총 소요 시간: {total_elapsed:.2f}초")
        print(f"   완료된 단계:")
        for step, events in step_events.items():
            status = "✅" if events.get("completed") else "⏳"
            step_name = step.replace("step", "Step ").replace("_", " ").title()
            print(f"     {status} {step_name}")
        
        print(f"\n{'=' * 100}")
        
    except requests.exceptions.Timeout:
        print(f"\n⏱️  타임아웃 (600초 초과)")
    except requests.exceptions.ConnectionError:
        print(f"\n❌ 연결 실패!")
        print(f"   서버가 실행 중인지 확인하세요: {API_BASE_URL}")
        print(f"   서버 실행 명령: cd server && uvicorn src.main:app --reload --host 127.0.0.1 --port 8001")
    except KeyboardInterrupt:
        print(f"\n\n⚠️  사용자에 의해 중단됨")
    except Exception as e:
        print(f"\n❌ 오류 발생: {str(e)}")
        import traceback
        traceback.print_exc()


def list_samples():
    """사용 가능한 샘플 목록 출력"""
    samples = load_samples()
    
    print("\n사용 가능한 샘플 페이로드:")
    print("=" * 100)
    
    for idx, sample in enumerate(samples):
        print(f"\n[{idx}] {sample['name']}")
        print(f"    {sample['description']}")
        canvas = sample['payload']['canvas']
        print(f"    - Canvas: {canvas['width']}x{canvas['height']}")
        print(f"    - Objects: {len(sample['payload']['objects'])}개")
    
    print("\n" + "=" * 100)
    print("\n사용법:")
    print("  - SSE 테스트: python test_sse_stream.py [번호]")
    print("  - 샘플 목록: python test_sse_stream.py list")
    print()


if __name__ == "__main__":
    import sys
    
    if len(sys.argv) < 2:
        print("\n사용법:")
        print("  python test_sse_stream.py [번호]  - 특정 샘플 SSE 테스트 (0-9)")
        print("  python test_sse_stream.py list    - 샘플 목록 보기")
        print()
        list_samples()
    
    elif sys.argv[1] == 'list':
        list_samples()
    
    else:
        try:
            sample_idx = int(sys.argv[1])
            test_sse_stream(sample_idx)
        except ValueError:
            print(f"❌ 잘못된 입력: '{sys.argv[1]}'")
            print("   숫자(0-9) 또는 'list'를 입력하세요.")

