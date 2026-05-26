# File khởi chạy ứng dụng FastAPI
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.auth import router as auth_router
from app.api.tiles import router as tiles_router
from app.api.analysis import router as analysis_router
from app.api.users import router as users_router
from app.api.stats import router as stats_router

app = FastAPI(
    title="WebGIS Early Warning API",
    description="API cho hệ thống cảnh báo sớm thiên tai môi trường",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# Cho phép Frontend (Next.js) gọi API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Đăng ký các router
app.include_router(auth_router,     prefix="/api/v1")
app.include_router(tiles_router,    prefix="/api/v1")
app.include_router(analysis_router, prefix="/api/v1")
app.include_router(users_router,    prefix="/api/v1")
app.include_router(stats_router,    prefix="/api/v1")


@app.get("/")
async def root():
    return {
        "message": "WebGIS Early Warning API is running",
        "docs": "/docs",
        "version": "1.0.0"
    }


@app.get("/health")
async def health():
    return {"status": "ok"}
