"""
이미지 생성 서비스 테스트
Google Vertex AI Imagen API 직접 사용 테스트
"""
import sys
import asyncio
sys.path.insert(0, '/Users/josongmin/Documents/jo-codes/hackertone/core/server')

from src.service.image_service import image_service
from src.infrastructure.config.settings import get_settings


async def test_image_generation():
    """이미지 생성 서비스 테스트"""
    print("=" * 80)
    print("이미지 생성 서비스 테스트")
    print("=" * 80)
    
    settings = get_settings()
    print(f"\n설정 확인:")
    print(f"  - API Key: {settings.google.api_key[:20]}...")
    print(f"  - Project ID: {settings.google.project_id or '(없음)'}")
    print(f"  - Location: {settings.google.location}")
    print(f"  - Model: {settings.google.model}")
    print(f"  - Use Vertex AI: {image_service.use_vertex_ai}")
    
    # 간단한 프롬프트로 테스트
    test_prompt = "A beautiful sunset over the ocean, high quality, photorealistic"
    test_negative = "low quality, blurry, distorted"
    
    print(f"\n테스트 프롬프트: {test_prompt}")
    print(f"네거티브 프롬프트: {test_negative}")
    print(f"\n이미지 생성 중...")
    
    try:
        images = await image_service.generate(
            prompt=test_prompt,
            negative_prompt=test_negative,
            width=512,
            height=512,
            num_images=1,
            guidance_scale=7.5,
            num_inference_steps=20
        )
        
        print(f"\n✅ 성공!")
        print(f"  - 생성된 이미지 수: {len(images)}")
        
        for idx, img_bytes in enumerate(images, 1):
            print(f"  - Image {idx}: {len(img_bytes)} bytes")
            # PNG 시그니처 확인
            if img_bytes.startswith(b'\x89PNG'):
                print(f"    ✓ PNG 형식 확인됨")
            else:
                print(f"    ⚠ PNG 형식이 아님 (시작 바이트: {img_bytes[:10]})")
        
        return images
        
    except Exception as e:
        print(f"\n❌ 실패: {str(e)}")
        import traceback
        traceback.print_exc()
        return None


if __name__ == "__main__":
    print("\n")
    print("╔" + "═" * 78 + "╗")
    print("║" + " " * 20 + "IMAGE GENERATION SERVICE TEST" + " " * 28 + "║")
    print("╚" + "═" * 78 + "╝")
    
    result = asyncio.run(test_image_generation())
    
    print("\n" + "=" * 80)
    if result:
        print("  테스트 완료!")
    else:
        print("  테스트 실패!")
    print("=" * 80 + "\n")

