"""
Stats & Alerts API — Cung cấp dữ liệu thật từ PostGIS cho Frontend Dashboard.
"""
from fastapi import APIRouter, Depends
from sqlmodel import Session, text
from app.core.database import get_session

router = APIRouter(prefix="/data", tags=["Data & Stats"])


@router.get("/stats", summary="Thống kê tổng quan hệ thống")
def get_stats(session: Session = Depends(get_session)):
    """Trả về số liệu thật từ DB cho các stat cards trên Dashboard."""
    result = session.exec(text("""
        SELECT
            (SELECT COUNT(*) FROM wildfires
             WHERE severity_level IN ('high','critical')
               AND detected_at > NOW() - INTERVAL '30 days')                AS high_risk_zones,
            (SELECT COUNT(*) FROM wildfires
             WHERE detected_at > NOW() - INTERVAL '1 day')                   AS today_alerts,
            (SELECT COUNT(*) FROM wildfires) + (SELECT COUNT(*) FROM landslides) AS total_monitored,
            (SELECT COUNT(DISTINCT region_code) FROM wildfires) +
            (SELECT COUNT(DISTINCT region_code) FROM landslides)             AS active_regions
    """)).one()

    return {
        "high_risk_zones":  result[0] or 0,
        "today_alerts":     result[1] or 0,
        "total_monitored":  result[2] or 0,
        "active_regions":   result[3] or 0,
    }


@router.get("/alerts/recent", summary="Cảnh báo thiên tai gần đây")
def get_recent_alerts(limit: int = 10, session: Session = Depends(get_session)):
    """Trả về danh sách cảnh báo gần nhất (cháy rừng + sạt lở) từ DB."""
    rows = session.exec(text(f"""
        SELECT 'wildfire' AS hazard_type, severity_level, region_code,
               risk_score, detected_at AS event_time
        FROM wildfires
        WHERE detected_at > NOW() - INTERVAL '30 days'
        UNION ALL
        SELECT 'landslide', severity_level, region_code,
               risk_score, recorded_at
        FROM landslides
        WHERE recorded_at > NOW() - INTERVAL '30 days'
        ORDER BY event_time DESC
        LIMIT {int(limit)}
    """)).all()

    return [
        {
            "hazard_type":    row[0],
            "severity_level": row[1],
            "region_code":    row[2],
            "risk_score":     round(float(row[3] or 0), 1),
            "event_time":     row[4].isoformat() if row[4] else None,
        }
        for row in rows
    ]


@router.get("/trend/monthly", summary="Xu hướng thiên tai theo tháng (12 tháng gần đây)")
def get_monthly_trend(session: Session = Depends(get_session)):
    """Dữ liệu cho biểu đồ trend trong Dashboard."""
    rows = session.exec(text("""
        SELECT
            to_char(month, 'TMMonth') AS month_label,
            COALESCE(wf_count, 0)     AS wildfire,
            COALESCE(ls_count, 0)     AS landslide
        FROM (
            SELECT generate_series(
                date_trunc('month', NOW() - INTERVAL '11 months'),
                date_trunc('month', NOW()),
                '1 month'
            ) AS month
        ) months
        LEFT JOIN (
            SELECT date_trunc('month', detected_at) AS m, COUNT(*) AS wf_count
            FROM wildfires GROUP BY m
        ) wf ON wf.m = months.month
        LEFT JOIN (
            SELECT date_trunc('month', recorded_at) AS m, COUNT(*) AS ls_count
            FROM landslides GROUP BY m
        ) ls ON ls.m = months.month
        ORDER BY month
    """)).all()

    return [
        {
            "month":     row[0][:2],   # "T1", "T2"...
            "wildfire":  int(row[1]),
            "landslide": int(row[2]),
        }
        for row in rows
    ]
