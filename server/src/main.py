from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api.v1 import photoshots, video
from .infrastructure.config.settings import get_settings

# 설정 로드
settings = get_settings()

app = FastAPI(
    title="Hackertone Core Server",
    description="Hackertone Core API Server",
    version="0.1.0",
)

# CORS 설정 - localhost 모든 포트 허용
# 개발 환경에서는 모든 origin 허용 (localhost 포함)
cors_origins = ["*"] if settings.server.debug else [
    "http://localhost",
    "http://localhost:*",
    "http://127.0.0.1",
    "http://127.0.0.1:*",
    "https://localhost",
    "https://localhost:*",
    "https://127.0.0.1",
    "https://127.0.0.1:*",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 개발 환경에서는 모든 origin 허용
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API 라우터 등록
app.include_router(photoshots.router, prefix="/api/v1")
app.include_router(video.router, prefix="/api/v1")


@app.get("/")
async def root():
    return {"message": "Hackertone Core Server"}


@app.get("/health")
async def health():
    return {"status": "healthy"}

