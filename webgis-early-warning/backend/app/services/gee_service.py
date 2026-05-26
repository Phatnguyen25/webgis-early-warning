"""
GEE Service — Wrapper cho Google Earth Engine API.
Cung cấp các hàm tiện ích để Backend gọi GEE mà không cần biết chi tiết ee API.
"""
import ee


def initialize_gee():
    """Khởi tạo kết nối GEE. Dùng credentials từ ~/.config/earthengine/credentials."""
    try:
        ee.Initialize()
    except Exception as e:
        raise RuntimeError(f"GEE initialization failed: {e}")


def compute_dnbr(aoi_coords: list, pre_start: str, pre_end: str,
                  post_start: str, post_end: str) -> dict:
    """
    Tính chỉ số dNBR (delta Normalized Burn Ratio) cho một khu vực và khoảng thời gian.
    Returns: dict với thông tin về kết quả và task export.
    """
    initialize_gee()
    aoi = ee.Geometry.Polygon(aoi_coords)

    def mask_s2_clouds(image):
        qa = image.select('QA60')
        cloud_bit_mask = 1 << 10
        cirrus_bit_mask = 1 << 11
        mask = qa.bitwiseAnd(cloud_bit_mask).eq(0).And(
               qa.bitwiseAnd(cirrus_bit_mask).eq(0))
        return (image.updateMask(mask)
                .divide(10000)
                .copyProperties(image, ["system:time_start"]))

    def calculate_nbr(image):
        return image.normalizedDifference(['B8A', 'B12']).rename('NBR')

    pre_collection = (ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED")
                      .filterBounds(aoi)
                      .filterDate(pre_start, pre_end)
                      .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
                      .map(mask_s2_clouds))

    post_collection = (ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED")
                       .filterBounds(aoi)
                       .filterDate(post_start, post_end)
                       .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
                       .map(mask_s2_clouds))

    pre_nbr  = calculate_nbr(pre_collection.mean())
    post_nbr = calculate_nbr(post_collection.mean())
    dnbr = pre_nbr.subtract(post_nbr).rename('dNBR')

    # Phân loại mức độ thiêu hủy theo chuẩn USGS
    severity = (dnbr
        .where(dnbr.lt(-0.1), 0)   # Unburned / Regrowth
        .where(dnbr.gte(-0.1).And(dnbr.lt(0.1)), 1)  # Unburned
        .where(dnbr.gte(0.1).And(dnbr.lt(0.27)), 2)  # Low severity
        .where(dnbr.gte(0.27).And(dnbr.lt(0.44)), 3) # Moderate-low
        .where(dnbr.gte(0.44).And(dnbr.lt(0.66)), 4) # Moderate-high
        .where(dnbr.gte(0.66), 5)  # High severity
        .rename('severity_class'))

    # Lấy thống kê cơ bản
    stats = dnbr.reduceRegion(
        reducer=ee.Reducer.mean().combine(ee.Reducer.minMax(), sharedInputs=True),
        geometry=aoi,
        scale=30,
        maxPixels=1e8
    ).getInfo()

    return {
        "dnbr_mean":  stats.get('dNBR_mean'),
        "dnbr_min":   stats.get('dNBR_min'),
        "dnbr_max":   stats.get('dNBR_max'),
        "pre_period":  f"{pre_start} → {pre_end}",
        "post_period": f"{post_start} → {post_end}",
    }


def get_landslide_features(roi_coords: list) -> dict:
    """
    Trích xuất đặc trưng địa hình từ NASA DEM để huấn luyện / dự đoán sạt lở.
    Returns: dict các đặc trưng (elevation, slope, aspect) tại khu vực.
    """
    initialize_gee()
    roi = ee.Geometry.Polygon(roi_coords)
    dem = ee.Image("NASA/NASADEM_HGT/001").clip(roi)
    elevation = dem.select('elevation')
    slope  = ee.Terrain.slope(elevation).rename('slope')
    aspect = ee.Terrain.aspect(elevation).rename('aspect')

    stats = elevation.addBands(slope).addBands(aspect).reduceRegion(
        reducer=ee.Reducer.mean(),
        geometry=roi,
        scale=30,
        maxPixels=1e8
    ).getInfo()

    return {
        "elevation_mean": stats.get('elevation'),
        "slope_mean":     stats.get('slope'),
        "aspect_mean":    stats.get('aspect'),
    }
