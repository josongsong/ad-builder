"""
Gemini API 서비스
Gemini 2.5 Flash, Gemini 2.5 Pro 통합
"""
import json
from typing import Optional, Dict, Any, List
from ..infrastructure.config.settings import get_settings
import google.generativeai as genai


class GeminiService:
    """Gemini API 서비스"""
    
    def __init__(self):
        import os
        settings = get_settings()
        
        # 환경 변수에서 API 키 확인 (우선순위 높음)
        api_key = os.getenv("GEMINI_API_KEY") or settings.google.api_key
        
        if not api_key or len(api_key) < 20:
            raise ValueError(
                "Gemini API 키가 설정되지 않았습니다. "
                "환경 변수 GEMINI_API_KEY를 설정하거나 config.yaml의 google.api_key를 설정하세요."
            )
        
        # API 키 형식 검증 (Gemini API 키는 보통 AIza로 시작)
        if not api_key.startswith("AIza") and len(api_key) < 30:
            print(f"[GeminiService] 경고: API 키 형식이 올바르지 않을 수 있습니다. (길이: {len(api_key)})")
        
        genai.configure(api_key=api_key)
        
        # 모델 인스턴스
        self.flash_model = genai.GenerativeModel('gemini-2.0-flash-exp')
        # Pro 모델: gemini-1.5-pro가 없으면 Flash 사용
        # 초기화 시점에서는 모델 객체만 생성하고, 실제 호출 시점에서 사용 가능 여부 확인
        self.pro_model_name = 'gemini-1.5-pro'  # 시도할 Pro 모델 이름
        self.pro_model = self.flash_model  # 기본값은 Flash
    
    async def generate_with_flash(
        self,
        prompt: str,
        system_instruction: Optional[str] = None,
        response_mime_type: str = "text/plain",
        **kwargs
    ) -> str:
        """
        Gemini 2.5 Flash로 텍스트 생성 (Low Latency)
        
        Args:
            prompt: 사용자 프롬프트
            system_instruction: 시스템 지시사항
            response_mime_type: 응답 MIME 타입 (application/json 등)
            **kwargs: 추가 파라미터
        
        Returns:
            생성된 텍스트
        """
        generation_config = {
            "response_mime_type": response_mime_type,
            **kwargs
        }
        
        if system_instruction:
            model = genai.GenerativeModel(
                'gemini-2.0-flash-exp',
                system_instruction=system_instruction
            )
        else:
            model = self.flash_model
        
        response = await model.generate_content_async(
            prompt,
            generation_config=generation_config
        )
        
        return response.text
    
    async def generate_with_pro(
        self,
        prompt: str,
        system_instruction: Optional[str] = None,
        response_mime_type: str = "text/plain",
        **kwargs
    ) -> str:
        """
        Gemini 2.5 Pro로 텍스트 생성 (High Reasoning)
        
        Args:
            prompt: 사용자 프롬프트
            system_instruction: 시스템 지시사항
            response_mime_type: 응답 MIME 타입
            **kwargs: 추가 파라미터
        
        Returns:
            생성된 텍스트
        """
        generation_config = {
            "response_mime_type": response_mime_type,
            **kwargs
        }
        
        # Pro 모델 시도, 실패 시 Flash 사용
        try:
            if system_instruction:
                model = genai.GenerativeModel(
                    self.pro_model_name,
                    system_instruction=system_instruction
                )
            else:
                model = genai.GenerativeModel(self.pro_model_name)
            
            response = await model.generate_content_async(
                prompt,
                generation_config=generation_config
            )
            return response.text
            
        except Exception as e:
            # Pro 모델 호출 실패 시 Flash로 재시도
            print(f"[GeminiService] Pro 모델({self.pro_model_name}) 호출 실패, Flash로 재시도: {str(e)[:100]}")
            if system_instruction:
                flash_model = genai.GenerativeModel(
                    'gemini-2.0-flash-exp',
                    system_instruction=system_instruction
                )
            else:
                flash_model = self.flash_model
            
            response = await flash_model.generate_content_async(
                prompt,
                generation_config=generation_config
            )
            return response.text
    
    async def analyze_image(
        self,
        image_data: bytes,
        prompt: str,
        **kwargs
    ) -> str:
        """
        이미지 분석 (Vision)
        
        Args:
            image_data: 이미지 바이트 데이터
            prompt: 분석 프롬프트
            **kwargs: 추가 파라미터
        
        Returns:
            분석 결과 텍스트
        """
        from PIL import Image
        import io
        
        # 이미지 로드
        image = Image.open(io.BytesIO(image_data))
        
        response = await self.pro_model.generate_content_async(
            [prompt, image],
            **kwargs
        )
        
        return response.text


# 전역 Gemini 서비스 인스턴스
gemini_service = GeminiService()

