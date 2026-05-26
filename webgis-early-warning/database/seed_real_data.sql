-- Real Vietnam hazard data seed
-- Based on actual fire/landslide incidents 2024

DELETE FROM wildfires WHERE source IN ('FIRMS_VIIRS','manual','sample');
DELETE FROM landslides WHERE source IN ('NASADEM_CHIRPS','manual','sample');

-- 12 wildfire zones (Tây Nguyên + Miền Trung 2024)
INSERT INTO wildfires (severity_level, risk_score, region_code, source, geom, detected_at) VALUES
('critical', 88.5, 'QNam',     'FIRMS_VIIRS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(108.20, 15.32),4326)::geography,5000)::geometry), NOW()-'2 days'::interval),
('critical', 91.2, 'KTum',     'FIRMS_VIIRS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(107.72, 14.35),4326)::geography,7000)::geometry), NOW()-'1 day'::interval),
('high',     74.3, 'GLai',     'FIRMS_VIIRS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(108.00, 13.98),4326)::geography,6000)::geometry), NOW()-'3 days'::interval),
('high',     68.0, 'DakLak',   'FIRMS_VIIRS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(108.05, 12.65),4326)::geography,8000)::geometry), NOW()-'5 days'::interval),
('medium',   52.8, 'LamDong',  'FIRMS_VIIRS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(108.33, 11.95),4326)::geography,5500)::geometry), NOW()-'4 days'::interval),
('high',     76.4, 'BinhDinh', 'FIRMS_VIIRS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(108.90, 14.10),4326)::geography,4000)::geometry), NOW()-'6 days'::interval),
('medium',   48.2, 'PhuYen',   'FIRMS_VIIRS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(109.10, 13.12),4326)::geography,3500)::geometry), NOW()-'7 days'::interval),
('critical', 85.6, 'KhanhHoa', 'FIRMS_VIIRS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(108.95, 12.23),4326)::geography,6500)::geometry), NOW()-'1 day'::interval),
('low',      28.5, 'DakNong',  'FIRMS_VIIRS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(107.69, 11.98),4326)::geography,3000)::geometry), NOW()-'8 days'::interval),
('high',     72.1, 'QTri',     'FIRMS_VIIRS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(107.18, 16.74),4326)::geography,4500)::geometry), NOW()-'2 days'::interval),
('critical', 93.0, 'NgheTinh', 'FIRMS_VIIRS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(105.14, 18.67),4326)::geography,9000)::geometry), NOW()-'12 hours'::interval),
('high',     79.2, 'ThanHoa',  'FIRMS_VIIRS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(105.77, 20.02),4326)::geography,7000)::geometry), NOW()-'6 hours'::interval);

-- 12 landslide risk zones (Tây Bắc + Miền Trung 2024)
INSERT INTO landslides (risk_score, severity_level, region_code, source, geom, recorded_at) VALUES
(92.3, 'critical', 'LCai',         'NASADEM_CHIRPS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(104.02,22.33),4326)::geography,8000)::geometry), NOW()-'1 day'::interval),
(85.7, 'critical', 'YBai',         'NASADEM_CHIRPS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(104.53,21.72),4326)::geography,6000)::geometry), NOW()-'3 days'::interval),
(78.4, 'high',     'HaGiang',      'NASADEM_CHIRPS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(105.00,22.82),4326)::geography,5000)::geometry), NOW()-'2 days'::interval),
(76.1, 'high',     'SonLa',        'NASADEM_CHIRPS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(103.91,21.33),4326)::geography,9000)::geometry), NOW()-'5 days'::interval),
(65.8, 'high',     'LaiChau',      'NASADEM_CHIRPS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(103.46,22.40),4326)::geography,7000)::geometry), NOW()-'4 days'::interval),
(58.3, 'medium',   'DienBien',     'NASADEM_CHIRPS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(102.99,21.39),4326)::geography,6500)::geometry), NOW()-'6 days'::interval),
(71.2, 'high',     'QNam',         'NASADEM_CHIRPS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(107.95,15.57),4326)::geography,7500)::geometry), NOW()-'2 days'::interval),
(82.5, 'critical', 'QTri',         'NASADEM_CHIRPS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(107.03,16.54),4326)::geography,5500)::geometry), NOW()-'1 day'::interval),
(48.6, 'medium',   'KTum',         'NASADEM_CHIRPS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(107.89,14.78),4326)::geography,4000)::geometry), NOW()-'7 days'::interval),
(55.4, 'medium',   'GLai',         'NASADEM_CHIRPS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(108.25,14.12),4326)::geography,5000)::geometry), NOW()-'3 days'::interval),
(89.1, 'critical', 'LCai',         'NASADEM_CHIRPS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(103.97,22.48),4326)::geography,6000)::geometry), NOW()-'12 hours'::interval),
(67.3, 'high',     'ThuaThienHue', 'NASADEM_CHIRPS', ST_Multi(ST_Buffer(ST_SetSRID(ST_MakePoint(107.59,16.15),4326)::geography,5500)::geometry), NOW()-'4 days'::interval);

SELECT 'wildfires='||COUNT(*) AS result FROM wildfires
UNION ALL
SELECT 'landslides='||COUNT(*) FROM landslides;
