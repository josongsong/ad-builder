"""
파이프라인 중간 단계 스키마
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any


# Step 0: Normalized Data
class NormalizedBBox(BaseModel):
    """정규화된 바운딩 박스 (0.0 ~ 1.0)"""
    x_norm: float = Field(..., ge=0.0, le=1.0)
    y_norm: float = Field(..., ge=0.0, le=1.0)
    w_norm: float = Field(..., ge=0.0, le=1.0)
    h_norm: float = Field(..., ge=0.0, le=1.0)
    
    # 원본 픽셀 좌표도 보관
    x_px: int
    y_px: int
    w_px: int
    h_px: int


class ValidationWarning(BaseModel):
    """검증 경고"""
    object_id: str
    type: str  # size_too_small, text_overflow 등
    severity: str  # low, medium, high
    message: str


class NormalizedCanvasData(BaseModel):
    """정규화된 캔버스 데이터"""
    canvas_id: str
    width: int
    height: int
    aspect_ratio: str
    objects: List[Dict[str, Any]]  # 정규화된 오브젝트
    warnings: List[ValidationWarning] = Field(default_factory=list)


# Step 1: Vision Feature Extraction
class VisionFeatures(BaseModel):
    """레퍼런스 이미지 분석 결과"""
    object_id: str
    light_direction: Optional[str] = None
    material_texture: List[str] = Field(default_factory=list)
    camera_angle: Optional[str] = None
    dominant_hex: Optional[str] = None


# Step 2: Object Prompt Director
class DirectedPrompt(BaseModel):
    """확장된 프롬프트"""
    object_id: str
    final_prompt: str
    importance_weight: float = 1.0


# Step 3: Global Director Output
class ReferenceImage(BaseModel):
    """레퍼런스 이미지 스펙"""
    input_image: str  # base64 or URI
    reference_type: str = "subject"
    reference_id: int
    strength: float


class TextPrompt(BaseModel):
    """텍스트 프롬프트"""
    text: str
    weight: float = 1.0


class GenerationSpec(BaseModel):
    """최종 생성 스펙 (Nano Banana Pro API 호출용)"""
    model_version: str = "gemini-3-pro-image"
    prompt: str
    negative_prompt: str
    aspect_ratio: str
    sample_count: int = 4
    reference_images: List[ReferenceImage] = Field(default_factory=list)
    text_prompts: List[TextPrompt] = Field(default_factory=list)
    
    class Config:
        extra = "allow"


# Step 5: Critic Output
class QualityIssue(BaseModel):
    """품질 문제"""
    type: str  # text_distortion, product_hallucination 등
    bbox: List[int]  # [x, y, w, h]
    severity: str  # low, medium, high


class CriticResult(BaseModel):
    """Critic 평가 결과"""
    pass_: bool = Field(alias="pass")
    overall_score: float = Field(..., ge=0.0, le=1.0)
    issues: List[QualityIssue] = Field(default_factory=list)
    
    class Config:
        populate_by_name = True

