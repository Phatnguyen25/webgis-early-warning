"""
ML Engine — Data Pipeline (hoàn chỉnh)
Tải và tiền xử lý ảnh vệ tinh Sentinel-2 từ Google Earth Engine.
Tính toán chỉ số dNBR (delta Normalized Burn Ratio) phân tích cháy rừng.
"""
import ee
import os


def initialize_gee():
    """Khởi tạo GEE. Đọc credentials từ ~/.config/earthengine/credentials."""
    try:
        ee.Initialize()
        print("✅ GEE initialized successfully")
    except Exception as e:
        print(f"❌ GEE init failed: {e}")
        raise


def mask_s2_clouds(image):
    """Loại bỏ mây và cirrus từ ảnh Sentinel-2 dựa trên band QA60."""
    qa = image.select('QA60')
    cloud_bit_mask = 1 << 10
    cirrus_bit_mask = 1 << 11
    mask = qa.bitwiseAnd(cloud_bit_mask).eq(0).And(
           qa.bitwiseAnd(cirrus_bit_mask).eq(0))
    return (image.updateMask(mask)
               .divide(10000)
               .copyProperties(image, ["system:time_start"]))


def calculate_nbr(image):
    """Tính chỉ số NBR = (B8A - B12) / (B8A + B12)."""
    return image.normalizedDifference(['B8A', 'B12']).rename('NBR')


def compute_fire_severity(aoi_geometry, pre_start: str, pre_end: str,
                           post_start: str, post_end: str):
    """
    Tính dNBR (pre_NBR - post_NBR) cho một khu vực và khoảng thời gian.

    Args:
        aoi_geometry: ee.Geometry của khu vực nghiên cứu
        pre_start, pre_end: Khoảng thời gian trước khi cháy (YYYY-MM-DD)
        post_start, post_end: Khoảng thời gian sau khi cháy

    Returns:
        ee.Image — ảnh dNBR đã phân loại mức độ nghiêm trọng
    """
    pre_fire_collection = (
        ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED")
        .filterBounds(aoi_geometry)
        .filterDate(pre_start, pre_end)
        .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
        .map(mask_s2_clouds)
    )

    post_fire_collection = (
        ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED")
        .filterBounds(aoi_geometry)
        .filterDate(post_start, post_end)
        .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
        .map(mask_s2_clouds)
    )

    pre_fire_nbr  = calculate_nbr(pre_fire_collection.mean())
    post_fire_nbr = calculate_nbr(post_fire_collection.mean())
    dnbr = pre_fire_nbr.subtract(post_fire_nbr).rename('dNBR')

    # Phân loại theo thang USGS
    severity_classified = (
        dnbr
        .where(dnbr.lt(0.1), 0)                              # Unburned
        .where(dnbr.gte(0.1).And(dnbr.lt(0.27)), 1)         # Low
        .where(dnbr.gte(0.27).And(dnbr.lt(0.44)), 2)        # Moderate-low
        .where(dnbr.gte(0.44).And(dnbr.lt(0.66)), 3)        # Moderate-high
        .where(dnbr.gte(0.66), 4)                            # High severity
        .rename('severity_class')
    )

    return dnbr, severity_classified


def export_dnbr_to_drive(dnbr_image, aoi_geometry, task_name: str, scale: int = 30):
    """
    Export ảnh dNBR lên Google Drive.
    Args:
        dnbr_image: ee.Image kết quả
        aoi_geometry: ee.Geometry
        task_name: Tên task export
        scale: Độ phân giải (mét), mặc định 30m
    """
    task = ee.batch.Export.image.toDrive(
        image=dnbr_image,
        description=task_name,
        folder='WebGIS_Exports',
        fileNamePrefix=task_name,
        region=aoi_geometry,
        scale=scale,
        crs='EPSG:4326',
        maxPixels=1e9,
    )
    task.start()
    print(f"📤 Export task '{task_name}' started. Check Google Drive/Tasks.")
    return task.id


if __name__ == "__main__":
    initialize_gee()

    # Ví dụ: khu vực Quảng Nam, Việt Nam
    aoi = ee.Geometry.Polygon([[
        [107.8, 15.2], [108.8, 15.2],
        [108.8, 16.2], [107.8, 16.2],
        [107.8, 15.2]
    ]])

    dnbr, severity = compute_fire_severity(
        aoi,
        pre_start="2024-01-01", pre_end="2024-03-01",
        post_start="2024-03-15", post_end="2024-06-01",
    )

    stats = dnbr.reduceRegion(
        reducer=ee.Reducer.mean(),
        geometry=aoi, scale=100, maxPixels=1e8
    ).getInfo()
    print(f"📊 dNBR mean: {stats}")
