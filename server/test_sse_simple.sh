#!/bin/bash
# 간단한 SSE 테스트 스크립트

API_URL="http://localhost:8001/api/v1/photoshots/generate-stream"

# 간단한 페이로드 (미니멀 크림 광고)
PAYLOAD='{
  "client_request_id": "test_sse_001",
  "canvas": {
    "id": "canvas_test",
    "width": 512,
    "height": 512,
    "prompt": "minimalist studio photography, clean white background",
    "negative_prompt": "low quality, messy"
  },
  "elements": [
    {
      "id": "obj_cream",
      "type": "image",
      "offset": {"x": 150, "y": 150},
      "size": {"width": 212, "h": 275},
      "z_index": 10,
      "attributes": {
        "prompt": "premium face cream jar, white ceramic container"
      }
    }
  ]
}'

echo "SSE 스트리밍 테스트 시작..."
echo "POST $API_URL"
echo ""
echo "페이로드:"
echo "$PAYLOAD" | jq .
echo ""
echo "이벤트 수신 중..."
echo "─────────────────────────────────────────────────────────"

curl -N -X POST "$API_URL" \
  -H "Content-Type: application/json" \
  -d "$PAYLOAD" \
  2>&1 | while IFS= read -r line; do
    if [[ $line == data:* ]]; then
      echo "$line" | sed 's/^data: //' | jq -r '"\(.type) [\(.step)]: \(.message // "")"'
    fi
  done

