from fastapi import APIRouter, Depends, Response
from sqlmodel import Session, text

from app.core.database import get_session
from app.core.security import get_current_user

router = APIRouter(prefix="/tiles", tags=["Vector Tiles"])

MVT_CONTENT_TYPE = "application/vnd.mapbox-vector-tile"


@router.get("/landslides/{z}/{x}/{y}")
def get_landslides_tile(
    z: int, x: int, y: int,
    session: Session = Depends(get_session),
):
    """Phục vụ Vector Tiles cho lớp Sạt lở đất (public — MapLibre không gửi JWT)."""
    result = session.exec(
        text("SELECT get_landslides_mvt(:z, :x, :y)"),
        params={"z": z, "x": x, "y": y}
    ).scalar()
    if not result:
        return Response(status_code=204)
    return Response(content=bytes(result), media_type=MVT_CONTENT_TYPE)


@router.get("/wildfires/{z}/{x}/{y}")
def get_wildfires_tile(
    z: int, x: int, y: int,
    session: Session = Depends(get_session),
):
    """Phục vụ Vector Tiles cho lớp Cháy rừng (public)."""
    result = session.exec(
        text("SELECT get_wildfires_mvt(:z, :x, :y)"),
        params={"z": z, "x": x, "y": y}
    ).scalar()
    if not result:
        return Response(status_code=204)
    return Response(content=bytes(result), media_type=MVT_CONTENT_TYPE)


@router.get("/hazards/{z}/{x}/{y}")
def get_hazards_tile(
    z: int, x: int, y: int,
    hazard_type: str = None,
    session: Session = Depends(get_session),
    current_user: dict = Depends(get_current_user),
):
    """
    Phục vụ Vector Tiles tổng hợp cho endpoint bảo mật.
    - Analyst/Admin: xem tất cả khu vực
    - Viewer: chỉ xem khu vực được gán (Geofencing)
    """
    role = current_user.get("role")
    region_code = None if role in ("admin", "analyst") else current_user.get("region_code")

    result = session.exec(
        text("SELECT get_hazards_mvt(:z, :x, :y, :hazard_type, :region_code)"),
        params={"z": z, "x": x, "y": y, "hazard_type": hazard_type, "region_code": region_code}
    ).scalar()
    if not result:
        return Response(status_code=204)
    return Response(content=bytes(result), media_type=MVT_CONTENT_TYPE)
