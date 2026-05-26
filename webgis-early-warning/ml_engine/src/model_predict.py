"""
ML Engine — Model Predict (hoàn chỉnh)
Load mô hình Random Forest đã huấn luyện và dự đoán vùng rủi ro sạt lở đất mới.
"""
import os
import pickle
import numpy as np
import ee


MODELS_DIR = os.path.join(os.path.dirname(__file__), '..', 'saved_models')


def load_model(model_name: str = 'landslide_rf.pkl'):
    """Load mô hình scikit-learn đã lưu từ thư mục saved_models/."""
    path = os.path.join(MODELS_DIR, model_name)
    if not os.path.exists(path):
        raise FileNotFoundError(f"Model not found: {path}. Chạy train_model() trước.")
    with open(path, 'rb') as f:
        model = pickle.load(f)
    print(f"✅ Loaded model from {path}")
    return model


def train_landslide_model(roi_coords: list, save: bool = True):
    """
    Huấn luyện mô hình Random Forest dự báo sạt lở đất dùng GEE + scikit-learn.

    Quy trình:
    1. Lấy dữ liệu DEM từ NASA NASADEM (elevation, slope, aspect)
    2. Lấy dữ liệu mưa từ CHIRPS
    3. Huấn luyện Random Forest với các đặc trưng địa hình
    4. Lưu mô hình vào saved_models/
    """
    from sklearn.ensemble import RandomForestClassifier
    from sklearn.model_selection import train_test_split
    from sklearn.metrics import classification_report

    ee.Initialize()
    roi = ee.Geometry.Polygon(roi_coords)

    # Thu thập đặc trưng địa hình
    dem       = ee.Image("NASA/NASADEM_HGT/001").clip(roi)
    elevation = dem.select('elevation')
    slope     = ee.Terrain.slope(elevation).rename('slope')
    aspect    = ee.Terrain.aspect(elevation).rename('aspect')

    # Thu thập lượng mưa CHIRPS (trung bình năm 2023)
    rainfall = (ee.ImageCollection("UCSB-CHG/CHIRPS/DAILY")
                .filterDate("2023-01-01", "2023-12-31")
                .filterBounds(roi)
                .mean()
                .rename('rainfall')
                .clip(roi))

    features_image = elevation.addBands(slope).addBands(aspect).addBands(rainfall)

    # Tạo dữ liệu huấn luyện mẫu (demo — thực tế cần shapefile điểm sạt lở)
    landslide_points = ee.FeatureCollection([
        ee.Feature(ee.Geometry.Point([roi_coords[0][0]+0.1, roi_coords[0][1]+0.1]), {'class': 1}),
        ee.Feature(ee.Geometry.Point([roi_coords[0][0]+0.2, roi_coords[0][1]+0.2]), {'class': 1}),
        ee.Feature(ee.Geometry.Point([roi_coords[0][0]+0.3, roi_coords[0][1]+0.3]), {'class': 1}),
    ])
    non_landslide_points = ee.FeatureCollection([
        ee.Feature(ee.Geometry.Point([roi_coords[0][0]+0.5, roi_coords[0][1]+0.5]), {'class': 0}),
        ee.Feature(ee.Geometry.Point([roi_coords[0][0]+0.6, roi_coords[0][1]+0.6]), {'class': 0}),
        ee.Feature(ee.Geometry.Point([roi_coords[0][0]+0.7, roi_coords[0][1]+0.7]), {'class': 0}),
    ])

    training_samples = landslide_points.merge(non_landslide_points)
    sampled = features_image.reduceRegions(
        collection=training_samples,
        reducer=ee.Reducer.mean(),
        scale=30
    ).getInfo()

    # Chuẩn bị data frame từ GEE
    X, y = [], []
    for feat in sampled['features']:
        props = feat['properties']
        row = [
            props.get('elevation', 0),
            props.get('slope', 0),
            props.get('aspect', 0),
            props.get('rainfall', 0),
        ]
        X.append(row)
        y.append(int(props.get('class', 0)))

    X, y = np.array(X), np.array(y)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=42)

    # Huấn luyện Random Forest
    clf = RandomForestClassifier(n_estimators=128, random_state=42, n_jobs=-1)
    clf.fit(X_train, y_train)

    print("📊 Classification Report:")
    print(classification_report(y_test, clf.predict(X_test)))
    print(f"🌲 Feature importances: elevation={clf.feature_importances_[0]:.3f}, "
          f"slope={clf.feature_importances_[1]:.3f}, "
          f"aspect={clf.feature_importances_[2]:.3f}, "
          f"rainfall={clf.feature_importances_[3]:.3f}")

    if save:
        os.makedirs(MODELS_DIR, exist_ok=True)
        path = os.path.join(MODELS_DIR, 'landslide_rf.pkl')
        with open(path, 'wb') as f:
            pickle.dump(clf, f)
        print(f"💾 Model saved to {path}")

    return clf


def predict(roi_coords: list, model_name: str = 'landslide_rf.pkl') -> dict:
    """
    Dự đoán xác suất sạt lở cho một khu vực mới.
    Nếu mô hình chưa tồn tại, trả về kết quả mock.

    Returns:
        dict với risk_score (0-100) và risk_level
    """
    ee.Initialize()
    roi = ee.Geometry.Polygon(roi_coords)

    # Lấy đặc trưng từ GEE
    dem       = ee.Image("NASA/NASADEM_HGT/001").clip(roi)
    elevation = dem.select('elevation')
    slope     = ee.Terrain.slope(elevation).rename('slope')
    aspect    = ee.Terrain.aspect(elevation).rename('aspect')
    rainfall  = (ee.ImageCollection("UCSB-CHG/CHIRPS/DAILY")
                 .filterDate("2023-01-01", "2023-12-31")
                 .filterBounds(roi).mean().rename('rainfall').clip(roi))

    stats = (elevation.addBands(slope).addBands(aspect).addBands(rainfall)
             .reduceRegion(
                 reducer=ee.Reducer.mean(),
                 geometry=roi, scale=100, maxPixels=1e8
             ).getInfo())

    features = np.array([[
        stats.get('elevation', 500),
        stats.get('slope', 15),
        stats.get('aspect', 180),
        stats.get('rainfall', 5),
    ]])

    try:
        model = load_model(model_name)
        proba = model.predict_proba(features)[0]
        risk_score = float(proba[1]) * 100  # xác suất class=1 (sạt lở)
    except FileNotFoundError:
        # Mock result nếu chưa có model
        risk_score = min(100, stats.get('slope', 0) * 2.5)

    if   risk_score < 25:  level = 'low'
    elif risk_score < 50:  level = 'medium'
    elif risk_score < 75:  level = 'high'
    else:                   level = 'critical'

    return {
        "risk_score": round(risk_score, 2),
        "risk_level": level,
        "features": {
            "elevation_m":  stats.get('elevation'),
            "slope_deg":    stats.get('slope'),
            "aspect_deg":   stats.get('aspect'),
            "rainfall_mm":  stats.get('rainfall'),
        }
    }


if __name__ == "__main__":
    roi = [[
        [107.5, 15.5], [108.5, 15.5],
        [108.5, 16.5], [107.5, 16.5],
        [107.5, 15.5]
    ]]
    result = predict(roi)
    print(f"🏔 Kết quả dự báo sạt lở: {result}")
