/* ============================================================
   FlashStudy (LinguaFlow BTL-07) — TASK-17: Mock API & dữ liệu
   Tệp: js/api.js
   Checklist:
     - Thiết kế cấu trúc dữ liệu (từ vựng, bài nghe, quiz, bài nộp, người dùng)
     - Viết hàm fetch giả dùng chung (mockFetch + CRUD helpers)
     - Đồng bộ localStorage với các trang hiện có (fs-*-v1)
   Cách dùng:
     <script src="js/api.js"></script>
     const users = await FlashAPI.getAll('users');
     const res   = await FlashAPI.mockFetch('/api/submissions', { method: 'GET' });
   ============================================================ */
(function (global) {
  'use strict';

  const DATA_URL = 'data/data.json';

  /* Ánh xạ tên collection -> khóa localStorage dùng chung toàn nhóm */
  const STORAGE_KEYS = {
    users:        'fs-users-v1',
    topics:       'fs-topics-v1',
    vocabSets:    'fs-vocab-sets-v1',
    vocab:        'fs-vocab-v1',
    listening:    'fs-listening-v1',
    quizzes:      'fs-quizzes-v1',
    assignments:  'fs-assignments-v1',
    submissions:  'fs-submissions-v1',
    quizResults:  'fs-quiz-results-v1',
    progressLogs: 'fs-progress-logs-v1'
  };

  /* Dữ liệu dự phòng khi mở trực tiếp bằng file:// (tránh lỗi CORS của fetch) */
  const FALLBACK_SEED = {
    users: [
      { id: 'u1', name: 'Nguyễn Minh Quang', email: 'quang.sv@e.tlu.edu.vn', role: 'student', level: 'B1', status: 'active', streak: 7, learnedCount: 148, createdAt: '2026-09-05T08:00:00Z' },
      { id: 'u2', name: 'Lê Thảo Vy',        email: 'vy.sv@e.tlu.edu.vn',    role: 'student', level: 'A2', status: 'active', streak: 4, learnedCount: 86,  createdAt: '2026-09-08T09:15:00Z' },
      { id: 'u3', name: 'Phạm Đức Anh',      email: 'ducanh.sv@e.tlu.edu.vn',role: 'student', level: 'B2', status: 'locked', streak: 0, learnedCount: 210, createdAt: '2026-09-12T10:30:00Z' },
      { id: 'u4', name: 'Trần Thu Hà',       email: 'ha.sv@e.tlu.edu.vn',    role: 'student', level: 'B1', status: 'active', streak: 12,learnedCount: 265, createdAt: '2026-09-15T14:20:00Z' },
      { id: 'u5', name: 'ThS. Trần Thị Bích',email: 'bich.gv@e.tlu.edu.vn',  role: 'teacher', level: 'C1', status: 'active', streak: 15,learnedCount: 0,   createdAt: '2026-08-20T07:45:00Z' },
      { id: 'u6', name: 'ThS. Hoàng Quốc Bảo',email:'bao.gv@e.tlu.edu.vn',   role: 'teacher', level: 'C1', status: 'active', streak: 9, learnedCount: 0,   createdAt: '2026-08-25T08:30:00Z' },
      { id: 'u7', name: 'Dương Tuấn Phong',  email: 'phong.admin@e.tlu.edu.vn', role: 'admin', level: 'C1', status: 'active', streak: 21, learnedCount: 320, createdAt: '2026-08-01T07:00:00Z' }
    ],
    topics: [
      { id: 't1', name: 'Đại học & Học thuật', level: 'B1', description: 'Từ vựng và kỹ năng tiếng Anh trong môi trường đại học' },
      { id: 't2', name: 'Gia đình & Đời sống', level: 'A2', description: 'Giao tiếp hằng ngày về gia đình, bạn bè, sinh hoạt' },
      { id: 't3', name: 'Công việc & Sự nghiệp', level: 'B2', description: 'Phỏng vấn, email công sở và thuyết trình dự án' }
    ],
    vocabSets: [
      { id: 'vs1', topicId: 't1', title: 'Unit 2: Academic Vocabulary', level: 'B1', cardCount: 8, createdAt: '2026-10-01T08:00:00Z' },
      { id: 'vs2', topicId: 't2', title: 'Unit 1: Family & Daily Life', level: 'A2', cardCount: 4, createdAt: '2026-10-04T09:00:00Z' }
    ],
    vocab: [
      { id: 'v1', setId: 'vs1', level: 'B1', word: 'curriculum',   phonetic: '/kəˈrɪk.jə.ləm/',    partOfSpeech: 'noun', meaning: 'Chương trình đào tạo',       example: 'The university updated its curriculum this year.' },
      { id: 'v2', setId: 'vs1', level: 'B1', word: 'assignment',   phonetic: '/əˈsaɪn.mənt/',      partOfSpeech: 'noun', meaning: 'Bài tập được giao',          example: 'Submit your assignment before the deadline.' },
      { id: 'v3', setId: 'vs1', level: 'B1', word: 'deadline',     phonetic: '/ˈded.laɪn/',        partOfSpeech: 'noun', meaning: 'Hạn chót nộp bài',           example: 'The deadline for the essay is Friday.' },
      { id: 'v4', setId: 'vs1', level: 'B2', word: 'plagiarism',   phonetic: '/ˈpleɪ.dʒər.ɪ.zəm/', partOfSpeech: 'noun', meaning: 'Đạo văn',                    example: 'Plagiarism is a serious academic offense.' },
      { id: 'v5', setId: 'vs1', level: 'B2', word: 'prerequisite', phonetic: '/ˌpriːˈrek.wə.zɪt/', partOfSpeech: 'noun', meaning: 'Môn học tiên quyết',         example: 'Calculus is a prerequisite for this course.' },
      { id: 'v6', setId: 'vs1', level: 'B2', word: 'resilient',    phonetic: '/rɪˈzɪl.i.ənt/',     partOfSpeech: 'adjective', meaning: 'Kiên cường, phục hồi nhanh', example: 'A resilient student keeps going after a bad grade.' },
      { id: 'v7', setId: 'vs1', level: 'A2', word: 'semester',     phonetic: '/sɪˈmes.tər/',       partOfSpeech: 'noun', meaning: 'Học kỳ',                     example: 'This semester has fifteen teaching weeks.' },
      { id: 'v8', setId: 'vs1', level: 'B1', word: 'transcript',   phonetic: '/ˈtræn.skrɪpt/',     partOfSpeech: 'noun', meaning: 'Bảng điểm chính thức',       example: 'Request your official transcript online.' }
    ],
    listening: [
      { id: 'l1', topicId: 't1', title: 'Campus Library Orientation', level: 'A2', duration: '01:45', audioUrl: 'audio/library-orientation.mp3', transcript: 'Welcome to the university library. Students can borrow up to five books for two weeks.', blanks: ['library', 'borrow'] },
      { id: 'l2', topicId: 't4', title: 'Đoạn hội thoại ở sân bay', level: 'B1', duration: '02:15', audioUrl: 'audio/airport-checkin.mp3', transcript: 'Good morning. May I see your passport and boarding pass? Your flight departs from gate twelve.', blanks: ['passport', 'boarding', 'departs'] }
    ],
    quizzes: [
      {
        id: 'qz1',
        topicId: 't1',
        title: 'Unit 2: Academic Vocabulary',
        desc: 'Ôn từ vựng học thuật trước giữa kỳ',
        level: 'B1',
        durationSec: 180,
        ts: Date.now() - 2 * 86400e3,
        questions: [
          { id: 's1', text: 'Từ "assignment" trong tiếng Anh đại học nghĩa là gì?', options: ['Bài tập được giao', 'Kỳ nghỉ lễ', 'Phòng thí nghiệm'], correct: 0, explain: 'assignment = bài tập / nhiệm vụ được giao về nhà.' },
          { id: 's2', text: 'Chọn từ nghĩa là "hạn chót nộp bài":', options: ['semester', 'deadline', 'lecture'], correct: 1, explain: 'deadline = hạn chót; submit your assignment before the deadline.' }
        ]
      }
    ],
    assignments: [
      { id: 'a1', title: 'Unit 2: Essay — My University Life (150 từ)', type: 'writing', level: 'B1', dueDate: '2026-12-22T23:59:00Z', createdBy: 'u5' },
      { id: 'a2', title: 'Unit 3: Bài tập ngữ pháp thì (15 câu)', type: 'grammar', level: 'B1', dueDate: '2026-12-24T23:59:00Z', createdBy: 'u5' }
    ],
    submissions: [
      {
        id: 'h1',
        assignmentId: 'a1',
        studentId: 'u1',
        studentName: 'Nguyễn Minh Quang',
        studentEmail: 'quang.sv@e.tlu.edu.vn',
        task: 'Unit 2: Essay — My University Life (150 từ)',
        files: ['essay-unit2-quang.pdf'],
        note: 'Em đã soát kỹ chính tả và từ vựng Unit 2.',
        ts: Date.now() - 26 * 3600e3,
        status: 'graded',
        score: '8.5/10',
        numericScore: 8.5,
        feedback: 'Mở bài tốt, bố cục rõ ràng. Chú ý chia thì hiện tại hoàn thành ở đoạn 2.',
        rubric: [true, true, true, false],
        gradedAt: new Date(Date.now() - 20 * 3600e3).toISOString(),
        gradedBy: 'ThS. Trần Thị Bích'
      },
      {
        id: 'h2',
        assignmentId: 'a2',
        studentId: 'u1',
        studentName: 'Nguyễn Minh Quang',
        studentEmail: 'quang.sv@e.tlu.edu.vn',
        task: 'Unit 3: Bài tập ngữ pháp thì (15 câu)',
        files: ['grammar-unit3.docx'],
        note: 'Em làm đủ 15 câu, nhờ cô xem giúp câu 12.',
        ts: Date.now() - 3 * 3600e3,
        status: 'submitted',
        score: null,
        numericScore: null,
        feedback: '',
        rubric: [],
        gradedAt: null,
        gradedBy: null
      },
      {
        id: 'h3',
        assignmentId: 'a3',
        studentId: 'u2',
        studentName: 'Lê Thảo Vy',
        studentEmail: 'vy.sv@e.tlu.edu.vn',
        task: 'Unit 4: Ghi âm luyện nói — Introduce Your Hometown (2 phút)',
        files: ['speaking-hometown-vy.mp3', 'script-vy.pdf'],
        note: 'Em có đính kèm kịch bản bài nói ạ.',
        ts: Date.now() - 5 * 3600e3,
        status: 'submitted',
        score: null,
        numericScore: null,
        feedback: '',
        rubric: [],
        gradedAt: null,
        gradedBy: null
      }
    ],
    quizResults: [],
    progressLogs: []
  };

  let cachedSeed = null;
  let defaultDelay = 160;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function storageKey(collection) {
    return STORAGE_KEYS[collection] || ('fs-' + collection + '-v1');
  }

  /* Tải seed từ data/data.json một lần, có dự phòng khi chạy file:// */
  async function loadSeed() {
    if (cachedSeed) return cachedSeed;
    if (typeof fetch === 'function' && global.location && global.location.protocol !== 'file:') {
      try {
        const res = await fetch(DATA_URL, { cache: 'no-store' });
        if (res.ok) {
          cachedSeed = await res.json();
          return cachedSeed;
        }
      } catch (err) {
        /* rơi về FALLBACK_SEED nếu không tải được file tĩnh */
      }
    }
    cachedSeed = clone(FALLBACK_SEED);
    return cachedSeed;
  }

  function readCollectionRaw(collection) {
    try {
      const raw = global.localStorage.getItem(storageKey(collection));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  function writeCollectionRaw(collection, list) {
    global.localStorage.setItem(storageKey(collection), JSON.stringify(list));
  }

  async function ensureCollection(collection) {
    const existing = readCollectionRaw(collection);
    if (existing !== null) return existing;
    const seed = await loadSeed();
    const initial = Array.isArray(seed[collection]) ? clone(seed[collection]) : [];
    writeCollectionRaw(collection, initial);
    return initial;
  }

  /* Lọc danh sách theo tham số truy vấn (?role=student&status=active&q=quang) */
  function applyFilters(list, filters) {
    if (!filters || typeof filters !== 'object') return list;
    return list.filter(item => {
      for (const [key, val] of Object.entries(filters)) {
        if (val === undefined || val === null || val === '') continue;
        if (key === 'q' || key === 'search') {
          const needle = String(val).toLowerCase().trim();
          const hay = JSON.stringify(item).toLowerCase();
          if (!hay.includes(needle)) return false;
        } else if (String(item[key]) !== String(val)) {
          return false;
        }
      }
      return true;
    });
  }

  /* Phân tích endpoint dạng "/api/users/u1?role=student" hoặc "users/u1" */
  function parseEndpoint(endpoint) {
    const [rawPath, rawQuery] = String(endpoint || '').split('?');
    const parts = rawPath.replace(/^\/?(api\/)?/, '').split('/').filter(Boolean);
    const collection = parts[0] || '';
    const id = parts[1] ? decodeURIComponent(parts[1]) : null;
    const query = {};
    if (rawQuery) {
      new URLSearchParams(rawQuery).forEach((v, k) => { query[k] = v; });
    }
    return { collection, id, query };
  }

  function makeId(collection) {
    const prefix = collection.slice(0, 2).toLowerCase() || 'id';
    return prefix + Date.now() + Math.floor(Math.random() * 100);
  }

  /**
   * Hàm fetch giả dùng chung cho toàn nhóm.
   * @param {string} endpoint - VD: '/api/vocab', '/api/users/u1', '/api/submissions?status=submitted'
   * @param {object} [options] - { method, body, delay, simulateError }
   * @returns {Promise<{ok: boolean, status: number, data: any, error?: string, timestamp: string}>}
   */
  async function mockFetch(endpoint, options) {
    const opts = options || {};
    const method = String(opts.method || 'GET').toUpperCase();
    const delay = typeof opts.delay === 'number' ? opts.delay : defaultDelay;
    const ts = new Date().toISOString();

    if (delay > 0) await wait(delay);

    if (opts.simulateError) {
      return { ok: false, status: 500, data: null, error: 'Lỗi kết nối giả lập (mock API)', timestamp: ts };
    }

    const { collection, id, query } = parseEndpoint(endpoint);
    if (!collection) {
      return { ok: false, status: 400, data: null, error: 'Thiếu tên tài nguyên (collection)', timestamp: ts };
    }

    const body = typeof opts.body === 'string' ? JSON.parse(opts.body) : opts.body;
    const list = await ensureCollection(collection);

    if (method === 'GET') {
      if (id) {
        const found = list.find(x => String(x.id) === String(id));
        if (!found) return { ok: false, status: 404, data: null, error: 'Không tìm thấy bản ghi ' + id, timestamp: ts };
        return { ok: true, status: 200, data: clone(found), timestamp: ts };
      }
      return { ok: true, status: 200, data: clone(applyFilters(list, query)), timestamp: ts };
    }

    if (method === 'POST') {
      if (!body || typeof body !== 'object') {
        return { ok: false, status: 400, data: null, error: 'Dữ liệu gửi lên không hợp lệ', timestamp: ts };
      }
      const record = Object.assign(
        { id: body.id || makeId(collection), createdAt: ts },
        clone(body)
      );
      list.unshift(record);
      writeCollectionRaw(collection, list);
      return { ok: true, status: 201, data: clone(record), timestamp: ts };
    }

    if (method === 'PUT' || method === 'PATCH') {
      if (!id) return { ok: false, status: 400, data: null, error: 'Cần truyền id để cập nhật', timestamp: ts };
      const idx = list.findIndex(x => String(x.id) === String(id));
      if (idx < 0) return { ok: false, status: 404, data: null, error: 'Không tìm thấy bản ghi ' + id, timestamp: ts };
      const updated = method === 'PUT'
        ? Object.assign({ id: list[idx].id }, clone(body), { updatedAt: ts })
        : Object.assign({}, list[idx], clone(body), { id: list[idx].id, updatedAt: ts });
      list[idx] = updated;
      writeCollectionRaw(collection, list);
      return { ok: true, status: 200, data: clone(updated), timestamp: ts };
    }

    if (method === 'DELETE') {
      if (!id) return { ok: false, status: 400, data: null, error: 'Cần truyền id để xóa', timestamp: ts };
      const idx = list.findIndex(x => String(x.id) === String(id));
      if (idx < 0) return { ok: false, status: 404, data: null, error: 'Không tìm thấy bản ghi ' + id, timestamp: ts };
      const [removed] = list.splice(idx, 1);
      writeCollectionRaw(collection, list);
      return { ok: true, status: 200, data: clone(removed), timestamp: ts };
    }

    return { ok: false, status: 405, data: null, error: 'Phương thức không hỗ trợ: ' + method, timestamp: ts };
  }

  /* Các hàm CRUD gọn gàng bọc quanh mockFetch */
  async function getAll(collection, filters) {
    const qs = filters ? '?' + new URLSearchParams(
      Object.entries(filters).filter(([, v]) => v !== undefined && v !== null && v !== '')
    ).toString() : '';
    const res = await mockFetch('/api/' + collection + (qs === '?' ? '' : qs));
    if (!res.ok) throw new Error(res.error || 'Không tải được ' + collection);
    return res.data;
  }

  async function getById(collection, id) {
    const res = await mockFetch('/api/' + collection + '/' + encodeURIComponent(id));
    if (!res.ok) return null;
    return res.data;
  }

  async function create(collection, payload) {
    const res = await mockFetch('/api/' + collection, { method: 'POST', body: payload });
    if (!res.ok) throw new Error(res.error || 'Không tạo được bản ghi');
    return res.data;
  }

  async function update(collection, id, patch) {
    const res = await mockFetch('/api/' + collection + '/' + encodeURIComponent(id), { method: 'PATCH', body: patch });
    if (!res.ok) throw new Error(res.error || 'Không cập nhật được bản ghi');
    return res.data;
  }

  async function remove(collection, id) {
    const res = await mockFetch('/api/' + collection + '/' + encodeURIComponent(id), { method: 'DELETE' });
    if (!res.ok) throw new Error(res.error || 'Không xóa được bản ghi');
    return res.data;
  }

  /* Khôi phục toàn bộ hoặc 1 collection về dữ liệu mẫu ban đầu */
  async function reset(collection) {
    const seed = await loadSeed();
    if (collection) {
      const initial = Array.isArray(seed[collection]) ? clone(seed[collection]) : [];
      writeCollectionRaw(collection, initial);
      return initial;
    }
    for (const key of Object.keys(STORAGE_KEYS)) {
      const initial = Array.isArray(seed[key]) ? clone(seed[key]) : [];
      writeCollectionRaw(key, initial);
    }
    return clone(seed);
  }

  function makeResource(name) {
    return {
      list:   filters       => getAll(name, filters),
      get:    id            => getById(name, id),
      create: payload       => create(name, payload),
      update: (id, patch)   => update(name, id, patch),
      remove: id            => remove(name, id),
      reset:  ()            => reset(name)
    };
  }

  const FlashAPI = {
    DATA_URL,
    STORAGE_KEYS,
    setDelay(ms) { defaultDelay = Math.max(0, Number(ms) || 0); },
    mockFetch,
    getAll,
    getById,
    create,
    update,
    remove,
    reset,
    seed: loadSeed,

    /* Nhóm hàm theo từng nghiệp vụ chính */
    users:       makeResource('users'),
    topics:      makeResource('topics'),
    vocabSets:   makeResource('vocabSets'),
    vocab:       makeResource('vocab'),
    listening:   makeResource('listening'),
    quizzes:     makeResource('quizzes'),
    assignments: makeResource('assignments'),
    submissions: Object.assign(makeResource('submissions'), {
      grade(id, { score, feedback, rubric, gradedBy }) {
        const num = Number(score);
        return update('submissions', id, {
          status: 'graded',
          numericScore: num,
          score: num + '/10',
          feedback: (feedback || '').trim(),
          rubric: Array.isArray(rubric) ? rubric : [],
          gradedAt: new Date().toISOString(),
          gradedBy: gradedBy || 'Giảng viên'
        });
      }
    }),
    quizResults:  makeResource('quizResults'),
    progressLogs: makeResource('progressLogs')
  };

  /* Export dùng chung trên window (và hỗ trợ Node/CommonJS khi kiểm thử) */
  global.FlashAPI = FlashAPI;
  global.MockAPI = FlashAPI;
  global.mockFetch = mockFetch;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FlashAPI;
  }
})(typeof window !== 'undefined' ? window : globalThis);
