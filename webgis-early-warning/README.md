# WebGIS Early Warning System

Hệ thống WebGIS Giám sát và Cảnh báo Sớm Thiên tai Môi trường — Cháy rừng & Sạt lở đất.

## Kiến trúc hệ thống

```
webgis-early-warning/
├── frontend/     Next.js + MapLibre GL JS + TailwindCSS
├── backend/      FastAPI + SQLModel + Celery + JWT RBAC
├── ml_engine/    Google Earth Engine + Scikit-learn
├── database/     PostgreSQL + PostGIS (init.sql)
└── deployment/   Docker Compose + Nginx
```

## Yêu cầu

- Docker & Docker Compose
- Tài khoản Google Earth Engine đã được duyệt

## Cài đặt & Chạy

### Bước 1: Xác thực GEE (1 lần duy nhất)

```bash
pip3 install pipx && pipx install earthengine-api
pipx ensurepath && source ~/.bashrc
earthengine authenticate
```

### Bước 2: Chạy toàn bộ hệ thống

```bash
cd deployment
docker compose up -d
```

### Bước 3: Truy cập

| Dịch vụ | URL |
|---|---|
| 🌐 Frontend | http://localhost:3001 |
| ⚙️ Backend API | http://localhost:8000 |
| 📚 API Docs (Swagger) | http://localhost:8000/docs |
| 📖 API Docs (ReDoc) | http://localhost:8000/redoc |

## Tài khoản mặc định

Tạo tài khoản đầu tiên qua API:
```bash
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "password123"}'
```

Sau đó vào PostgreSQL gán role admin:
```sql
UPDATE users SET role_id = (SELECT id FROM roles WHERE name = 'admin')
WHERE username = 'admin';
```

## Công nghệ sử dụng

| Phân hệ | Công nghệ |
|---|---|
| Frontend | Next.js 14, React, MapLibre GL JS, TailwindCSS, Recharts |
| Backend | FastAPI, SQLModel, PyJWT, Pydantic, Celery |
| Database | PostgreSQL 15, PostGIS 3.3 |
| Cache/Queue | Redis 7 |
| ML/GIS | Google Earth Engine API, Scikit-learn, Geemap |
| Deployment | Docker, Docker Compose, Nginx |

## Cấu trúc API

```
POST /api/v1/auth/login          Đăng nhập
POST /api/v1/auth/register       Đăng ký

GET  /api/v1/tiles/landslides/{z}/{x}/{y}  Vector Tiles sạt lở
GET  /api/v1/tiles/wildfires/{z}/{x}/{y}   Vector Tiles cháy rừng
GET  /api/v1/tiles/hazards/{z}/{x}/{y}     Vector Tiles tổng hợp (RBAC)

POST /api/v1/analysis/wildfire    Phân tích cháy rừng (Celery)
POST /api/v1/analysis/landslide   Dự báo sạt lở (Celery)
GET  /api/v1/analysis/task/{id}   Kiểm tra tiến trình

GET  /api/v1/users/               Danh sách user (admin)
PUT  /api/v1/users/{id}/role      Đổi role (admin)
DELETE /api/v1/users/{id}         Xóa user (admin)
```
