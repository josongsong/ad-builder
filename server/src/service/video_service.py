"""
동영상 생성 서비스
Google Vertex AI Veo 모델 사용
"""
from typing import Optional, List
import asyncio
from ..infrastructure.config.settings import get_settings

try:
    from google.cloud import aiplatform
    from vertexai.preview.vision_models import VideoGenerationModel
    VERTEX_AI_AVAILABLE = True
except ImportError:
    VERTEX_AI_AVAILABLE = False
    print("[VideoService] Warning: google-cloud-aiplatform not installed. Video generation unavailable.")


class VideoService:
    """동영상 생성 서비스 (Google Vertex AI Veo)"""
    
    def __init__(self):
        """동영상 생성 서비스 초기화"""
        settings = get_settings()
        
        self.project_id = settings.google.project_id
        self.location = settings.google.location
        self.model = settings.video_generation.model
        self.service_account_key_path = settings.google.service_account_key_path
        self.default_config = settings.video_generation
        
        # 서비스 계정 키 파일이 있으면 환경 변수 설정
        if self.service_account_key_path:
            import os
            from pathlib import Path
            current_file = Path(__file__).resolve()
            server_dir = current_file.parent.parent.parent
            key_file_path = server_dir / self.service_account_key_path
            
            if key_file_path.exists():
                os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = str(key_file_path.resolve())
                print(f"[VideoService] 서비스 계정 키 파일 설정: {key_file_path.resolve()}")
            else:
                print(f"[VideoService] 경고: 서비스 계정 키 파일을 찾을 수 없습니다: {key_file_path}")
        
        # Vertex AI 초기화
        self.use_vertex_ai = False
        if VERTEX_AI_AVAILABLE:
            if self.project_id:
                try:
                    aiplatform.init(project=self.project_id, location=self.location)
                    self.use_vertex_ai = True
                    print(f"[VideoService] Vertex AI SDK 초기화 완료 (project: {self.project_id})")
                except Exception as e:
                    print(f"[VideoService] Vertex AI 초기화 실패: {e}")
                    self.use_vertex_ai = False
            else:
                print(f"[VideoService] project_id가 없어 Vertex AI SDK를 사용할 수 없습니다.")
        else:
            print(f"[VideoService] google-cloud-aiplatform 패키지가 설치되지 않았습니다.")
    
    async def generate(
        self,
        prompt: str,
        negative_prompt: Optional[str] = None,
        duration: Optional[int] = None,
        fps: Optional[int] = None,
        width: Optional[int] = None,
        height: Optional[int] = None,
        guidance_scale: Optional[float] = None,
        seed: Optional[int] = None,
        **kwargs
    ) -> bytes:
        """
        Google Vertex AI Veo를 통한 동영상 생성
        
        Args:
            prompt: 동영상 생성 프롬프트
            negative_prompt: 네거티브 프롬프트
            duration: 동영상 길이 (초)
            fps: 프레임 레이트
            width: 동영상 너비
            height: 동영상 높이
            guidance_scale: 가이던스 스케일
            seed: 시드 값
        
        Returns:
            생성된 동영상 바이트 (MP4 형식)
        """
        if not self.use_vertex_ai or not VERTEX_AI_AVAILABLE:
            raise Exception(
                "동영상 생성을 사용하려면 google-cloud-aiplatform 패키지와 project_id가 필요합니다."
            )
        
        # 기본값 설정
        duration = duration or self.default_config.default_duration
        fps = fps or self.default_config.default_fps
        width = width or self.default_config.default_width
        height = height or self.default_config.default_height
        guidance_scale = guidance_scale or 7.5
        
        print(f"[VideoService] 동영상 생성 시작...")
        print(f"  Model: {self.model}")
        print(f"  Duration: {duration}s")
        print(f"  Resolution: {width}x{height}")
        print(f"  FPS: {fps}")
        print(f"  Prompt: {prompt[:100]}...")
        
        try:
            return await self._generate_with_vertex_ai(
                prompt=prompt,
                negative_prompt=negative_prompt,
                duration=duration,
                fps=fps,
                width=width,
                height=height,
                guidance_scale=guidance_scale,
                seed=seed,
                **kwargs
            )
        except Exception as e:
            print(f"[VideoService] 동영상 생성 실패: {str(e)}")
            import traceback
            traceback.print_exc()
            raise Exception(f"동영상 생성 실패: {str(e)}")
    
    async def _generate_with_vertex_ai(
        self,
        prompt: str,
        negative_prompt: Optional[str],
        duration: int,
        fps: int,
        width: int,
        height: int,
        guidance_scale: float,
        seed: Optional[int],
        **kwargs
    ) -> bytes:
        """Vertex AI SDK를 사용한 동영상 생성"""
        from vertexai.preview.vision_models import VideoGenerationModel
        
        model = VideoGenerationModel.from_pretrained(self.model)
        
        # 동영상 생성 파라미터 구성
        generation_config = {
            "duration": duration,
        }
        
        # Aspect ratio 설정
        aspect_ratio = self._convert_aspect_ratio(width, height)
        if aspect_ratio:
            generation_config["aspect_ratio"] = aspect_ratio
        
        if guidance_scale:
            generation_config["guidance_scale"] = guidance_scale
        
        if seed is not None:
            generation_config["seed"] = seed
        
        # 네거티브 프롬프트 추가
        if negative_prompt:
            generation_config["negative_prompt"] = negative_prompt
        
        # 동기 함수를 비동기로 실행
        loop = asyncio.get_event_loop()
        try:
            response = await loop.run_in_executor(
                None,
                lambda: model.generate_videos(
                    prompt=prompt,
                    **generation_config
                )
            )
        except Exception as e:
            raise Exception(f"Vertex AI 동영상 생성 실패: {str(e)}")
        
        # 응답에서 동영상 추출
        if not response.videos:
            raise Exception("동영상이 생성되지 않았습니다.")
        
        video = response.videos[0]
        
        # 동영상을 바이트로 변환
        if hasattr(video, '_video_bytes'):
            video_bytes = video._video_bytes
        elif hasattr(video, 'save'):
            # 임시 파일에 저장 후 읽기
            import tempfile
            with tempfile.NamedTemporaryFile(suffix='.mp4', delete=False) as tmp:
                video.save(tmp.name)
                with open(tmp.name, 'rb') as f:
                    video_bytes = f.read()
                import os
                os.unlink(tmp.name)
        else:
            raise Exception("동영상 데이터를 추출할 수 없습니다.")
        
        print(f"[VideoService] 동영상 생성 완료 ({len(video_bytes)} bytes)")
        return video_bytes
    
    def _convert_aspect_ratio(self, width: int, height: int) -> Optional[str]:
        """동영상 크기를 aspect ratio 문자열로 변환"""
        ratio = width / height
        
        # 일반적인 비율
        if abs(ratio - 16/9) < 0.01:
            return "16:9"
        elif abs(ratio - 9/16) < 0.01:
            return "9:16"
        elif abs(ratio - 4/3) < 0.01:
            return "4:3"
        elif abs(ratio - 1.0) < 0.01:
            return "1:1"
        else:
            # 가장 가까운 비율로 변환
            if ratio > 1.0:
                return "16:9"
            else:
                return "9:16"


# 전역 동영상 서비스 인스턴스
video_service = VideoService()

