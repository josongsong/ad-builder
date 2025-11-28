"""
텍스트 오버레이 서비스
생성된 이미지에 text_block 오브젝트를 실제 텍스트로 렌더링
"""
from typing import List, Dict, Any, Tuple, Optional
from PIL import Image, ImageDraw, ImageFont
import io


class TextOverlayService:
    """이미지에 텍스트를 렌더링하는 서비스"""
    
    def __init__(self):
        """텍스트 오버레이 서비스 초기화"""
        # 기본 폰트 설정 (시스템에 따라 다를 수 있음)
        self.default_font_size = 48
        self.default_font_path = None  # None이면 PIL 기본 폰트 사용
        
    def overlay_text_on_images(
        self,
        images: List[bytes],
        text_objects: List[Dict[str, Any]],
        canvas_width: int,
        canvas_height: int
    ) -> List[bytes]:
        """
        생성된 이미지들에 텍스트 오브젝트를 렌더링
        
        Args:
            images: 생성된 이미지 바이트 리스트
            text_objects: text_block 타입의 오브젝트 리스트 (bbox, content 포함)
            canvas_width: 캔버스 너비
            canvas_height: 캔버스 높이
        
        Returns:
            텍스트가 오버레이된 이미지 바이트 리스트
        """
        if not text_objects:
            print("[TextOverlay] 텍스트 오브젝트가 없어 원본 이미지 반환")
            return images
        
        print(f"\n[TextOverlay] {len(text_objects)}개 텍스트 오브젝트 렌더링 시작...")
        
        result_images = []
        
        for idx, image_bytes in enumerate(images):
            try:
                # 이미지 로드
                img = Image.open(io.BytesIO(image_bytes))
                
                # 실제 이미지 크기 (캔버스 크기와 다를 수 있음)
                actual_width, actual_height = img.size
                
                # 스케일 계산 (캔버스 좌표 → 실제 이미지 좌표)
                scale_x = actual_width / canvas_width
                scale_y = actual_height / canvas_height
                
                print(f"\n  이미지 #{idx + 1}: {actual_width}x{actual_height} (캔버스: {canvas_width}x{canvas_height})")
                print(f"  스케일: x={scale_x:.2f}, y={scale_y:.2f}")
                
                # RGBA 모드로 변환 (투명도 지원)
                if img.mode != 'RGBA':
                    img = img.convert('RGBA')
                
                # 텍스트 레이어 생성
                txt_layer = Image.new('RGBA', img.size, (255, 255, 255, 0))
                draw = ImageDraw.Draw(txt_layer)
                
                # 각 텍스트 오브젝트 렌더링
                for text_obj in text_objects:
                    if not text_obj.get("content"):
                        continue
                    
                    self._render_text_object(
                        draw=draw,
                        text_obj=text_obj,
                        scale_x=scale_x,
                        scale_y=scale_y,
                        actual_width=actual_width,
                        actual_height=actual_height
                    )
                
                # 텍스트 레이어를 원본 이미지에 합성
                img = Image.alpha_composite(img, txt_layer)
                
                # RGB로 변환 (PNG 저장 시)
                img = img.convert('RGB')
                
                # 바이트로 변환
                output = io.BytesIO()
                img.save(output, format='PNG')
                output.seek(0)
                result_images.append(output.read())
                
                print(f"  ✅ 이미지 #{idx + 1} 텍스트 렌더링 완료")
                
            except Exception as e:
                print(f"  ❌ 이미지 #{idx + 1} 처리 실패: {str(e)}")
                import traceback
                traceback.print_exc()
                # 실패 시 원본 이미지 사용
                result_images.append(image_bytes)
        
        print(f"[TextOverlay] 총 {len(result_images)}개 이미지 처리 완료\n")
        return result_images
    
    def _render_text_object(
        self,
        draw: ImageDraw.ImageDraw,
        text_obj: Dict[str, Any],
        scale_x: float,
        scale_y: float,
        actual_width: int,
        actual_height: int
    ):
        """단일 텍스트 오브젝트 렌더링"""
        content = text_obj.get("content", "")
        bbox = text_obj.get("bbox", {})
        
        if not content or not bbox:
            return
        
        # 바운딩 박스 좌표 스케일링
        x = int(bbox["x"] * scale_x)
        y = int(bbox["y"] * scale_y)
        w = int(bbox["w"] * scale_x)
        h = int(bbox["h"] * scale_y)
        
        # 텍스트 스타일 파싱 (prompt에서 추출)
        prompt = text_obj.get("prompt", "")
        role = text_obj.get("role", "")
        
        # 폰트 크기 계산 (bbox 높이의 60-80% 정도)
        font_size = int(h * 0.6)
        font_size = max(20, min(font_size, 200))  # 20-200px 범위로 제한
        
        # 폰트 로드
        try:
            # 시스템 폰트 경로 (macOS 기준)
            if "serif" in prompt.lower():
                font_path = "/System/Library/Fonts/Supplemental/Times New Roman.ttf"
            else:
                font_path = "/System/Library/Fonts/Helvetica.ttc"
            
            font = ImageFont.truetype(font_path, font_size)
        except Exception as e:
            # 기본 폰트 사용
            try:
                font = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", font_size)
            except:
                print(f"    ⚠️  폰트 로드 실패, 기본 폰트 사용: {e}")
                font = ImageFont.load_default()
        
        # 텍스트 색상 파싱
        color = self._parse_color(prompt)
        
        # 텍스트 위치 계산 (중앙 정렬)
        # multiline 텍스트 처리
        lines = content.split('\n')
        
        # 전체 텍스트 영역 크기 계산
        try:
            bbox_result = draw.textbbox((0, 0), content, font=font)
            text_width = bbox_result[2] - bbox_result[0]
            text_height = bbox_result[3] - bbox_result[1]
        except:
            # textbbox가 없는 경우 textsize 사용
            text_width, text_height = draw.textsize(content, font=font)
        
        # bbox 내에서 중앙 정렬
        text_x = x + (w - text_width) // 2
        text_y = y + (h - text_height) // 2
        
        # 텍스트가 bbox를 벗어나지 않도록 조정
        text_x = max(x, min(text_x, x + w - text_width))
        text_y = max(y, min(text_y, y + h - text_height))
        
        # 그림자 효과 (선택적)
        if "shadow" in prompt.lower():
            shadow_offset = max(2, int(font_size * 0.05))
            draw.text(
                (text_x + shadow_offset, text_y + shadow_offset),
                content,
                font=font,
                fill=(0, 0, 0, 128)  # 반투명 검정 그림자
            )
        
        # 실제 텍스트 렌더링
        draw.text(
            (text_x, text_y),
            content,
            font=font,
            fill=color
        )
        
        print(f"    ✓ '{content}' 렌더링 ({x},{y},{w}x{h}) / font_size={font_size} / color={color}")
    
    def _parse_color(self, prompt: str) -> Tuple[int, int, int, int]:
        """프롬프트에서 색상 파싱"""
        prompt_lower = prompt.lower()
        
        # 색상 키워드 매핑
        color_map = {
            "white": (255, 255, 255, 255),
            "black": (0, 0, 0, 255),
            "gold": (212, 175, 55, 255),
            "golden": (255, 215, 0, 255),
            "silver": (192, 192, 192, 255),
            "red": (255, 0, 0, 255),
            "blue": (0, 0, 255, 255),
            "green": (0, 128, 0, 255),
            "burgundy": (128, 0, 32, 255),
            "forest green": (34, 139, 34, 255),
        }
        
        for color_name, rgba in color_map.items():
            if color_name in prompt_lower:
                return rgba
        
        # 기본값: 흰색
        return (255, 255, 255, 255)


# 전역 텍스트 오버레이 서비스 인스턴스
text_overlay_service = TextOverlayService()

