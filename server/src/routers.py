from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from typing import List
from .database import get_db
from .models import GenerationHistory
from .schemas import GenerationHistoryCreate, GenerationHistoryResponse

router = APIRouter(prefix="/api/v1", tags=["api"])


@router.post("/history", response_model=GenerationHistoryResponse)
async def create_history(
    history: GenerationHistoryCreate,
    db: AsyncSession = Depends(get_db),
):
    """히스토리 생성"""
    db_history = GenerationHistory(
        prompt_summary=history.prompt_summary,
        prompt=history.prompt,
        negative_prompt=history.negative_prompt,
        images=history.images,
        canvas_config=history.canvas_config,
        elements=history.elements,
    )
    db.add(db_history)
    await db.commit()
    await db.refresh(db_history)
    return db_history


@router.get("/history", response_model=List[GenerationHistoryResponse])
async def get_history_list(
    limit: int = 50,
    offset: int = 0,
    db: AsyncSession = Depends(get_db),
):
    """히스토리 목록 조회"""
    result = await db.execute(
        select(GenerationHistory)
        .order_by(desc(GenerationHistory.created_at))
        .limit(limit)
        .offset(offset)
    )
    histories = result.scalars().all()
    return histories


@router.get("/history/{history_id}", response_model=GenerationHistoryResponse)
async def get_history(
    history_id: int,
    db: AsyncSession = Depends(get_db),
):
    """히스토리 상세 조회"""
    result = await db.execute(
        select(GenerationHistory).where(GenerationHistory.id == history_id)
    )
    history = result.scalar_one_or_none()
    if not history:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="History not found")
    return history


@router.delete("/history/{history_id}")
async def delete_history(
    history_id: int,
    db: AsyncSession = Depends(get_db),
):
    """히스토리 삭제"""
    result = await db.execute(
        select(GenerationHistory).where(GenerationHistory.id == history_id)
    )
    history = result.scalar_one_or_none()
    if not history:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="History not found")
    db.delete(history)
    await db.commit()
    return {"message": "History deleted"}

