from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime


class GenerationHistoryCreate(BaseModel):
    """히스토리 생성 스키마"""
    prompt_summary: str
    prompt: Optional[str] = None
    negative_prompt: Optional[str] = None
    images: List[str]
    canvas_config: Optional[Dict[str, Any]] = None
    elements: Optional[List[Dict[str, Any]]] = None


class GenerationHistoryResponse(BaseModel):
    """히스토리 응답 스키마"""
    id: int
    prompt_summary: str
    prompt: Optional[str] = None
    negative_prompt: Optional[str] = None
    images: List[str]
    canvas_config: Optional[Dict[str, Any]] = None
    elements: Optional[List[Dict[str, Any]]] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

