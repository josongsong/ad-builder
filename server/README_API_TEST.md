# API 테스트 가이드

## 사전 준비

### 1. 의존성 설치
```bash
cd server
pip install google-generativeai pyyaml aiohttp pillow
```

또는 uv 사용:
```bash
cd server
just install
```

### 2. 설정 확인
`server/config.yaml` 파일이 존재하고 Google API 키가 설정되어 있는지 확인

## 서버 실행

```bash
cd server
uvicorn src.main:app --reload --host 127.0.0.1 --port 8000
```

또는:
```bash
cd server
just dev
```

## API 테스트

### 샘플 페이로드 목록 보기
```bash
python3 test_api_samples.py list
```

### 특정 샘플 테스트
```bash
# [0] 럭셔리 세럼 광고 (여름 컨셉)
python3 test_api_samples.py 0

# [1] 미니멀 크림 광고
python3 test_api_samples.py 1

# [2] 고급 립스틱 광고
python3 test_api_samples.py 2

# [3] 자연주의 아이크림
python3 test_api_samples.py 3

# [4] 프리미엄 앰플 세트
python3 test_api_samples.py 4
```

### 모든 샘플 순차 테스트
```bash
python3 test_api_samples.py all
```

## 결과 확인

생성된 이미지는 다음 위치에 저장됩니다:
```
server/output/{server_task_id}/
├── image_01_20251127_145522.png
├── image_02_20251127_145522.png
├── image_03_20251127_145522.png
├── image_04_20251127_145522.png
└── metadata_20251127_145522.json
```

## cURL로 직접 테스트

```bash
curl -X POST "http://localhost:8000/api/v1/photoshots/generate" \
  -H "Content-Type: application/json" \
  -d @test_samples/api_payloads.json
```

