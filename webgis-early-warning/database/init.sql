-- ==========================================
-- 1. CÀI ĐẶT CÁC TIỆN ÍCH MỞ RỘNG (EXTENSIONS)
-- ==========================================
-- Hỗ trợ băm mật khẩu
CREATE EXTENSION IF NOT EXISTS pgcrypto;
-- Hỗ trợ các kiểu dữ liệu và hàm không gian GIS
CREATE EXTENSION IF NOT EXISTS postgis;


-- ==========================================
-- 2. KHỞI TẠO CÁC BẢNG (TABLES)
-- ==========================================

-- Bảng Vai trò (Roles)
CREATE TABLE roles (
    id   SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL
);

-- Bảng Người dùng (Users) với cơ sở hạ tầng phân quyền và Geofencing
CREATE TABLE users (
    id            UUID    DEFAULT gen_random_uuid() PRIMARY KEY,
    username      VARCHAR(50) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role_id       INTEGER REFERENCES roles(id) ON DELETE RESTRICT,
    allowed_region GEOMETRY(Polygon, 4326),          -- Vùng địa lý được phép truy cập (Geofencing)
    created_at    TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Bảng Sạt lở đất (Landslides)
-- [FIX] Thêm severity_level, region_code; sửa TIMESTAMP → TIMESTAMP WITH TIME ZONE
CREATE TABLE landslides (
    id             SERIAL PRIMARY KEY,
    risk_score     DOUBLE PRECISION CHECK (risk_score >= 0 AND risk_score <= 100),
    severity_level VARCHAR(20) NOT NULL DEFAULT 'low',  -- 'low' | 'medium' | 'high' | 'critical'
    region_code    VARCHAR(10) NOT NULL,                 -- Mã khu vực hành chính
    geom           GEOMETRY(MultiPolygon, 4326) NOT NULL,
    recorded_at    TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Bảng Cháy rừng (Wildfires)
-- [FIX] Thêm risk_score, region_code; sửa TIMESTAMP → TIMESTAMP WITH TIME ZONE
CREATE TABLE wildfires (
    id             SERIAL PRIMARY KEY,
    severity_level VARCHAR(20) NOT NULL,                -- 'low' | 'medium' | 'high' | 'critical'
    risk_score     DOUBLE PRECISION CHECK (risk_score >= 0 AND risk_score <= 100),
    region_code    VARCHAR(10) NOT NULL,                 -- Mã khu vực hành chính
    geom           GEOMETRY(MultiPolygon, 4326) NOT NULL,
    detected_at    TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Bảng Tổng hợp Thiên tai Môi trường (Environmental Hazards)
-- [NEW] Bảng cốt lõi theo yêu cầu tài liệu, dùng cho endpoint /api/v1/secure-tiles
-- Gộp cả sạt lở và cháy rừng vào 1 bảng, phân biệt bằng hazard_type
CREATE TABLE environmental_hazards (
    id             SERIAL PRIMARY KEY,
    hazard_type    VARCHAR(50) NOT NULL,                -- 'landslide' | 'wildfire'
    severity_level VARCHAR(20) NOT NULL,                -- 'low' | 'medium' | 'high' | 'critical'
    risk_score     DOUBLE PRECISION NOT NULL CHECK (risk_score >= 0 AND risk_score <= 100),
    region_code    VARCHAR(10) NOT NULL,                 -- Mã khu vực hành chính
    geom           GEOMETRY(Polygon, 4326) NOT NULL,
    recorded_at    TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);


-- ==========================================
-- 3. TỐI ƯU HÓA HIỆU NĂNG (INDEXES)
-- ==========================================

-- GiST Spatial Indexes: Tăng tốc ST_Intersects, ST_Contains, ST_Within
CREATE INDEX idx_users_allowed_region      ON users                 USING GIST (allowed_region);
CREATE INDEX idx_landslides_geom           ON landslides            USING GIST (geom);
CREATE INDEX idx_wildfires_geom            ON wildfires             USING GIST (geom);
CREATE INDEX idx_env_hazards_geom          ON environmental_hazards USING GIST (geom);

-- Composite Index: Tăng tốc lọc theo loại thiên tai + khu vực (dùng trong RBAC Geofencing)
-- [NEW] Theo yêu cầu tài liệu dòng 160
CREATE INDEX idx_hazards_type_region       ON environmental_hazards (hazard_type, region_code);
CREATE INDEX idx_landslides_region         ON landslides            (region_code);
CREATE INDEX idx_wildfires_region          ON wildfires             (region_code);


-- ==========================================
-- 4. DỮ LIỆU MẶC ĐỊNH (SEED DATA)
-- ==========================================
-- [NEW] Khởi tạo các vai trò mặc định cho hệ thống RBAC
INSERT INTO roles (name) VALUES
    ('admin'),    -- Toàn quyền quản trị hệ thống
    ('analyst'),  -- Xem và phân tích dữ liệu thiên tai
    ('viewer');   -- Chỉ xem bản đồ trong vùng được phép


-- ==========================================
-- 5. HÀM PHỤC VỤ VECTOR TILES (MVT FUNCTIONS)
-- ==========================================
-- Các hàm này được Backend gọi để tạo Mapbox Vector Tiles (MVT) theo chuẩn Z/X/Y.
-- Frontend (MapLibre GL JS) sẽ gọi qua endpoint /tiles/{layer}/{z}/{x}/{y}.

-- Hàm phục vụ Vector Tiles cho lớp Sạt lở đất (Landslides)
CREATE OR REPLACE FUNCTION get_landslides_mvt(z integer, x integer, y integer)
RETURNS bytea AS $$
DECLARE
    mvt bytea;
    tile_bbox_3857 geometry;
    tile_bbox_4326 geometry;
    tolerance float;
BEGIN
    tile_bbox_3857 := ST_TileEnvelope(z, x, y);
    tile_bbox_4326 := ST_Transform(tile_bbox_3857, 4326);
    tolerance      := 100000.0 / (2 ^ z);

    SELECT ST_AsMVT(tile, 'landslides', 4096, 'mvt_geom') INTO mvt
    FROM (
        SELECT
            id,
            risk_score,
            severity_level,
            region_code,
            recorded_at,
            ST_AsMVTGeom(
                ST_Simplify(ST_Transform(geom, 3857), tolerance),
                tile_bbox_3857, 4096, 256, true
            ) AS mvt_geom
        FROM landslides
        WHERE ST_Intersects(geom, tile_bbox_4326)
    ) AS tile;

    RETURN mvt;
END;
$$ LANGUAGE plpgsql IMMUTABLE STRICT;


-- Hàm phục vụ Vector Tiles cho lớp Cháy rừng (Wildfires)
CREATE OR REPLACE FUNCTION get_wildfires_mvt(z integer, x integer, y integer)
RETURNS bytea AS $$
DECLARE
    mvt bytea;
    tile_bbox_3857 geometry;
    tile_bbox_4326 geometry;
    tolerance float;
BEGIN
    tile_bbox_3857 := ST_TileEnvelope(z, x, y);
    tile_bbox_4326 := ST_Transform(tile_bbox_3857, 4326);
    tolerance      := 100000.0 / (2 ^ z);

    SELECT ST_AsMVT(tile, 'wildfires', 4096, 'mvt_geom') INTO mvt
    FROM (
        SELECT
            id,
            severity_level,
            risk_score,
            region_code,
            detected_at,
            ST_AsMVTGeom(
                ST_Simplify(ST_Transform(geom, 3857), tolerance),
                tile_bbox_3857, 4096, 256, true
            ) AS mvt_geom
        FROM wildfires
        WHERE ST_Intersects(geom, tile_bbox_4326)
    ) AS tile;

    RETURN mvt;
END;
$$ LANGUAGE plpgsql IMMUTABLE STRICT;


-- Hàm phục vụ Vector Tiles cho lớp Tổng hợp Thiên tai (Environmental Hazards)
-- [NEW] Dùng cho endpoint /api/v1/secure-tiles/{z}/{x}/{y}.mvt với RBAC
CREATE OR REPLACE FUNCTION get_hazards_mvt(
    z           integer,
    x           integer,
    y           integer,
    p_hazard_type  varchar DEFAULT NULL,  -- Lọc theo loại: 'landslide' | 'wildfire' | NULL = tất cả
    p_region_code  varchar DEFAULT NULL   -- Lọc theo khu vực (RBAC Geofencing)
)
RETURNS bytea AS $$
DECLARE
    mvt bytea;
    tile_bbox_3857 geometry;
    tile_bbox_4326 geometry;
    tolerance float;
BEGIN
    tile_bbox_3857 := ST_TileEnvelope(z, x, y);
    tile_bbox_4326 := ST_Transform(tile_bbox_3857, 4326);
    tolerance      := 100000.0 / (2 ^ z);

    SELECT ST_AsMVT(tile, 'hazard_layer', 4096, 'mvt_geom') INTO mvt
    FROM (
        SELECT
            id,
            hazard_type,
            severity_level,
            risk_score,
            region_code,
            recorded_at,
            ST_AsMVTGeom(
                ST_Simplify(ST_Transform(geom, 3857), tolerance),
                tile_bbox_3857, 4096, 64, true
            ) AS mvt_geom
        FROM environmental_hazards
        WHERE ST_Intersects(geom, tile_bbox_4326)
          AND (p_hazard_type IS NULL OR hazard_type = p_hazard_type)
          AND (p_region_code IS NULL OR region_code = p_region_code)
    ) AS tile;

    RETURN mvt;
END;
$$ LANGUAGE plpgsql STABLE;
