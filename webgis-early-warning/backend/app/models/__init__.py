from typing import Optional
from sqlmodel import Field, SQLModel
import uuid


class Role(SQLModel, table=True):
    __tablename__ = "roles"

    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(max_length=50, unique=True)


class User(SQLModel, table=True):
    __tablename__ = "users"

    id: Optional[uuid.UUID] = Field(default_factory=uuid.uuid4, primary_key=True)
    username: str = Field(max_length=50, unique=True)
    password_hash: str
    role_id: Optional[int] = Field(default=None, foreign_key="roles.id")
    # allowed_region lưu dưới dạng WKT string để SQLModel tương thích
    allowed_region: Optional[str] = Field(default=None)


class Landslide(SQLModel, table=True):
    __tablename__ = "landslides"

    id: Optional[int] = Field(default=None, primary_key=True)
    risk_score: Optional[float] = None
    severity_level: str = Field(default="low", max_length=20)
    region_code: str = Field(max_length=10)
    # geom lưu dạng WKT (GeoAlchemy2 xử lý riêng)
    geom: Optional[str] = None


class Wildfire(SQLModel, table=True):
    __tablename__ = "wildfires"

    id: Optional[int] = Field(default=None, primary_key=True)
    severity_level: str = Field(max_length=20)
    risk_score: Optional[float] = None
    region_code: str = Field(max_length=10)
    geom: Optional[str] = None


class EnvironmentalHazard(SQLModel, table=True):
    __tablename__ = "environmental_hazards"

    id: Optional[int] = Field(default=None, primary_key=True)
    hazard_type: str = Field(max_length=50)     # 'landslide' | 'wildfire'
    severity_level: str = Field(max_length=20)  # 'low' | 'medium' | 'high' | 'critical'
    risk_score: float
    region_code: str = Field(max_length=10)
    geom: Optional[str] = None
