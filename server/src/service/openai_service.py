"""
OpenAI API 서비스
GPT-4o-mini, GPT-4o 통합
"""
import json
from typing import Optional, Dict, Any, List
from ..infrastructure.config.settings import get_settings
from openai import AsyncOpenAI


class OpenAIService:
    """OpenAI API 서비스"""
    
    def __init__(self):
        import os
        settings = get_settings()
        
        # 환경 변수에서 API 키 확인 (우선순위 높음)
        api_key = os.getenv("OPENAI_API_KEY") or settings.openai.api_key
        
        if not api_key or len(api_key) < 20:
            raise ValueError(
                "OpenAI API 키가 설정되지 않았습니다. "
                "환경 변수 OPENAI_API_KEY를 설정하거나 config.yaml의 openai.api_key를 설정하세요."
            )
        
        self.client = AsyncOpenAI(api_key=api_key)
        self.model = settings.openai.model
        self.pro_model = settings.openai.pro_model
    
    async def generate_with_flash(
        self,
        prompt: str,
        system_instruction: Optional[str] = None,
        response_mime_type: str = "text/plain",
        **kwargs
    ) -> str:
        """
        GPT-4o-mini로 텍스트 생성 (빠른 응답)
        
        Args:
            prompt: 사용자 프롬프트
            system_instruction: 시스템 지시사항
            response_mime_type: 응답 MIME 타입 (application/json 등)
            **kwargs: 추가 파라미터
        
        Returns:
            생성된 텍스트
        """
        messages = []
        
        if system_instruction:
            messages.append({
                "role": "system",
                "content": system_instruction
            })
        
        messages.append({
            "role": "user",
            "content": prompt
        })
        
        # JSON 응답 형식 설정
        response_format = None
        if response_mime_type == "application/json":
            response_format = {"type": "json_object"}
        
        response = await self.client.chat.completions.create(
            model=self.model,
            messages=messages,
            response_format=response_format,
            **kwargs
        )
        
        return response.choices[0].message.content
    
    async def generate_with_pro(
        self,
        prompt: str,
        system_instruction: Optional[str] = None,
        response_mime_type: str = "text/plain",
        **kwargs
    ) -> str:
        """
        GPT-4o로 텍스트 생성 (고품질)
        
        Args:
            prompt: 사용자 프롬프트
            system_instruction: 시스템 지시사항
            response_mime_type: 응답 MIME 타입
            **kwargs: 추가 파라미터
        
        Returns:
            생성된 텍스트
        """
        messages = []
        
        if system_instruction:
            messages.append({
                "role": "system",
                "content": system_instruction
            })
        
        messages.append({
            "role": "user",
            "content": prompt
        })
        
        # JSON 응답 형식 설정
        response_format = None
        if response_mime_type == "application/json":
            response_format = {"type": "json_object"}
        
        response = await self.client.chat.completions.create(
            model=self.pro_model,
            messages=messages,
            response_format=response_format,
            **kwargs
        )
        
        return response.choices[0].message.content
    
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
        import base64
        
        # 이미지를 base64로 인코딩
        image_base64 = base64.b64encode(image_data).decode('utf-8')
        
        messages = [{
            "role": "user",
            "content": [
                {
                    "type": "text",
                    "text": prompt
                },
                {
                    "type": "image_url",
                    "image_url": {
                        "url": f"data:image/png;base64,{image_base64}"
                    }
                }
            ]
        }]
        
        response = await self.client.chat.completions.create(
            model=self.pro_model,
            messages=messages,
            **kwargs
        )
        
        return response.choices[0].message.content


# 전역 OpenAI 서비스 인스턴스
openai_service = OpenAIService()

