"""
Canvas 입력 스키마
RFC Section 3.1 Input Schema 구현
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any


class BBox(BaseModel):
    """바운딩 박스"""
    x: int
    y: int
    w: int
    h: int


class CanvasObject(BaseModel):
    """Canvas 오브젝트"""
    id: str
    type: str = Field(..., description="image_subject, text_block 등")
    role: Optional[str] = Field(None, description="focus, headline 등")
    bbox: BBox
    z_index: int
    prompt: str
    
    # image_subject 전용
    reference_image_url: Optional[str] = None
    subject_strength: float = Field(default=0.8, ge=0.0, le=1.0)
    
    # text_block 전용
    content: Optional[str] = None
    copy_fixed: bool = False
    
    class Config:
        extra = "allow"


class Canvas(BaseModel):
    """캔버스 설정"""
    id: str
    width: int = Field(..., gt=0)
    height: int = Field(..., gt=0)
    aspect_ratio: Optional[str] = None
    global_prompt: str
    negative_prompt: str = ""


class BrandProfile(BaseModel):
    """브랜드 프로필"""
    id: str
    tone: str = Field(..., description="luxury, minimalist 등")
    primary_colors: List[str] = Field(default_factory=list)


class CanvasInput(BaseModel):
    """RFC 3.1 Input Schema"""
    canvas: Canvas
    objects: List[CanvasObject]
    brand_profile: Optional[BrandProfile] = None

