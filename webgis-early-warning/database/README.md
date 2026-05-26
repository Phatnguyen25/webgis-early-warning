# Hướng dẫn Khởi tạo Cơ sở Dữ liệu PostGIS

Tài liệu này hướng dẫn bạn cách khởi tạo cấu trúc cơ sở dữ liệu (các bảng, index không gian, và extensions) cho dự án WebGIS Early Warning.

Có 2 cách để chạy file `init.sql`: Tự động qua Docker (Khuyên dùng) hoặc Chạy thủ công.

---

## Cách 1: Chạy tự động qua Docker Compose (Khuyên dùng)

Bạn có thể cấu hình Docker tự động chạy file `init.sql` khi container Database được tạo lần đầu tiên.

**Bước 1:** Mở file `deployment/docker-compose.yml`

**Bước 2:** Thêm dòng ánh xạ thư mục (volume mapping) cho service `db` như sau:

```yaml
  db:
    image: postgis/postgis:15-3.3
    environment:
      POSTGRES_USER: user
      POSTGRES_PASSWORD: password
      POSTGRES_DB: webgis_db
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
      # Thêm dòng này để Docker tự chạy init.sql khi khởi tạo DB mới:
      - ../database/init.sql:/docker-entrypoint-initdb.d/init.sql
```

**Bước 3:** Khởi động lại Docker
*Lưu ý: Nếu container DB đã từng chạy và tạo database, Docker sẽ KHÔNG tự động chạy lại init.sql. Bạn cần xóa volume dữ liệu cũ (cảnh báo: mất dữ liệu hiện tại).*

```bash
cd deployment
# Xóa container và volume DB cũ (mất dữ liệu db cũ)
docker compose down -v 
# Chạy lại
docker compose up -d
```

---

## Cách 2: Chạy thủ công bằng Docker Exec

Nếu database của bạn đang chạy trong Docker và bạn muốn ép buộc chạy trực tiếp script SQL này mà không cần xóa lại DB.

**Bước 1:** Lấy tên (hoặc ID) của container Database đang chạy:
```bash
docker ps
```
*(Tìm container có tên ví dụ: `deployment-db-1`)*

**Bước 2:** Chạy file `init.sql` vào trong container bằng lệnh `docker exec`:
```bash
cd webgis-early-warning
docker exec -i deployment-db-1 psql -U user -d webgis_db < database/init.sql
```
*(Lưu ý: Thay `deployment-db-1` bằng tên thực tế của container db, `user` và `webgis_db` bằng tài khoản/tên db bạn cấu hình trong docker-compose.yml).*

---

## Cách 3: Chạy thủ công bằng PGAdmin hoặc DBeaver

1. Mở phần mềm quản lý Database (PGAdmin, DBeaver, TablePlus, ...).
2. Kết nối đến database theo cấu hình:
   - Host: `localhost`
   - Port: `5432`
   - Database: `webgis_db`
   - User: `user`
   - Password: `password`
3. Mở file `database/init.sql`, copy toàn bộ nội dung dán vào cửa sổ Query (Truy vấn) và nhấn **Run/Execute**.

---

### Kiểm tra kết quả
Sau khi chạy thành công, bạn có thể kiểm tra xem các bảng `roles`, `users`, `landslides`, `wildfires` đã được tạo chưa bằng lệnh:
```bash
docker exec -it deployment-db-1 psql -U user -d webgis_db -c "\dt"
```
