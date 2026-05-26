-- Tạo Vector Tile functions cho WebGIS Early Warning
CREATE OR REPLACE FUNCTION get_landslides_mvt(z integer, x integer, y integer)
RETURNS bytea AS $$
DECLARE
  mvt bytea;
  tile_bbox geometry;
BEGIN
  tile_bbox := ST_TileEnvelope(z, x, y);
  SELECT ST_AsMVT(tile_data.*, 'landslides', 4096, 'geom') INTO mvt
  FROM (
    SELECT
      id,
      risk_score,
      severity_level,
      region_code,
      source,
      recorded_at::text AS recorded_at,
      ST_AsMVTGeom(
        ST_Transform(geom::geometry, 3857),
        tile_bbox,
        4096, 64, true
      ) AS geom
    FROM landslides
    WHERE ST_Intersects(geom::geometry, ST_Transform(tile_bbox, 4326))
      AND risk_score IS NOT NULL
  ) AS tile_data
  WHERE tile_data.geom IS NOT NULL;
  RETURN mvt;
END;
$$ LANGUAGE plpgsql STABLE;

CREATE OR REPLACE FUNCTION get_wildfires_mvt(z integer, x integer, y integer)
RETURNS bytea AS $$
DECLARE
  mvt bytea;
  tile_bbox geometry;
BEGIN
  tile_bbox := ST_TileEnvelope(z, x, y);
  SELECT ST_AsMVT(tile_data.*, 'wildfires', 4096, 'geom') INTO mvt
  FROM (
    SELECT
      id,
      risk_score,
      severity_level,
      region_code,
      source,
      detected_at::text AS detected_at,
      ST_AsMVTGeom(
        ST_Transform(geom::geometry, 3857),
        tile_bbox,
        4096, 64, true
      ) AS geom
    FROM wildfires
    WHERE ST_Intersects(geom::geometry, ST_Transform(tile_bbox, 4326))
      AND risk_score IS NOT NULL
  ) AS tile_data
  WHERE tile_data.geom IS NOT NULL;
  RETURN mvt;
END;
$$ LANGUAGE plpgsql STABLE;

SELECT 'get_landslides_mvt OK' AS f1,
       'get_wildfires_mvt OK'  AS f2;
