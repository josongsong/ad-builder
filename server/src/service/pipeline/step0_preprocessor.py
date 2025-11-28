"""
Step 0: Preprocess & Validation
RFC Section 4 - Step 0 구현
"""
from typing import List, Dict, Any
from ...infrastructure.schemas.canvas_input import CanvasInput, CanvasObject
from ...infrastructure.schemas.pipeline_schemas import (
    NormalizedCanvasData,
    NormalizedBBox,
    ValidationWarning
)


class PreprocessorService:
    """전처리 및 검증 서비스"""
    
    def __init__(self):
        self.min_object_area_ratio = 0.1  # 캔버스 대비 최소 10%
        self.max_chars_per_pixel = 0.01  # 픽셀당 최대 글자 수
    
    def normalize_and_validate(self, canvas_input: CanvasInput) -> NormalizedCanvasData:
        """
        캔버스 데이터 정규화 및 검증
        
        Args:
            canvas_input: 원본 캔버스 입력
        
        Returns:
            정규화된 캔버스 데이터 + 경고 리스트
        """
        canvas = canvas_input.canvas
        warnings: List[ValidationWarning] = []
        normalized_objects: List[Dict[str, Any]] = []
        
        canvas_area = canvas.width * canvas.height
        
        for obj in canvas_input.objects:
            # 바운딩 박스 정규화
            normalized_bbox = self._normalize_bbox(
                obj.bbox,
                canvas.width,
                canvas.height
            )
            
            # 검증: 오브젝트 크기
            obj_area = obj.bbox.w * obj.bbox.h
            area_ratio = obj_area / canvas_area
            
            if obj.type == "image_subject" and area_ratio < self.min_object_area_ratio:
                warnings.append(ValidationWarning(
                    object_id=obj.id,
                    type="size_too_small",
                    severity="medium",
                    message=f"Object area is {area_ratio:.2%} of canvas (< {self.min_object_area_ratio:.0%}). May appear blurry."
                ))
            
            # 검증: 텍스트 오버플로우
            if obj.type == "text_block" and obj.content:
                text_density = len(obj.content) / obj_area
                if text_density > self.max_chars_per_pixel:
                    warnings.append(ValidationWarning(
                        object_id=obj.id,
                        type="text_overflow",
                        severity="high",
                        message=f"Text '{obj.content}' may be too long for bbox size."
                    ))
            
            # 기본값 주입
            normalized_obj = obj.model_dump()
            if obj.type == "image_subject" and obj.subject_strength is None:
                normalized_obj["subject_strength"] = 0.8
            
            normalized_obj["normalized_bbox"] = normalized_bbox.model_dump()
            normalized_objects.append(normalized_obj)
        
        # Aspect Ratio 계산
        aspect_ratio = canvas.aspect_ratio or self._calculate_aspect_ratio(
            canvas.width, canvas.height
        )
        
        return NormalizedCanvasData(
            canvas_id=canvas.id,
            width=canvas.width,
            height=canvas.height,
            aspect_ratio=aspect_ratio,
            objects=normalized_objects,
            warnings=warnings
        )
    
    def _normalize_bbox(self, bbox, canvas_width: int, canvas_height: int) -> NormalizedBBox:
        """바운딩 박스를 0.0~1.0 정규 좌표로 변환"""
        # 정규화된 값 계산
        x_norm = bbox.x / canvas_width
        y_norm = bbox.y / canvas_height
        w_norm = bbox.w / canvas_width
        h_norm = bbox.h / canvas_height
        
        # 정규화된 값이 0.0~1.0 범위를 벗어나지 않도록 클리핑
        x_norm = max(0.0, min(1.0, x_norm))
        y_norm = max(0.0, min(1.0, y_norm))
        w_norm = max(0.0, min(1.0, w_norm))
        h_norm = max(0.0, min(1.0, h_norm))
        
        return NormalizedBBox(
            x_norm=x_norm,
            y_norm=y_norm,
            w_norm=w_norm,
            h_norm=h_norm,
            x_px=bbox.x,
            y_px=bbox.y,
            w_px=bbox.w,
            h_px=bbox.h
        )
    
    def _calculate_aspect_ratio(self, width: int, height: int) -> str:
        """종횡비 계산 (예: 9:16, 16:9, 1:1)"""
        from math import gcd
        divisor = gcd(width, height)
        w_ratio = width // divisor
        h_ratio = height // divisor
        return f"{w_ratio}:{h_ratio}"

