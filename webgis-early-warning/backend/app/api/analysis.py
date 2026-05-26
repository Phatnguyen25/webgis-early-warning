from fastapi import APIRouter, Depends
from app.core.security import require_role
from app.schemas import (
    WildfireAnalysisRequest, LandslideAnalysisRequest, TaskStatusResponse
)
from app.worker import run_gee_pipeline, run_landslide_prediction, celery_app

router = APIRouter(prefix="/analysis", tags=["Analysis"])


@router.post("/wildfire", summary="Kích hoạt phân tích cháy rừng (dNBR) — Celery async")
def trigger_wildfire_analysis(
    body: WildfireAnalysisRequest,
    _user: dict = Depends(require_role("admin", "analyst")),
):
    """
    Gửi tác vụ phân tích Sentinel-2 dNBR vào hàng đợi Celery.
    Chỉ admin và analyst mới được phép.
    Trả về `task_id` để theo dõi tiến trình qua `/task/{task_id}`.
    """
    task = run_gee_pipeline.delay(
        body.aoi_coords,
        body.pre_start, body.pre_end,
        body.post_start, body.post_end,
        body.region_code,
    )
    return {
        "task_id": task.id,
        "status": "queued",
        "message": "Pipeline cháy rừng đang được xử lý nền"
    }


@router.post("/landslide", summary="Kích hoạt dự báo sạt lở đất — Celery async")
def trigger_landslide_analysis(
    body: LandslideAnalysisRequest,
    _user: dict = Depends(require_role("admin", "analyst")),
):
    """
    Gửi tác vụ dự báo sạt lở (Random Forest + GEE DEM) vào hàng đợi Celery.
    """
    task = run_landslide_prediction.delay(body.roi_coords, body.region_code)
    return {
        "task_id": task.id,
        "status": "queued",
        "message": "Mô hình sạt lở đang dự báo nền"
    }


@router.get("/task/{task_id}", response_model=TaskStatusResponse,
            summary="Kiểm tra trạng thái tác vụ Celery")
def get_task_status(
    task_id: str,
    _user: dict = Depends(require_role("admin", "analyst")),
):
    """
    Poll trạng thái của task: queued → PROGRESS → SUCCESS / FAILURE.
    """
    result = celery_app.AsyncResult(task_id)
    return TaskStatusResponse(
        task_id=task_id,
        status=result.state,
        info=result.info if result.state == "PROGRESS" else None,
        result=result.result if result.state == "SUCCESS" else None,
    )
