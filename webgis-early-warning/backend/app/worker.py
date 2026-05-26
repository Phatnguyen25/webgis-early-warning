"""
Celery Worker — Xử lý tác vụ nền cho WebGIS Early Warning.
Kết nối GEE → ML → PostGIS để lưu kết quả phân tích.
"""
import os
from celery import Celery
from app.core.config import settings

celery_app = Celery(
    "webgis_worker",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
)

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    timezone="Asia/Ho_Chi_Minh",
    task_track_started=True,
)


@celery_app.task(bind=True, name="tasks.run_gee_pipeline")
def run_gee_pipeline(self, aoi_coords: list, pre_start: str, pre_end: str,
                     post_start: str, post_end: str, region_code: str = "VN"):
    """
    Tác vụ bất đồng bộ: Phân tích cháy rừng qua GEE Sentinel-2.
    Pipeline: Init GEE → Tính dNBR → Phân loại severity → Lưu DB.
    """
    from sqlmodel import Session, select
    from app.core.database import engine
    from app.models import Wildfire
    import ee

    try:
        # Bước 1: Khởi tạo GEE
        self.update_state(state="PROGRESS", meta={"step": "Khởi tạo GEE...", "progress": 10})
        import ee, os
        gee_project = os.getenv("GEE_PROJECT", "steam-snowfall-489301-j7")
        ee.Initialize(project=gee_project)

        # Bước 2: Tính dNBR
        self.update_state(state="PROGRESS", meta={"step": "Đang tải và xử lý ảnh Sentinel-2...", "progress": 30})
        from ml_engine.src.data_pipeline import compute_fire_severity
        import ee as _ee
        aoi = _ee.Geometry.Polygon([aoi_coords])
        dnbr, severity = compute_fire_severity(aoi, pre_start, pre_end, post_start, post_end)

        # Bước 3: Lấy thống kê
        self.update_state(state="PROGRESS", meta={"step": "Tính toán chỉ số...", "progress": 60})
        stats = dnbr.reduceRegion(
            reducer=ee.Reducer.mean().combine(ee.Reducer.max(), sharedInputs=True),
            geometry=aoi, scale=100, maxPixels=1e8
        ).getInfo()

        dnbr_mean = stats.get("dNBR_mean", 0) or 0
        dnbr_max  = stats.get("dNBR_max", 0) or 0

        # Phân loại mức độ
        if   dnbr_mean < 0.1:   severity_level = "low"
        elif dnbr_mean < 0.27:  severity_level = "medium"
        elif dnbr_mean < 0.44:  severity_level = "high"
        else:                    severity_level = "critical"

        risk_score = min(100.0, dnbr_mean * 150)

        # Bước 4: Lưu vào PostGIS
        self.update_state(state="PROGRESS", meta={"step": "Lưu kết quả vào DB...", "progress": 85})
        aoi_wkt = f"POLYGON(({' ,'.join(f'{c[0]} {c[1]}' for c in aoi_coords)}))"

        with Session(engine) as session:
            wf = Wildfire(
                severity_level=severity_level,
                region_code=region_code,
                risk_score=round(risk_score, 2),
                geom=f"SRID=4326;{aoi_wkt}",
            )
            session.add(wf)
            session.commit()
            session.refresh(wf)
            record_id = wf.id

        return {
            "status": "success",
            "record_id": record_id,
            "region_code": region_code,
            "severity_level": severity_level,
            "risk_score": round(risk_score, 2),
            "dnbr_mean": round(dnbr_mean, 4),
            "dnbr_max": round(dnbr_max, 4),
            "period": f"{pre_start}→{pre_end} vs {post_start}→{post_end}",
        }

    except Exception as exc:
        self.update_state(state="FAILURE", meta={"error": str(exc)})
        raise self.retry(exc=exc, countdown=5, max_retries=0)


@celery_app.task(bind=True, name="tasks.run_landslide_prediction")
def run_landslide_prediction(self, roi_coords: list, region_code: str = "VN"):
    """
    Tác vụ bất đồng bộ: Dự báo sạt lở đất.
    Pipeline: GEE DEM features → Random Forest predict → Lưu DB.
    """
    from sqlmodel import Session
    from app.core.database import engine
    from app.models import Landslide

    try:
        # Bước 1: GEE features
        self.update_state(state="PROGRESS", meta={"step": "Trích xuất đặc trưng địa hình từ GEE...", "progress": 20})
        from ml_engine.src.model_predict import predict
        result = predict(roi_coords)

        risk_score     = result["risk_score"]
        risk_level     = result["risk_level"]
        features       = result["features"]

        # Bước 2: Lưu DB
        self.update_state(state="PROGRESS", meta={"step": "Lưu kết quả dự báo vào DB...", "progress": 80})
        roi_wkt = f"POLYGON(({' ,'.join(f'{c[0]} {c[1]}' for c in roi_coords)}))"

        with Session(engine) as session:
            ls = Landslide(
                risk_score=round(risk_score, 2),
                severity_level=risk_level,
                region_code=region_code,
                geom=f"SRID=4326;{roi_wkt}",
            )
            session.add(ls)
            session.commit()
            session.refresh(ls)
            record_id = ls.id

        return {
            "status": "success",
            "record_id": record_id,
            "region_code": region_code,
            "risk_score": round(risk_score, 2),
            "risk_level": risk_level,
            "features": features,
        }

    except Exception as exc:
        self.update_state(state="FAILURE", meta={"error": str(exc)})
        raise self.retry(exc=exc, countdown=5, max_retries=0)
