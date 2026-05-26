"""
Phân tích dữ liệu thật từ GEE cho Vườn Quốc Gia Cúc Phương.
Chạy: docker exec deployment-backend-1 python3 /app/ml_engine/src/cuc_phuong_gee.py
"""
import ee
import psycopg2
from datetime import datetime, timedelta

ee.Initialize(project='steam-snowfall-489301-j7')
print("✅ GEE kết nối thành công!")
print("=" * 55)
print("  Vườn Quốc Gia Cúc Phương — Phân tích GEE Thật")
print("=" * 55)

# ---- Ranh giới chính xác Cúc Phương (từ WDPA, tên Unicode) ----
wdpa = ee.FeatureCollection('WCMC/WDPA/current/polygons')
feat = wdpa.filter(ee.Filter.eq('NAME', 'Cúc Phương')).first()
geom = feat.geometry()
props = feat.toDictionary(['NAME', 'GIS_AREA', 'DESIG']).getInfo()

print(f"\n📍 Tên:       {props['NAME']}")
print(f"📐 Diện tích: {props['GIS_AREA']:.2f} km²")
print(f"🏛  Loại:     {props.get('DESIG', 'National Park')}")

# Lấy bounds để lưu geometry đơn giản vào PostGIS
bounds_coords = geom.bounds().coordinates().getInfo()[0]
lon_min = bounds_coords[0][0]; lat_min = bounds_coords[0][1]
lon_max = bounds_coords[2][0]; lat_max = bounds_coords[2][1]
print(f"🗺  Tọa độ:   [{lon_min:.4f},{lat_min:.4f}] → [{lon_max:.4f},{lat_max:.4f}]")

# ---- 1. NASADEM — Địa hình ----
print("\n📡 [1/4] Đang tính địa hình từ NASA NASADEM...")
dem   = ee.Image('NASA/NASADEM_HGT/001').select('elevation')
slope = ee.Terrain.slope(dem)

terrain_stats = dem.addBands(slope).reduceRegion(
    reducer=ee.Reducer.mean().combine(ee.Reducer.max(), sharedInputs=True),
    geometry=geom, scale=90, maxPixels=1e9, bestEffort=True
).getInfo()

elev_mean  = terrain_stats.get('elevation_mean', 0) or 0
elev_max   = terrain_stats.get('elevation_max', 0) or 0
slope_mean = terrain_stats.get('slope_mean', 0) or 0
slope_max  = terrain_stats.get('slope_max', 0) or 0
print(f"   Độ cao TB: {elev_mean:.1f}m | Max: {elev_max:.0f}m")
print(f"   Độ dốc TB: {slope_mean:.2f}° | Max: {slope_max:.1f}°")

# ---- 2. CHIRPS — Lượng mưa 2024 ----
print("📡 [2/4] Đang lấy dữ liệu mưa CHIRPS 2024...")
rain = (ee.ImageCollection('UCSB-CHG/CHIRPS/DAILY')
    .filterDate('2024-01-01', '2025-01-01')
    .filterBounds(geom).mean())
rain_stats = rain.reduceRegion(
    reducer=ee.Reducer.mean().combine(ee.Reducer.max(), sharedInputs=True),
    geometry=geom, scale=5000, maxPixels=1e8
).getInfo()
rain_mean = rain_stats.get('precipitation_mean', 0) or 0
rain_max  = rain_stats.get('precipitation_max', 0) or 0
print(f"   Mưa TB: {rain_mean:.2f} mm/ngày | Max ngày: {rain_max:.1f} mm")

# ---- 3. NASA FIRMS — Điểm cháy thật ----
print("📡 [3/4] Đang lấy dữ liệu FIRMS (30 ngày gần đây)...")
end_dt   = datetime.now()
start_dt = end_dt - timedelta(days=30)
firms = (ee.ImageCollection('FIRMS')
    .filterDate(start_dt.strftime('%Y-%m-%d'), end_dt.strftime('%Y-%m-%d'))
    .filterBounds(geom))
firms_count = firms.size().getInfo()
print(f"   FIRMS images trong Cúc Phương: {firms_count}")

# ---- 4. Sentinel-2 NDVI ----
print("📡 [4/4] Đang tính NDVI từ Sentinel-2...")
s2 = (ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
    .filterDate('2024-01-01', '2024-06-30')
    .filterBounds(geom)
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 30))
    .map(lambda img: img.normalizedDifference(['B8', 'B4']).rename('NDVI')))
s2_count = s2.size().getInfo()

if s2_count > 0:
    ndvi_stats = s2.mean().reduceRegion(
        reducer=ee.Reducer.mean().combine(ee.Reducer.min(), sharedInputs=True),
        geometry=geom, scale=100, maxPixels=1e9, bestEffort=True
    ).getInfo()
    ndvi_mean = ndvi_stats.get('NDVI_mean', 0.7) or 0.7
    ndvi_min  = ndvi_stats.get('NDVI_min', 0.4) or 0.4
    print(f"   {s2_count} ảnh S2 | NDVI TB: {ndvi_mean:.3f} | Min: {ndvi_min:.3f}")
else:
    ndvi_mean, ndvi_min = 0.7, 0.5
    print(f"   Không có ảnh ít mây — dùng NDVI mặc định: {ndvi_mean}")

# ---- Tính Risk Scores thực tế ----
# Landslide: slope + rainfall tương quan dương
ls_risk = min(100, slope_mean * 2.8 + rain_mean * 1.2)
ls_sev  = 'critical' if ls_risk >= 75 else 'high' if ls_risk >= 50 else 'medium' if ls_risk >= 25 else 'low'

# Wildfire: FIRMS + khô hạn (ít mưa, NDVI thấp = dễ cháy)
drought_factor = max(0, 6 - rain_mean)  # mưa càng ít → risk càng cao
wf_risk = min(100, firms_count * 1.5 + drought_factor * 5 + (1 - ndvi_mean) * 25)
wf_sev  = 'critical' if wf_risk >= 75 else 'high' if wf_risk >= 50 else 'medium' if wf_risk >= 25 else 'low'

print(f"\n{'=' * 55}")
print(f"  📊 KẾT QUẢ PHÂN TÍCH — CÚC PHƯƠNG ({datetime.now().strftime('%Y-%m-%d %H:%M')})")
print(f"{'=' * 55}")
print(f"  🏔  Địa hình: {elev_mean:.0f}m TB | {elev_max:.0f}m Max | Dốc {slope_mean:.1f}°")
print(f"  🌧  Mưa:     {rain_mean:.2f} mm/ngày (TB 2024)")
print(f"  🌿 NDVI:    {ndvi_mean:.3f} ({'Rừng tốt ✅' if ndvi_mean > 0.6 else 'Cần giám sát ⚠️'})")
print(f"  🛰  FIRMS:  {firms_count} cảnh trong 30 ngày")
print(f"")
print(f"  ⚠️  Rủi ro sạt lở:   {ls_risk:.1f}/100 → {ls_sev.upper()}")
print(f"  🔥 Rủi ro cháy rừng: {wf_risk:.1f}/100 → {wf_sev.upper()}")
print(f"{'=' * 55}")

# ---- Lưu vào PostGIS ----
print("\n💾 Lưu vào PostGIS...")
wkt = (f"POLYGON(({lon_min} {lat_min},{lon_max} {lat_min},"
       f"{lon_max} {lat_max},{lon_min} {lat_max},{lon_min} {lat_min}))")

conn = psycopg2.connect(host='db', port=5432, database='webgis_db', user='user', password='password')
cur  = conn.cursor()

cur.execute("DELETE FROM landslides WHERE region_code='CucPhuong'")
cur.execute("DELETE FROM wildfires  WHERE region_code='CucPhuong'")

cur.execute("""
    INSERT INTO landslides (risk_score, severity_level, region_code, source, geom, recorded_at)
    VALUES (%s, %s, 'CucPhuong', 'GEE:WDPA+NASADEM+CHIRPS',
            ST_Multi(ST_GeomFromText(%s, 4326)), NOW())
""", (round(ls_risk, 2), ls_sev, wkt))

cur.execute("""
    INSERT INTO wildfires (severity_level, risk_score, region_code, source, geom, detected_at)
    VALUES (%s, %s, 'CucPhuong', 'GEE:WDPA+FIRMS+S2',
            ST_Multi(ST_GeomFromText(%s, 4326)), NOW())
""", (wf_sev, round(wf_risk, 2), wkt))

conn.commit()
conn.close()
print("✅ Đã lưu vào PostGIS!")
print(f"   → landslides: {ls_risk:.1f} ({ls_sev}), source=GEE:WDPA+NASADEM+CHIRPS")
print(f"   → wildfires:  {wf_risk:.1f} ({wf_sev}), source=GEE:WDPA+FIRMS+S2")
