"""
실제 API 호출 테스트
"""
import sys
import asyncio
sys.path.insert(0, '/Users/josongmin/Documents/jo-codes/hackertone/core/server')

from src.service.image_service import image_service
from src.infrastructure.config.settings import get_settings
from src.infrastructure.storage.image_storage import image_storage
import uuid


async def test_api_call():
    """실제 API 호출 테스트"""
    print("=" * 80)
    print("실제 API 호출 테스트")
    print("=" * 80)
    
    settings = get_settings()
    print(f"\n설정:")
    print(f"  - Project ID: {settings.google.project_id or '(없음 - Vertex AI 사용 불가)'}")
    print(f"  - Location: {settings.google.location}")
    print(f"  - Model: {settings.google.model}")
    print(f"  - Use Vertex AI: {image_service.use_vertex_ai}")
    
    if not settings.google.project_id:
        print("\n⚠️  경고: project_id가 설정되지 않았습니다.")
        print("   Google Imagen API는 Vertex AI를 통해서만 사용 가능합니다.")
        print("   config.yaml에 project_id를 설정하거나,")
        print("   google-cloud-aiplatform 패키지를 설치하고 Vertex AI SDK를 사용하세요.")
        print("\n   테스트를 계속 진행하면 에러가 발생합니다...")
        print()
    
    # 화장품 이미지 생성 프롬프트
    test_prompt = "Luxury cosmetic serum bottle, clear glass with golden cap, premium skincare product, professional product photography, minimalist white background, soft studio lighting, high-end beauty brand aesthetic, crystal clear liquid visible inside, elegant typography on label"
    test_negative = "low quality, blurry, distorted, cluttered background, poor lighting, cheap packaging, unprofessional"
    
    print(f"\n테스트 프롬프트: {test_prompt}")
    print(f"네거티브 프롬프트: {test_negative}")
    print(f"\n이미지 생성 시도 중...")
    print()
    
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
        
        # 이미지 저장
        print(f"\n💾 이미지 저장 중...")
        job_id = str(uuid.uuid4())
        saved_paths = image_storage.save_images(
            images=images,
            job_id=job_id,
            metadata={
                "test": True,
                "prompt": test_prompt,
                "negative_prompt": test_negative,
                "width": 512,
                "height": 512,
                "model": settings.google.model,
            }
        )
        print(f"✅ {len(saved_paths)}개 이미지 저장 완료")
        print(f"   위치: {image_storage.get_output_dir()}/{job_id}/")
        
        return images
        
    except Exception as e:
        print(f"\n❌ 실패: {str(e)}")
        print(f"\n에러 타입: {type(e).__name__}")
        import traceback
        print("\n상세 에러:")
        traceback.print_exc()
        return None


if __name__ == "__main__":
    print("\n")
    print("╔" + "═" * 78 + "╗")
    print("║" + " " * 20 + "ACTUAL API CALL TEST" + " " * 37 + "║")
    print("╚" + "═" * 78 + "╝")
    
    result = asyncio.run(test_api_call())
    
    print("\n" + "=" * 80)
    if result:
        print("  ✅ 테스트 성공!")
    else:
        print("  ❌ 테스트 실패!")
        print("\n  해결 방법:")
        print("  1. config.yaml에 google.project_id 설정")
        print("  2. Google Cloud 인증 설정 (gcloud auth application-default login)")
        print("  3. 또는 google-cloud-aiplatform 패키지 설치")
    print("=" * 80 + "\n")

