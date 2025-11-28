"""
화장품 이미지 생성 테스트
화장품 제품 이미지 생성 샘플
"""
import sys
import asyncio
import uuid
sys.path.insert(0, '/Users/josongmin/Documents/jo-codes/hackertone/core/server')

from src.service.image_service import image_service
from src.infrastructure.config.settings import get_settings
from src.infrastructure.storage.image_storage import image_storage


# 화장품 제품별 샘플 프롬프트
COSMETIC_SAMPLES = [
    {
        "name": "세럼",
        "prompt": "Luxury cosmetic serum bottle, clear glass with golden cap, premium skincare product, professional product photography, minimalist white background, soft studio lighting, high-end beauty brand aesthetic, crystal clear liquid visible inside, elegant typography on label",
        "negative_prompt": "low quality, blurry, distorted, cluttered background, poor lighting, cheap packaging, unprofessional"
    },
    {
        "name": "크림",
        "prompt": "Premium face cream jar, elegant white ceramic container with gold lid, luxury skincare product, professional beauty photography, clean minimalist background, soft diffused lighting, high-end cosmetic brand style, smooth texture visible, sophisticated packaging design",
        "negative_prompt": "low quality, blurry, distorted, messy background, harsh lighting, cheap materials, unprofessional"
    },
    {
        "name": "립스틱",
        "prompt": "Luxury lipstick tube, sleek black and gold design, premium makeup product, professional beauty photography, minimalist white background, elegant studio lighting, high-end cosmetic brand aesthetic, perfect cylindrical shape, sophisticated packaging",
        "negative_prompt": "low quality, blurry, distorted, cluttered background, poor lighting, cheap plastic, unprofessional"
    },
    {
        "name": "아이크림",
        "prompt": "Premium eye cream jar, elegant glass container with silver cap, luxury anti-aging skincare product, professional product photography, clean white background, soft natural lighting, high-end beauty brand style, sophisticated minimalist design",
        "negative_prompt": "low quality, blurry, distorted, busy background, harsh shadows, cheap packaging, unprofessional"
    }
]


async def test_cosmetic_generation():
    """화장품 이미지 생성 테스트"""
    print("=" * 80)
    print("화장품 이미지 생성 테스트")
    print("=" * 80)
    
    settings = get_settings()
    print(f"\n설정:")
    print(f"  - Project ID: {settings.google.project_id}")
    print(f"  - Location: {settings.google.location}")
    print(f"  - Model: {settings.google.model}")
    
    print(f"\n생성할 화장품 제품: {len(COSMETIC_SAMPLES)}개")
    for idx, sample in enumerate(COSMETIC_SAMPLES, 1):
        print(f"  {idx}. {sample['name']}")
    
    print(f"\n이미지 생성 시작...")
    print()
    
    all_results = []
    
    for idx, sample in enumerate(COSMETIC_SAMPLES, 1):
        print(f"[{idx}/{len(COSMETIC_SAMPLES)}] {sample['name']} 생성 중...")
        
        try:
            images = await image_service.generate(
                prompt=sample['prompt'],
                negative_prompt=sample['negative_prompt'],
                width=1024,
                height=1024,
                num_images=1,
                guidance_scale=7.5,
                num_inference_steps=30
            )
            
            if images:
                print(f"  ✓ 생성 완료: {len(images[0])} bytes")
                
                # 이미지 저장
                job_id = str(uuid.uuid4())
                saved_paths = image_storage.save_images(
                    images=images,
                    job_id=job_id,
                    metadata={
                        "product_type": sample['name'],
                        "prompt": sample['prompt'],
                        "negative_prompt": sample['negative_prompt'],
                        "width": 1024,
                        "height": 1024,
                        "model": settings.google.model,
                        "guidance_scale": 7.5,
                        "steps": 30,
                    }
                )
                print(f"  ✓ 저장 완료: {saved_paths[0]}")
                all_results.append({
                    "product": sample['name'],
                    "success": True,
                    "paths": saved_paths
                })
            else:
                print(f"  ✗ 생성 실패: 이미지가 생성되지 않았습니다")
                all_results.append({
                    "product": sample['name'],
                    "success": False
                })
                
        except Exception as e:
            print(f"  ✗ 생성 실패: {str(e)}")
            all_results.append({
                "product": sample['name'],
                "success": False,
                "error": str(e)
            })
        
        print()
    
    # 결과 요약
    print("=" * 80)
    print("생성 결과 요약")
    print("=" * 80)
    
    success_count = sum(1 for r in all_results if r.get('success'))
    print(f"\n성공: {success_count}/{len(COSMETIC_SAMPLES)}")
    
    for result in all_results:
        status = "✓" if result.get('success') else "✗"
        print(f"  {status} {result['product']}")
        if result.get('success') and result.get('paths'):
            print(f"    저장 위치: {result['paths'][0]}")
    
    print(f"\n모든 이미지 저장 위치: {image_storage.get_output_dir()}/")
    
    return all_results


if __name__ == "__main__":
    print("\n")
    print("╔" + "═" * 78 + "╗")
    print("║" + " " * 20 + "COSMETIC IMAGE GENERATION TEST" + " " * 25 + "║")
    print("╚" + "═" * 78 + "╝")
    
    results = asyncio.run(test_cosmetic_generation())
    
    print("\n" + "=" * 80)
    success_count = sum(1 for r in results if r.get('success'))
    if success_count == len(results):
        print("  ✅ 모든 테스트 성공!")
    else:
        print(f"  ⚠️  {success_count}/{len(results)}개 성공")
    print("=" * 80 + "\n")

