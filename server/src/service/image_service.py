"""
이미지 생성 서비스 어댑터
Google Vertex AI Imagen API 직접 사용
"""
from typing import Optional, Dict, Any, List
import base64
import asyncio
from ..infrastructure.config.settings import get_settings

try:
    from google.cloud import aiplatform
    from vertexai.preview.vision_models import ImageGenerationModel
    VERTEX_AI_AVAILABLE = True
except ImportError:
    VERTEX_AI_AVAILABLE = False
    print("[ImageService] Warning: google-cloud-aiplatform not installed. Using REST API fallback.")


class ImageService:
    """이미지 생성 서비스 어댑터 (Google Vertex AI Imagen API 직접 사용)"""
    
    def __init__(self):
        """이미지 생성 서비스 초기화"""
        settings = get_settings()
        
        self.api_key = settings.google.api_key
        self.project_id = settings.google.project_id
        self.location = settings.google.location
        self.model = settings.google.model
        self.service_account_key_path = settings.google.service_account_key_path
        self.default_config = settings.image_generation
        
        # 서비스 계정 키 파일이 있으면 환경 변수 설정
        if self.service_account_key_path:
            import os
            from pathlib import Path
            # 현재 파일 기준으로 server/ 디렉토리 찾기
            # src/service/image_service.py -> server/
            current_file = Path(__file__).resolve()
            # parent.parent.parent = server/
            server_dir = current_file.parent.parent.parent
            key_file_path = server_dir / self.service_account_key_path
            
            if key_file_path.exists():
                os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = str(key_file_path.resolve())
                print(f"[ImageService] 서비스 계정 키 파일 설정: {key_file_path.resolve()}")
            else:
                print(f"[ImageService] 경고: 서비스 계정 키 파일을 찾을 수 없습니다: {key_file_path}")
                print(f"[ImageService]   서버 디렉토리: {server_dir}")
                print(f"[ImageService]   찾는 경로: {key_file_path}")
        
        # Vertex AI 초기화 (project_id가 있는 경우)
        self.use_vertex_ai = False
        if VERTEX_AI_AVAILABLE:
            if self.project_id:
                try:
                    aiplatform.init(project=self.project_id, location=self.location)
                    self.use_vertex_ai = True
                    print(f"[ImageService] Vertex AI SDK 초기화 완료 (project: {self.project_id})")
                except Exception as e:
                    print(f"[ImageService] Vertex AI 초기화 실패, REST API 사용: {e}")
                    self.use_vertex_ai = False
            else:
                print(f"[ImageService] project_id가 없어 Vertex AI SDK를 사용할 수 없습니다. REST API 사용.")
        else:
            if self.project_id:
                print(f"[ImageService] google-cloud-aiplatform 패키지가 설치되지 않았습니다. REST API 사용.")
            else:
                print(f"[ImageService] project_id와 google-cloud-aiplatform이 없어 Vertex AI를 사용할 수 없습니다.")
    
    async def generate(
        self,
        prompt: str,
        negative_prompt: Optional[str] = None,
        width: Optional[int] = None,
        height: Optional[int] = None,
        num_images: int = 1,
        guidance_scale: Optional[float] = None,
        num_inference_steps: Optional[int] = None,
        seed: Optional[int] = None,
        reference_images: Optional[List[Any]] = None,
        **kwargs
    ) -> List[bytes]:
        """
        Google Vertex AI Imagen API를 통한 이미지 생성
        
        Args:
            prompt: 이미지 생성 프롬프트
            negative_prompt: 네거티브 프롬프트 (선택사항)
            width: 이미지 너비 (기본값: 설정 파일에서 가져옴)
            height: 이미지 높이 (기본값: 설정 파일에서 가져옴)
            num_images: 생성할 이미지 개수
            guidance_scale: 가이던스 스케일 (기본값: 설정 파일에서 가져옴)
            num_inference_steps: 추론 스텝 수 (기본값: 설정 파일에서 가져옴)
            seed: 시드 값 (재현성을 위해)
            **kwargs: 추가 모델 파라미터
        
        Returns:
            생성된 이미지 바이트 리스트
        """
        # 기본값 설정
        width = width or self.default_config.default_width
        height = height or self.default_config.default_height
        guidance_scale = guidance_scale or self.default_config.default_guidance_scale
        num_inference_steps = num_inference_steps or self.default_config.default_steps
        
        # Vertex AI 최대 샘플 개수 제한 (최대 4개)
        if num_images > 4:
            print(f"[ImageService] Warning: num_images가 {num_images}개로 설정되었지만, Vertex AI 최대 제한은 4개입니다. 4개로 제한합니다.")
            num_images = 4
        if num_images < 1:
            print(f"[ImageService] Warning: num_images가 {num_images}개로 설정되었지만, 최소값은 1개입니다. 1개로 설정합니다.")
            num_images = 1
        
        # Reference images 처리
        if reference_images:
            print(f"[ImageService] {len(reference_images)}개 reference image 수신")
            # Reference images를 kwargs에 추가하여 하위 함수로 전달
            kwargs['reference_images'] = reference_images
        
        try:
            # Vertex AI를 사용할 수 있는 경우
            if self.use_vertex_ai and VERTEX_AI_AVAILABLE:
                return await self._generate_with_vertex_ai(
                    prompt=prompt,
                    negative_prompt=negative_prompt,
                    width=width,
                    height=height,
                    num_images=num_images,
                    guidance_scale=guidance_scale,
                    num_inference_steps=num_inference_steps,
                    seed=seed,
                    **kwargs
                )
            else:
                # REST API 직접 호출
                return await self._generate_with_rest_api(
                    prompt=prompt,
                    negative_prompt=negative_prompt,
                    width=width,
                    height=height,
                    num_images=num_images,
                    guidance_scale=guidance_scale,
                    num_inference_steps=num_inference_steps,
                    seed=seed,
                    **kwargs
                )
        
        except Exception as e:
            print(f"[ImageService] 이미지 생성 실패: {str(e)}")
            import traceback
            traceback.print_exc()
            raise Exception(f"이미지 생성 실패: {str(e)}")
    
    async def _generate_with_vertex_ai(
        self,
        prompt: str,
        negative_prompt: Optional[str],
        width: int,
        height: int,
        num_images: int,
        guidance_scale: float,
        num_inference_steps: int,
        seed: Optional[int],
        **kwargs
    ) -> List[bytes]:
        """Vertex AI SDK를 사용한 이미지 생성"""
        from vertexai.preview.vision_models import ImageGenerationModel
        
        print(f"[ImageService] Vertex AI SDK로 이미지 생성 시작...")
        print(f"  Model: {self.model}")
        print(f"  Prompt: {prompt[:100]}...")
        
        model = ImageGenerationModel.from_pretrained(self.model)
        
        # 이미지 생성 파라미터 구성
        # Vertex AI Imagen API 파라미터 형식 확인 필요
        generation_config = {
            "number_of_images": num_images,
        }
        
        # aspect_ratio는 지원되는 형식으로 변환 필요
        # 예: "1:1", "16:9", "9:16" 등
        aspect_ratio_str = self._convert_aspect_ratio(width, height)
        if aspect_ratio_str:
            generation_config["aspect_ratio"] = aspect_ratio_str
        
        if guidance_scale:
            generation_config["guidance_scale"] = guidance_scale
        # Vertex AI Imagen은 number_of_inference_steps 파라미터를 지원하지 않음
        # if num_inference_steps:
        #     generation_config["number_of_inference_steps"] = num_inference_steps
        if seed is not None:
            generation_config["seed"] = seed
        
        # 프롬프트 구성
        full_prompt = prompt
        if negative_prompt:
            # Vertex AI는 negative_prompt를 별도 파라미터로 지원할 수 있음
            generation_config["negative_prompt"] = negative_prompt
        
        # Reference images 처리 (kwargs에서 가져오기)
        reference_images = kwargs.get("reference_images")
        if reference_images:
            print(f"[ImageService] Reference images를 프롬프트에 반영")
            # Reference images 정보를 프롬프트에 추가 (API가 직접 지원하지 않는 경우)
            ref_context = " [Reference images provided for style guidance]"
            full_prompt = prompt + ref_context
        
        # 동기 함수를 비동기로 실행
        loop = asyncio.get_event_loop()
        try:
            response = await loop.run_in_executor(
                None,
                lambda: model.generate_images(
                    prompt=full_prompt,
                    **generation_config
                )
            )
        except Exception as e:
            raise Exception(f"Vertex AI 이미지 생성 실패: {str(e)}")
        
        # 응답에서 이미지 추출
        images = []
        for image in response.images:
            # PIL Image를 바이트로 변환
            import io
            from PIL import Image
            
            # GeneratedImage를 PIL Image로 변환
            if hasattr(image, '_pil_image'):
                pil_image = image._pil_image
            elif isinstance(image, Image.Image):
                pil_image = image
            else:
                # bytes로 변환 시도
                pil_image = Image.open(io.BytesIO(image._image_bytes)) if hasattr(image, '_image_bytes') else image
            
            img_bytes = io.BytesIO()
            pil_image.save(img_bytes, format='PNG')
            img_bytes.seek(0)
            images.append(img_bytes.read())
        
        print(f"[ImageService] Vertex AI로 {len(images)}개 이미지 생성 완료")
        return images
    
    def _convert_aspect_ratio(self, width: int, height: int) -> Optional[str]:
        """이미지 크기를 aspect ratio 문자열로 변환 (Vertex AI Imagen 지원 형식)"""
        # 일반적인 비율로 변환
        ratio = width / height
        
        # Vertex AI Imagen이 지원하는 비율만 반환
        # 지원 비율: 1:1, 16:9, 9:16, 4:3, 3:4
        if abs(ratio - 1.0) < 0.01:
            return "1:1"
        elif abs(ratio - 16/9) < 0.01:
            return "16:9"
        elif abs(ratio - 9/16) < 0.01:
            return "9:16"
        elif abs(ratio - 4/3) < 0.01:
            return "4:3"
        elif abs(ratio - 3/4) < 0.01:
            return "3:4"
        elif abs(ratio - 4/5) < 0.01 or abs(ratio - 0.8) < 0.01:
            # 4:5는 지원되지 않으므로 가장 가까운 3:4로 변환
            return "3:4"
        elif abs(ratio - 5/4) < 0.01 or abs(ratio - 1.25) < 0.01:
            # 5:4는 지원되지 않으므로 가장 가까운 4:3로 변환
            return "4:3"
        else:
            # 가장 가까운 지원 비율로 변환
            if ratio > 1.0:
                # 가로가 더 긴 경우
                if ratio > 1.5:
                    return "16:9"
                else:
                    return "4:3"
            else:
                # 세로가 더 긴 경우
                if ratio < 0.7:
                    return "9:16"
                else:
                    return "3:4"
    
    async def _generate_with_rest_api(
        self,
        prompt: str,
        negative_prompt: Optional[str],
        width: int,
        height: int,
        num_images: int,
        guidance_scale: float,
        num_inference_steps: int,
        seed: Optional[int],
        **kwargs
    ) -> List[bytes]:
        """REST API를 직접 호출한 이미지 생성"""
        # Google Imagen API는 Vertex AI를 통해서만 사용 가능
        # project_id가 없으면 에러 발생
        if not self.project_id:
            raise Exception(
                "Google Imagen API를 사용하려면 project_id가 필요합니다. "
                "config.yaml의 google.project_id를 설정하거나, "
                "google-cloud-aiplatform 패키지를 설치하고 Vertex AI SDK를 사용하세요."
            )
        
        try:
            import aiohttp
        except ImportError:
            raise Exception("aiohttp 패키지가 설치되지 않았습니다. 'pip install aiohttp'로 설치하세요.")
        
        import json
        
        # Vertex AI Imagen REST API 엔드포인트
        url = f"https://{self.location}-aiplatform.googleapis.com/v1/projects/{self.project_id}/locations/{self.location}/publishers/google/models/{self.model}:predict"
        
        # Aspect ratio를 지원되는 형식으로 변환
        aspect_ratio = self._convert_aspect_ratio(width, height)
        
        # Vertex AI 형식 요청 페이로드
        payload = {
            "instances": [{
                "prompt": prompt,
                "negative_prompt": negative_prompt or "",
            }],
            "parameters": {
                "sampleCount": num_images,
                "aspectRatio": aspect_ratio,
                "guidanceScale": guidance_scale,
                "numberOfSteps": num_inference_steps,
            }
        }
        if seed is not None:
            payload["parameters"]["seed"] = seed
        
        # 인증 토큰 가져오기
        access_token = self._get_access_token()
        if not access_token:
            raise Exception("Google Cloud 인증 토큰을 가져올 수 없습니다. 인증 설정을 확인하세요.")
        
        headers = {
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json"
        }
        
        print(f"[ImageService] Vertex AI REST API 호출: {url}")
        print(f"[ImageService] Payload: {json.dumps(payload, indent=2)[:200]}...")
        
        # API 호출
        async with aiohttp.ClientSession() as session:
            async with session.post(url, json=payload, headers=headers) as resp:
                response_text = await resp.text()
                
                if resp.status != 200:
                    raise Exception(f"API 호출 실패 ({resp.status}): {response_text[:500]}")
                
                try:
                    response_data = await resp.json()
                except:
                    raise Exception(f"응답 파싱 실패: {response_text[:500]}")
        
        # 응답에서 이미지 추출
        images = []
        
        if "predictions" in response_data:
            for prediction in response_data["predictions"]:
                if "bytesBase64Encoded" in prediction:
                    img_bytes = base64.b64decode(prediction["bytesBase64Encoded"])
                    if img_bytes.startswith(b'\x89PNG'):
                        images.append(img_bytes)
                    else:
                        print(f"[ImageService] Warning: 예상치 못한 이미지 형식 (시작 바이트: {img_bytes[:10]})")
                elif "image" in prediction:
                    # 직접 이미지 바이트가 있는 경우
                    img_data = prediction["image"]
                    if isinstance(img_data, str):
                        img_bytes = base64.b64decode(img_data)
                    else:
                        img_bytes = img_data
                    if img_bytes.startswith(b'\x89PNG'):
                        images.append(img_bytes)
        
        if not images:
            raise Exception(f"이미지를 추출할 수 없습니다. 응답: {json.dumps(response_data, indent=2)[:1000]}")
        
        print(f"[ImageService] REST API로 {len(images)}개 이미지 생성 완료")
        return images
    
    def _get_access_token(self) -> str:
        """Google Cloud 인증 토큰 가져오기"""
        try:
            from google.oauth2 import service_account
            from google.auth.transport.requests import Request
            import os
            
            # 서비스 계정 키 파일 경로 확인
            credentials_path = os.environ.get("GOOGLE_APPLICATION_CREDENTIALS")
            if not credentials_path or not os.path.exists(credentials_path):
                raise Exception("GOOGLE_APPLICATION_CREDENTIALS 환경 변수가 설정되지 않았거나 파일이 없습니다.")
            
            # 서비스 계정 인증 정보 로드
            credentials = service_account.Credentials.from_service_account_file(
                credentials_path,
                scopes=['https://www.googleapis.com/auth/cloud-platform']
            )
            
            # 토큰 갱신
            credentials.refresh(Request())
            return credentials.token
        except Exception as e:
            print(f"[ImageService] 토큰 가져오기 실패: {e}")
            import traceback
            traceback.print_exc()
            return ""
    
    async def generate_with_canvas(
        self,
        canvas_config: Dict[str, Any],
        elements: List[Dict[str, Any]],
        **kwargs
    ) -> bytes:
        """
        캔버스와 요소를 포함한 전체 이미지 생성
        
        Args:
            canvas_config: 캔버스 설정 (width, height, attributes 등)
            elements: 오브젝트 요소 리스트
            **kwargs: 추가 파라미터
        
        Returns:
            생성된 최종 이미지 바이트
        """
        # 캔버스 프롬프트와 요소 프롬프트 결합
        canvas_prompt = canvas_config.get("attributes", {}).get("prompt", "")
        canvas_negative = canvas_config.get("attributes", {}).get("negativePrompt", "")
        
        # 요소별 프롬프트 처리
        element_prompts = []
        for element in elements:
            if element.get("attributes", {}).get("prompt"):
                element_prompts.append(element["attributes"]["prompt"])
        
        # 전체 프롬프트 결합
        combined_prompt = canvas_prompt
        if element_prompts:
            combined_prompt += ", " + ", ".join(element_prompts)
        
        # 이미지 생성
        width = canvas_config.get("width")
        height = canvas_config.get("height")
        guidance_scale = canvas_config.get("attributes", {}).get("guidanceScale")
        steps = canvas_config.get("attributes", {}).get("steps")
        seed = canvas_config.get("attributes", {}).get("seed")
        
        images = await self.generate(
            prompt=combined_prompt,
            negative_prompt=canvas_negative,
            width=width,
            height=height,
            guidance_scale=guidance_scale,
            num_inference_steps=steps,
            seed=seed,
            **kwargs
        )
        
        return images[0] if images else b""


# 전역 이미지 서비스 인스턴스
image_service = ImageService()

