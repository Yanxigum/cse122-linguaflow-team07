# Hướng dẫn sử dụng Mock API dùng chung (`TASK-17`)

Tài liệu hướng dẫn cả nhóm cách nạp và gọi hàm mock API từ `js/api.js` và dữ liệu mẫu `data/data.json`.

## 1. Cách nhúng vào trang HTML

Đặt thẻ `<script src="js/api.js"></script>` **trước** file JS riêng của trang:

```html
<script src="js/api.js"></script>
<script src="js/grading.js"></script>
```

> **Lưu ý:** Khi chạy qua Live Server / HTTP, `js/api.js` tự nạp dữ liệu khởi tạo từ `data/data.json` rồi lưu vào `localStorage`. Khi mở trực tiếp bằng `file://`, hệ thống tự chuyển sang bộ dữ liệu dự phòng tích hợp sẵn để tránh lỗi CORS.

## 2. Cấu trúc dữ liệu & khóa `localStorage`

| Collection | Khóa `localStorage` | Mô tả |
|---|---|---|
| `vocab` | `fs-vocab-v1` | Từ vựng / flashcard (`word`, `phonetic`, `meaning`, `partOfSpeech`, `example`, `level`, `setId`) |
| `vocabSets` | `fs-vocab-sets-v1` | Bộ từ vựng theo chủ đề & trình độ |
| `listening` | `fs-listening-v1` | Bài nghe (`title`, `level`, `duration`, `audioUrl`, `transcript`, `blanks`) |
| `quizzes` | `fs-quizzes-v1` | Bộ câu hỏi quiz (`title`, `desc`, `level`, `questions[]`) |
| `submissions` | `fs-submissions-v1` | Bài nộp của SV & điểm/phản hồi của GV (`task`, `files`, `status`, `score`, `feedback`) |
| `users` | `fs-users-v1` | Người dùng (`name`, `email`, `role`, `level`, `status`, `streak`, `learnedCount`) |
| `topics` | `fs-topics-v1` | Chủ đề khóa học |
| `assignments` | `fs-assignments-v1` | Bài tập giảng viên giao |
| `quizResults` | `fs-quiz-results-v1` | Lịch sử kết quả làm quiz |
| `progressLogs` | `fs-progress-logs-v1` | Nhật ký tiến độ học tập |

## 3. Cách gọi hàm `mockFetch()` (giống `fetch` chuẩn)

```js
// Lấy danh sách có lọc theo query string
const res = await FlashAPI.mockFetch('/api/users?role=student&status=active');
if (res.ok) console.log(res.data);

// Tìm kiếm từ khóa bất kỳ
const searchRes = await FlashAPI.mockFetch('/api/vocab?q=deadline');

// Thêm mới (POST)
await FlashAPI.mockFetch('/api/vocab', {
  method: 'POST',
  body: { word: 'fluency', phonetic: '/ˈfluː.ən.si/', meaning: 'Sự trôi chảy', level: 'B2' }
});

// Cập nhật một phần (PATCH)
await FlashAPI.mockFetch('/api/users/u2', {
  method: 'PATCH',
  body: { status: 'locked' }
});

// Xóa (DELETE)
await FlashAPI.mockFetch('/api/vocab/v1', { method: 'DELETE' });

// Giả lập lỗi mạng để demo trạng thái error UI
const errRes = await FlashAPI.mockFetch('/api/quizzes', { simulateError: true });
```

## 4. Cách gọi hàm rút gọn theo nghiệp vụ (khuyên dùng)

```js
// 1) Từ vựng
const words = await FlashAPI.vocab.list({ level: 'B1' });
await FlashAPI.vocab.create({ word: 'syllabus', phonetic: '/ˈsɪl.ə.bəs/', meaning: 'Đề cương môn học', level: 'B1' });

// 2) Bài nghe
const lessons = await FlashAPI.listening.list();

// 3) Quiz
const quizzes = await FlashAPI.quizzes.list();

// 4) Bài nộp & chấm điểm (TASK-16)
const pending = await FlashAPI.submissions.list({ status: 'submitted' });
await FlashAPI.submissions.grade('h2', {
  score: 9,
  feedback: 'Làm bài đầy đủ, trình bày rõ ràng.',
  rubric: [true, true, true, false],
  gradedBy: 'ThS. Trần Thị Bích'
});

// 5) Quản lý người dùng (TASK-25)
const allUsers = await FlashAPI.users.list();
await FlashAPI.users.update('u3', { status: 'active', role: 'teacher' });

// 6) Khôi phục dữ liệu mẫu ban đầu khi cần demo lại
await FlashAPI.reset();          // reset toàn bộ
await FlashAPI.users.reset();    // chỉ reset bảng users
```
