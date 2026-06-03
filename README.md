# Spendly — Ứng dụng Quản lý Chi tiêu

Ứng dụng quản lý chi tiêu cá nhân đa người dùng với giao diện hiện đại, tối giản, song ngữ
(Tiếng Việt / English) và hỗ trợ **đa tiền tệ**.

**Stack:** MySQL 8 · Java 21 / Spring Boot 3 · React + Vite + TypeScript + Tailwind CSS

## Tính năng

- 🔐 **Đăng nhập đa người dùng** — đăng ký / đăng nhập bằng email + mật khẩu (JWT), dữ liệu riêng từng người.
- 💸 **Giao dịch & Danh mục** — thêm/sửa/xóa khoản thu-chi, gắn danh mục có màu & icon, lọc theo ngày/loại/danh mục, tìm kiếm, phân trang.
- 💱 **Đa tiền tệ** — nhập giao dịch bằng nhiều loại tiền, tự động quy đổi về tiền tệ chính để tổng hợp.
- 🎯 **Ngân sách** — đặt hạn mức theo danh mục/tháng (hoặc tổng), thanh tiến trình và cảnh báo khi sắp/vượt mức.
- 📊 **Biểu đồ & Báo cáo** — Dashboard với biểu đồ tròn theo danh mục, biểu đồ xu hướng thu/chi 6 tháng.
- 🔁 **Giao dịch định kỳ** — tự động tạo khoản lặp lại (lương, tiền nhà…) theo ngày/tuần/tháng/năm.
- 🌗 **Light / Dark mode** + 🌐 **song ngữ VI/EN**, lưu theo tài khoản.

## Yêu cầu

- Java 21+ · Node 18+ và **Yarn** · Docker (cho MySQL)

## Chạy ứng dụng (3 bước)

### 1. Cơ sở dữ liệu (MySQL qua Docker)

```bash
docker compose up -d
```

MySQL chạy ở cổng `3306`. (Tùy chọn: Adminer xem DB tại http://localhost:8081 — server `mysql`, user `expense`, pass `expense123`.)

### 2. Backend (Spring Boot)

```bash
cd backend
./mvnw spring-boot:run
```

API chạy ở http://localhost:8080. Flyway tự tạo schema; ở chế độ dev một **tài khoản demo** kèm dữ liệu mẫu được tạo sẵn.

### 3. Frontend (React)

```bash
cd frontend
yarn install
yarn dev
```

Mở http://localhost:5173.

## Tài khoản demo

```
Email:    demo@expense.app
Mật khẩu: demo1234
```

(Hoặc bấm nút gợi ý ở trang đăng nhập để điền nhanh.)

## Cấu trúc dự án

```
expense-management-app/
├── docker-compose.yml          # MySQL 8 + Adminer
├── backend/                    # Spring Boot (Java 21, Maven Wrapper)
│   └── src/main/java/com/expense/
│       ├── auth/ user/ category/ transaction/
│       ├── budget/ recurring/ report/ currency/
│       ├── security/           # JWT + Spring Security
│       ├── common/ seed/
│   └── src/main/resources/
│       ├── application.yml
│       └── db/migration/V1__init.sql   # Flyway schema + seed tỷ giá
└── frontend/                   # React + Vite + TS
    └── src/
        ├── components/ui/      # Bộ UI (Button, Dialog, Select, ...)
        ├── pages/              # Dashboard, Transactions, Budgets, ...
        ├── lib/                # axios, react-query hooks, format
        ├── i18n/ theme/ auth/
```

## Biến môi trường (backend)

| Biến | Mặc định | Mô tả |
|------|----------|-------|
| `DB_URL` | `jdbc:mysql://localhost:3306/expense_db...` | Chuỗi kết nối MySQL |
| `DB_USER` / `DB_PASSWORD` | `expense` / `expense123` | Thông tin DB |
| `APP_JWT_SECRET` | (mặc định dev) | **Đổi khi chạy production** |
| `APP_JWT_EXPIRATION_MS` | `86400000` | Hạn token (24h) |
| `APP_CORS_ORIGINS` | `http://localhost:5173` | Origin frontend cho CORS |
| `APP_SEED_DEMO` | `true` | Tạo tài khoản/dữ liệu demo |

## API chính

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | `/api/auth/register` · `/api/auth/login` | Đăng ký / đăng nhập |
| GET | `/api/auth/me` | Thông tin người dùng |
| PUT | `/api/users/me/settings` · `/api/users/me/password` | Cài đặt / đổi mật khẩu |
| CRUD | `/api/categories` | Danh mục |
| CRUD | `/api/transactions` (+ `/summary`, `/recent`) | Giao dịch |
| CRUD | `/api/budgets` (+ `/status`) | Ngân sách |
| CRUD | `/api/recurring` (+ `POST /run`) | Định kỳ |
| GET | `/api/reports/by-category` · `/api/reports/trend` | Báo cáo |
| GET | `/api/currencies` | Danh sách tiền tệ + tỷ giá |

## Ghi chú

- Tỷ giá hối đoái được seed sẵn (quy theo USD) trong `V1__init.sql`, có thể chỉnh trực tiếp trong bảng `exchange_rates`.
- Job tạo giao dịch định kỳ chạy hằng ngày lúc 01:00; có thể kích hoạt thủ công qua nút **"Chạy các khoản đến hạn"** hoặc `POST /api/recurring/run`.
