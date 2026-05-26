from typing import Optional, List
from pydantic import BaseModel


# ---- Auth Schemas ----

class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserCreate(BaseModel):
    username: str
    password: str
    role_id: Optional[int] = None


class UserOut(BaseModel):
    id: str
    username: str
    role_id: Optional[int]


# ---- Hazard Schemas ----

class HazardOut(BaseModel):
    id: int
    hazard_type: str
    severity_level: str
    risk_score: float
    region_code: str


class LandslideOut(BaseModel):
    id: int
    risk_score: Optional[float]
    severity_level: str
    region_code: str


class WildfireOut(BaseModel):
    id: int
    severity_level: str
    risk_score: Optional[float]
    region_code: str


# ---- Analysis Request Schemas ----

class WildfireAnalysisRequest(BaseModel):
    """Payload cho phân tích cháy rừng dNBR từ Sentinel-2."""
    aoi_coords: List[List[float]]   # [[lon, lat], ...]  — tọa độ vùng nghiên cứu
    pre_start: str                  # "YYYY-MM-DD" — bắt đầu giai đoạn trước cháy
    pre_end: str
    post_start: str                 # "YYYY-MM-DD" — bắt đầu giai đoạn sau cháy
    post_end: str
    region_code: str = "VN"        # Mã vùng lưu vào DB

    class Config:
        json_schema_extra = {
            "example": {
                "aoi_coords": [[108.0, 15.0], [109.0, 15.0], [109.0, 16.0], [108.0, 16.0], [108.0, 15.0]],
                "pre_start": "2024-01-01", "pre_end": "2024-03-01",
                "post_start": "2024-03-15", "post_end": "2024-06-01",
                "region_code": "QNam"
            }
        }


class LandslideAnalysisRequest(BaseModel):
    """Payload cho dự báo sạt lở đất bằng Random Forest."""
    roi_coords: List[List[float]]   # [[lon, lat], ...] — tọa độ vùng quan tâm
    region_code: str = "VN"

    class Config:
        json_schema_extra = {
            "example": {
                "roi_coords": [[107.5, 15.5], [108.5, 15.5], [108.5, 16.5], [107.5, 16.5], [107.5, 15.5]],
                "region_code": "LCai"
            }
        }


class TaskStatusResponse(BaseModel):
    task_id: str
    status: str
    info: Optional[dict] = None
    result: Optional[dict] = None

