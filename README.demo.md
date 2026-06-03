# Spendly — Hướng dẫn chạy Demo (Docker)

Bản demo đóng gói **toàn bộ ứng dụng** (Frontend + Backend + Database) bằng Docker.
Đồng nghiệp **không cần cài Java, Node, MySQL** — chỉ cần Docker là chạy được.

## Yêu cầu duy nhất

- **Docker Desktop** (Windows / macOS) hoặc **Docker Engine + Compose** (Linux)
  Tải tại: https://www.docker.com/products/docker-desktop

> Kiểm tra đã cài: mở terminal và gõ `docker --version`

## Chạy ứng dụng (1 lệnh)

Mở terminal tại thư mục dự án rồi chạy:

```bash
docker compose -f docker-compose.demo.yml up --build
```

Lần đầu sẽ mất vài phút để tải image và build (FE + BE). Khi thấy log
`frontend ... Started` và backend đã khởi động xong, mở trình duyệt:

### 👉 http://localhost:3000

> Để chạy nền (không chiếm terminal), thêm `-d`:
> `docker compose -f docker-compose.demo.yml up --build -d`

## Tài khoản demo (có sẵn dữ liệu mẫu)

```
Email:    demo@expense.app
Mật khẩu: demo1234
```

Hoặc bấm nút gợi ý ở trang đăng nhập để điền nhanh. Bạn cũng có thể **tự đăng ký**
tài khoản mới — mỗi người có dữ liệu riêng.

## Bạn sẽ thấy gì

- 📊 **Tổng quan**: thu / chi / số dư, biểu đồ tròn theo danh mục, biểu đồ xu hướng 6 tháng
- 💸 **Giao dịch**: thêm/sửa/xóa, lọc, tìm kiếm, **nhiều loại tiền tệ** (tự quy đổi)
- 🎯 **Ngân sách**: hạn mức theo tháng + cảnh báo khi sắp/vượt mức
- 🔁 **Định kỳ**: khoản lặp lại (lương, tiền nhà…)
- 🌗 **Sáng/Tối** và 🌐 **Tiếng Việt / English** (nút chuyển ở góc trên phải)

## Dừng / Xóa

```bash
# Dừng (giữ lại dữ liệu)
docker compose -f docker-compose.demo.yml down

# Dừng và xóa luôn dữ liệu (chạy lại sẽ tạo dữ liệu demo mới)
docker compose -f docker-compose.demo.yml down -v
```

## Có gì bên trong

| Thành phần | Công nghệ | Cổng |
|-----------|-----------|------|
| Frontend  | React + Vite, phục vụ qua Nginx | **3000** (mở trình duyệt ở đây) |
| Backend   | Java 21 + Spring Boot | nội bộ 8080 (Nginx tự chuyển tiếp `/api`) |
| Database  | MySQL 8 | nội bộ (không cần truy cập trực tiếp) |

Người dùng chỉ tương tác với **http://localhost:3000**; Nginx tự động chuyển các
lời gọi `/api` sang backend nên không cần cấu hình thêm gì.

## Xử lý sự cố

| Vấn đề | Cách khắc phục |
|--------|----------------|
| Cổng 3000 đang bận | Sửa `"3000:80"` trong `docker-compose.demo.yml` thành cổng khác, ví dụ `"3001:80"`, rồi mở `http://localhost:3001` |
| Trang trắng / API lỗi lúc mới chạy | Backend cần ~30–60s để khởi động lần đầu; đợi rồi tải lại trang |
| Muốn build lại từ đầu | `docker compose -f docker-compose.demo.yml build --no-cache` |
| Lỗi "Cannot connect to Docker daemon" | Mở Docker Desktop và đợi nó khởi động xong |

---

📄 Cần hướng dẫn cho **lập trình viên** (chạy từng phần FE/BE riêng để phát triển)?
Xem [README.md](README.md).
