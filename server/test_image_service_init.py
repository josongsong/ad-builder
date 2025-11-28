"""
이미지 서비스 초기화 테스트
"""
import sys
sys.path.insert(0, '/Users/josongmin/Documents/jo-codes/hackertone/core/server')

from src.infrastructure.config.settings import get_settings


def test_service_init():
    """서비스 초기화 테스트"""
    print("=" * 80)
    print("이미지 서비스 초기화 테스트")
    print("=" * 80)
    
    try:
        # 설정 로드 테스트
        print("\n1. 설정 로드 테스트...")
        settings = get_settings()
        print(f"   ✓ 설정 로드 성공")
        print(f"     - API Key: {settings.google.api_key[:20]}...")
        print(f"     - Project ID: {settings.google.project_id or '(없음)'}")
        print(f"     - Location: {settings.google.location}")
        print(f"     - Model: {settings.google.model}")
        
        # 이미지 서비스 import 테스트
        print("\n2. 이미지 서비스 import 테스트...")
        try:
            from src.service.image_service import image_service
            print(f"   ✓ 이미지 서비스 import 성공")
            print(f"     - Use Vertex AI: {image_service.use_vertex_ai}")
            print(f"     - Model: {image_service.model}")
            print(f"     - Default Width: {image_service.default_config.default_width}")
            print(f"     - Default Height: {image_service.default_config.default_height}")
        except ImportError as e:
            print(f"   ⚠ Import 경고: {e}")
            print(f"     (일부 패키지가 설치되지 않았을 수 있습니다)")
        
        # Vertex AI 사용 가능 여부 확인
        print("\n3. Vertex AI 사용 가능 여부 확인...")
        try:
            from google.cloud import aiplatform
            print(f"   ✓ google-cloud-aiplatform 설치됨")
        except ImportError:
            print(f"   ⚠ google-cloud-aiplatform 미설치 (REST API 사용)")
        
        print("\n" + "=" * 80)
        print("✓ 초기화 테스트 완료!")
        print("=" * 80)
        print("\n다음 단계:")
        print("  1. 필요한 패키지 설치: pip install google-cloud-aiplatform aiohttp")
        print("  2. Google Cloud 인증 설정 (project_id가 있는 경우)")
        print("  3. 실제 이미지 생성 테스트 실행")
        
        return True
        
    except Exception as e:
        print(f"\n❌ 테스트 실패: {str(e)}")
        import traceback
        traceback.print_exc()
        return False


if __name__ == "__main__":
    print("\n")
    print("╔" + "═" * 78 + "╗")
    print("║" + " " * 25 + "SERVICE INIT TEST" + " " * 37 + "║")
    print("╚" + "═" * 78 + "╝")
    
    success = test_service_init()
    
    print("\n" + "=" * 80)
    if success:
        print("  테스트 완료!")
    else:
        print("  테스트 실패!")
    print("=" * 80 + "\n")

