"""
미디어 저장소 서비스
생성된 이미지 및 동영상을 로컬 파일시스템에 저장
"""
import os
from pathlib import Path
from typing import List, Dict, Union
from datetime import datetime
import base64


class ImageStorageService:
    """미디어 저장소 서비스 (이미지 & 동영상)"""
    
    def __init__(self, output_dir: str = None):
        """
        이미지 저장소 초기화
        
        Args:
            output_dir: 출력 디렉토리 경로 (기본값: server/output)
        """
        if output_dir is None:
            # server 디렉토리의 output 폴더 사용
            current_file = Path(__file__)
            server_dir = current_file.parent.parent.parent.parent  # server/
            self.output_dir = server_dir / "output"
        else:
            self.output_dir = Path(output_dir)
        
        # 디렉토리 생성
        self.output_dir.mkdir(parents=True, exist_ok=True)
    
    def save_images(
        self,
        images: List[bytes],
        job_id: str,
        metadata: Dict = None
    ) -> List[str]:
        """
        이미지 리스트를 파일로 저장
        
        Args:
            images: 이미지 바이트 리스트
            job_id: 작업 ID (폴더명으로 사용)
            metadata: 메타데이터 (JSON으로 저장)
        
        Returns:
            저장된 파일 경로 리스트
        """
        saved_paths = []
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        
        # 타임스탬프 prefix가 붙은 Job ID 폴더 생성
        folder_name = f"{timestamp}_{job_id}"
        job_dir = self.output_dir / folder_name
        job_dir.mkdir(parents=True, exist_ok=True)
        
        # 이미지 저장
        for idx, img_bytes in enumerate(images, 1):
            filename = f"image_{idx:02d}_{timestamp}.png"
            filepath = job_dir / filename
            
            with open(filepath, 'wb') as f:
                f.write(img_bytes)
            
            saved_paths.append(str(filepath))
            print(f"  ✓ 저장: {filepath}")
        
        # 메타데이터 저장
        if metadata:
            import json
            metadata_path = job_dir / f"metadata_{timestamp}.json"
            with open(metadata_path, 'w', encoding='utf-8') as f:
                json.dump(metadata, f, indent=2, ensure_ascii=False)
            print(f"  ✓ 메타데이터: {metadata_path}")
        
        return saved_paths
    
    def save_base64_images(
        self,
        images_base64: List[str],
        job_id: str,
        metadata: Dict = None
    ) -> List[str]:
        """
        Base64 인코딩된 이미지를 파일로 저장
        
        Args:
            images_base64: Base64 인코딩된 이미지 리스트
            job_id: 작업 ID
            metadata: 메타데이터
        
        Returns:
            저장된 파일 경로 리스트
        """
        # Base64 디코딩
        images_bytes = []
        for img_b64 in images_base64:
            img_bytes = base64.b64decode(img_b64)
            images_bytes.append(img_bytes)
        
        return self.save_images(images_bytes, job_id, metadata)
    
    def save_video(
        self,
        video_bytes: bytes,
        job_id: str,
        metadata: Dict = None,
        format: str = "mp4"
    ) -> str:
        """
        동영상을 파일로 저장
        
        Args:
            video_bytes: 동영상 바이트
            job_id: 작업 ID (폴더명으로 사용)
            metadata: 메타데이터 (JSON으로 저장)
            format: 동영상 형식 (mp4, webm 등)
        
        Returns:
            저장된 파일 경로
        """
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        
        # 타임스탬프 prefix가 붙은 Job ID 폴더 생성
        folder_name = f"{timestamp}_{job_id}"
        job_dir = self.output_dir / folder_name
        job_dir.mkdir(parents=True, exist_ok=True)
        
        # 동영상 저장
        filename = f"video_{timestamp}.{format}"
        filepath = job_dir / filename
        
        with open(filepath, 'wb') as f:
            f.write(video_bytes)
        
        print(f"  ✓ 저장: {filepath}")
        
        # 메타데이터 저장
        if metadata:
            import json
            metadata_path = job_dir / f"metadata_{timestamp}.json"
            with open(metadata_path, 'w', encoding='utf-8') as f:
                json.dump(metadata, f, indent=2, ensure_ascii=False)
            print(f"  ✓ 메타데이터: {metadata_path}")
        
        return str(filepath)
    
    def get_output_dir(self) -> Path:
        """출력 디렉토리 경로 반환"""
        return self.output_dir


# 전역 미디어 저장소 인스턴스
image_storage = ImageStorageService()

