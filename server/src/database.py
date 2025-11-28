from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
import os

# SQLite DB 경로
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///./hackertone.db")

# 비동기 엔진 생성
engine = create_async_engine(
    DATABASE_URL,
    echo=True,  # 개발 환경에서 SQL 쿼리 로그 출력
    future=True,
)

# 세션 팩토리 생성
AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)


# Base 클래스
class Base(DeclarativeBase):
    pass


# DB 세션 의존성
async def get_db() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


# DB 초기화 (테이블 생성)
async def init_db():
    async with engine.begin() as conn:
        from .models import Base
        await conn.run_sync(Base.metadata.create_all)

