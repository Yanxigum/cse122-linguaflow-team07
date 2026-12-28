# NQP English — BTL-07 CSE122 (Nhóm 07)

Hệ thống Web Frontend hỗ trợ giảng dạy và học tập môn Ngoại ngữ (Tiếng Anh), tích hợp đầy đủ 4 vai trò (**Khách · Sinh viên · Giảng viên · Quản trị viên**), giao diện sáng/tối, responsive và dữ liệu Mock API dùng chung.

## Cấu trúc thư mục đã đồng nhất

```text
cse122-linguaflow-team07/
├── index.html              # Trang chủ Khách & tổng quan lộ trình CEFR
├── lessons.html            # Danh mục bài học & lọc theo cấp độ A1–C1
├── flashcard.html          # Sinh viên: Luyện flashcard lật thẻ (TASK-04)
├── listening.html          # Sinh viên: Luyện nghe + transcript + kiểm tra (TASK-05)
├── quiz.html               # Sinh viên: Làm quiz đếm giờ & giải thích ngay (TASK-06)
├── submit.html             # Sinh viên: Nộp bài tập & xem trạng thái chấm (TASK-07)
├── vocab-admin.html        # Giảng viên: Quản lý kho từ vựng (TASK-11/13)
├── listening-admin.html    # Giảng viên: Soạn bài nghe chính tả (TASK-11/14)
├── quiz-admin.html         # Giảng viên: Tạo bộ đề quiz tương tác (TASK-11/15)
├── submissions.html        # Giảng viên: Danh sách bài nộp của lớp (TASK-16)
├── grading.html            # Giảng viên: Chấm điểm theo rubric & lưu phản hồi (TASK-16)
├── dashboard.html          # Giảng viên & Admin: Dashboard thống kê & biểu đồ điểm (TASK-24)
├── users.html              # Admin: Quản lý người dùng, khóa/mở & đổi vai trò (TASK-25)
├── assets/
│   └── avatar.png          # Logo & ảnh đại diện NQP English
├── css/
│   ├── style.css           # Hệ thống màu, typography, component & accessibility (TASK-01/26)
│   ├── layout.css          # Header, sidebar, footer, dashboard layout (TASK-22)
│   ├── student.css         # Giao diện vai trò Sinh viên (TASK-03)
│   ├── teacher.css         # Giao diện vai trò Giảng viên (TASK-12)
│   └── responsive.css      # Responsive đa thiết bị (TASK-08)
├── js/
│   ├── api.js              # Mock API dùng chung & đồng bộ localStorage (TASK-17)
│   ├── auth.js             # Xác thực, phân quyền 4 vai trò & chặn 403 (TASK-23)
│   ├── nav.js              # Thanh điều hướng đổi theo vai trò & đăng xuất (TASK-23)
│   ├── flashcard.js        # Logic flashcard (TASK-04)
│   ├── listening.js        # Logic luyện nghe (TASK-05)
│   ├── quiz.js             # Logic quiz (TASK-06)
│   ├── submit.js           # Logic nộp bài (TASK-07)
│   ├── vocab-admin.js      # Logic quản lý kho từ vựng (TASK-13)
│   ├── listening-admin.js  # Logic tạo bài nghe TTS + IndexedDB (TASK-14)
│   ├── quiz-admin.js       # Logic tạo quiz (TASK-15)
│   ├── grading.js          # Logic danh sách bài nộp & chấm phản hồi (TASK-16)
│   ├── dashboard.js        # Logic dashboard thống kê & biểu đồ canvas (TASK-24)
│   └── users.js            # Logic quản lý người dùng (TASK-25)
├── data/
│   └── data.json           # Dữ liệu mẫu (users, topics, vocab, listening, quizzes, submissions)
└── docs/
    └── api-guide.md        # Hướng dẫn cả nhóm cách gọi Mock API
```

## Cách chạy dự án

### 1. Chạy trên máy (khuyên dùng local server để `fetch('data/data.json')` không bị CORS)
- **Cách A (VS Code):** Cài extension **Live Server** → chuột phải `index.html` → **Open with Live Server**.
- **Cách B (Python):**
  ```bash
  python -m http.server 8000
  ```
  Sau đó mở trình duyệt tại `http://localhost:8000/index.html`.

### 2. Chuyển nhanh giữa 4 vai trò để kiểm thử
Sử dụng ô chọn vai trò ngay trên thanh điều hướng góc trên bên phải (hoặc bấm **Đăng nhập**):
- **Khách:** `index.html`, `lessons.html`, `flashcard.html`
- **Sinh viên** (`quang.sv@e.tlu.edu.vn`): thêm `listening.html`, `quiz.html`, `submit.html`
- **Giảng viên** (`bich.gv@e.tlu.edu.vn`): `dashboard.html`, `vocab-admin.html`, `listening-admin.html`, `quiz-admin.html`, `submissions.html`, `grading.html`
- **Admin** (`phong.admin@e.tlu.edu.vn`): `dashboard.html`, `users.html` và toàn bộ các trang quản trị.
