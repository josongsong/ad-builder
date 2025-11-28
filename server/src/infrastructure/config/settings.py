"""
애플리케이션 설정 관리
YAML 설정 파일 기반 관리
"""
import yaml
from pathlib import Path
from typing import Optional
from pydantic import BaseModel


class OpenAIConfig(BaseModel):
    """OpenAI 설정"""
    api_key: str
    model: str = "gpt-4o-mini"
    pro_model: str = "gpt-4o"


class GoogleConfig(BaseModel):
    """Google 설정"""
    api_key: str
    project_id: str = ""
    location: str = "us-central1"
    model: str = "imagen-3"
    service_account_key_path: str = ""  # 서비스 계정 키 파일 경로 (선택사항)


class ServerConfig(BaseModel):
    """서버 설정"""
    host: str = "0.0.0.0"
    port: int = 8000
    debug: bool = False


class ImageGenerationConfig(BaseModel):
    """이미지 생성 기본값"""
    default_width: int = 1024
    default_height: int = 1024
    default_guidance_scale: float = 7.5
    default_steps: int = 30
    timeout: int = 300


class VideoGenerationConfig(BaseModel):
    """동영상 생성 기본값"""
    model: str = "veo-001"
    default_duration: int = 5
    default_fps: int = 30
    default_width: int = 1280
    default_height: int = 720
    timeout: int = 600


class Settings(BaseModel):
    """애플리케이션 설정"""
    openai: OpenAIConfig
    google: GoogleConfig
    server: ServerConfig = ServerConfig()
    image_generation: ImageGenerationConfig = ImageGenerationConfig()
    video_generation: VideoGenerationConfig = VideoGenerationConfig()
    
    @classmethod
    def load_from_file(cls, config_path: Optional[Path] = None) -> "Settings":
        """
        YAML 설정 파일에서 설정 로드
        
        Args:
            config_path: 설정 파일 경로 (기본값: server/config.yaml)
        
        Returns:
            Settings 인스턴스
        """
        if config_path is None:
            # server 디렉토리의 config.yaml 찾기
            current_file = Path(__file__)
            # src/infrastructure/config/settings.py -> server/
            server_dir = current_file.parent.parent.parent.parent
            config_path = server_dir / "config.yaml"
        
        if not config_path.exists():
            raise FileNotFoundError(f"설정 파일을 찾을 수 없습니다: {config_path}")
        
        with open(config_path, "r", encoding="utf-8") as f:
            config_data = yaml.safe_load(f)
        
        return cls(**config_data)


# 전역 설정 인스턴스 (애플리케이션 시작 시 로드)
_settings: Optional[Settings] = None


def get_settings() -> Settings:
    """전역 설정 인스턴스 가져오기"""
    global _settings
    if _settings is None:
        _settings = Settings.load_from_file()
    return _settings


# 하위 호환성을 위한 settings 변수
settings = None  # 애플리케이션 시작 시 초기화됨

