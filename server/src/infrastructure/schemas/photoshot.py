"""
PhotoShot Generation API Schemas
확장 가능한 JSON 페이로드를 위한 스키마 정의
"""
from typing import Any, Dict, Optional
from datetime import datetime
from pydantic import BaseModel, Field


class PhotoShotGenerateRequest(BaseModel):
    """
    PhotoShot 생성 요청 페이로드
    확장성을 위해 추가 필드는 자유롭게 추가 가능
    """
    # 클라이언트 요청 ID (클라이언트에서 생성한 UUID)
    client_request_id: Optional[str] = Field(
        default=None,
        description="클라이언트에서 생성한 요청 고유 ID"
    )
    
    # 기본 필드 (예시)
    canvas: Optional[Dict[str, Any]] = Field(
        default=None,
        description="캔버스 설정 (width, height, attributes 등)"
    )
    elements: Optional[list[Dict[str, Any]]] = Field(
        default=None,
        description="오브젝트 요소 리스트"
    )
    
    # 확장 필드를 위한 설정
    class Config:
        extra = "allow"  # 추가 필드 허용


class PhotoShotGenerateResponse(BaseModel):
    """
    PhotoShot 생성 응답
    """
    client_request_id: Optional[str] = Field(
        default=None,
        description="클라이언트에서 전달한 요청 ID"
    )
    server_task_id: str = Field(
        description="서버에서 생성한 작업 고유 ID (이미지 저장 경로에 사용)"
    )
    status: str = Field(
        default="pending",
        description="작업 상태: pending, processing, completed, failed"
    )
    message: Optional[str] = Field(
        default=None,
        description="상태 메시지"
    )
    estimated_time: Optional[int] = Field(
        default=None,
        description="예상 소요 시간 (초)"
    )
    image_count: Optional[int] = Field(
        default=None,
        description="생성된 이미지 개수"
    )


class TaskStatus(BaseModel):
    """
    테스크 상태 정보
    """
    server_task_id: str = Field(description="서버 작업 ID")
    client_request_id: Optional[str] = Field(
        default=None,
        description="클라이언트 요청 ID"
    )
    status: str = Field(
        description="작업 상태: pending, processing, completed, failed"
    )
    created_at: datetime = Field(description="작업 생성 시간")
    updated_at: datetime = Field(description="작업 업데이트 시간")
    output_path: Optional[str] = Field(
        default=None,
        description="생성된 이미지 출력 경로 (서버 UUID 기반)"
    )
    metadata: Optional[Dict[str, Any]] = Field(
        default=None,
        description="작업 메타데이터"
    )

