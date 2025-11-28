"""
이미지 저장 기능 테스트
"""
import sys
import uuid
from pathlib import Path
sys.path.insert(0, '/Users/josongmin/Documents/jo-codes/hackertone/core/server')

from src.infrastructure.storage.image_storage import image_storage


def create_test_image(width: int, height: int, name: str) -> bytes:
    """테스트용 더미 이미지 데이터 생성"""
    # 더미 PNG 헤더 + 데이터
    dummy_data = f"DUMMY_IMAGE_{name}_{width}x{height}".encode('utf-8')
    # 최소 10KB 만들기
    return dummy_data * 200


def test_image_storage():
    """이미지 저장 테스트"""
    print("=" * 80)
    print("이미지 저장 기능 테스트")
    print("=" * 80)
    
    # Job ID 생성
    job_id = str(uuid.uuid4())
    print(f"\n📋 Job ID: {job_id}")
    
    # 테스트 이미지 생성 (4개)
    print("\n🎨 테스트 이미지 생성 중...")
    test_images = [
        create_test_image(1080, 1920, "red"),
        create_test_image(1080, 1920, "green"),
        create_test_image(1080, 1920, "blue"),
        create_test_image(1080, 1920, "yellow"),
    ]
    print(f"  ✓ {len(test_images)}개 이미지 생성 완료")
    for idx, img in enumerate(test_images, 1):
        print(f"    - Image {idx}: {len(img)} bytes")
    
    # 메타데이터
    metadata = {
        "canvas_id": "canvas_001",
        "canvas_size": "1080x1920",
        "object_count": 2,
        "generation_spec": {
            "model": "gemini-3-pro-image",
            "aspect_ratio": "9:16",
            "sample_count": 4
        },
        "test_mode": True
    }
    
    # 이미지 저장
    print(f"\n💾 이미지 저장 중...")
    print(f"   출력 디렉토리: {image_storage.get_output_dir()}")
    
    saved_paths = image_storage.save_images(
        images=test_images,
        job_id=job_id,
        metadata=metadata
    )
    
    print(f"\n✅ 저장 완료!")
    print(f"   총 {len(saved_paths)}개 파일 저장됨")
    print(f"   위치: {image_storage.get_output_dir()}/{job_id}/")
    
    # 저장된 파일 확인
    print(f"\n📁 저장된 파일 목록:")
    job_dir = image_storage.get_output_dir() / job_id
    for file_path in sorted(job_dir.iterdir()):
        file_size = file_path.stat().st_size
        size_kb = file_size / 1024
        print(f"   - {file_path.name} ({size_kb:.1f} KB)")
    
    print("\n" + "=" * 80)
    print("✓ 테스트 성공!")
    print("=" * 80)
    
    return saved_paths


if __name__ == "__main__":
    test_image_storage()

