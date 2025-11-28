#!/bin/bash

# Real-ESRGAN 모델 다운로드 스크립트

set -e

echo "🔽 Real-ESRGAN 모델 다운로드 중..."

# weights 디렉토리 생성
mkdir -p weights
cd weights

# RealESRGAN_x4plus 모델 다운로드
MODEL_URL="https://github.com/xinntao/Real-ESRGAN/releases/download/v0.1.0/RealESRGAN_x4plus.pth"
MODEL_FILE="RealESRGAN_x4plus.pth"

if [ -f "$MODEL_FILE" ]; then
    echo "✅ 모델이 이미 존재합니다: $MODEL_FILE"
    echo "   크기: $(du -h $MODEL_FILE | cut -f1)"
else
    echo "📦 다운로드 중: $MODEL_URL"
    curl -L -o "$MODEL_FILE" "$MODEL_URL"
    echo "✅ 다운로드 완료: $MODEL_FILE"
    echo "   크기: $(du -h $MODEL_FILE | cut -f1)"
fi

cd ..

echo ""
echo "✨ Real-ESRGAN 모델 설정 완료!"
echo "   경로: weights/$MODEL_FILE"
echo ""
echo "다음 단계:"
echo "  1. ImageMagick 설치 (macOS): brew install imagemagick"
echo "  2. 의존성 설치: uv sync"
echo "  3. 서버 실행: just dev"

