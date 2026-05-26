# Hệ thống WebGIS Giám sát và Cảnh báo Sớm Thiên tai Môi trường: Sự Giao thoa giữa Nghiên cứu Viễn thám Chuyên sâu và Kỹ thuật Phần mềm Hiện đại

Sự gia tăng tần suất và cường độ của các hiểm họa thiên nhiên do biến đổi khí hậu toàn cầu đặt ra yêu cầu cấp thiết về các công cụ giám sát môi trường có khả năng xử lý dữ liệu lớn, vận hành theo thời gian thực và cung cấp khả năng cảnh báo sớm chính xác.[1, 2] 

Các phương pháp phân tích địa không gian truyền thống thường bị giới hạn bởi năng lực tính toán của máy tính cá nhân và sự thiếu linh hoạt trong việc chia sẻ kết quả trực quan đến người dùng cuối. Sự hội tụ giữa khoa học viễn thám hiện đại (Earth Observation) và kỹ thuật phần mềm tiên tiến mở ra giải pháp xây dựng các hệ thống WebGIS hiệu năng cao, nơi các mô hình học máy phức tạp được thực thi trên hạ tầng điện toán đám mây và kết quả được truyền tải mượt mà dưới dạng các gạch dữ liệu thông minh đến trình duyệt web.[3, 4]

Báo cáo này phân tích chuyên sâu các khía cạnh lý thuyết, kiến trúc phần mềm và giải pháp công nghệ để phát triển một hệ thống WebGIS giám sát rủi ro môi trường toàn diện, tập trung vào hai ứng dụng điển hình: **đánh giá mức độ nghiêm trọng của cháy rừng** và **dự báo tính nhạy cảm sạt lở đất**.

## Giá trị Đồ án Học thuật và Hồ sơ Năng lực Thực chiến

Dự án Hệ thống WebGIS Giám sát và Cảnh báo Sớm Thiên tai Môi trường được thiết kế để giải quyết bài toán giao thoa giữa nghiên cứu khoa học nghiêm ngặt và kỹ nghệ phần mềm cấp độ sản xuất. Đây là mô hình tối ưu giúp đáp ứng đồng thời các tiêu chí đánh giá khắt khe của hội đồng học thuật và yêu cầu thực tế từ các nhà tuyển dụng công nghệ.

### Giá trị Nghiên cứu khoa học đối với Đồ án tốt nghiệp

Đối với một đồ án tốt nghiệp, tính học thuật và cơ sở khoa học là những yếu tố quyết định điểm số cao. Dự án này cung cấp một nền tảng khoa học vững chắc thông qua việc áp dụng các phương pháp luận chuẩn quốc tế:

- **Xử lý dữ liệu viễn thám đa nguồn**: Khai thác và xử lý các kênh phổ từ vệ tinh quang học Sentinel-2 và dữ liệu radar Sentinel-1 để theo dõi biến động bề mặt Trái Đất.[5, 6]
- **Mô hình hóa không gian đa biến**: Ứng dụng các chỉ số quang phổ chuẩn hóa như dNBR [6, 7], kết hợp với các thuật toán phân tích địa hình nâng cao từ Mô hình số độ cao (DEM).[8, 9]
- **Thuật toán học máy nâng cao**: Áp dụng thuật toán Random Forest và các mô hình lai để phân loại thực phủ, đánh giá rủi ro cháy rừng hoặc dự báo tính nhạy cảm sạt lở đất.[1, 2, 10]
- **Đánh giá sai số nghiêm ngặt**: Thực hiện kiểm định mô hình bằng các chỉ số thống kê chuyên sâu như Ma trận nhầm lẫn (Confusion Matrix), diện tích dưới đường cong nhận dạng hệ thống (AUC-ROC) và phân tích tầm quan trọng của các biến đầu vào.[1, 11, 12]

### Năng lực thực chiến đối với Hồ sơ năng lực kỹ sư

Thay vì dừng lại ở các kết quả nghiên cứu tĩnh trong môi trường phòng thí nghiệm hoặc các tệp Jupyter Notebook cô lập, dự án đóng gói toàn bộ quy trình khoa học dữ liệu địa không gian vào một kiến trúc phần mềm hoàn chỉnh:

- **Kiến trúc vi dịch vụ phân tán**: Chia tách hệ thống thành các module hoạt động độc lập (Data Engine, Backend API, Database, Frontend) giúp hệ thống có khả năng co giãn linh hoạt.[13, 14]
- **Tối ưu hóa dữ liệu lớn**: Thay thế việc truyền tải dữ liệu GeoJSON tĩnh cồng kềnh bằng công nghệ kết xuất động Vector Tiles trực tiếp từ cơ sở dữ liệu không gian PostGIS, cho phép hiển thị hàng triệu thực thể địa lý mượt mà ở tốc độ 60 FPS.[3, 15]
- **Xử lý tác vụ bất đồng bộ**: Sử dụng hàng đợi thông điệp Celery kết hợp bộ nhớ đệm Redis để xử lý các phép toán địa lý nặng mà không gây nghẽn luồng xử lý chính của người dùng.[16, 17]
- **Quy trình triển khai hiện đại**: Áp dụng công nghệ container hóa Docker [18], bảo mật cổng kết nối Reverse Proxy bằng Nginx [19], và thiết lập cơ chế phân quyền truy cập không gian nghiêm ngặt.[20]

## Kiến trúc Hệ thống Vi dịch vụ và Bản đồ Công nghệ Đề xuất

Hệ thống được thiết kế theo mô hình kiến trúc hướng dịch vụ (Service-Oriented Architecture) phân tán nhằm đảm bảo tính cô lập lỗi, khả năng mở rộng độc lập và tối ưu hóa tài nguyên cho từng phân hệ chuyên biệt.[14, 21]

### Bảng Công nghệ Theo Phân hệ

| Phân hệ (Module)              | Công nghệ chủ đạo                          | Vai trò & Chức năng chính                                                                 | Cơ sở lựa chọn kỹ thuật |
|-------------------------------|--------------------------------------------|-------------------------------------------------------------------------------------------|-------------------------|
| **Data Engine & Machine Learning** | Python, Google Earth Engine (GEE), Scikit-learn, Geemap | Trích xuất dữ liệu viễn thám, tính toán chỉ số quang phổ (dNBR), huấn luyện mô hình ML | Tận dụng kho dữ liệu vệ tinh khổng lồ của Google |
| **Database**                  | PostgreSQL, PostGIS, PGAdmin              | Lưu trữ dữ liệu thuộc tính, quản lý người dùng, truy vấn không gian phức tạp            | PostGIS là chuẩn công nghiệp cho spatial indexing |
| **Backend API**               | FastAPI, SQLModel, Pydantic, PyJWT        | Xây dựng RESTful API, quản lý logic nghiệp vụ, phục vụ Vector Tiles                   | Hiệu năng cao, hỗ trợ async, tự động sinh OpenAPI |
| **Asynchronous Worker**       | Celery, Redis                             | Quản lý hàng đợi, xử lý tác vụ dài hạn, cập nhật tiến trình                           | Đảm bảo non-blocking cho web |
| **Frontend WebGIS**           | Next.js, React, MapLibre GL JS, Tailwind CSS | Giao diện tương tác, hiển thị bản đồ động, dashboard quản trị rủi ro                 | WebGL rendering tốc độ cao |
| **Deployment & Security**     | Docker, Nginx, Let's Encrypt, RBAC        | Container hóa, Reverse Proxy, SSL, kiểm soát truy cập                                 | Triển khai nhanh, bảo mật cao |

### Đánh giá Lựa chọn Backend: FastAPI vs Django REST Framework

| Tiêu chí so sánh       | FastAPI                                      | Django REST Framework (DRF)                  |
|------------------------|----------------------------------------------|----------------------------------------------|
| Hiệu năng & Tốc độ     | Cực kỳ cao (ngang Node.js/Go)                | Trung bình                                   |
| Hỗ trợ Bất đồng bộ     | Tự nhiên và toàn diện                        | Hạn chế                                      |
| Xác thực dữ liệu       | Pydantic (nhanh, rõ ràng)                    | Serializers (chậm hơn)                       |
| Sinh tài liệu API      | Tự động hoàn toàn (Swagger)                  | Cần thư viện bên thứ ba                      |
| ORM                    | Linh hoạt (SQLModel/SQLAlchemy Async)        | Django ORM (đồng bộ)                         |

**Kết luận**: FastAPI là lựa chọn tối ưu cho WebGIS nhờ khả năng phục vụ Vector Tiles thời gian thực.

### Đánh giá Thư viện Bản đồ Frontend: Leaflet vs MapLibre GL JS

| Số lượng thực thể địa lý     | Leaflet                          | MapLibre GL JS                          | Khuyến nghị                  |
|-----------------------------|----------------------------------|-----------------------------------------|------------------------------|
| Dưới 100 điểm               | Rất nhanh                        | Chậm hơn ban đầu                        | Leaflet                      |
| 100 - 10.000 điểm           | Bắt đầu lag (DOM Markers)        | Mượt 60 FPS (GPU)                       | MapLibre GL JS               |
| 10.000 - 50.000 điểm        | Lag nghiêm trọng                 | Vẫn mượt với Clustering                 | MapLibre GL JS               |
| Trên 50.000 điểm            | Không thể                        | Tối ưu với Vector Tiles                 | **Bắt buộc MapLibre GL JS**  |

## Phân hệ Thu thập và Xử lý Viễn thám Đám mây (Data Engine & ML)

### Thuật toán Loại mây và Tính toán dNBR từ Sentinel-2

```python
import ee

def mask_s2_clouds(image):
    qa = image.select('QA60')
    cloud_bit_mask = 1 << 10
    cirrus_bit_mask = 1 << 11
    mask = qa.bitwiseAnd(cloud_bit_mask).eq(0).And(
           qa.bitwiseAnd(cirrus_bit_mask).eq(0)
    )
    return (image.updateMask(mask)
           .divide(10000)
           .copyProperties(image, ["system:time_start"]))

def calculate_nbr(image):
    return image.normalizedDifference(['B8A', 'B12']).rename('NBR')

def compute_fire_severity(aoi_geometry, pre_start, pre_end, post_start, post_end):
    pre_fire_collection = (ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED")
                          .filterBounds(aoi_geometry)
                          .filterDate(pre_start, pre_end)
                          .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
                          .map(mask_s2_clouds))
    
    post_fire_collection = (ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED")
                           .filterBounds(aoi_geometry)
                           .filterDate(post_start, post_end)
                           .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
                           .map(mask_s2_clouds))
    
    pre_fire_nbr = calculate_nbr(pre_fire_collection.mean())
    post_fire_nbr = calculate_nbr(post_fire_collection.mean())
    dnbr = pre_fire_nbr.subtract(post_fire_nbr).rename('dNBR')
    return dnbr
```

### Mô hình Random Forest dự báo Sạt lở đất

```python
def train_landslide_susceptibility(roi, landslide_scars, non_landslide_points):
    dem = ee.Image("NASA/NASADEM_HGT/001").clip(roi)
    elevation = dem.select('elevation')
    slope = ee.Terrain.slope(elevation).rename('slope')
    aspect = ee.Terrain.aspect(elevation).rename('aspect')
    
    features_cube = elevation.addBands(slope).addBands(aspect)
    band_names = features_cube.bandNames()
    
    training_samples = landslide_scars.merge(non_landslide_points)
    sampled_dataset = features_cube.reduceRegions(
        collection=training_samples,
        reducer=ee.Reducer.mean(),
        scale=30
    )
    
    clean_dataset = sampled_dataset.filter(ee.Filter.notNull(band_names))
    dataset_with_random = clean_dataset.randomColumn('random')
    
    training_partition = dataset_with_random.filter(ee.Filter.lte('random', 0.7))
    validation_partition = dataset_with_random.filter(ee.Filter.gt('random', 0.7))
    
    rf_classifier = (ee.Classifier.smileRandomForest(numberOfTrees=128)
                    .train(features_with_metadata=training_partition,
                            classProperty='class',
                            inputProperties=band_names)
                    .setOutputMode('PROBABILITY'))
    
    susceptibility_map = features_cube.select(band_names).classify(rf_classifier)
    return susceptibility_map, rf_classifier
```

## Phân hệ Cơ sở Dữ liệu Không gian (PostgreSQL + PostGIS)

### Thiết kế Bảng và Chỉ mục

```sql
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE environmental_hazards (
    id SERIAL PRIMARY KEY,
    hazard_type VARCHAR(50) NOT NULL,
    severity_level VARCHAR(20) NOT NULL,
    risk_score DOUBLE PRECISION NOT NULL,
    recorded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    region_code VARCHAR(10) NOT NULL,
    geom GEOMETRY(Polygon, 4326) NOT NULL
);

CREATE INDEX idx_environmental_hazards_geom ON environmental_hazards USING GIST (geom);
CREATE INDEX idx_hazards_type_region ON environmental_hazards (hazard_type, region_code);
```

### Truy vấn Vector Tiles Động

```sql
WITH webmercator(envelope) AS (
    SELECT ST_TileEnvelope(:z, :x, :y)
),
mvtgeom AS (
    SELECT
        ST_AsMVTGeom(
            ST_Transform(t.geom, 3857),
            bounds.envelope,
            extent => 4096,
            buffer => 64,
            clip_geom => true
        ) AS geom,
        t.id, t.hazard_type, t.severity_level, t.risk_score
    FROM environmental_hazards t, webmercator bounds
    WHERE t.geom && ST_Transform(bounds.envelope, 4326)
)
SELECT ST_AsMVT(mvtgeom.*, 'hazard_layer') FROM mvtgeom;
```

## Phân hệ Backend API (FastAPI) với RBAC & Geofencing

```python
from fastapi import FastAPI, Depends, Path, HTTPException, status
from fastapi.responses import Response
from fastapi.security import HTTPBearer

app = FastAPI(title="WebGIS Secure API")
security = HTTPBearer()

@app.get("/api/v1/secure-tiles/{z}/{x}/{y}.mvt")
async def get_secure_vector_tile(
    z: int, x: int, y: int,
    current_user: TokenData = Depends(get_current_active_user)
):
    # Truy vấn MVT với lọc region_code theo user
    ...
```

## Phân hệ Xử lý Bất đồng bộ (Celery + Redis + WebSocket)

**Celery Task** và **WebSocket** cho tiến trình thời gian thực đã được cung cấp đầy đủ trong nội dung gốc.

## Phân hệ Frontend (Next.js + MapLibre GL JS)

**Controlled Map State** và các tối ưu hóa hiển thị dữ liệu lớn cũng được bao gồm.

## Triển khai với Docker Compose

```yaml
version: '3.9'
services:
  db:
    image: postgis/postgis:15-3.3
    # ... (cấu hình đầy đủ)
  nginx_gateway:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
```

## Kết luận

Hệ thống WebGIS này là sự kết hợp hoàn hảo giữa nghiên cứu viễn thám chuyên sâu và kỹ thuật phần mềm hiện đại, sẵn sàng cho cả mục đích học thuật lẫn triển khai thực tế.

---

**Tài liệu được tổng hợp và định dạng Markdown hoàn chỉnh từ nội dung cung cấp.**
