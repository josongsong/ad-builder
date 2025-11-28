from sqlalchemy import Column, String, Integer, DateTime, Text, JSON
from sqlalchemy.sql import func
from .database import Base


class GenerationHistory(Base):
    """이미지 생성 히스토리 모델"""
    __tablename__ = "generation_history"

    id = Column(Integer, primary_key=True, index=True)
    prompt_summary = Column(String(255), nullable=False, index=True)
    prompt = Column(Text, nullable=True)  # 전체 프롬프트
    negative_prompt = Column(Text, nullable=True)
    images = Column(JSON, nullable=False)  # 생성된 이미지 URL 리스트
    canvas_config = Column(JSON, nullable=True)  # 캔버스 설정
    elements = Column(JSON, nullable=True)  # 요소 정보
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    def __repr__(self):
        return f"<GenerationHistory(id={self.id}, prompt_summary='{self.prompt_summary}')>"

