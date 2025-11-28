#!/bin/bash

# SOTA 텍스트 렌더링 파이프라인 설치 스크립트

set -e

echo "🚀 SOTA 텍스트 렌더링 파이프라인 설치 시작..."
echo ""

# 1. 시스템 의존성 확인
echo "1️⃣  시스템 의존성 확인..."

if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS
    if ! command -v brew &> /dev/null; then
        echo "❌ Homebrew가 설치되지 않았습니다."
        echo "   설치: /bin/bash -c \"\$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)\""
        exit 1
    fi
    
    # ImageMagick 확인
    if ! command -v convert &> /dev/null; then
        echo "📦 ImageMagick 설치 중..."
        brew install imagemagick
    else
        echo "✅ ImageMagick 이미 설치됨"
    fi
    
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    # Linux
    if ! command -v convert &> /dev/null; then
        echo "📦 ImageMagick 설치 중..."
        sudo apt-get update
        sudo apt-get install -y imagemagick libmagickwand-dev
    else
        echo "✅ ImageMagick 이미 설치됨"
    fi
else
    echo "⚠️  알 수 없는 OS: $OSTYPE"
    echo "   ImageMagick을 수동으로 설치하세요."
fi

echo ""

# 2. Python 의존성 설치
echo "2️⃣  Python 의존성 설치..."

if command -v uv &> /dev/null; then
    echo "📦 uv로 의존성 설치 중..."
    uv sync
else
    echo "📦 pip로 의존성 설치 중..."
    pip install -e .
fi

echo "✅ Python 의존성 설치 완료"
echo ""

# 3. Real-ESRGAN 모델 다운로드
echo "3️⃣  Real-ESRGAN 모델 다운로드..."

bash scripts/download_esrgan_model.sh

echo ""

# 4. 테스트
echo "4️⃣  설치 테스트..."

python -c "
import skia
import uharfbuzz as hb
from wand.image import Image as WandImage
print('✅ Skia:', skia.__version__)
print('✅ HarfBuzz:', hb.__version__)
print('✅ Wand: 설치됨')
try:
    from realesrgan import RealESRGANer
    print('✅ Real-ESRGAN: 설치됨')
except ImportError:
    print('⚠️  Real-ESRGAN: 설치 실패 (옵션)')
"

echo ""
echo "🎉 SOTA 텍스트 렌더링 파이프라인 설치 완료!"
echo ""
echo "사용 방법:"
echo "  1. 서버 실행: just dev"
echo "  2. 텍스트 오브젝트에 다음 프롬프트 사용:"
echo "     - 'gradient gold, outline' - 그라데이션 + 외곽선"
echo "     - 'glow effect, soft shadow' - 글로우 + 섀도우"
echo "     - 'embossed text' - 엠보싱 효과"
echo ""

