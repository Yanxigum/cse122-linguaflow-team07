/* ==========================================================================
   NQP English (LinguaFlow · BTL-07 CSE122) — FILE JS GỘP DUY NHẤT
   Tệp: E:\jstienganh.js
   Đã gộp & xử lý toàn bộ xung đột từ 13 file JS + các <script> nội tuyến:
     0. Global Toast & SPA Router (FlashRouter) — điều hướng 13 màn hình trong 1 file
     1. js/api.js             (Mock API dùng chung & đồng bộ localStorage + fs:data-change)
     2. js/auth.js            (Xác thực 4 vai trò & chặn 403 tương thích SPA)
     3. js/nav.js             (Menu động theo vai trò, Dark/Light mode, Modal đăng nhập/Admin)
     4. Inline index & lessons(Mở modal đăng nhập trang chủ & bộ lọc bài học CEFR)
     5. js/flashcard.js       (Bọc IIFE, phím tắt chỉ kích hoạt khi đang ở màn Flashcard)
     6. js/listening.js       (Tự động dừng TTS khi chuyển sang màn hình khác)
     7. js/quiz.js            (Bọc IIFE, đồng hồ chỉ chạy khi người dùng mở màn Quiz)
     8. js/submit.js          (Bọc IIFE, tự gắn tên SV đăng nhập & đồng bộ hai chiều với Chấm bài)
     9. js/vocab-admin.js     (Khoanh vùng .sort-btn theo view, chuẩn hóa schema fs-vocab-v1)
    10. js/listening-admin.js (Chuẩn hóa schema fs-listening-v1, dừng TTS/Audio khi rời màn hình)
    11. js/quiz-admin.js      (Khoanh vùng radio input, dùng chung showToast hỗ trợ Hoàn tác)
    12. js/grading.js         (Tách ID thống kê riêng cho Bài nộp & Chấm bài, nhận ?id=... qua SPA)
    13. js/dashboard.js       (Tự động vẽ lại biểu đồ Canvas mỗi khi mở màn hoặc đổi dữ liệu)
    14. js/users.js           (Tách ID thống kê riêng #usrStat*, khoanh vùng .sort-btn)
   ========================================================================== */

/* ============================================================
   MODULE 0: HỆ THỐNG TOAST THÔNG BÁO & SPA ROUTER DÙNG CHUNG
   ============================================================ */
(function (global) {
  'use strict';

  let toastTimer = null;

  function hideToast() {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.style.transform = 'translate(-50%, 80px)';
    toast.style.opacity = '0';
    toast.style.pointerEvents = 'none';
  }

  /* Hàm thông báo thống nhất toàn ứng dụng (hỗ trợ nút Hoàn tác action: { label, fn }) */
  function showToast(msg, action) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = '';
    const span = document.createElement('span');
    span.textContent = msg;
    toast.appendChild(span);

    if (action && typeof action.fn === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = action.label || 'Hoàn tác';
      btn.style.cssText = 'font:inherit;font-weight:800;color:var(--green-deep);background:var(--mint);border:0;border-radius:var(--radius-pill);padding:6px 14px;cursor:pointer';
      btn.addEventListener('click', () => {
        action.fn();
        hideToast();
      });
      toast.appendChild(btn);
    }

    toast.style.transform = 'translate(-50%, 0)';
    toast.style.opacity = '1';
    toast.style.pointerEvents = 'auto';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, action ? 4800 : 2800);
  }

  function emitDataChange(collection) {
    if (typeof global.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      global.dispatchEvent(new CustomEvent('fs:data-change', {
        detail: { collection: collection || 'all' }
      }));
    }
  }

  global.showToast = showToast;
  global.hideToast = hideToast;
  global.emitFlashDataChange = emitDataChange;

  /* ----- SPA Router quản lý 15 màn hình trong tienganhhtml.html ----- */
  const VALID_SLUGS = [
    'index',
    'lessons',
    'flashcard',
    'listening',
    'shadowing',
    'dictation',
    'quiz',
    'submit',
    'vocab-admin',
    'listening-admin',
    'quiz-admin',
    'submissions',
    'grading',
    'dashboard',
    'users'
  ];

  let currentSlug = 'index';
  let currentParams = new URLSearchParams();
  const enterHooks = {};
  const leaveHooks = {};

  function normalizeTarget(raw) {
    const str = String(raw || '').trim();
    if (!str) return { slug: 'index', query: '' };
    const cleaned = str.replace(/^#\/?/, '');
    const [pathPart, queryPart] = cleaned.split('?');
    const base = pathPart.split('/').pop().replace(/\.html$/i, '').toLowerCase();
    if (!VALID_SLUGS.includes(base)) return null;
    return { slug: base, query: queryPart || '' };
  }

  function getCurrentPage() {
    return currentSlug + '.html';
  }

  function getViewElement(slug) {
    return document.getElementById('view-' + (slug || currentSlug));
  }

  function onEnter(slug, fn) {
    if (!enterHooks[slug]) enterHooks[slug] = [];
    enterHooks[slug].push(fn);
  }

  function onLeave(slug, fn) {
    if (!leaveHooks[slug]) leaveHooks[slug] = [];
    leaveHooks[slug].push(fn);
  }

  function updateViewVisibilityAndMeta() {
    const views = document.querySelectorAll('.spa-view');
    const activeView = getViewElement(currentSlug);

    views.forEach(v => {
      v.hidden = (v !== activeView);
    });

    if (activeView && activeView.dataset.title) {
      document.title = activeView.dataset.title;
    }
  }

  function applyRoute(slug, query, options) {
    const opts = options || {};
    const prevSlug = currentSlug;

    if (prevSlug && prevSlug !== slug && leaveHooks[prevSlug]) {
      leaveHooks[prevSlug].forEach(fn => { try { fn(); } catch (err) { console.error(err); } });
    }

    currentSlug = VALID_SLUGS.includes(slug) ? slug : 'index';
    currentParams = new URLSearchParams(query || '');

    if (opts.updateHash !== false) {
      const nextHash = '#' + currentSlug + (query ? '?' + query : '');
      if (global.location.hash !== nextHash) {
        if (global.history && typeof global.history.pushState === 'function') {
          global.history.pushState(null, '', nextHash);
        } else {
          global.location.hash = nextHash;
        }
      }
    }

    updateViewVisibilityAndMeta();

    if (global.FlashNav && typeof global.FlashNav.renderAll === 'function') {
      global.FlashNav.renderAll();
    } else if (global.FlashAuth && typeof global.FlashAuth.guardPage === 'function') {
      global.FlashAuth.guardPage();
    }

    const hasAccess = !global.FlashAuth || global.FlashAuth.canAccess(getCurrentPage());
    if (hasAccess && enterHooks[currentSlug]) {
      enterHooks[currentSlug].forEach(fn => {
        try { fn(currentParams); } catch (err) { console.error(err); }
      });
    }

    if (opts.scroll !== false) {
      global.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  function navigate(target) {
    const parsed = normalizeTarget(target);
    if (!parsed) return false;
    applyRoute(parsed.slug, parsed.query, { updateHash: true, scroll: true });
    return true;
  }

  /* Bắt mọi cú click vào thẻ <a href="...html"> để điều hướng SPA không reload */
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const anchor = e.target instanceof Element ? e.target.closest('a[href]') : null;
    if (!anchor) return;
    const rawHref = anchor.getAttribute('href') || '';
    if (!rawHref || /^(https?:|mailto:|tel:|javascript:)/i.test(rawHref)) return;

    /* Bỏ qua neo nội bộ như #main-content, #kho-de */
    if (rawHref.startsWith('#')) {
      const maybeRoute = normalizeTarget(rawHref);
      if (!maybeRoute) return;
      e.preventDefault();
      applyRoute(maybeRoute.slug, maybeRoute.query, { updateHash: true, scroll: true });
      return;
    }

    if (/\.html(\?.*)?(#.*)?$/i.test(rawHref)) {
      const withoutAnchor = rawHref.split('#')[0];
      const parsed = normalizeTarget(withoutAnchor);
      if (parsed) {
        e.preventDefault();
        applyRoute(parsed.slug, parsed.query, { updateHash: true, scroll: true });
      }
    }
  });

  /* Đồng bộ nút Back / Forward của trình duyệt */
  function syncFromHash(isInitial) {
    const rawHash = global.location.hash || '';
    if (rawHash) {
      const parsed = normalizeTarget(rawHash);
      if (!parsed) {
        if (isInitial) applyRoute('index', '', { updateHash: false, scroll: false });
        return;
      }
      applyRoute(parsed.slug, parsed.query, { updateHash: false, scroll: !isInitial });
    } else {
      applyRoute('index', '', { updateHash: false, scroll: false });
    }
  }

  global.addEventListener('hashchange', () => syncFromHash(false));
  global.addEventListener('popstate', () => syncFromHash(false));

  global.FlashRouter = {
    VALID_SLUGS,
    navigate,
    getCurrentSlug: () => currentSlug,
    getCurrentPage,
    getParams: () => new URLSearchParams(currentParams.toString()),
    getViewElement,
    onEnter,
    onLeave,
    boot: () => syncFromHash(true)
  };
})(typeof window !== 'undefined' ? window : globalThis);


/* ============================================================
   MODULE 1: MOCK API & DỮ LIỆU DÙNG CHUNG (từ js/api.js)
   ============================================================ */
(function (global) {
  'use strict';

  const DATA_URL = 'data/data.json';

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
  let defaultDelay = 120;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function storageKey(collection) {
    return STORAGE_KEYS[collection] || ('fs-' + collection + '-v1');
  }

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
        /* rơi về FALLBACK_SEED */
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
    if (typeof global.emitFlashDataChange === 'function') {
      global.emitFlashDataChange(collection);
    }
  }

  async function ensureCollection(collection) {
    const existing = readCollectionRaw(collection);
    if (existing !== null) return existing;
    const seed = await loadSeed();
    const initial = Array.isArray(seed[collection]) ? clone(seed[collection]) : [];
    global.localStorage.setItem(storageKey(collection), JSON.stringify(initial));
    return initial;
  }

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

  global.FlashAPI = FlashAPI;
  global.MockAPI = FlashAPI;
  global.mockFetch = mockFetch;
})(typeof window !== 'undefined' ? window : globalThis);


/* ============================================================
   MODULE 2: XÁC THỰC & PHÂN QUYỀN 4 VAI TRÒ (từ js/auth.js — hỗ trợ SPA)
   ============================================================ */
(function (global) {
  'use strict';

  const AUTH_KEY  = 'fs-current-user-v1';
  const USERS_KEY = 'fs-users-v1';
  const ADMIN_PASSWORD = 'SVQUANG';

  const ROLES = {
    guest: {
      code: 'guest',
      label: 'Khách',
      badgeClass: 'tag-outline',
      home: 'index.html'
    },
    student: {
      code: 'student',
      label: 'Sinh viên',
      badgeClass: 'tag-mint',
      home: 'flashcard.html'
    },
    teacher: {
      code: 'teacher',
      label: 'Giảng viên',
      badgeClass: 'tag-yellow',
      home: 'submissions.html'
    },
    admin: {
      code: 'admin',
      label: 'Admin',
      badgeClass: 'tag-coral',
      home: 'users.html'
    }
  };

  const DEMO_ACCOUNTS = {
    student: {
      id: 'u1',
      name: 'Nguyễn Minh Quang',
      email: 'quang.sv@e.tlu.edu.vn',
      role: 'student',
      level: 'B1',
      status: 'active'
    },
    teacher: {
      id: 'u5',
      name: 'ThS. Trần Thị Bích',
      email: 'bich.gv@e.tlu.edu.vn',
      role: 'teacher',
      level: 'C1',
      status: 'active'
    },
    admin: {
      id: 'u7',
      name: 'Dương Tuấn Phong',
      email: 'phong.admin@e.tlu.edu.vn',
      role: 'admin',
      level: 'C1',
      status: 'active'
    }
  };

  const PAGE_PERMISSIONS = {
    'index.html':          ['guest', 'student', 'teacher', 'admin'],
    'lessons.html':        ['guest', 'student', 'teacher', 'admin'],
    'flashcard.html':      ['guest', 'student', 'teacher', 'admin'],
    'shadowing.html':      ['guest', 'student', 'teacher', 'admin'],
    'dictation.html':      ['guest', 'student', 'teacher', 'admin'],
    'listening.html':      ['student', 'admin'],
    'quiz.html':           ['student', 'admin'],
    'submit.html':         ['student', 'admin'],
    'dashboard.html':      ['teacher', 'admin'],
    'vocab-admin.html':    ['teacher', 'admin'],
    'listening-admin.html':['teacher', 'admin'],
    'quiz-admin.html':     ['teacher', 'admin'],
    'submissions.html':    ['teacher', 'admin'],
    'grading.html':        ['teacher', 'admin'],
    'users.html':          ['admin']
  };

  /* Trong bản gộp SPA, lấy màn hình hiện tại từ FlashRouter thay vì location.pathname */
  function getCurrentPageName() {
    if (global.FlashRouter && typeof global.FlashRouter.getCurrentPage === 'function') {
      return global.FlashRouter.getCurrentPage();
    }
    if (!global.location) return 'index.html';
    const parts = global.location.pathname.split('/').filter(Boolean);
    const last = parts[parts.length - 1] || 'index.html';
    return last.includes('.') ? last.toLowerCase() : 'index.html';
  }

  function readUsersStore() {
    try {
      const raw = global.localStorage.getItem(USERS_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  function emitAuthChange(user) {
    if (typeof global.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      global.dispatchEvent(new CustomEvent('fs:auth-change', {
        detail: { user: user, role: user ? user.role : 'guest' }
      }));
    }
  }

  function verifyAdminPassword(password) {
    return String(password || '') === ADMIN_PASSWORD;
  }

  function getCurrentUser() {
    try {
      const raw = global.localStorage.getItem(AUTH_KEY);
      if (!raw) return null;
      const session = JSON.parse(raw);
      if (!session || !session.role || !ROLES[session.role]) return null;
      if (session.role === 'admin' && session.adminVerified !== true) {
        global.localStorage.removeItem(AUTH_KEY);
        return null;
      }

      const users = readUsersStore();
      if (users && session.id) {
        const fresh = users.find(u => u.id === session.id);
        if (fresh) {
          if (fresh.status === 'locked') {
            global.localStorage.removeItem(AUTH_KEY);
            return null;
          }
          if (fresh.role === 'admin' && session.adminVerified !== true) {
            global.localStorage.removeItem(AUTH_KEY);
            return null;
          }
          const synced = {
            id: fresh.id,
            name: fresh.name,
            email: fresh.email,
            role: fresh.role,
            level: fresh.level || 'B1',
            status: fresh.status,
            adminVerified: fresh.role === 'admin' ? session.adminVerified === true : false
          };
          if (synced.role !== session.role || synced.name !== session.name) {
            global.localStorage.setItem(AUTH_KEY, JSON.stringify(synced));
          }
          return synced;
        }
      }
      return session;
    } catch {
      return null;
    }
  }

  function getRole() {
    const u = getCurrentUser();
    return u ? u.role : 'guest';
  }

  function isLoggedIn() {
    return getCurrentUser() !== null;
  }

  function getRoleMeta(role) {
    return ROLES[role] || ROLES.guest;
  }

  function login(email, password) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail) {
      return { ok: false, error: 'Vui lòng nhập địa chỉ email.' };
    }
    const users = readUsersStore() || Object.values(DEMO_ACCOUNTS);
    const found = users.find(u => String(u.email || '').toLowerCase() === cleanEmail);
    if (!found) {
      return { ok: false, error: 'Không tìm thấy tài khoản với email này.' };
    }
    if (found.status === 'locked') {
      return { ok: false, error: 'Tài khoản này đang bị khóa. Vui lòng liên hệ Admin.' };
    }
    if (found.role === 'admin') {
      if (!verifyAdminPassword(password)) {
        return { ok: false, error: 'Tài khoản Admin yêu cầu nhập đúng mật khẩu quản trị.' };
      }
    } else if (password !== undefined && String(password).length > 0 && String(password).length < 4) {
      return { ok: false, error: 'Mật khẩu cần tối thiểu 4 ký tự.' };
    }
    const session = {
      id: found.id,
      name: found.name,
      email: found.email,
      role: found.role,
      level: found.level || 'B1',
      status: found.status || 'active',
      adminVerified: found.role === 'admin'
    };
    global.localStorage.setItem(AUTH_KEY, JSON.stringify(session));
    emitAuthChange(session);
    return { ok: true, user: session };
  }

  function switchRole(role, options) {
    if (!ROLES[role]) return { ok: false, error: 'Vai trò không hợp lệ.' };
    if (role === 'guest') {
      global.localStorage.removeItem(AUTH_KEY);
      emitAuthChange(null);
      return { ok: true, user: null, role: 'guest' };
    }
    if (role === 'admin') {
      const current = getCurrentUser();
      const alreadyAdmin = current && current.role === 'admin' && current.adminVerified === true;
      const passOk = options && verifyAdminPassword(options.password);
      if (!alreadyAdmin && !passOk) {
        return { ok: false, requirePassword: true, error: 'Mật khẩu Admin không chính xác.' };
      }
    }
    const users = readUsersStore();
    let target = users && users.find(u => u.role === role && u.status !== 'locked');
    if (!target) target = DEMO_ACCOUNTS[role];
    const session = {
      id: target.id,
      name: target.name,
      email: target.email,
      role: target.role,
      level: target.level || 'B1',
      status: 'active',
      adminVerified: target.role === 'admin'
    };
    global.localStorage.setItem(AUTH_KEY, JSON.stringify(session));
    emitAuthChange(session);
    return { ok: true, user: session, role: session.role };
  }

  function logout(options) {
    const opts = options || {};
    global.localStorage.removeItem(AUTH_KEY);
    emitAuthChange(null);
    if (opts.redirect) {
      if (global.FlashRouter) global.FlashRouter.navigate(opts.redirect);
      else global.location.href = opts.redirect;
    }
    return { ok: true };
  }

  function getAllowedRoles(pageName, explicitRoles) {
    if (Array.isArray(explicitRoles) && explicitRoles.length) return explicitRoles;
    const key = (pageName || getCurrentPageName()).toLowerCase();
    const slug = key.replace(/\.html$/i, '');
    const viewEl = typeof document !== 'undefined' ? document.getElementById('view-' + slug) : null;
    if (viewEl && viewEl.dataset.roles) {
      return viewEl.dataset.roles.split(',').map(r => r.trim()).filter(Boolean);
    }
    return PAGE_PERMISSIONS[key] || ['guest', 'student', 'teacher', 'admin'];
  }

  function canAccess(pageName, role, explicitRoles) {
    const currentRole = role || getRole();
    const allowed = getAllowedRoles(pageName, explicitRoles);
    return allowed.includes(currentRole);
  }

  /* Chặn truy cập 403 đúng trên màn hình SPA đang mở */
  function guardPage(explicitRoles) {
    if (typeof document === 'undefined' || !document.body) return true;
    if (document.body.dataset.noGuard === 'true') return true;

    const page = getCurrentPageName();
    const slug = page.replace(/\.html$/i, '');
    const activeView = document.getElementById('view-' + slug);
    const mainWrap = document.getElementById('main-content') || document.body;
    const role = getRole();
    const allowed = getAllowedRoles(page, explicitRoles);
    const hasAccess = allowed.includes(role);

    let gate = document.getElementById('fsAccessDeniedGate');

    if (hasAccess) {
      if (gate) gate.remove();
      if (activeView) activeView.hidden = false;
      return true;
    }

    if (activeView) activeView.hidden = true;

    if (!gate) {
      gate = document.createElement('section');
      gate.id = 'fsAccessDeniedGate';
      gate.className = 'section';
      mainWrap.prepend(gate);
    }

    const roleMeta = getRoleMeta(role);
    const allowedLabels = allowed.map(r => getRoleMeta(r).label).join(' / ');
    const suggestedRole = allowed.find(r => r !== 'guest') || 'student';
    const suggestedMeta = getRoleMeta(suggestedRole);

    gate.textContent = '';
    const container = document.createElement('div');
    container.className = 'container';

    const box = document.createElement('div');
    box.className = 'access-denied';
    box.setAttribute('role', 'alert');

    const icon = document.createElement('div');
    icon.className = 'state-icon';
    icon.textContent = '🔒';

    const badge = document.createElement('span');
    badge.className = 'tag tag-coral';
    badge.textContent = '403 · Không đủ quyền truy cập';

    const h2 = document.createElement('h2');
    h2.style.marginTop = 'var(--space-3)';
    h2.textContent = 'Bạn không có quyền xem màn hình này';

    const desc = document.createElement('p');
    desc.textContent = 'Màn hình "' + page + '" chỉ dành cho vai trò: ' + allowedLabels +
      '. Vai trò hiện tại của bạn là "' + roleMeta.label + '".';

    const actions = document.createElement('div');
    actions.className = 'row';
    actions.style.justifyContent = 'center';

    const homeBtn = document.createElement('a');
    homeBtn.className = 'btn btn-outline';
    homeBtn.href = roleMeta.home;
    homeBtn.textContent = '← Về trang của ' + roleMeta.label;

    const switchBtn = document.createElement('button');
    switchBtn.type = 'button';
    switchBtn.className = 'btn btn-primary';
    switchBtn.textContent = 'Chuyển sang vai trò ' + suggestedMeta.label;
    switchBtn.addEventListener('click', () => {
      if (suggestedRole === 'admin' && global.FlashNav && typeof global.FlashNav.promptAdminSwitch === 'function') {
        global.FlashNav.promptAdminSwitch();
        return;
      }
      switchRole(suggestedRole);
    });

    actions.append(homeBtn, switchBtn);
    box.append(icon, badge, h2, desc, actions);
    container.appendChild(box);
    gate.appendChild(container);
    return false;
  }

  global.FlashAuth = {
    AUTH_KEY,
    ROLES,
    DEMO_ACCOUNTS,
    PAGE_PERMISSIONS,
    verifyAdminPassword,
    getCurrentPageName,
    getCurrentUser,
    getRole,
    getRoleMeta,
    isLoggedIn,
    login,
    switchRole,
    logout,
    getAllowedRoles,
    canAccess,
    guardPage
  };
})(typeof window !== 'undefined' ? window : globalThis);


/* ============================================================
   MODULE 3: ĐIỀU HƯỚNG THEO VAI TRÒ & GIAO DIỆN SÁNG/TỐI (từ js/nav.js)
   ============================================================ */
(function (global) {
  'use strict';

  const ROLE_MENUS = {
    guest: [
      { label: 'Trang chủ', href: 'index.html',     icon: '🏠' },
      { label: 'Bài học',   href: 'lessons.html',   icon: '✨' },
      { label: 'Flashcard', href: 'flashcard.html', icon: '🗂️' },
      { label: 'Shadowing', href: 'shadowing.html', icon: '🎙️' },
      { label: 'Dictation', href: 'dictation.html', icon: '✍️' }
    ],
    student: [
      { label: 'Trang chủ',  href: 'index.html',     icon: '🏠' },
      { label: 'Bài học',    href: 'lessons.html',   icon: '📘' },
      { label: 'Flashcard',  href: 'flashcard.html', icon: '🗂️' },
      { label: 'Luyện nghe', href: 'listening.html', icon: '🎧' },
      { label: 'Shadowing',  href: 'shadowing.html', icon: '🎙️' },
      { label: 'Dictation',  href: 'dictation.html', icon: '✍️' },
      { label: 'Làm Quiz',   href: 'quiz.html',      icon: '❓' },
      { label: 'Nộp bài',    href: 'submit.html',    icon: '📤' }
    ],
    teacher: [
      { label: 'Dashboard', href: 'dashboard.html',       icon: '📊' },
      { label: 'Từ vựng',   href: 'vocab-admin.html',     icon: '📚' },
      { label: 'Bài nghe',  href: 'listening-admin.html', icon: '🎧' },
      { label: 'Shadowing', href: 'shadowing.html',       icon: '🎙️' },
      { label: 'Dictation', href: 'dictation.html',       icon: '✍️' },
      { label: 'Tạo quiz',  href: 'quiz-admin.html',      icon: '🧩' },
      { label: 'Bài nộp',   href: 'submissions.html',     icon: '📥' },
      { label: 'Chấm bài',  href: 'grading.html',         icon: '✅' }
    ],
    admin: [
      { label: 'Dashboard',  href: 'dashboard.html',       icon: '📊' },
      { label: 'Người dùng', href: 'users.html',           icon: '👥' },
      { label: 'Bài nộp',    href: 'submissions.html',     icon: '📥' },
      { label: 'Chấm bài',   href: 'grading.html',         icon: '✅' },
      { label: 'Từ vựng',    href: 'vocab-admin.html',     icon: '📚' },
      { label: 'Bài nghe',   href: 'listening-admin.html', icon: '🎧' },
      { label: 'Shadowing',  href: 'shadowing.html',       icon: '🎙️' },
      { label: 'Dictation',  href: 'dictation.html',       icon: '✍️' },
      { label: 'Tạo quiz',   href: 'quiz-admin.html',      icon: '🧩' }
    ]
  };

  function getAuth() {
    return global.FlashAuth || null;
  }

  function notify(msg, action) {
    if (typeof global.showToast === 'function') {
      global.showToast(msg, action);
    }
  }

  function renderTopMenu(role, currentPage) {
    const list = document.querySelector('.nav-links');
    if (!list) return;
    const items = ROLE_MENUS[role] || ROLE_MENUS.guest;
    const isUl = list.tagName === 'UL' || list.tagName === 'OL';
    list.textContent = '';

    items.forEach(item => {
      const a = document.createElement('a');
      a.href = item.href;
      a.textContent = item.label;
      if (item.href.toLowerCase() === currentPage) {
        a.classList.add('active');
        a.setAttribute('aria-current', 'page');
      }
      if (isUl) {
        const li = document.createElement('li');
        li.appendChild(a);
        list.appendChild(li);
      } else {
        list.appendChild(a);
      }
    });
  }

  function updateBrandBadge(role) {
    const auth = getAuth();
    if (!auth) return;
    const meta = auth.getRoleMeta(role);
    const badge = document.querySelector('[data-role-badge]') || document.querySelector('.navbar .brand .tag');
    if (badge) {
      badge.className = 'tag ' + meta.badgeClass;
      badge.textContent = meta.label;
    }
    const brand = document.querySelector('.navbar .brand');
    if (brand) brand.setAttribute('href', meta.home);
  }

  let adminPassCallbacks = { onSuccess: null, onCancel: null };

  function promptAdminSwitch(onSuccess, onCancel) {
    const auth = getAuth();
    if (!auth) return;
    const current = auth.getCurrentUser();
    if (current && current.role === 'admin' && current.adminVerified === true) {
      if (typeof onSuccess === 'function') onSuccess();
      return;
    }

    adminPassCallbacks = {
      onSuccess: typeof onSuccess === 'function' ? onSuccess : null,
      onCancel: typeof onCancel === 'function' ? onCancel : null
    };

    let backdrop = document.getElementById('fsAdminPassModal');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'fsAdminPassModal';
      backdrop.className = 'modal-backdrop';
      backdrop.innerHTML =
        '<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="fsAdminPassTitle">' +
          '<div class="modal-head">' +
            '<h2 id="fsAdminPassTitle">🛡️ Xác thực Quản trị viên</h2>' +
            '<button type="button" class="btn btn-ghost btn-sm" id="fsAdminPassClose">✕ Đóng</button>' +
          '</div>' +
          '<p class="small muted" style="margin-bottom:var(--space-4)">Khu vực Quản trị viên (Admin) của NQP English yêu cầu nhập mật khẩu để truy cập.</p>' +
          '<form id="fsAdminPassForm" novalidate>' +
            '<div class="field">' +
              '<label class="label" for="fsAdminPassInput">Mật khẩu Admin <span class="req">*</span></label>' +
              '<input class="input" id="fsAdminPassInput" type="password" placeholder="Nhập mật khẩu Admin..." autocomplete="current-password" required>' +
            '</div>' +
            '<div class="alert alert-danger" id="fsAdminPassErr" hidden style="margin-bottom:var(--space-4)"></div>' +
            '<div class="row" style="justify-content:flex-end">' +
              '<button type="button" class="btn btn-ghost" id="fsAdminPassCancel">Hủy</button>' +
              '<button type="submit" class="btn btn-primary">Xác nhận</button>' +
            '</div>' +
          '</form>' +
        '</div>';
      document.body.appendChild(backdrop);

      const closeAndCancel = () => {
        backdrop.hidden = true;
        const cb = adminPassCallbacks.onCancel;
        adminPassCallbacks = { onSuccess: null, onCancel: null };
        if (cb) cb();
      };

      backdrop.addEventListener('click', e => {
        if (e.target === backdrop) closeAndCancel();
      });
      backdrop.querySelector('#fsAdminPassClose').addEventListener('click', closeAndCancel);
      backdrop.querySelector('#fsAdminPassCancel').addEventListener('click', closeAndCancel);
      backdrop.addEventListener('keydown', e => {
        if (e.key === 'Escape' && !backdrop.hidden) closeAndCancel();
      });

      backdrop.querySelector('#fsAdminPassForm').addEventListener('submit', e => {
        e.preventDefault();
        const input = backdrop.querySelector('#fsAdminPassInput');
        const errBox = backdrop.querySelector('#fsAdminPassErr');
        const res = auth.switchRole('admin', { password: input.value });
        if (!res.ok) {
          errBox.textContent = res.error || 'Mật khẩu Admin không chính xác.';
          errBox.hidden = false;
          input.select();
          input.focus();
          return;
        }
        errBox.hidden = true;
        input.value = '';
        backdrop.hidden = true;
        const cb = adminPassCallbacks.onSuccess;
        adminPassCallbacks = { onSuccess: null, onCancel: null };
        notify('🛡️ Xác thực Admin thành công!');
        if (cb) cb();
      });
    }

    const input = backdrop.querySelector('#fsAdminPassInput');
    const errBox = backdrop.querySelector('#fsAdminPassErr');
    if (errBox) errBox.hidden = true;
    if (input) input.value = '';
    backdrop.hidden = false;
    if (input) input.focus();
  }

  function openLoginModal() {
    const auth = getAuth();
    if (!auth) return;
    let backdrop = document.getElementById('fsLoginModal');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'fsLoginModal';
      backdrop.className = 'modal-backdrop';
      backdrop.innerHTML =
        '<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="fsLoginTitle">' +
          '<div class="modal-head">' +
            '<h2 id="fsLoginTitle">Đăng nhập NQP English</h2>' +
            '<button type="button" class="btn btn-ghost btn-sm" id="fsLoginClose">✕ Đóng</button>' +
          '</div>' +
          '<form id="fsLoginForm" novalidate>' +
            '<div class="field">' +
              '<label class="label" for="fsLoginEmail">Email tài khoản <span class="req">*</span></label>' +
              '<input class="input" id="fsLoginEmail" type="email" placeholder="name@nqpenglish.edu.vn" required>' +
              '<span class="hint">Nhập email học viên hoặc giảng viên đã đăng ký trên hệ thống.</span>' +
            '</div>' +
            '<div class="field">' +
              '<label class="label" for="fsLoginPass">Mật khẩu</label>' +
              '<input class="input" id="fsLoginPass" type="password" placeholder="Nhập mật khẩu tài khoản">' +
            '</div>' +
            '<div class="alert alert-danger" id="fsLoginErr" hidden style="margin-bottom:var(--space-4)"></div>' +
            '<button type="submit" class="btn btn-primary btn-block">Đăng nhập</button>' +
          '</form>' +
          '<hr style="border:0;border-top:1px solid var(--line);margin:var(--space-5) 0">' +
          '<p class="small muted" style="margin-bottom:var(--space-3)">Trải nghiệm nhanh theo không gian làm việc:</p>' +
          '<div class="row">' +
            '<button type="button" class="btn btn-ghost btn-sm" data-quick-role="student">🎓 Sinh viên</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-quick-role="teacher">👩‍🏫 Giảng viên</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-quick-role="admin">🛡️ Admin (Cần mật khẩu)</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(backdrop);

      backdrop.addEventListener('click', e => {
        if (e.target === backdrop) backdrop.hidden = true;
      });
      backdrop.querySelector('#fsLoginClose').addEventListener('click', () => {
        backdrop.hidden = true;
      });
      backdrop.querySelectorAll('[data-quick-role]').forEach(btn => {
        btn.addEventListener('click', () => {
          const targetRole = btn.dataset.quickRole;
          backdrop.hidden = true;
          if (targetRole === 'admin') {
            promptAdminSwitch();
            return;
          }
          auth.switchRole(targetRole);
          notify('✓ Đã chuyển sang vai trò ' + auth.getRoleMeta(targetRole).label + '.');
        });
      });
      backdrop.querySelector('#fsLoginForm').addEventListener('submit', e => {
        e.preventDefault();
        const email = backdrop.querySelector('#fsLoginEmail').value;
        const pass  = backdrop.querySelector('#fsLoginPass').value;
        const errBox = backdrop.querySelector('#fsLoginErr');
        const res = auth.login(email, pass);
        if (!res.ok) {
          errBox.textContent = res.error;
          errBox.hidden = false;
          return;
        }
        errBox.hidden = true;
        backdrop.hidden = true;
        notify('✓ Xin chào ' + res.user.name + ' (' + auth.getRoleMeta(res.user.role).label + ').');
      });
    }
    const errBox = backdrop.querySelector('#fsLoginErr');
    if (errBox) errBox.hidden = true;
    backdrop.hidden = false;
    const emailInput = backdrop.querySelector('#fsLoginEmail');
    if (emailInput) emailInput.focus();
  }

  function renderAuthControls(role, user) {
    const auth = getAuth();
    const inner = document.querySelector('.navbar-inner');
    if (!auth || !inner) return;

    let actions = inner.querySelector('.nav-actions[data-fs-nav-actions]');
    if (!actions) {
      actions = document.createElement('div');
      actions.className = 'nav-actions';
      actions.setAttribute('data-fs-nav-actions', 'true');
      const themeSwitch = inner.querySelector('.switch');
      if (themeSwitch) inner.insertBefore(actions, themeSwitch);
      else inner.appendChild(actions);
    }
    actions.textContent = '';

    const select = document.createElement('select');
    select.className = 'nav-role-select';
    select.id = 'navRoleSwitcher';
    select.setAttribute('aria-label', 'Chọn vai trò hiển thị');
    ['guest', 'student', 'teacher', 'admin'].forEach(r => {
      const opt = document.createElement('option');
      opt.value = r;
      opt.textContent = auth.getRoleMeta(r).label;
      if (r === role) opt.selected = true;
      select.appendChild(opt);
    });
    select.addEventListener('change', () => {
      const nextRole = select.value;
      if (nextRole === 'admin') {
        promptAdminSwitch(null, () => { select.value = role; });
        return;
      }
      auth.switchRole(nextRole);
      notify('🔄 Đã đổi vai trò: ' + auth.getRoleMeta(nextRole).label);
    });
    actions.appendChild(select);

    if (user) {
      const pill = document.createElement('span');
      pill.className = 'nav-user-pill';
      pill.title = user.name + ' (' + user.email + ')';
      const av = document.createElement('span');
      av.className = 'avatar';
      const avImg = document.createElement('img');
      avImg.src = 'assets/avatar.png';
      avImg.onerror = function () {
        this.onerror = null;
        this.src = 'cse122-linguaflow-team07-dev/cse122-linguaflow-team07-dev/assets/avatar.png';
      };
      avImg.alt = user.name;
      av.appendChild(avImg);
      const nm = document.createElement('span');
      nm.className = 'nav-user-name';
      nm.textContent = user.name;
      pill.append(av, nm);
      actions.appendChild(pill);

      const logoutBtn = document.createElement('button');
      logoutBtn.type = 'button';
      logoutBtn.id = 'btnLogout';
      logoutBtn.className = 'btn btn-outline nav-logout-btn';
      logoutBtn.textContent = 'Đăng xuất';
      logoutBtn.addEventListener('click', () => {
        auth.logout({ redirect: null });
        notify('👋 Đã đăng xuất. Bạn đang ở chế độ Khách.');
      });
      actions.appendChild(logoutBtn);
    } else {
      const loginBtn = document.createElement('button');
      loginBtn.type = 'button';
      loginBtn.id = 'btnOpenLogin';
      loginBtn.className = 'btn btn-primary nav-logout-btn';
      loginBtn.textContent = 'Đăng nhập';
      loginBtn.addEventListener('click', openLoginModal);
      actions.appendChild(loginBtn);
    }
  }

  /* Công tắc Sáng / Tối duy nhất cho toàn bộ ứng dụng */
  function bindThemeToggle() {
    const toggle = document.getElementById('themeToggle');
    const label  = document.getElementById('themeLabel');
    if (!toggle || toggle.dataset.fsThemeBound) return;
    toggle.dataset.fsThemeBound = 'true';

    function apply(dark) {
      document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
      toggle.checked = dark;
      if (label) label.textContent = dark ? '☀️ Sáng' : '🌙 Tối';
      global.localStorage.setItem('fs-theme', dark ? 'dark' : 'light');
    }
    apply(global.localStorage.getItem('fs-theme') === 'dark');
    toggle.addEventListener('change', () => apply(toggle.checked));
  }

  function renderAll() {
    const auth = getAuth();
    if (!auth) return;
    const user = auth.getCurrentUser();
    const role = user ? user.role : 'guest';
    const currentPage = auth.getCurrentPageName();

    updateBrandBadge(role);
    renderTopMenu(role, currentPage);
    renderAuthControls(role, user);
    const allowed = auth.guardPage();

    /* Nếu vừa mở khóa quyền trên màn hình đang chọn (VD chuyển sang SV/GV/Admin), kích hoạt onEnter */
    if (allowed && global.FlashRouter) {
      const slug = global.FlashRouter.getCurrentSlug();
      const viewEl = global.FlashRouter.getViewElement(slug);
      if (viewEl && !viewEl.hidden) {
        global.dispatchEvent(new CustomEvent('fs:view-authorized', { detail: { slug } }));
      }
    }
  }

  bindThemeToggle();
  global.addEventListener('fs:auth-change', renderAll);
  global.addEventListener('storage', e => {
    if (e.key === 'fs-current-user-v1' || e.key === 'fs-users-v1') {
      renderAll();
    }
  });

  global.FlashNav = {
    ROLE_MENUS,
    renderAll,
    openLoginModal,
    promptAdminSwitch,
    notify
  };
})(typeof window !== 'undefined' ? window : globalThis);


/* ============================================================
   MODULE 4: TRANG CHỦ & KHÁM PHÁ BÀI HỌC (từ index.html & lessons.html)
   ============================================================ */
(function (global) {
  'use strict';

  /* Nút đăng nhập trên Hero trang chủ */
  const heroLogin = document.getElementById('btnHeroLogin');
  if (heroLogin) {
    heroLogin.addEventListener('click', () => {
      if (global.FlashNav) global.FlashNav.openLoginModal();
    });
  }

  /* Tìm kiếm & lọc cấp độ CEFR ở màn hình Bài học */
  const viewLessons = document.getElementById('view-lessons');
  if (!viewLessons) return;
  const search = document.getElementById('lessonSearch');
  const cards = [...viewLessons.querySelectorAll('[data-lesson-card]')];
  const filters = [...viewLessons.querySelectorAll('[data-level-filter]')];
  const empty = document.getElementById('lessonEmpty');
  let level = 'all';

  function renderLessons() {
    const q = (search && search.value ? search.value : '').trim().toLowerCase();
    let shown = 0;
    cards.forEach(c => {
      const okLevel = level === 'all' || c.dataset.level === level;
      const okText = !q || c.textContent.toLowerCase().includes(q);
      c.hidden = !(okLevel && okText);
      if (!c.hidden) shown++;
    });
    if (empty) empty.hidden = shown > 0;
  }

  if (search) search.addEventListener('input', renderLessons);
  filters.forEach(btn => btn.addEventListener('click', () => {
    level = btn.dataset.levelFilter;
    filters.forEach(b => {
      const on = b === btn;
      b.classList.toggle('tag-solid', on);
      b.classList.toggle('tag-outline', !on);
    });
    renderLessons();
  }));
})(typeof window !== 'undefined' ? window : globalThis);


/* ============================================================
   KHO TỪ VỰNG CHUNG 96 TỪ & THÀNH NGỮ (8 CHỦ ĐỀ A1 – C1)
   ============================================================ */
(function (global) {
  'use strict';

  global.FLASH_VOCAB_TOPICS = {
    daily:    { label: 'A1–A2 · Giao tiếp & Đời sống',        short: 'A1–A2 · Đời sống',   tag: 'tag-mint' },
    travel:   { label: 'A2 · Du lịch, Ẩm thực & Mua sắm',     short: 'A2 · Du lịch',       tag: 'tag-blue' },
    campus:   { label: 'A2–B1 · Đời sống sinh viên & Campus', short: 'A2–B1 · Campus',     tag: 'tag-blue' },
    academic: { label: 'B1–B2 · Đại học & Học thuật',         short: 'B1–B2 · Học thuật',  tag: 'tag-mint' },
    toeic:    { label: 'B1–B2 · Công sở & Kinh doanh (TOEIC)',short: 'B1–B2 · TOEIC',      tag: 'tag-yellow' },
    tech:     { label: 'B2 · Công nghệ thông tin & AI',       short: 'B2 · Công nghệ',     tag: 'tag-blue' },
    ielts:    { label: 'B2–C1 · Môi trường & Xã hội (IELTS)', short: 'B2–C1 · IELTS',      tag: 'tag-coral' },
    idioms:   { label: 'C1 · Cụm động từ & Thành ngữ',        short: 'C1 · Idioms',        tag: 'tag-yellow' }
  };

  const baseTs = Date.now() - 6 * 86400e3;
  global.FLASH_RICH_VOCAB = [
    /* 1. daily (12) */
    { id: 'v_d01', topic: 'daily', word: 'routine',       ph: '/ruːˈtiːn/',         mean: 'Thói quen sinh hoạt hằng ngày', ex: 'Morning exercise has become part of my daily routine.' },
    { id: 'v_d02', topic: 'daily', word: 'neighborhood',  ph: '/ˈneɪ.bər.hʊd/',     mean: 'Khu phố, vùng lân cận',         ex: 'There is a quiet coffee shop in our neighborhood.' },
    { id: 'v_d03', topic: 'daily', word: 'appointment',   ph: '/əˈpɔɪnt.mənt/',     mean: 'Cuộc hẹn (khám bệnh, công việc)',ex: 'I made a dental appointment for Thursday afternoon.' },
    { id: 'v_d04', topic: 'daily', word: 'convenient',    ph: '/kənˈviː.ni.ənt/',   mean: 'Thuận tiện, tiện lợi',          ex: 'Taking the metro to campus is fast and convenient.' },
    { id: 'v_d05', topic: 'daily', word: 'groceries',     ph: '/ˈɡrəʊ.sər.iz/',     mean: 'Thực phẩm & đồ tạp hóa',        ex: 'We buy fresh groceries at the supermarket every Sunday.' },
    { id: 'v_d06', topic: 'daily', word: 'commute',       ph: '/kəˈmjuːt/',         mean: 'Đi lại hằng ngày (đi học/làm)', ex: 'It takes me twenty minutes to commute to school by bus.' },
    { id: 'v_d07', topic: 'daily', word: 'household',     ph: '/ˈhaʊs.həʊld/',      mean: 'Hộ gia đình, việc nhà',         ex: 'Everyone in the family shares household chores equally.' },
    { id: 'v_d08', topic: 'daily', word: 'occasion',      ph: '/əˈkeɪ.ʒən/',        mean: 'Dịp đặc biệt',                  ex: 'Graduation is a memorable occasion for every student.' },
    { id: 'v_d09', topic: 'daily', word: 'generous',      ph: '/ˈdʒen.ər.əs/',      mean: 'Hào phóng, rộng lượng',         ex: 'Thank you for your generous help during the exam week.' },
    { id: 'v_d10', topic: 'daily', word: 'punctual',      ph: '/ˈpʌŋk.tʃu.əl/',     mean: 'Đúng giờ',                      ex: 'Please try to be punctual for the morning group meeting.' },
    { id: 'v_d11', topic: 'daily', word: 'exhausted',     ph: '/ɪɡˈzɔː.stɪd/',      mean: 'Kiệt sức, rất mệt',             ex: 'After studying for five hours straight, I felt exhausted.' },
    { id: 'v_d12', topic: 'daily', word: 'grateful',      ph: '/ˈɡreɪt.fəl/',       mean: 'Biết ơn',                       ex: 'I am deeply grateful for my teacher’s patient guidance.' },
    { id: 'v_d13', topic: 'daily', word: 'appetite',      ph: '/ˈæp.ə.taɪt/',       mean: 'Sự ngon miệng, cảm giác thèm ăn',ex: 'A brisk morning walk always gives me a good appetite.' },
    { id: 'v_d14', topic: 'daily', word: 'chore',         ph: '/tʃɔːr/',            mean: 'Việc vặt trong nhà',            ex: 'Washing the dishes is my daily evening chore.' },
    { id: 'v_d15', topic: 'daily', word: 'afford',        ph: '/əˈfɔːd/',           mean: 'Đủ khả năng chi trả',           ex: 'Students can afford healthy meals at the campus canteen.' },
    { id: 'v_d16', topic: 'daily', word: 'organize',      ph: '/ˈɔː.ɡən.aɪz/',      mean: 'Sắp xếp, tổ chức ngăn nắp',     ex: 'I organize my study desk every Sunday night.' },
    { id: 'v_d17', topic: 'daily', word: 'comfortable',   ph: '/ˈkʌm.fə.tə.bəl/',   mean: 'Thoải mái, dễ chịu',            ex: 'These running shoes are very comfortable for walking.' },
    { id: 'v_d18', topic: 'daily', word: 'patient',       ph: '/ˈpeɪ.ʃənt/',        mean: 'Kiên nhẫn',                     ex: 'Good language learners stay patient with daily practice.' },
    { id: 'v_d19', topic: 'daily', word: 'polite',        ph: '/pəˈlaɪt/',          mean: 'Lịch sự, lễ phép',              ex: 'He gave a polite smile and held the door open.' },
    { id: 'v_d20', topic: 'daily', word: 'curious',       ph: '/ˈkjʊə.ri.əs/',      mean: 'Tò mò, ham học hỏi',            ex: 'Children are naturally curious about how things work.' },
    { id: 'v_d21', topic: 'daily', word: 'confident',     ph: '/ˈkɒn.fɪ.dənt/',     mean: 'Tự tin',                        ex: 'Regular speaking drills make me feel more confident.' },
    { id: 'v_d22', topic: 'daily', word: 'honest',        ph: '/ˈɒn.ɪst/',          mean: 'Trung thực, thẳng thắn',        ex: 'Thank you for giving me your honest opinion.' },
    { id: 'v_d23', topic: 'daily', word: 'calm',          ph: '/kɑːm/',             mean: 'Bình tĩnh, êm đềm',             ex: 'Take a deep breath and stay calm during the test.' },
    { id: 'v_d24', topic: 'daily', word: 'cheerful',      ph: '/ˈtʃɪə.fəl/',        mean: 'Vui vẻ, tươi tắn',              ex: 'Her cheerful greeting brightened everyone’s morning.' },
    { id: 'v_d25', topic: 'daily', word: 'habit',         ph: '/ˈhæb.ɪt/',          mean: 'Thói quen',                     ex: 'Reading ten pages before bed is a great habit.' },
    { id: 'v_d26', topic: 'daily', word: 'hobby',         ph: '/ˈhɒb.i/',           mean: 'Sở thích cá nhân',              ex: 'Playing acoustic guitar is my favorite weekend hobby.' },
    { id: 'v_d27', topic: 'daily', word: 'schedule',      ph: '/ˈʃed.juːl/',        mean: 'Lịch trình, thời gian biểu',    ex: 'My Monday schedule is packed with morning classes.' },
    { id: 'v_d28', topic: 'daily', word: 'errand',        ph: '/ˈer.ənd/',          mean: 'Việc vặt phải ra ngoài làm',    ex: 'I need to run a quick errand at the post office.' },
    { id: 'v_d29', topic: 'daily', word: 'laundry',       ph: '/ˈlɔːn.dri/',        mean: 'Quần áo giặt / việc giặt giũ',  ex: 'I usually do my laundry on Saturday morning.' },
    { id: 'v_d30', topic: 'daily', word: 'balcony',       ph: '/ˈbæl.kə.ni/',       mean: 'Ban công',                      ex: 'We grew small flower pots on the apartment balcony.' },
    { id: 'v_d31', topic: 'daily', word: 'furniture',     ph: '/ˈfɜː.nɪ.tʃər/',     mean: 'Đồ nội thất',                   ex: 'The room looks bright with simple wooden furniture.' },
    { id: 'v_d32', topic: 'daily', word: 'appliance',     ph: '/əˈplaɪ.əns/',       mean: 'Thiết bị gia dụng',             ex: 'Modern kitchen appliances save a lot of cooking time.' },
    { id: 'v_d33', topic: 'daily', word: 'wardrobe',      ph: '/ˈwɔː.drəʊb/',       mean: 'Tủ quần áo',                    ex: 'Hang your winter coat neatly inside the wardrobe.' },
    { id: 'v_d34', topic: 'daily', word: 'umbrella',      ph: '/ʌmˈbrel.ə/',        mean: 'Chiếc ô, dù che mưa',           ex: 'Bring a folding umbrella because it looks cloudy.' },
    { id: 'v_d35', topic: 'daily', word: 'breeze',        ph: '/briːz/',            mean: 'Cơn gió nhẹ',                   ex: 'A cool evening breeze blew across the lake.' },
    { id: 'v_d36', topic: 'daily', word: 'forecast',      ph: '/ˈfɔː.kɑːst/',       mean: 'Dự báo (thời tiết)',            ex: 'The weather forecast predicts sunny skies tomorrow.' },
    { id: 'v_d37', topic: 'daily', word: 'headache',      ph: '/ˈhed.eɪk/',         mean: 'Cơn đau đầu',                   ex: 'Staring at screens too long can cause a headache.' },
    { id: 'v_d38', topic: 'daily', word: 'medicine',      ph: '/ˈmed.ɪ.sən/',       mean: 'Thuốc uống, y học',             ex: 'Remember to take your medicine after breakfast.' },
    { id: 'v_d39', topic: 'daily', word: 'pharmacy',      ph: '/ˈfɑː.mə.si/',       mean: 'Hiệu thuốc',                    ex: 'There is a twenty-four-hour pharmacy down the street.' },
    { id: 'v_d40', topic: 'daily', word: 'exercise',      ph: '/ˈek.sə.saɪz/',      mean: 'Tập thể dục, bài tập rèn luyện',ex: 'Thirty minutes of daily exercise keeps your heart strong.' },
    { id: 'v_d41', topic: 'daily', word: 'nutrition',     ph: '/njuːˈtrɪʃ.ən/',     mean: 'Dinh dưỡng',                    ex: 'Balanced nutrition is essential for good concentration.' },
    { id: 'v_d42', topic: 'daily', word: 'relax',         ph: '/rɪˈlæks/',          mean: 'Thư giãn, nghỉ ngơi',           ex: 'Listening to soft music helps me relax at night.' },
    { id: 'v_d43', topic: 'daily', word: 'celebrate',     ph: '/ˈsel.ə.breɪt/',     mean: 'Ăn mừng, kỷ niệm',              ex: 'Our family went out for dinner to celebrate Mom’s birthday.' },
    { id: 'v_d44', topic: 'daily', word: 'invite',        ph: '/ɪnˈvaɪt/',          mean: 'Mời',                           ex: 'Let’s invite our new neighbor over for afternoon tea.' },
    { id: 'v_d45', topic: 'daily', word: 'apologize',     ph: '/əˈpɒl.ə.dʒaɪz/',    mean: 'Xin lỗi',                       ex: 'I called to apologize for arriving ten minutes late.' },
    { id: 'v_d46', topic: 'daily', word: 'promise',       ph: '/ˈprɒm.ɪs/',         mean: 'Hứa, lời hứa',                  ex: 'Always keep a promise once you make it.' },
    { id: 'v_d47', topic: 'daily', word: 'borrow',        ph: '/ˈbɒr.əʊ/',          mean: 'Mượn',                          ex: 'May I borrow your dictionary for a few minutes?' },
    { id: 'v_d48', topic: 'daily', word: 'repair',        ph: '/rɪˈpeər/',          mean: 'Sửa chữa',                      ex: 'My brother helped me repair my bicycle chain.' },

    /* 2. travel (12) */
    { id: 'v_t01', topic: 'travel', word: 'itinerary',     ph: '/aɪˈtɪn.ər.ər.i/',  mean: 'Lịch trình chuyến đi',          ex: 'Our three-day travel itinerary includes two museums.' },
    { id: 'v_t02', topic: 'travel', word: 'accommodation', ph: '/əˌkɒm.əˈdeɪ.ʃən/', mean: 'Chỗ ở, nơi lưu trú',            ex: 'Book your hotel accommodation early during peak season.' },
    { id: 'v_t03', topic: 'travel', word: 'departure',     ph: '/dɪˈpɑː.tʃər/',     mean: 'Giờ khởi hành / cổng khởi hành',ex: 'Check the screen for your flight’s departure gate.' },
    { id: 'v_t04', topic: 'travel', word: 'destination',   ph: '/ˌdes.tɪˈneɪ.ʃən/', mean: 'Điểm đến',                      ex: 'Da Nang is a popular coastal destination in Vietnam.' },
    { id: 'v_t05', topic: 'travel', word: 'reservation',   ph: '/ˌrez.əˈveɪ.ʃən/',  mean: 'Sự đặt chỗ trước',              ex: 'We made a dinner reservation for four people at seven.' },
    { id: 'v_t06', topic: 'travel', word: 'souvenir',      ph: '/ˌsuː.vənˈɪər/',    mean: 'Quà lưu niệm',                  ex: 'She bought a handmade postcard as a souvenir.' },
    { id: 'v_t07', topic: 'travel', word: 'ingredient',    ph: '/ɪnˈɡriː.di.ənt/',  mean: 'Nguyên liệu nấu ăn',            ex: 'Fresh herbs are the secret ingredient in this soup.' },
    { id: 'v_t08', topic: 'travel', word: 'receipt',       ph: '/rɪˈsiːt/',         mean: 'Hóa đơn biên nhận',             ex: 'Keep your receipt in case you want to exchange the shirt.' },
    { id: 'v_t09', topic: 'travel', word: 'currency',      ph: '/ˈkʌr.ən.si/',      mean: 'Tiền tệ, ngoại tệ',             ex: 'You can exchange foreign currency at the airport counter.' },
    { id: 'v_t10', topic: 'travel', word: 'luggage',       ph: '/ˈlʌɡ.ɪdʒ/',        mean: 'Hành lý',                       ex: 'Passengers are allowed one piece of carry-on luggage.' },
    { id: 'v_t11', topic: 'travel', word: 'refund',        ph: '/ˈriː.fʌnd/',       mean: 'Tiền hoàn lại / hoàn tiền',     ex: 'The airline offered a full refund for the canceled flight.' },
    { id: 'v_t12', topic: 'travel', word: 'landmark',      ph: '/ˈlænd.mɑːk/',      mean: 'Địa danh nổi tiếng',            ex: 'Hoan Kiem Lake is a famous cultural landmark in Hanoi.' },
    { id: 'v_t13', topic: 'travel', word: 'boarding pass', ph: '/ˈbɔː.dɪŋ pɑːs/',   mean: 'Thẻ lên máy bay',               ex: 'Please keep your boarding pass ready at the gate.' },
    { id: 'v_t14', topic: 'travel', word: 'customs',       ph: '/ˈkʌs.təmz/',       mean: 'Hải quan sân bay',              ex: 'It took fifteen minutes to clear customs after landing.' },
    { id: 'v_t15', topic: 'travel', word: 'specialty',     ph: '/ˈspeʃ.əl.ti/',     mean: 'Đặc sản địa phương',            ex: 'Egg coffee is a must-try local specialty in Hanoi.' },
    { id: 'v_t16', topic: 'travel', word: 'delayed',       ph: '/dɪˈleɪd/',         mean: 'Bị hoãn, trễ chuyến',           ex: 'Our train was delayed by twenty minutes due to heavy rain.' },
    { id: 'v_t17', topic: 'travel', word: 'passport',      ph: '/ˈpɑːs.pɔːt/',      mean: 'Hộ chiếu',                      ex: 'Make sure your passport is valid for at least six months.' },
    { id: 'v_t18', topic: 'travel', word: 'terminal',      ph: '/ˈtɜː.mɪ.nəl/',     mean: 'Nhà ga sân bay',                ex: 'International flights depart from Terminal Two.' },
    { id: 'v_t19', topic: 'travel', word: 'aisle',         ph: '/aɪl/',             mean: 'Lối đi giữa các hàng ghế/kệ',   ex: 'Would you prefer a window seat or an aisle seat?' },
    { id: 'v_t20', topic: 'travel', word: 'platform',      ph: '/ˈplæt.fɔːm/',      mean: 'Sân ga tàu hỏa / tàu điện',     ex: 'The express train leaves from platform four.' },
    { id: 'v_t21', topic: 'travel', word: 'suburb',        ph: '/ˈsʌb.ɜːb/',        mean: 'Vùng ngoại ô',                  ex: 'They live in a peaceful suburb thirty minutes from town.' },
    { id: 'v_t22', topic: 'travel', word: 'downtown',      ph: '/ˌdaʊnˈtaʊn/',      mean: 'Khu trung tâm thành phố',       ex: 'Traffic gets busy downtown during evening rush hour.' },
    { id: 'v_t23', topic: 'travel', word: 'pedestrian',    ph: '/pəˈdes.tri.ən/',   mean: 'Người đi bộ',                   ex: 'Weekend nights turn this avenue into a pedestrian street.' },
    { id: 'v_t24', topic: 'travel', word: 'crosswalk',     ph: '/ˈkrɒs.wɔːk/',      mean: 'Vạch sang đường cho người đi bộ',ex: 'Always wait for the green light at the crosswalk.' },
    { id: 'v_t25', topic: 'travel', word: 'intersection',  ph: '/ˌɪn.təˈsek.ʃən/',  mean: 'Ngã tư, giao lộ',               ex: 'Turn right at the next traffic light intersection.' },
    { id: 'v_t26', topic: 'travel', word: 'roundabout',    ph: '/ˈraʊnd.ə.baʊt/',   mean: 'Bùng binh, vòng xoay giao thông',ex: 'Take the second exit at the roundabout.' },
    { id: 'v_t27', topic: 'travel', word: 'harbor',        ph: '/ˈhɑː.bər/',        mean: 'Bến cảng',                      ex: 'Fishing boats returned to the harbor at sunrise.' },
    { id: 'v_t28', topic: 'travel', word: 'scenery',       ph: '/ˈsiː.nər.i/',      mean: 'Phong cảnh thiên nhiên',        ex: 'Ha Giang is famous for its breathtaking mountain scenery.' },
    { id: 'v_t29', topic: 'travel', word: 'coastline',     ph: '/ˈkəʊst.laɪn/',     mean: 'Đường bờ biển',                 ex: 'We drove along the sunny central coastline.' },
    { id: 'v_t30', topic: 'travel', word: 'resort',        ph: '/rɪˈzɔːt/',         mean: 'Khu nghỉ dưỡng',                ex: 'The beach resort offers free kayak rentals.' },
    { id: 'v_t31', topic: 'travel', word: 'reception',     ph: '/rɪˈsep.ʃən/',      mean: 'Quầy lễ tân',                   ex: 'Leave your room key at the hotel reception desk.' },
    { id: 'v_t32', topic: 'travel', word: 'concierge',     ph: '/ˌkɒn.siˈeəʒ/',     mean: 'Nhân viên hỗ trợ khách lưu trú', ex: 'Ask the concierge for local restaurant recommendations.' },
    { id: 'v_t33', topic: 'travel', word: 'check-out',     ph: '/ˈtʃek.aʊt/',       mean: 'Thủ tục trả phòng khách sạn',   ex: 'Standard hotel check-out time is twelve noon.' },
    { id: 'v_t34', topic: 'travel', word: 'vacancy',       ph: '/ˈveɪ.kən.si/',     mean: 'Phòng trống (khách sạn)',       ex: 'Luckily, the guesthouse still had one vacancy tonight.' },
    { id: 'v_t35', topic: 'travel', word: 'appetizer',     ph: '/ˈæp.ə.taɪ.zər/',   mean: 'Món khai vị',                   ex: 'We ordered spring rolls as an appetizer.' },
    { id: 'v_t36', topic: 'travel', word: 'dessert',       ph: '/dɪˈzɜːt/',         mean: 'Món tráng miệng',               ex: 'Mango sticky rice is a popular tropical dessert.' },
    { id: 'v_t37', topic: 'travel', word: 'beverage',      ph: '/ˈbev.ər.ɪdʒ/',     mean: 'Đồ uống, thức uống',            ex: 'Hot and cold beverages are served on the flight.' },
    { id: 'v_t38', topic: 'travel', word: 'vegetarian',    ph: '/ˌvedʒ.ɪˈteə.ri.ən/',mean: 'Đồ chay / người ăn chay',       ex: 'Does this restaurant offer a vegetarian menu?' },
    { id: 'v_t39', topic: 'travel', word: 'spicy',         ph: '/ˈspaɪ.si/',        mean: 'Cay, đậm gia vị',               ex: 'Hue beef noodle soup has a rich and spicy broth.' },
    { id: 'v_t40', topic: 'travel', word: 'delicious',     ph: '/dɪˈlɪʃ.əs/',       mean: 'Ngon miệng',                    ex: 'The freshly baked bread smelled absolutely delicious.' },
    { id: 'v_t41', topic: 'travel', word: 'portion',       ph: '/ˈpɔː.ʃən/',        mean: 'Khẩu phần ăn',                  ex: 'Each dish comes in a generous portion for two.' },
    { id: 'v_t42', topic: 'travel', word: 'tip',           ph: '/tɪp/',             mean: 'Tiền boa / mẹo hữu ích',        ex: 'We left a small tip for the friendly waiter.' },
    { id: 'v_t43', topic: 'travel', word: 'bargain',       ph: '/ˈbɑː.ɡɪn/',        mean: 'Món hời / mặc cả giá',          ex: 'At half price, this backpack was a real bargain.' },
    { id: 'v_t44', topic: 'travel', word: 'discount',      ph: '/ˈdɪs.kaʊnt/',      mean: 'Khoản giảm giá',                ex: 'Students get a twenty percent discount on museum tickets.' },
    { id: 'v_t45', topic: 'travel', word: 'cashier',       ph: '/kæʃˈɪər/',         mean: 'Thu ngân',                      ex: 'Pay the cashier near the exit door.' },
    { id: 'v_t46', topic: 'travel', word: 'guidebook',     ph: '/ˈɡaɪd.bʊk/',       mean: 'Sách hướng dẫn du lịch',        ex: 'This pocket guidebook lists hidden cafés in Kyoto.' },
    { id: 'v_t47', topic: 'travel', word: 'excursion',     ph: '/ɪkˈskɜː.ʃən/',     mean: 'Chuyến tham quan ngắn ngày',    ex: 'We booked a boat excursion around Ha Long Bay.' },
    { id: 'v_t48', topic: 'travel', word: 'round-trip',    ph: '/ˌraʊndˈtrɪp/',     mean: 'Vé khứ hồi (hai chiều)',        ex: 'A round-trip train ticket is cheaper than two singles.' },

    /* 3. campus (12) */
    { id: 'w3',    topic: 'campus', word: 'deadline',        ph: '/ˈded.laɪn/',            mean: 'Hạn chót nộp bài',           ex: 'The deadline for the essay is Friday midnight.' },
    { id: 'w7',    topic: 'campus', word: 'semester',        ph: '/sɪˈmes.tər/',           mean: 'Học kỳ',                     ex: 'This semester has fifteen teaching weeks.' },
    { id: 'w8',    topic: 'campus', word: 'transcript',      ph: '/ˈtræn.skrɪpt/',         mean: 'Bảng điểm chính thức',       ex: 'Request your official transcript from the student office.' },
    { id: 'w9',    topic: 'campus', word: 'scholarship',     ph: '/ˈskɒl.ə.ʃɪp/',          mean: 'Học bổng',                   ex: 'She won a full scholarship to study abroad.' },
    { id: 'v_c05', topic: 'campus', word: 'dormitory',       ph: '/ˈdɔː.mɪ.tər.i/',        mean: 'Ký túc xá sinh viên',        ex: 'Living in a dormitory helps freshmen make friends quickly.' },
    { id: 'v_c06', topic: 'campus', word: 'orientation',     ph: '/ˌɔː.ri.enˈteɪ.ʃən/',    mean: 'Tuần sinh hoạt đầu khóa',    ex: 'All new students attended the campus library orientation.' },
    { id: 'v_c07', topic: 'campus', word: 'extracurricular', ph: '/ˌek.strə.kəˈrɪk.jə.lər/',mean: 'Hoạt động ngoại khóa',       ex: 'Joining English clubs is a great extracurricular activity.' },
    { id: 'v_c08', topic: 'campus', word: 'internship',      ph: '/ˈɪn.tɜːn.ʃɪp/',         mean: 'Kỳ thực tập doanh nghiệp',   ex: 'He applied for a summer software internship.' },
    { id: 'v_c09', topic: 'campus', word: 'tuition',         ph: '/tjuːˈɪʃ.ən/',           mean: 'Học phí',                    ex: 'Students can pay their semester tuition online.' },
    { id: 'v_c10', topic: 'campus', word: 'advisor',         ph: '/ədˈvaɪ.zər/',           mean: 'Cố vấn học tập',             ex: 'Consult your academic advisor before dropping a course.' },
    { id: 'v_c11', topic: 'campus', word: 'attendance',      ph: '/əˈten.dəns/',           mean: 'Sự chuyên cần, điểm danh',   ex: 'Regular class attendance counts for ten percent of the grade.' },
    { id: 'v_c12', topic: 'campus', word: 'cafeteria',       ph: '/ˌkæf.əˈtɪə.ri.ə/',      mean: 'Nhà ăn tự phục vụ ở trường', ex: 'Let’s grab lunch together at the student cafeteria.' },
    { id: 'v_c13', topic: 'campus', word: 'syllabus',        ph: '/ˈsɪl.ə.bəs/',           mean: 'Đề cương môn học',           ex: 'Read the course syllabus to check all exam dates.' },
    { id: 'v_c14', topic: 'campus', word: 'elective',        ph: '/iˈlek.tɪv/',            mean: 'Môn học tự chọn',            ex: 'Photography is my favorite elective this semester.' },
    { id: 'v_c15', topic: 'campus', word: 'freshman',        ph: '/ˈfreʃ.mən/',            mean: 'Sinh viên năm nhất',         ex: 'Every freshman receives a campus map during welcome week.' },
    { id: 'v_c16', topic: 'campus', word: 'auditorium',      ph: '/ˌɔː.dɪˈtɔː.ri.əm/',     mean: 'Giảng đường lớn, hội trường',ex: 'The guest lecture will take place in the main auditorium.' },
    { id: 'v_c17', topic: 'campus', word: 'sophomore',       ph: '/ˈsɒf.ə.mɔːr/',          mean: 'Sinh viên năm hai',          ex: 'As a sophomore, she declared computer science as her major.' },
    { id: 'v_c18', topic: 'campus', word: 'junior',          ph: '/ˈdʒuː.ni.ər/',          mean: 'Sinh viên năm ba',           ex: 'Most junior students start looking for summer internships.' },
    { id: 'v_c19', topic: 'campus', word: 'senior',          ph: '/ˈsiː.ni.ər/',           mean: 'Sinh viên năm cuối',         ex: 'Senior students present their capstone projects in May.' },
    { id: 'v_c20', topic: 'campus', word: 'undergraduate',   ph: '/ˌʌn.dəˈɡrædʒ.u.ət/',    mean: 'Sinh viên bậc đại học',      ex: 'The library has a reading floor reserved for undergraduates.' },
    { id: 'v_c21', topic: 'campus', word: 'postgraduate',    ph: '/ˌpəʊstˈɡrædʒ.u.ət/',    mean: 'Học viên sau đại học',       ex: 'He enrolled in a postgraduate data science program.' },
    { id: 'v_c22', topic: 'campus', word: 'alumni',          ph: '/əˈlʌm.naɪ/',            mean: 'Cựu sinh viên',              ex: 'Successful alumni returned to share career advice.' },
    { id: 'v_c23', topic: 'campus', word: 'faculty',         ph: '/ˈfæk.əl.ti/',           mean: 'Khoa chuyên ngành / đội ngũ GV',ex: 'The Faculty of Information Technology hosts an annual hackathon.' },
    { id: 'v_c24', topic: 'campus', word: 'dean',            ph: '/diːn/',                 mean: 'Trưởng khoa',                ex: 'The dean congratulated the award-winning students.' },
    { id: 'v_c25', topic: 'campus', word: 'lecturer',        ph: '/ˈlek.tʃər.ər/',         mean: 'Giảng viên đại học',         ex: 'Our English lecturer encourages lively group discussions.' },
    { id: 'v_c26', topic: 'campus', word: 'professor',       ph: '/prəˈfes.ər/',           mean: 'Giáo sư',                    ex: 'Professor Minh published three papers on artificial intelligence.' },
    { id: 'v_c27', topic: 'campus', word: 'seminar',         ph: '/ˈsem.ɪ.nɑːr/',          mean: 'Buổi thảo luận chuyên đề',   ex: 'Each student leads one fifteen-minute seminar presentation.' },
    { id: 'v_c28', topic: 'campus', word: 'workshop',        ph: '/ˈwɜːk.ʃɒp/',            mean: 'Buổi thực hành kỹ năng',     ex: 'I attended a resume-writing workshop on Wednesday.' },
    { id: 'v_c29', topic: 'campus', word: 'laboratory',      ph: '/ləˈbɒr.ə.tər.i/',       mean: 'Phòng thí nghiệm',           ex: 'Wear protective goggles inside the chemistry laboratory.' },
    { id: 'v_c30', topic: 'campus', word: 'textbook',        ph: '/ˈtekst.bʊk/',           mean: 'Giáo trình, sách giáo khoa', ex: 'You can borrow the required textbook from the library.' },
    { id: 'v_c31', topic: 'campus', word: 'handout',         ph: '/ˈhænd.aʊt/',            mean: 'Tài liệu phát tay trên lớp', ex: 'Download the lecture handout before class begins.' },
    { id: 'v_c32', topic: 'campus', word: 'notebook',        ph: '/ˈnəʊt.bʊk/',            mean: 'Vở ghi chép',                ex: 'I keep a separate vocabulary notebook for new idioms.' },
    { id: 'v_c33', topic: 'campus', word: 'stationery',      ph: '/ˈsteɪ.ʃən.ər.i/',       mean: 'Văn phòng phẩm, đồ dùng học tập',ex: 'The campus store sells pens, folders, and stationery.' },
    { id: 'v_c34', topic: 'campus', word: 'locker',          ph: '/ˈlɒk.ər/',              mean: 'Tủ đồ cá nhân có khóa',      ex: 'Store your backpack in a locker outside the reading hall.' },
    { id: 'v_c35', topic: 'campus', word: 'campus',          ph: '/ˈkæm.pəs/',             mean: 'Khuôn viên trường đại học',  ex: 'Cherry trees bloom across the university campus in spring.' },
    { id: 'v_c36', topic: 'campus', word: 'courtyard',       ph: '/ˈkɔːt.jɑːd/',           mean: 'Sân trong khuôn viên',       ex: 'Students often practice guitar in the sunny courtyard.' },
    { id: 'v_c37', topic: 'campus', word: 'gymnasium',       ph: '/dʒɪmˈneɪ.zi.əm/',       mean: 'Nhà thi đấu, phòng tập thể chất',ex: 'Badminton matches are held in the university gymnasium.' },
    { id: 'v_c38', topic: 'campus', word: 'graduation',      ph: '/ˌɡrædʒ.uˈeɪ.ʃən/',      mean: 'Lễ tốt nghiệp',              ex: 'Her parents flew in to attend her graduation ceremony.' },
    { id: 'v_c39', topic: 'campus', word: 'diploma',         ph: '/dɪˈpləʊ.mə/',           mean: 'Bằng tốt nghiệp',            ex: 'He proudly framed his engineering diploma.' },
    { id: 'v_c40', topic: 'campus', word: 'certificate',     ph: '/səˈtɪf.ɪ.kət/',         mean: 'Chứng chỉ hoàn thành khóa học',ex: 'Completing the course earns you a digital certificate.' },
    { id: 'v_c41', topic: 'campus', word: 'enrollment',      ph: '/ɪnˈrəʊl.mənt/',         mean: 'Sự đăng ký nhập học / môn học',ex: 'Course enrollment for next semester opens on Monday.' },
    { id: 'v_c42', topic: 'campus', word: 'major',           ph: '/ˈmeɪ.dʒər/',            mean: 'Chuyên ngành chính',         ex: 'Software engineering is a very popular university major.' },
    { id: 'v_c43', topic: 'campus', word: 'minor',           ph: '/ˈmaɪ.nər/',             mean: 'Chuyên ngành phụ',           ex: 'She chose business administration as her minor.' },
    { id: 'v_c44', topic: 'campus', word: 'credit',          ph: '/ˈkred.ɪt/',             mean: 'Tín chỉ môn học',            ex: 'This compulsory English course is worth three credits.' },
    { id: 'v_c45', topic: 'campus', word: 'midterm',         ph: '/ˈmɪd.tɜːm/',            mean: 'Kỳ thi giữa kỳ',             ex: 'Start reviewing early so you don’t panic before midterms.' },
    { id: 'v_c46', topic: 'campus', word: 'retake',          ph: '/ˌriːˈteɪk/',            mean: 'Thi lại / học lại',          ex: 'Students may retake the speaking test once to improve scores.' },
    { id: 'v_c47', topic: 'campus', word: 'roommate',        ph: '/ˈruːm.meɪt/',           mean: 'Bạn cùng phòng',             ex: 'My roommate and I practice English conversation every night.' },
    { id: 'v_c48', topic: 'campus', word: 'volunteer',       ph: '/ˌvɒl.ənˈtɪər/',         mean: 'Tình nguyện viên / làm tình nguyện',ex: 'Over fifty students signed up to volunteer at the book fair.' },

    /* 4. academic (12) */
    { id: 'w1',    topic: 'academic', word: 'curriculum',    ph: '/kəˈrɪk.jə.ləm/',    mean: 'Chương trình đào tạo',          ex: 'The university updated its curriculum this year.' },
    { id: 'w2',    topic: 'academic', word: 'assignment',    ph: '/əˈsaɪn.mənt/',      mean: 'Bài tập được giao',             ex: 'Submit your assignment before the deadline.' },
    { id: 'w4',    topic: 'academic', word: 'plagiarism',    ph: '/ˈpleɪ.dʒər.ɪ.zəm/', mean: 'Đạo văn',                       ex: 'Plagiarism is a serious academic offense.' },
    { id: 'w5',    topic: 'academic', word: 'prerequisite',  ph: '/ˌpriːˈrek.wə.zɪt/', mean: 'Môn học tiên quyết',            ex: 'Calculus is a prerequisite for this engineering course.' },
    { id: 'v_a05', topic: 'academic', word: 'hypothesis',    ph: '/haɪˈpɒθ.ə.sɪs/',    mean: 'Giả thuyết nghiên cứu',         ex: 'The experiment confirmed our initial hypothesis.' },
    { id: 'v_a06', topic: 'academic', word: 'methodology',   ph: '/ˌmeθ.əˈdɒl.ə.dʒi/', mean: 'Phương pháp luận',              ex: 'Describe your research methodology clearly in chapter two.' },
    { id: 'v_a07', topic: 'academic', word: 'empirical',     ph: '/ɪmˈpɪr.ɪ.kəl/',     mean: 'Thực nghiệm, dựa trên quan sát',ex: 'Claims must be supported by empirical evidence.' },
    { id: 'v_a08', topic: 'academic', word: 'citation',      ph: '/saɪˈteɪ.ʃən/',      mean: 'Trích dẫn tài liệu tham khảo',  ex: 'Include proper APA citations for every journal article.' },
    { id: 'v_a09', topic: 'academic', word: 'dissertation',  ph: '/ˌdɪs.əˈteɪ.ʃən/',   mean: 'Luận văn tốt nghiệp',           ex: 'She spent six months writing her master’s dissertation.' },
    { id: 'v_a10', topic: 'academic', word: 'evaluate',      ph: '/ɪˈvæl.ju.eɪt/',     mean: 'Đánh giá, thẩm định',           ex: 'Teachers use a clear rubric to evaluate presentations.' },
    { id: 'v_a11', topic: 'academic', word: 'synthesize',    ph: '/ˈsɪn.θə.saɪz/',     mean: 'Tổng hợp thông tin',            ex: 'A good literature review synthesizes multiple perspectives.' },
    { id: 'v_a12', topic: 'academic', word: 'comprehensive', ph: '/ˌkɒm.prɪˈhen.sɪv/', mean: 'Toàn diện, bao quát',           ex: 'This guide offers a comprehensive overview of English grammar.' },
    { id: 'v_a13', topic: 'academic', word: 'abstract',      ph: '/ˈæb.strækt/',       mean: 'Tóm tắt bài báo khoa học',      ex: 'Read the abstract first to see if the paper fits your topic.' },
    { id: 'v_a14', topic: 'academic', word: 'coherent',      ph: '/kəʊˈhɪə.rənt/',     mean: 'Mạch lạc, chặt chẽ',            ex: 'Use transition words to build a coherent argument.' },
    { id: 'v_a15', topic: 'academic', word: 'peer-reviewed', ph: '/ˌpɪə.rɪˈvjuːd/',    mean: 'Được bình duyệt chuyên môn',    ex: 'Academic essays should cite peer-reviewed journals.' },
    { id: 'v_a16', topic: 'academic', word: 'objective',     ph: '/əbˈdʒek.tɪv/',      mean: 'Khách quan / mục tiêu',         ex: 'Researchers must remain objective when analyzing data.' },
    { id: 'v_a17', topic: 'academic', word: 'analyze',       ph: '/ˈæn.əl.aɪz/',       mean: 'Phân tích chuyên sâu',          ex: 'Students learn to analyze charts in IELTS Writing Task 1.' },
    { id: 'v_a18', topic: 'academic', word: 'interpret',     ph: '/ɪnˈtɜː.prɪt/',      mean: 'Diễn giải, giải thích ý nghĩa', ex: 'How do you interpret the sudden drop in survey scores?' },
    { id: 'v_a19', topic: 'academic', word: 'investigate',   ph: '/ɪnˈves.tɪ.ɡeɪt/',   mean: 'Khảo sát, điều tra nghiên cứu', ex: 'This study investigates how sleep affects memory retention.' },
    { id: 'v_a20', topic: 'academic', word: 'demonstrate',   ph: '/ˈdem.ən.streɪt/',   mean: 'Chứng minh, minh họa rõ',       ex: 'The findings clearly demonstrate the value of daily reading.' },
    { id: 'v_a21', topic: 'academic', word: 'illustrate',    ph: '/ˈɪl.ə.streɪt/',     mean: 'Minh họa bằng ví dụ / hình vẽ', ex: 'Use a real-world example to illustrate your main point.' },
    { id: 'v_a22', topic: 'academic', word: 'emphasize',     ph: '/ˈem.fə.saɪz/',      mean: 'Nhấn mạnh',                     ex: 'Professors always emphasize academic honesty.' },
    { id: 'v_a23', topic: 'academic', word: 'clarify',       ph: '/ˈklær.ɪ.faɪ/',      mean: 'Làm rõ, giải thích thêm',       ex: 'Could you clarify the difference between these two theories?' },
    { id: 'v_a24', topic: 'academic', word: 'justify',       ph: '/ˈdʒʌs.tɪ.faɪ/',     mean: 'Biện minh, đưa lý lẽ bảo vệ',   ex: 'You must justify your conclusion with reliable statistics.' },
    { id: 'v_a25', topic: 'academic', word: 'contradict',    ph: '/ˌkɒn.trəˈdɪkt/',    mean: 'Mâu thuẫn, trái ngược với',     ex: 'New experimental results contradict the older model.' },
    { id: 'v_a26', topic: 'academic', word: 'correlate',     ph: '/ˈkɒr.ə.leɪt/',      mean: 'Có tương quan với nhau',        ex: 'Active recall scores correlate strongly with exam success.' },
    { id: 'v_a27', topic: 'academic', word: 'criteria',      ph: '/kraɪˈtɪə.ri.ə/',    mean: 'Các tiêu chí đánh giá',         ex: 'Check the four grading criteria before submitting your essay.' },
    { id: 'v_a28', topic: 'academic', word: 'framework',     ph: '/ˈfreɪm.wɜːk/',      mean: 'Khung lý thuyết / khung làm việc',ex: 'CEFR provides a clear framework for language proficiency.' },
    { id: 'v_a29', topic: 'academic', word: 'paradigm',      ph: '/ˈpær.ə.daɪm/',      mean: 'Mô hình tư duy chuẩn mực',      ex: 'Cloud computing created a new paradigm in software delivery.' },
    { id: 'v_a30', topic: 'academic', word: 'perspective',   ph: '/pəˈspek.tɪv/',      mean: 'Góc nhìn, quan điểm',           ex: 'Debating teaches you to examine issues from multiple perspectives.' },
    { id: 'v_a31', topic: 'academic', word: 'variable',      ph: '/ˈveə.ri.ə.bəl/',    mean: 'Biến số nghiên cứu',            ex: 'Temperature was the primary control variable in the lab test.' },
    { id: 'v_a32', topic: 'academic', word: 'statistic',     ph: '/stəˈtɪs.tɪk/',      mean: 'Số liệu thống kê',              ex: 'Cite an official statistic to strengthen your introduction.' },
    { id: 'v_a33', topic: 'academic', word: 'survey',        ph: '/ˈsɜː.veɪ/',         mean: 'Cuộc khảo sát ý kiến',          ex: 'Two hundred freshmen completed our learning habits survey.' },
    { id: 'v_a34', topic: 'academic', word: 'questionnaire', ph: '/ˌkwes.tʃəˈneər/',   mean: 'Bảng câu hỏi khảo sát',         ex: 'Keep the questionnaire short so respondents finish it.' },
    { id: 'v_a35', topic: 'academic', word: 'sample',        ph: '/ˈsɑːm.pəl/',        mean: 'Mẫu khảo sát / mẫu thử',        ex: 'A larger sample size reduces random measurement error.' },
    { id: 'v_a36', topic: 'academic', word: 'validity',      ph: '/vəˈlɪd.ə.ti/',      mean: 'Tính hợp lệ, độ giá trị',       ex: 'Independent replication confirmed the validity of the study.' },
    { id: 'v_a37', topic: 'academic', word: 'accuracy',      ph: '/ˈæk.jə.rə.si/',     mean: 'Độ chính xác',                  ex: 'Dictation improves both listening accuracy and spelling.' },
    { id: 'v_a38', topic: 'academic', word: 'conclusion',    ph: '/kənˈkluː.ʒən/',     mean: 'Kết luận',                      ex: 'Summarize your key arguments concisely in the conclusion.' },
    { id: 'v_a39', topic: 'academic', word: 'implication',   ph: '/ˌɪm.plɪˈkeɪ.ʃən/',  mean: 'Hệ quả, hàm ý sâu xa',          ex: 'We discussed the ethical implications of artificial intelligence.' },
    { id: 'v_a40', topic: 'academic', word: 'limitation',    ph: '/ˌlɪm.ɪˈteɪ.ʃən/',   mean: 'Mặt hạn chế (của nghiên cứu)',  ex: 'Every honest paper acknowledges its methodological limitations.' },
    { id: 'v_a41', topic: 'academic', word: 'reference',     ph: '/ˈref.ər.əns/',      mean: 'Tài liệu tham khảo',            ex: 'List all references alphabetically at the end of your report.' },
    { id: 'v_a42', topic: 'academic', word: 'bibliography',  ph: '/ˌbɪb.liˈɒɡ.rə.fi/', mean: 'Danh mục sách & tài liệu trích dẫn',ex: 'Your bibliography must include at least ten recent sources.' },
    { id: 'v_a43', topic: 'academic', word: 'appendix',      ph: '/əˈpen.dɪks/',       mean: 'Phụ lục báo cáo',               ex: 'Raw interview transcripts are provided in Appendix B.' },
    { id: 'v_a44', topic: 'academic', word: 'journal',       ph: '/ˈdʒɜː.nəl/',        mean: 'Tạp chí khoa học chuyên ngành', ex: 'Their paper was accepted by an international linguistics journal.' },
    { id: 'v_a45', topic: 'academic', word: 'manuscript',    ph: '/ˈmæn.jə.skrɪpt/',   mean: 'Bản thảo nghiên cứu',           ex: 'The authors revised their manuscript after reviewer comments.' },
    { id: 'v_a46', topic: 'academic', word: 'revise',        ph: '/rɪˈvaɪz/',          mean: 'Chỉnh sửa bài viết / ôn tập',   ex: 'Always revise your first draft for clarity and flow.' },
    { id: 'v_a47', topic: 'academic', word: 'proofread',     ph: '/ˈpruːf.riːd/',      mean: 'Đọc soát lỗi chính tả & ngữ pháp',ex: 'Proofread your essay carefully before uploading the PDF.' },
    { id: 'v_a48', topic: 'academic', word: 'articulate',    ph: '/ɑːˈtɪk.jə.leɪt/',   mean: 'Diễn đạt rõ ràng, lưu loát',    ex: 'She can articulate complex ideas in simple English.' },

    /* 5. toeic (12) */
    { id: 'w10',   topic: 'toeic', word: 'negotiate',    ph: '/nɪˈɡəʊ.ʃi.eɪt/',    mean: 'Đàm phán, thương lượng',        ex: 'We negotiated a better contract with the supplier.' },
    { id: 'v_b02', topic: 'toeic', word: 'invoice',      ph: '/ˈɪn.vɔɪs/',         mean: 'Hóa đơn thanh toán thương mại', ex: 'Please settle the attached invoice within thirty days.' },
    { id: 'v_b03', topic: 'toeic', word: 'colleague',    ph: '/ˈkɒl.iːɡ/',         mean: 'Đồng nghiệp',                   ex: 'My colleague helped me prepare the quarterly report.' },
    { id: 'v_b04', topic: 'toeic', word: 'promotion',    ph: '/prəˈməʊ.ʃən/',      mean: 'Sự thăng chức / khuyến mãi',    ex: 'She received a well-deserved promotion to team leader.' },
    { id: 'v_b05', topic: 'toeic', word: 'proposal',     ph: '/prəˈpəʊ.zəl/',      mean: 'Bản đề xuất dự án',             ex: 'The board approved our marketing budget proposal.' },
    { id: 'v_b06', topic: 'toeic', word: 'agenda',       ph: '/əˈdʒen.də/',        mean: 'Chương trình nghị sự cuộc họp', ex: 'Cost reduction is the first item on today’s agenda.' },
    { id: 'v_b07', topic: 'toeic', word: 'warranty',     ph: '/ˈwɒr.ən.ti/',       mean: 'Giấy / chế độ bảo hành',        ex: 'The laptop comes with a two-year manufacturer warranty.' },
    { id: 'v_b08', topic: 'toeic', word: 'reimburse',    ph: '/ˌriː.ɪmˈbɜːs/',     mean: 'Hoàn trả chi phí công tác',     ex: 'The company will reimburse your travel expenses.' },
    { id: 'v_b09', topic: 'toeic', word: 'revenue',      ph: '/ˈrev.ən.juː/',      mean: 'Doanh thu',                     ex: 'Online sales increased our annual revenue by twenty percent.' },
    { id: 'v_b10', topic: 'toeic', word: 'headquarters', ph: '/ˌhedˈkwɔː.təz/',    mean: 'Trụ sở chính',                  ex: 'Our corporate headquarters is located in Ho Chi Minh City.' },
    { id: 'v_b11', topic: 'toeic', word: 'collaborate',  ph: '/kəˈlæb.ə.reɪt/',    mean: 'Hợp tác, cộng tác',             ex: 'Designers and engineers collaborate closely on new products.' },
    { id: 'v_b12', topic: 'toeic', word: 'comply',       ph: '/kəmˈplaɪ/',         mean: 'Tuân thủ quy định',             ex: 'All employees must comply with workplace safety regulations.' },
    { id: 'v_b13', topic: 'toeic', word: 'inventory',    ph: '/ˈɪn.vən.tər.i/',    mean: 'Hàng tồn kho, kiểm kê kho',     ex: 'Our warehouse updates its digital inventory every evening.' },
    { id: 'v_b14', topic: 'toeic', word: 'shipment',     ph: '/ˈʃɪp.mənt/',        mean: 'Lô hàng vận chuyển',            ex: 'The office printer shipment will arrive on Thursday.' },
    { id: 'v_b15', topic: 'toeic', word: 'quarterly',    ph: '/ˈkwɔː.təl.i/',      mean: 'Hằng quý (3 tháng một lần)',    ex: 'We review sales targets during our quarterly meeting.' },
    { id: 'v_b16', topic: 'toeic', word: 'applicant',    ph: '/ˈæp.lɪ.kənt/',      mean: 'Ứng viên xin việc',             ex: 'Each shortlisted applicant completed a practical coding test.' },
    { id: 'v_b17', topic: 'toeic', word: 'recruit',      ph: '/rɪˈkruːt/',         mean: 'Tuyển dụng nhân sự',            ex: 'The firm plans to recruit twenty junior engineers this year.' },
    { id: 'v_b18', topic: 'toeic', word: 'candidate',    ph: '/ˈkæn.dɪ.dət/',      mean: 'Ứng viên sáng giá',             ex: 'She is the strongest candidate for the project manager role.' },
    { id: 'v_b19', topic: 'toeic', word: 'resume',       ph: '/ˈrez.juː.meɪ/',     mean: 'Hồ sơ xin việc (CV)',           ex: 'Tailor your resume to highlight measurable achievements.' },
    { id: 'v_b20', topic: 'toeic', word: 'supervisor',   ph: '/ˈsuː.pə.vaɪ.zər/',  mean: 'Người giám sát, quản lý trực tiếp',ex: 'Notify your supervisor if you need sick leave.' },
    { id: 'v_b21', topic: 'toeic', word: 'executive',    ph: '/ɪɡˈzek.jə.tɪv/',    mean: 'Giám đốc / cấp điều hành',      ex: 'Senior executives met to approve the annual strategy.' },
    { id: 'v_b22', topic: 'toeic', word: 'department',   ph: '/dɪˈpɑːt.mənt/',     mean: 'Phòng ban chuyên môn',          ex: 'Contact the human resources department regarding benefits.' },
    { id: 'v_b23', topic: 'toeic', word: 'branch',       ph: '/brɑːntʃ/',          mean: 'Chi nhánh công ty',             ex: 'Our bank opened a new branch in Da Nang.' },
    { id: 'v_b24', topic: 'toeic', word: 'subsidiary',   ph: '/səbˈsɪd.i.ər.i/',   mean: 'Công ty con',                   ex: 'The firm operates a software subsidiary in Singapore.' },
    { id: 'v_b25', topic: 'toeic', word: 'client',       ph: '/ˈklaɪ.ənt/',        mean: 'Khách hàng đối tác',            ex: 'We scheduled a video call with an international client.' },
    { id: 'v_b26', topic: 'toeic', word: 'consumer',     ph: '/kənˈsjuː.mər/',     mean: 'Người tiêu dùng',               ex: 'Modern consumers prefer eco-friendly packaging.' },
    { id: 'v_b27', topic: 'toeic', word: 'supplier',     ph: '/səˈplaɪ.ər/',       mean: 'Nhà cung cấp',                  ex: 'Our primary supplier guaranteed next-day delivery.' },
    { id: 'v_b28', topic: 'toeic', word: 'vendor',       ph: '/ˈven.dər/',         mean: 'Đơn vị bán hàng / nhà phân phối',ex: 'Compare quotes from at least three equipment vendors.' },
    { id: 'v_b29', topic: 'toeic', word: 'retail',       ph: '/ˈriː.teɪl/',        mean: 'Bán lẻ',                        ex: 'She has five years of experience in retail management.' },
    { id: 'v_b30', topic: 'toeic', word: 'wholesale',    ph: '/ˈhəʊl.seɪl/',       mean: 'Bán sỉ, bán buôn',              ex: 'Buying office paper at wholesale prices cuts costs.' },
    { id: 'v_b31', topic: 'toeic', word: 'merchandise',  ph: '/ˈmɜː.tʃən.daɪs/',   mean: 'Hàng hóa kinh doanh',           ex: 'Damaged merchandise can be exchanged within seven days.' },
    { id: 'v_b32', topic: 'toeic', word: 'purchase',     ph: '/ˈpɜː.tʃəs/',        mean: 'Mua hàng / giao dịch mua',      ex: 'Keep your order number as proof of purchase.' },
    { id: 'v_b33', topic: 'toeic', word: 'budget',       ph: '/ˈbʌdʒ.ɪt/',         mean: 'Ngân sách',                     ex: 'The project was completed on time and under budget.' },
    { id: 'v_b34', topic: 'toeic', word: 'expense',      ph: '/ɪkˈspens/',         mean: 'Chi phí phát sinh',             ex: 'Submit receipts for all business travel expenses.' },
    { id: 'v_b35', topic: 'toeic', word: 'profit',       ph: '/ˈprɒf.ɪt/',         mean: 'Lợi nhuận',                     ex: 'Net profit rose by fifteen percent in the fourth quarter.' },
    { id: 'v_b36', topic: 'toeic', word: 'deficit',      ph: '/ˈdef.ɪ.sɪt/',       mean: 'Sự thâm hụt ngân sách',         ex: 'Careful planning helped eliminate the budget deficit.' },
    { id: 'v_b37', topic: 'toeic', word: 'audit',        ph: '/ˈɔː.dɪt/',          mean: 'Kiểm toán tài chính',           ex: 'An external firm conducts our annual financial audit.' },
    { id: 'v_b38', topic: 'toeic', word: 'contract',     ph: '/ˈkɒn.trækt/',       mean: 'Hợp đồng',                      ex: 'Read every page carefully before signing the contract.' },
    { id: 'v_b39', topic: 'toeic', word: 'clause',       ph: '/klɔːz/',            mean: 'Điều khoản hợp đồng',           ex: 'Section four includes a strict confidentiality clause.' },
    { id: 'v_b40', topic: 'toeic', word: 'signature',    ph: '/ˈsɪɡ.nə.tʃər/',     mean: 'Chữ ký xác nhận',               ex: 'Digital signatures speed up document approval.' },
    { id: 'v_b41', topic: 'toeic', word: 'authorize',    ph: '/ˈɔː.θər.aɪz/',      mean: 'Ủy quyền, phê duyệt cho phép',  ex: 'Only the director can authorize payments over ten thousand dollars.' },
    { id: 'v_b42', topic: 'toeic', word: 'postpone',     ph: '/pəʊstˈpəʊn/',       mean: 'Trì hoãn, dời lịch lại',        ex: 'We had to postpone the outdoor event due to heavy rain.' },
    { id: 'v_b43', topic: 'toeic', word: 'reschedule',   ph: '/ˌriːˈʃed.juːl/',    mean: 'Sắp xếp lại lịch hẹn',          ex: 'Could we reschedule Friday’s meeting to Monday morning?' },
    { id: 'v_b44', topic: 'toeic', word: 'confirm',      ph: '/kənˈfɜːm/',         mean: 'Xác nhận chính thức',           ex: 'Please reply to this email to confirm your attendance.' },
    { id: 'v_b45', topic: 'toeic', word: 'delegate',     ph: '/ˈdel.ɪ.ɡeɪt/',      mean: 'Phân công, giao phó công việc', ex: 'Effective leaders know how to delegate tasks clearly.' },
    { id: 'v_b46', topic: 'toeic', word: 'productivity', ph: '/ˌprɒd.ʌkˈtɪv.ə.ti/',mean: 'Năng suất làm việc',            ex: 'Quiet focus blocks significantly boost team productivity.' },
    { id: 'v_b47', topic: 'toeic', word: 'efficiency',   ph: '/ɪˈfɪʃ.ən.si/',      mean: 'Hiệu suất tối ưu',              ex: 'Upgrading warehouse software improved shipping efficiency.' },
    { id: 'v_b48', topic: 'toeic', word: 'strategy',     ph: '/ˈstræt.ə.dʒi/',     mean: 'Chiến lược dài hạn',            ex: 'Our digital marketing strategy attracted thousands of learners.' },

    /* 6. tech (12) */
    { id: 'v_k01', topic: 'tech', word: 'algorithm',     ph: '/ˈæl.ɡə.rɪ.ðəm/',    mean: 'Thuật toán',                    ex: 'The search algorithm ranks pages by relevance and speed.' },
    { id: 'v_k02', topic: 'tech', word: 'encryption',    ph: '/ɪnˈkrɪp.ʃən/',      mean: 'Mã hóa bảo mật dữ liệu',        ex: 'End-to-end encryption protects private messages.' },
    { id: 'v_k03', topic: 'tech', word: 'authenticate',  ph: '/ɔːˈθen.tɪ.keɪt/',   mean: 'Xác thực danh tính',            ex: 'Users must authenticate with a password before logging in.' },
    { id: 'v_k04', topic: 'tech', word: 'scalable',      ph: '/ˈskeɪ.lə.bəl/',     mean: 'Có khả năng mở rộng quy mô',    ex: 'We built a scalable backend that handles millions of requests.' },
    { id: 'v_k05', topic: 'tech', word: 'deployment',    ph: '/dɪˈplɔɪ.mənt/',     mean: 'Triển khai phần mềm lên hệ thống',ex: 'Automated testing runs before every production deployment.' },
    { id: 'v_k06', topic: 'tech', word: 'interface',     ph: '/ˈɪn.tə.feɪs/',      mean: 'Giao diện tương tác',           ex: 'A clean user interface makes learning much more intuitive.' },
    { id: 'v_k07', topic: 'tech', word: 'automation',    ph: '/ˌɔː.təˈmeɪ.ʃən/',   mean: 'Tự động hóa',                   ex: 'Workflow automation saves developers hours of repetitive work.' },
    { id: 'v_k08', topic: 'tech', word: 'vulnerability', ph: '/ˌvʌl.nər.əˈbɪl.ə.ti/',mean: 'Lỗ hổng bảo mật',             ex: 'The latest patch fixed a critical security vulnerability.' },
    { id: 'v_k09', topic: 'tech', word: 'database',      ph: '/ˈdeɪ.tə.beɪs/',     mean: 'Cơ sở dữ liệu',                 ex: 'All student submissions are stored safely in the database.' },
    { id: 'v_k10', topic: 'tech', word: 'latency',       ph: '/ˈleɪ.tən.si/',      mean: 'Độ trễ phản hồi mạng',          ex: 'Low latency is essential for real-time voice recognition.' },
    { id: 'v_k11', topic: 'tech', word: 'bandwidth',     ph: '/ˈbænd.wɪdθ/',       mean: 'Băng thông đường truyền',       ex: 'Streaming high-definition video requires stable bandwidth.' },
    { id: 'v_k12', topic: 'tech', word: 'repository',    ph: '/rɪˈpɒz.ɪ.tər.i/',   mean: 'Kho lưu trữ mã nguồn (Git repo)',ex: 'Push your latest code changes to the team repository.' },
    { id: 'v_k13', topic: 'tech', word: 'responsive',    ph: '/rɪˈspɒn.sɪv/',      mean: 'Tương thích đa màn hình',       ex: 'A responsive layout adapts smoothly to mobile phones.' },
    { id: 'v_k14', topic: 'tech', word: 'refactor',      ph: '/ˌriːˈfæk.tər/',     mean: 'Tái cấu trúc làm sạch mã nguồn',ex: 'We refactored duplicate functions into a shared module.' },
    { id: 'v_k15', topic: 'tech', word: 'prototype',     ph: '/ˈprəʊ.tə.taɪp/',    mean: 'Bản mẫu thử nghiệm',            ex: 'The team tested an interactive prototype with ten students.' },
    { id: 'v_k16', topic: 'tech', word: 'synchronize',   ph: '/ˈsɪŋ.krə.naɪz/',    mean: 'Đồng bộ hóa dữ liệu',           ex: 'Flashcards synchronize automatically with the teacher bank.' },
    { id: 'v_k17', topic: 'tech', word: 'architecture',  ph: '/ˈɑː.kɪ.tek.tʃər/',  mean: 'Kiến trúc hệ thống phần mềm',   ex: 'Modular architecture makes large web apps easy to maintain.' },
    { id: 'v_k18', topic: 'tech', word: 'backend',       ph: '/ˌbækˈend/',         mean: 'Hệ thống xử lý phía máy chủ',   ex: 'The backend validates user tokens and stores quiz scores.' },
    { id: 'v_k19', topic: 'tech', word: 'frontend',      ph: '/ˌfrʌntˈend/',       mean: 'Giao diện phía người dùng',     ex: 'Clean HTML, CSS, and JavaScript power our frontend.' },
    { id: 'v_k20', topic: 'tech', word: 'middleware',    ph: '/ˈmɪd.əl.weər/',     mean: 'Phần mềm trung gian xử lý request',ex: 'Authentication middleware checks permissions on every route.' },
    { id: 'v_k21', topic: 'tech', word: 'compiler',      ph: '/kəmˈpaɪ.lər/',      mean: 'Trình biên dịch mã nguồn',      ex: 'The compiler caught a type mismatch before runtime.' },
    { id: 'v_k22', topic: 'tech', word: 'debug',         ph: '/ˌdiːˈbʌɡ/',         mean: 'Gỡ lỗi chương trình',           ex: 'Browser developer tools help you debug layout issues fast.' },
    { id: 'v_k23', topic: 'tech', word: 'syntax',        ph: '/ˈsɪn.tæks/',        mean: 'Cú pháp câu lệnh',              ex: 'A missing closing bracket caused a JavaScript syntax error.' },
    { id: 'v_k24', topic: 'tech', word: 'parameter',     ph: '/pəˈræm.ɪ.tər/',     mean: 'Tham số truyền vào hàm',        ex: 'Pass the playback speed as the second function parameter.' },
    { id: 'v_k25', topic: 'tech', word: 'iteration',     ph: '/ˌɪt.ərˈeɪ.ʃən/',    mean: 'Vòng lặp / chu kỳ phát triển',  ex: 'Each two-week sprint iteration delivers a working feature.' },
    { id: 'v_k26', topic: 'tech', word: 'recursion',     ph: '/rɪˈkɜː.ʃən/',       mean: 'Đệ quy trong lập trình',        ex: 'Tree traversal algorithms often use recursion.' },
    { id: 'v_k27', topic: 'tech', word: 'endpoint',      ph: '/ˈend.pɔɪnt/',       mean: 'Điểm cuối kết nối API',         ex: 'Send a POST request to the submissions API endpoint.' },
    { id: 'v_k28', topic: 'tech', word: 'payload',       ph: '/ˈpeɪ.ləʊd/',        mean: 'Gói dữ liệu truyền tải',        ex: 'Keep the JSON payload compact to speed up mobile loads.' },
    { id: 'v_k29', topic: 'tech', word: 'cache',         ph: '/kæʃ/',              mean: 'Bộ nhớ đệm tăng tốc',           ex: 'Caching static stylesheets reduces server load dramatically.' },
    { id: 'v_k30', topic: 'tech', word: 'server',        ph: '/ˈsɜː.vər/',         mean: 'Máy chủ',                       ex: 'The production server achieved ninety-nine percent uptime.' },
    { id: 'v_k31', topic: 'tech', word: 'cloud',         ph: '/klaʊd/',            mean: 'Điện toán đám mây',             ex: 'Storing backups in the cloud prevents local data loss.' },
    { id: 'v_k32', topic: 'tech', word: 'container',     ph: '/kənˈteɪ.nər/',      mean: 'Môi trường đóng gói ứng dụng',  ex: 'Docker containers ensure consistent builds across machines.' },
    { id: 'v_k33', topic: 'tech', word: 'firewall',      ph: '/ˈfaɪə.wɔːl/',       mean: 'Tường lửa bảo vệ mạng',         ex: 'A strict firewall blocks unauthorized external traffic.' },
    { id: 'v_k34', topic: 'tech', word: 'malware',       ph: '/ˈmæl.weər/',        mean: 'Phần mềm độc hại',              ex: 'Never open suspicious email attachments containing malware.' },
    { id: 'v_k35', topic: 'tech', word: 'backup',        ph: '/ˈbæk.ʌp/',          mean: 'Bản sao lưu dự phòng',          ex: 'Schedule an automated database backup every midnight.' },
    { id: 'v_k36', topic: 'tech', word: 'restore',       ph: '/rɪˈstɔːr/',         mean: 'Khôi phục dữ liệu',             ex: 'You can restore deleted vocabulary items with one click.' },
    { id: 'v_k37', topic: 'tech', word: 'analytics',     ph: '/ˌæn.əˈlɪt.ɪks/',    mean: 'Phân tích dữ liệu chuyên sâu',  ex: 'Learning analytics show which words students miss most.' },
    { id: 'v_k38', topic: 'tech', word: 'dataset',       ph: '/ˈdeɪ.tə.set/',      mean: 'Tập dữ liệu huấn luyện',        ex: 'Clean any noisy labels before training on the dataset.' },
    { id: 'v_k39', topic: 'tech', word: 'neural network',ph: '/ˈnjʊə.rəl ˈnet.wɜːk/',mean: 'Mạng nơ-ron nhân tạo',        ex: 'Modern speech recognition relies on deep neural networks.' },
    { id: 'v_k40', topic: 'tech', word: 'prompt',        ph: '/prɒmpt/',           mean: 'Câu lệnh / lời nhắc cho AI',    ex: 'Writing a specific prompt produces much more accurate answers.' },
    { id: 'v_k41', topic: 'tech', word: 'optimize',      ph: '/ˈɒp.tɪ.maɪz/',      mean: 'Tối ưu hóa hiệu năng',          ex: 'We compressed images to optimize page rendering speed.' },
    { id: 'v_k42', topic: 'tech', word: 'benchmark',     ph: '/ˈbentʃ.mɑːk/',      mean: 'Đo kiểm hiệu năng chuẩn',       ex: 'Run a benchmark test to compare the two sorting methods.' },
    { id: 'v_k43', topic: 'tech', word: 'compatibility', ph: '/kəmˌpæt.əˈbɪl.ə.ti/',mean: 'Khả năng tương thích',         ex: 'Test browser compatibility on Chrome, Edge, and Safari.' },
    { id: 'v_k44', topic: 'tech', word: 'open-source',   ph: '/ˌəʊ.pənˈsɔːs/',     mean: 'Mã nguồn mở',                   ex: 'Contributing to open-source projects builds great teamwork skills.' },
    { id: 'v_k45', topic: 'tech', word: 'versioning',    ph: '/ˈvɜː.ʒən.ɪŋ/',      mean: 'Quản lý phiên bản',             ex: 'Semantic versioning helps developers track breaking changes.' },
    { id: 'v_k46', topic: 'tech', word: 'documentation', ph: '/ˌdɒk.jə.menˈteɪ.ʃən/',mean: 'Tài liệu hướng dẫn kỹ thuật', ex: 'Clear API documentation saves hours of onboarding time.' },
    { id: 'v_k47', topic: 'tech', word: 'dashboard',     ph: '/ˈdæʃ.bɔːd/',        mean: 'Bảng điều khiển tổng quan',     ex: 'Admins monitor active learners from the analytics dashboard.' },
    { id: 'v_k48', topic: 'tech', word: 'workflow',      ph: '/ˈwɜːk.fləʊ/',       mean: 'Luồng quy trình làm việc',      ex: 'Keyboard shortcuts streamline your daily coding workflow.' },

    /* 7. ielts (12) */
    { id: 'w6',    topic: 'ielts', word: 'resilient',      ph: '/rɪˈzɪl.i.ənt/',         mean: 'Kiên cường, có sức chống chịu', ex: 'Communities need resilient infrastructure against storms.' },
    { id: 'v_i02', topic: 'ielts', word: 'sustainable',    ph: '/səˈsteɪ.nə.bəl/',       mean: 'Bền vững, thân thiện dài hạn',  ex: 'Solar energy is a clean and sustainable power source.' },
    { id: 'v_i03', topic: 'ielts', word: 'biodiversity',   ph: '/ˌbaɪ.əʊ.daɪˈvɜː.sə.ti/',mean: 'Đa dạng sinh học',              ex: 'Tropical forests protect rich global biodiversity.' },
    { id: 'v_i04', topic: 'ielts', word: 'renewable',      ph: '/rɪˈnjuː.ə.bəl/',        mean: 'Có thể tái tạo được',           ex: 'Many countries invest heavily in renewable wind energy.' },
    { id: 'v_i05', topic: 'ielts', word: 'urbanization',   ph: '/ˌɜː.bən.aɪˈzeɪ.ʃən/',   mean: 'Quá trình đô thị hóa',          ex: 'Rapid urbanization creates high demand for public transit.' },
    { id: 'v_i06', topic: 'ielts', word: 'mitigate',       ph: '/ˈmɪt.ɪ.ɡeɪt/',          mean: 'Giảm thiểu tác động xấu',       ex: 'Planting urban trees helps mitigate extreme summer heat.' },
    { id: 'v_i07', topic: 'ielts', word: 'sedentary',      ph: '/ˈsed.ən.tər.i/',        mean: 'Ít vận động, ngồi nhiều',       ex: 'A sedentary lifestyle increases the risk of back pain.' },
    { id: 'v_i08', topic: 'ielts', word: 'emission',       ph: '/iˈmɪʃ.ən/',             mean: 'Khí thải phát tán ra môi trường',ex: 'Electric buses significantly reduce carbon emissions.' },
    { id: 'v_i09', topic: 'ielts', word: 'conservation',   ph: '/ˌkɒn.səˈveɪ.ʃən/',      mean: 'Sự bảo tồn thiên nhiên',        ex: 'Water conservation is crucial during dry seasons.' },
    { id: 'v_i10', topic: 'ielts', word: 'infrastructure', ph: '/ˈɪn.frəˌstrʌk.tʃər/',   mean: 'Cơ sở hạ tầng',                 ex: 'Modern digital infrastructure supports online education.' },
    { id: 'v_i11', topic: 'ielts', word: 'indispensable',  ph: '/ˌɪn.dɪˈspen.sə.bəl/',   mean: 'Không thể thiếu được',          ex: 'Critical thinking is an indispensable skill at university.' },
    { id: 'v_i12', topic: 'ielts', word: 'inequality',     ph: '/ˌɪn.ɪˈkwɒl.ə.ti/',      mean: 'Sự bất bình đẳng',              ex: 'Free scholarships help narrow educational inequality.' },
    { id: 'v_i13', topic: 'ielts', word: 'phenomenon',     ph: '/fəˈnɒm.ɪ.nən/',         mean: 'Hiện tượng (tự nhiên / xã hội)',ex: 'The urban heat island is a well-documented phenomenon.' },
    { id: 'v_i14', topic: 'ielts', word: 'incentive',      ph: '/ɪnˈsen.tɪv/',           mean: 'Sự khích lệ, chính sách ưu đãi',ex: 'Tax incentives encourage companies to install green roofs.' },
    { id: 'v_i15', topic: 'ielts', word: 'detrimental',    ph: '/ˌdet.rɪˈmen.təl/',      mean: 'Có hại, gây bất lợi',           ex: 'Sleep deprivation is detrimental to academic performance.' },
    { id: 'v_i16', topic: 'ielts', word: 'feasible',       ph: '/ˈfiː.zə.bəl/',          mean: 'Khả thi, thực hiện được',       ex: 'Solar-powered street lighting is economically feasible.' },
    { id: 'v_i17', topic: 'ielts', word: 'ecosystem',      ph: '/ˈiː.kəʊˌsɪs.təm/',      mean: 'Hệ sinh thái',                  ex: 'Coral reefs support a fragile marine ecosystem.' },
    { id: 'v_i18', topic: 'ielts', word: 'deforestation',  ph: '/diːˌfɒr.ɪˈsteɪ.ʃən/',   mean: 'Nạn phá rừng',                  ex: 'Strict laws are needed to halt tropical deforestation.' },
    { id: 'v_i19', topic: 'ielts', word: 'drought',        ph: '/draʊt/',                mean: 'Hạn hán kéo dài',               ex: 'Farmers adopted drip irrigation to survive severe drought.' },
    { id: 'v_i20', topic: 'ielts', word: 'erosion',        ph: '/ɪˈrəʊ.ʒən/',            mean: 'Sự xói mòn đất / bờ biển',      ex: 'Mangrove forests protect coastal villages from soil erosion.' },
    { id: 'v_i21', topic: 'ielts', word: 'contamination',  ph: '/kənˌtæm.ɪˈneɪ.ʃən/',    mean: 'Sự ô nhiễm, nhiễm bẩn',         ex: 'Filters prevent heavy-metal contamination in drinking water.' },
    { id: 'v_i22', topic: 'ielts', word: 'recycling',      ph: '/ˌriːˈsaɪ.klɪŋ/',        mean: 'Tái chế rác thải',              ex: 'Sorting paper and plastic improves municipal recycling rates.' },
    { id: 'v_i23', topic: 'ielts', word: 'biodegradable',  ph: '/ˌbaɪ.əʊ.dɪˈɡreɪ.də.bəl/',mean: 'Tự phân hủy sinh học',         ex: 'Cafés are switching to biodegradable paper straws.' },
    { id: 'v_i24', topic: 'ielts', word: 'footprint',      ph: '/ˈfʊt.prɪnt/',           mean: 'Dấu chân sinh thái / lượng phát thải',ex: 'Cycling to work lowers your personal carbon footprint.' },
    { id: 'v_i25', topic: 'ielts', word: 'demographic',    ph: '/ˌdem.əˈɡræf.ɪk/',       mean: 'Thuộc về nhân khẩu học',        ex: 'Healthcare systems must adapt to demographic shifts.' },
    { id: 'v_i26', topic: 'ielts', word: 'migration',      ph: '/maɪˈɡreɪ.ʃən/',         mean: 'Sự di cư, dịch chuyển dân cư',  ex: 'Rural-to-urban migration reshaped major Asian cities.' },
    { id: 'v_i27', topic: 'ielts', word: 'diversity',      ph: '/daɪˈvɜː.sə.ti/',        mean: 'Sự đa dạng văn hóa / quan điểm',ex: 'Cultural diversity enriches university classroom debates.' },
    { id: 'v_i28', topic: 'ielts', word: 'heritage',       ph: '/ˈher.ɪ.tɪdʒ/',          mean: 'Di sản văn hóa',                ex: 'Hoi An Ancient Town is a cherished world heritage site.' },
    { id: 'v_i29', topic: 'ielts', word: 'globalization',  ph: '/ˌɡləʊ.bəl.aɪˈzeɪ.ʃən/', mean: 'Toàn cầu hóa',                  ex: 'Globalization made English an essential international bridge.' },
    { id: 'v_i30', topic: 'ielts', word: 'prosperity',     ph: '/prɒsˈper.ə.ti/',        mean: 'Sự thịnh vượng, phồn vinh',     ex: 'Quality education lays the foundation for economic prosperity.' },
    { id: 'v_i31', topic: 'ielts', word: 'inflation',      ph: '/ɪnˈfleɪ.ʃən/',          mean: 'Lạm phát kinh tế',              ex: 'Rising food prices reflect higher annual inflation.' },
    { id: 'v_i32', topic: 'ielts', word: 'subsidy',        ph: '/ˈsʌb.sɪ.di/',           mean: 'Khoản trợ cấp của nhà nước',    ex: 'Government subsidies make public buses affordable for students.' },
    { id: 'v_i33', topic: 'ielts', word: 'legislation',    ph: '/ˌledʒ.ɪsˈleɪ.ʃən/',     mean: 'Hệ thống luật pháp ban hành',   ex: 'New environmental legislation limits single-use plastics.' },
    { id: 'v_i34', topic: 'ielts', word: 'regulation',     ph: '/ˌreɡ.jəˈleɪ.ʃən/',      mean: 'Quy định quản lý',              ex: 'Strict safety regulations protect construction workers.' },
    { id: 'v_i35', topic: 'ielts', word: 'ethics',         ph: '/ˈeθ.ɪks/',              mean: 'Đạo đức nghề nghiệp / xã hội',  ex: 'Medical students must complete a course in research ethics.' },
    { id: 'v_i36', topic: 'ielts', word: 'literacy',       ph: '/ˈlɪt.ər.ə.si/',         mean: 'Trình độ biết chữ / hiểu biết số',ex: 'Digital literacy helps citizens spot fake news online.' },
    { id: 'v_i37', topic: 'ielts', word: 'innovation',     ph: '/ˌɪn.əˈveɪ.ʃən/',        mean: 'Sự đổi mới sáng tạo',           ex: 'Technological innovation transformed renewable energy storage.' },
    { id: 'v_i38', topic: 'ielts', word: 'breakthrough',   ph: '/ˈbreɪk.θruː/',          mean: 'Bước đột phá khoa học',         ex: 'Scientists announced a major breakthrough in vaccine design.' },
    { id: 'v_i39', topic: 'ielts', word: 'controversy',    ph: '/ˈkɒn.trə.vɜː.si/',      mean: 'Cuộc tranh cãi đa chiều',       ex: 'AI-generated art sparked intense debate and controversy.' },
    { id: 'v_i40', topic: 'ielts', word: 'consensus',      ph: '/kənˈsen.səs/',          mean: 'Sự đồng thuận chung',           ex: 'There is broad scientific consensus on climate warming.' },
    { id: 'v_i41', topic: 'ielts', word: 'inevitable',     ph: '/ɪˈnev.ɪ.tə.bəl/',       mean: 'Tất yếu, không thể tránh khỏi', ex: 'Mistakes are an inevitable part of learning a new language.' },
    { id: 'v_i42', topic: 'ielts', word: 'unprecedented',  ph: '/ʌnˈpres.ɪ.den.tɪd/',    mean: 'Chưa từng có tiền lệ',          ex: 'Online learning grew at an unprecedented pace.' },
    { id: 'v_i43', topic: 'ielts', word: 'vulnerable',     ph: '/ˈvʌl.nər.ə.bəl/',       mean: 'Dễ bị tổn thương',              ex: 'Low-lying islands are highly vulnerable to rising sea levels.' },
    { id: 'v_i44', topic: 'ielts', word: 'abundant',       ph: '/əˈbʌn.dənt/',           mean: 'Dồi dào, phong phú',            ex: 'Vietnam enjoys abundant sunshine for solar power.' },
    { id: 'v_i45', topic: 'ielts', word: 'scarce',         ph: '/skeəs/',                mean: 'Khan hiếm',                     ex: 'Clean freshwater is becoming scarce in arid regions.' },
    { id: 'v_i46', topic: 'ielts', word: 'deteriorate',    ph: '/dɪˈtɪə.ri.ə.reɪt/',     mean: 'Xuống cấp, xấu đi',             ex: 'Air quality tends to deteriorate during dry winter days.' },
    { id: 'v_i47', topic: 'ielts', word: 'flourish',       ph: '/ˈflʌr.ɪʃ/',             mean: 'Phát triển rực rỡ, hưng thịnh', ex: 'Small book cafés flourish near university districts.' },
    { id: 'v_i48', topic: 'ielts', word: 'advocate',       ph: '/ˈæd.və.keɪt/',          mean: 'Ủng hộ, lên tiếng bảo vệ',      ex: 'Urban planners advocate wider bike lanes across the city.' },

    /* 8. idioms (12) */
    { id: 'v_p01', topic: 'idioms', word: 'figure out',            ph: '/ˈfɪɡ.ər aʊt/',            mean: 'Tìm ra cách giải quyết, hiểu ra', ex: 'We finally figured out how to fix the audio bug.' },
    { id: 'v_p02', topic: 'idioms', word: 'catch up on',           ph: '/kætʃ ʌp ɒn/',             mean: 'Làm bù, học bù phần còn thiếu',   ex: 'I used the weekend to catch up on my English reading.' },
    { id: 'v_p03', topic: 'idioms', word: 'come up with',          ph: '/kʌm ʌp wɪð/',             mean: 'Nảy ra ý tưởng, đề xuất giải pháp',ex: 'Our team came up with a creative project design.' },
    { id: 'v_p04', topic: 'idioms', word: 'keep up with',          ph: '/kiːp ʌp wɪð/',            mean: 'Bắt kịp tiến độ, theo kịp',       ex: 'Daily practice helps me keep up with native speakers.' },
    { id: 'v_p05', topic: 'idioms', word: 'break the ice',         ph: '/breɪk ðə aɪs/',           mean: 'Phá tan bầu không khí ngại ngùng', ex: 'The teacher played a quick game to break the ice.' },
    { id: 'v_p06', topic: 'idioms', word: 'on the same page',      ph: '/ɒn ðə seɪm peɪdʒ/',       mean: 'Đồng thuận, hiểu thống nhất với nhau',ex: 'Let’s review the plan so everyone is on the same page.' },
    { id: 'v_p07', topic: 'idioms', word: 'hit the books',         ph: '/hɪt ðə bʊks/',            mean: 'Tập trung ôn bài chăm chỉ',       ex: 'Final exams start next week, so it’s time to hit the books.' },
    { id: 'v_p08', topic: 'idioms', word: 'piece of cake',         ph: '/piːs əv keɪk/',           mean: 'Dễ như ăn kẹo, rất dễ dàng',      ex: 'After ten hours of revision, the quiz was a piece of cake.' },
    { id: 'v_p09', topic: 'idioms', word: 'think outside the box', ph: '/θɪŋk aʊtˈsaɪd ðə bɒks/',  mean: 'Tư duy đột phá, sáng tạo khác biệt',ex: 'Engineers often think outside the box to solve tough problems.' },
    { id: 'v_p10', topic: 'idioms', word: 'pros and cons',         ph: '/prəʊz ænd kɒnz/',         mean: 'Ưu điểm và nhược điểm',           ex: 'We weighed the pros and cons before choosing a framework.' },
    { id: 'v_p11', topic: 'idioms', word: 'in the long run',       ph: '/ɪn ðə lɒŋ rʌn/',          mean: 'Về lâu về dài',                   ex: 'Learning phonetic symbols saves time in the long run.' },
    { id: 'v_p12', topic: 'idioms', word: 'call it a day',         ph: '/kɔːl ɪt ə deɪ/',          mean: 'Tạm nghỉ, kết thúc buổi làm việc', ex: 'We finished all fifteen tasks, so let’s call it a day.' },
    { id: 'v_p13', topic: 'idioms', word: 'go the extra mile',     ph: '/ɡəʊ ðə ˈek.strə maɪl/',   mean: 'Nỗ lực vượt mong đợi',            ex: 'Our study group went the extra mile to polish the slides.' },
    { id: 'v_p14', topic: 'idioms', word: 'get the hang of',       ph: '/ɡet ðə hæŋ əv/',          mean: 'Nắm được cách làm, quen tay',     ex: 'Once you get the hang of shadowing, speaking feels natural.' },
    { id: 'v_p15', topic: 'idioms', word: 'blessing in disguise',  ph: '/ˈbles.ɪŋ ɪn dɪsˈɡaɪz/',   mean: 'Trong cái rủi có cái may',        ex: 'That tough mock test turned out to be a blessing in disguise.' },
    { id: 'v_p16', topic: 'idioms', word: 'brush up on',           ph: '/brʌʃ ʌp ɒn/',             mean: 'Ôn lại nhanh kiến thức cũ',       ex: 'I need to brush up on my listening skills before the exam.' },
    { id: 'v_p17', topic: 'idioms', word: 'look forward to',       ph: '/lʊk ˈfɔː.wəd tuː/',       mean: 'Mong đợi, háo hức chờ đón',       ex: 'I look forward to hearing from you soon.' },
    { id: 'v_p18', topic: 'idioms', word: 'run out of',            ph: '/rʌn aʊt əv/',             mean: 'Cạn kiệt, hết sạch',              ex: 'We ran out of printer paper right before the meeting.' },
    { id: 'v_p19', topic: 'idioms', word: 'put off',               ph: '/pʊt ɒf/',                 mean: 'Trì hoãn, để lại sau',            ex: 'Never put off until tomorrow what you can finish today.' },
    { id: 'v_p20', topic: 'idioms', word: 'turn down',             ph: '/tɜːn daʊn/',              mean: 'Từ chối lời mời / vặn nhỏ âm',    ex: 'Could you turn down the music while I study?' },
    { id: 'v_p21', topic: 'idioms', word: 'bring up',              ph: '/brɪŋ ʌp/',                mean: 'Đề cập tới một chủ đề',           ex: 'She brought up a great point during the seminar.' },
    { id: 'v_p22', topic: 'idioms', word: 'carry out',             ph: '/ˈkær.i aʊt/',             mean: 'Tiến hành, thực hiện (nghiên cứu)',ex: 'Scientists carried out three experiments to test the drug.' },
    { id: 'v_p23', topic: 'idioms', word: 'point out',             ph: '/pɔɪnt aʊt/',              mean: 'Chỉ ra, lưu ý cho thấy',          ex: 'My partner pointed out a small typo on slide four.' },
    { id: 'v_p24', topic: 'idioms', word: 'set up',                ph: '/set ʌp/',                 mean: 'Thiết lập, thành lập',            ex: 'It took five minutes to set up the recording microphone.' },
    { id: 'v_p25', topic: 'idioms', word: 'take over',             ph: '/teɪk ˈəʊ.vər/',           mean: 'Tiếp quản, đảm nhận thay',        ex: 'Lan will take over as club president next semester.' },
    { id: 'v_p26', topic: 'idioms', word: 'work out',              ph: '/wɜːk aʊt/',               mean: 'Tập thể hình / tìm ra lời giải',  ex: 'Everything worked out smoothly in the end.' },
    { id: 'v_p27', topic: 'idioms', word: 'back up',               ph: '/bæk ʌp/',                 mean: 'Sao lưu dữ liệu / hỗ trợ bảo vệ', ex: 'Always back up your thesis files to an external drive.' },
    { id: 'v_p28', topic: 'idioms', word: 'drop out',              ph: '/drɒp aʊt/',               mean: 'Bỏ học / rút lui giữa chừng',     ex: 'Mentorship programs help struggling students avoid dropping out.' },
    { id: 'v_p29', topic: 'idioms', word: 'fill out',              ph: '/fɪl aʊt/',                mean: 'Điền đầy đủ vào biểu mẫu',        ex: 'Please fill out this registration form in capital letters.' },
    { id: 'v_p30', topic: 'idioms', word: 'hand in',               ph: '/hænd ɪn/',                mean: 'Nộp bài tập cho giáo viên',       ex: 'Remember to hand in your lab report before Friday.' },
    { id: 'v_p31', topic: 'idioms', word: 'look up',               ph: '/lʊk ʌp/',                 mean: 'Tra cứu thông tin / từ điển',     ex: 'Look up unfamiliar pronunciation in an IPA dictionary.' },
    { id: 'v_p32', topic: 'idioms', word: 'make up for',           ph: '/meɪk ʌp fɔːr/',           mean: 'Đền bù, bù đắp lại',              ex: 'Hard work can make up for a lack of early experience.' },
    { id: 'v_p33', topic: 'idioms', word: 'once in a blue moon',   ph: '/wʌns ɪn ə bluː muːn/',    mean: 'Hiếm khi, năm thì mười họa',      ex: 'It snows in northern mountains only once in a blue moon.' },
    { id: 'v_p34', topic: 'idioms', word: 'under the weather',     ph: '/ˈʌn.də ðə ˈweð.ər/',      mean: 'Cảm thấy mệt, hơi ốm trong người', ex: 'I felt a bit under the weather, so I went to bed early.' },
    { id: 'v_p35', topic: 'idioms', word: 'cost an arm and a leg', ph: '/kɒst ən ɑːm ænd ə leɡ/',  mean: 'Đắt đỏ, tốn rất nhiều tiền',      ex: 'Last-minute airfare during holidays costs an arm and a leg.' },
    { id: 'v_p36', topic: 'idioms', word: 'burn the midnight oil', ph: '/bɜːn ðə ˈmɪd.naɪt ɔɪl/',  mean: 'Thức khuya học tập / làm việc',   ex: 'We burned the midnight oil to finish our team demo.' },
    { id: 'v_p37', topic: 'idioms', word: 'cut corners',           ph: '/kʌt ˈkɔː.nəz/',           mean: 'Làm ẩu, đốt cháy giai đoạn',      ex: 'Never cut corners when testing security features.' },
    { id: 'v_p38', topic: 'idioms', word: 'get cold feet',         ph: '/ɡet kəʊld fiːt/',         mean: 'Chùn bước, lo lắng phút chót',    ex: 'He got cold feet right before stepping onto the stage.' },
    { id: 'v_p39', topic: 'idioms', word: 'hit the nail on the head', ph: '/hɪt ðə neɪl ɒn ðə hed/', mean: 'Nói trúng phóc trọng tâm vấn đề', ex: 'Your analysis of the listening error hit the nail on the head.' },
    { id: 'v_p40', topic: 'idioms', word: 'keep an eye on',        ph: '/kiːp ən aɪ ɒn/',          mean: 'Để mắt trông chừng, theo dõi sát',ex: 'Could you keep an eye on my laptop while I order coffee?' },
    { id: 'v_p41', topic: 'idioms', word: 'learn by heart',        ph: '/lɜːn baɪ hɑːt/',          mean: 'Học thuộc lòng',                  ex: 'Learn whole example sentences by heart instead of single words.' },
    { id: 'v_p42', topic: 'idioms', word: 'make ends meet',        ph: '/meɪk endz miːt/',         mean: 'Xoay xở đủ trang trải cuộc sống', ex: 'A part-time tutoring job helps him make ends meet.' },
    { id: 'v_p43', topic: 'idioms', word: 'pull yourself together',ph: '/pʊl jɔːˈself təˈɡeð.ər/', mean: 'Lấy lại bình tĩnh',               ex: 'She took a deep breath, pulled herself together, and spoke clearly.' },
    { id: 'v_p44', topic: 'idioms', word: 'rule of thumb',         ph: '/ruːl əv θʌm/',            mean: 'Nguyên tắc kinh nghiệm thực tế',  ex: 'As a rule of thumb, review new flashcards within twenty-four hours.' },
    { id: 'v_p45', topic: 'idioms', word: 'second nature',         ph: '/ˌsek.ənd ˈneɪ.tʃər/',     mean: 'Thói quen phản xạ tự nhiên',      ex: 'With daily shadowing, English intonation becomes second nature.' },
    { id: 'v_p46', topic: 'idioms', word: 'speak your mind',       ph: '/spiːk jɔːr maɪnd/',       mean: 'Bày tỏ thẳng thắn suy nghĩ',      ex: 'Feel free to speak your mind during our brainstorming session.' },
    { id: 'v_p47', topic: 'idioms', word: 'up in the air',         ph: '/ʌp ɪn ðə eər/',           mean: 'Chưa ngã ngũ, còn bỏ ngỏ',        ex: 'Our summer trip plans are still up in the air.' },
    { id: 'v_p48', topic: 'idioms', word: 'step by step',          ph: '/step baɪ step/',          mean: 'Từng bước vững chắc',             ex: 'Master eight words at a time and improve step by step.' }
  ].map((item, idx) => Object.assign({}, item, { ts: baseTs + idx * 120000 }));
})(typeof window !== 'undefined' ? window : globalThis);


/* ============================================================
   MODULE 5: FLASHCARD LẬT THEO ĐỢT 8 TỪ/LẦN (128+ từ · xong 8 từ hiện 8 từ mới)
   ============================================================ */
(function (global) {
  'use strict';

  const card = document.getElementById('fcCard');
  if (!card) return;

  const BATCH_SIZE = 8;
  const MARKS_KEY = 'fs-fc-marks-v1';
  const DECK_PREF_KEY = 'fs-fc-deck-v1';
  const BATCH_MAP_KEY = 'fs-fc-batch-map-v1';
  const VKEY = 'fs-vocab-v1';
  const TOPICS = global.FLASH_VOCAB_TOPICS || {};

  let marks = {};
  try { marks = JSON.parse(global.localStorage.getItem(MARKS_KEY)) || {}; } catch { marks = {}; }

  let batchMap = {};
  try { batchMap = JSON.parse(global.localStorage.getItem(BATCH_MAP_KEY)) || {}; } catch { batchMap = {}; }

  let allCards = [];
  let activeDeck = [];
  let selectedTopic = global.localStorage.getItem(DECK_PREF_KEY) || 'all';

  /* Danh sách chỉ số đang học theo từng đợt 8 từ */
  let filteredPool = [];
  let currentBatch = [];
  let batchIdx = 0;
  let totalBatches = 1;
  let pos = 0;
  let markedInRound = new Set();
  let onlyUnknown = false;

  const deckSelect     = document.getElementById('fcDeckSelect');
  const deckTitleEl    = document.getElementById('fcDeckTitle');
  const topicBadgeEl   = document.getElementById('fcTopicBadge');
  const btnSpeakWord   = document.getElementById('btnSpeakWord');
  const btnShuffleDeck = document.getElementById('btnShuffleDeck');
  const btnNextBatch   = document.getElementById('btnNextBatch');
  const elWord         = document.getElementById('fcWord');
  const elPh           = document.getElementById('fcPhonetic');
  const elMeaning      = document.getElementById('fcMeaning');
  const elExample      = document.getElementById('fcExample');
  const elStep         = document.getElementById('fcStep');
  const elBar          = document.getElementById('fcBar');
  const elMarkTag      = document.getElementById('fcMarkTag');
  const elKnown        = document.getElementById('countKnown');
  const elUnknown      = document.getElementById('countUnknown');
  const elLeft         = document.getElementById('countLeft');
  const btnPrev        = document.getElementById('btnPrev');
  const btnFlip        = document.getElementById('btnFlip');
  const btnNext        = document.getElementById('btnNext');
  const btnKnown       = document.getElementById('btnKnown');
  const btnUnknown     = document.getElementById('btnUnknown');
  const chkOnlyUnknown = document.getElementById('onlyUnknown');
  const btnReset       = document.getElementById('btnResetMarks');
  const emptyBox       = document.getElementById('fcEmpty');
  const stageBox       = document.getElementById('fcStage');

  function saveMarks() {
    try { global.localStorage.setItem(MARKS_KEY, JSON.stringify(marks)); } catch {}
  }

  function saveBatchMap() {
    try { global.localStorage.setItem(BATCH_MAP_KEY, JSON.stringify(batchMap)); } catch {}
  }

  function loadAllCards() {
    const map = new Map();
    (global.FLASH_RICH_VOCAB || []).forEach(w => {
      map.set(w.word.toLowerCase(), {
        w: w.word,
        ph: w.ph || '',
        m: w.mean || '',
        ex: w.ex || '',
        topic: w.topic || 'academic'
      });
    });

    /* Gộp thêm bất kỳ từ mới nào Giảng viên đã thêm vào fs-vocab-v1 */
    try {
      const raw = JSON.parse(global.localStorage.getItem(VKEY));
      if (Array.isArray(raw)) {
        raw.forEach(item => {
          const word = String(item.word || '').trim();
          if (!word) return;
          map.set(word.toLowerCase(), {
            w: word,
            ph: item.ph || item.phonetic || '',
            m: item.mean || item.meaning || '',
            ex: item.ex || item.example || '',
            topic: TOPICS[item.topic] ? item.topic : 'academic'
          });
        });
      }
    } catch {}

    allCards = Array.from(map.values());
  }

  function populateDeckSelector() {
    if (!deckSelect) return;
    deckSelect.textContent = '';

    const allOpt = document.createElement('option');
    allOpt.value = 'all';
    allOpt.textContent = '🌟 Tất cả chủ đề (' + allCards.length + ' từ)';
    deckSelect.appendChild(allOpt);

    Object.keys(TOPICS).forEach(key => {
      const count = allCards.filter(c => c.topic === key).length;
      if (!count) return;
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = TOPICS[key].label + ' (' + count + ' từ)';
      deckSelect.appendChild(opt);
    });

    if (![...deckSelect.options].some(o => o.value === selectedTopic)) {
      selectedTopic = 'all';
    }
    deckSelect.value = selectedTopic;
  }

  function computeFilteredPool() {
    filteredPool = activeDeck
      .map((_, i) => i)
      .filter(i => !onlyUnknown || marks[activeDeck[i].w] !== 'known');
    totalBatches = Math.max(1, Math.ceil(filteredPool.length / BATCH_SIZE));
  }

  function loadBatch(targetBatchIdx, resetPos) {
    computeFilteredPool();
    markedInRound.clear();
    if (!filteredPool.length) {
      currentBatch = [];
      batchIdx = 0;
      pos = 0;
      return;
    }
    batchIdx = ((targetBatchIdx % totalBatches) + totalBatches) % totalBatches;
    if (!onlyUnknown) {
      batchMap[selectedTopic] = batchIdx;
      saveBatchMap();
    }
    const start = batchIdx * BATCH_SIZE;
    currentBatch = filteredPool.slice(start, start + BATCH_SIZE);
    if (resetPos || pos >= currentBatch.length) {
      pos = 0;
    }
  }

  function advanceToNextBatch(reasonToast) {
    const prevWords = new Set(currentBatch.map(i => activeDeck[i].w));
    computeFilteredPool();
    markedInRound.clear();

    if (!filteredPool.length) {
      currentBatch = [];
      batchIdx = 0;
      pos = 0;
      render();
      return;
    }

    if (onlyUnknown) {
      /* Ưu tiên lấy 8 từ chưa thuộc MỚI (chưa nằm trong 8 từ vừa ôn) */
      const fresh = filteredPool.filter(i => !prevWords.has(activeDeck[i].w));
      if (fresh.length >= BATCH_SIZE) {
        currentBatch = fresh.slice(0, BATCH_SIZE);
      } else if (fresh.length > 0) {
        const rest = filteredPool.filter(i => prevWords.has(activeDeck[i].w));
        currentBatch = fresh.concat(rest).slice(0, BATCH_SIZE);
      } else {
        currentBatch = filteredPool.slice(0, BATCH_SIZE);
      }
      batchIdx = (batchIdx + 1) % totalBatches;
      pos = 0;
      render();
      if (reasonToast) {
        global.showToast('✨ Đã chuyển sang ' + currentBatch.length + ' từ chưa thuộc tiếp theo!');
      }
      return;
    }

    const nextIdx = (batchIdx + 1) % totalBatches;
    loadBatch(nextIdx, true);
    render();
    if (reasonToast && totalBatches > 1) {
      global.showToast('✨ Đã chuyển sang 8 từ mới!');
    }
  }

  function applySelectedDeck() {
    activeDeck = selectedTopic === 'all'
      ? allCards.slice()
      : allCards.filter(c => c.topic === selectedTopic);

    if (deckTitleEl) {
      deckTitleEl.textContent = selectedTopic === 'all'
        ? 'Flashcard Từ vựng Thông minh'
        : 'Flashcard — ' + (TOPICS[selectedTopic] ? TOPICS[selectedTopic].label : 'Từ vựng');
    }
    const savedBatch = Number.isInteger(batchMap[selectedTopic]) ? batchMap[selectedTopic] : 0;
    loadBatch(onlyUnknown ? 0 : savedBatch, true);
    render();
  }

  function counts() {
    let known = 0, unknown = 0;
    activeDeck.forEach(c => {
      if (marks[c.w] === 'known') known++;
      else if (marks[c.w] === 'unknown') unknown++;
    });
    elKnown.textContent = known;
    elUnknown.textContent = unknown;
    elLeft.textContent = Math.max(0, activeDeck.length - known - unknown);
  }

  function render() {
    counts();
    const hasCards = currentBatch.length > 0;
    stageBox.hidden = !hasCards;
    emptyBox.hidden = hasCards;
    if (btnNextBatch) btnNextBatch.disabled = !hasCards || totalBatches <= 1;
    if (!hasCards) return;

    const c = activeDeck[currentBatch[pos]];
    const meta = TOPICS[c.topic] || { short: 'Từ vựng', tag: 'tag-mint' };
    card.classList.remove('flipped');
    card.setAttribute('aria-pressed', 'false');
    elWord.textContent = c.w;
    elPh.textContent = c.ph || '';
    elMeaning.textContent = c.m;
    elExample.textContent = c.ex || '';
    if (topicBadgeEl) {
      topicBadgeEl.className = 'tag ' + meta.tag;
      topicBadgeEl.textContent = meta.short;
    }

    elStep.textContent = 'Thẻ ' + (pos + 1) + '/' + currentBatch.length;
    elBar.style.width = ((pos + 1) / currentBatch.length * 100) + '%';

    const markVal = marks[c.w];
    elMarkTag.className = 'tag ' + (markVal === 'known' ? 'tag-mint' : markVal === 'unknown' ? 'tag-coral' : 'tag-outline');
    elMarkTag.textContent = markVal === 'known' ? '✓ Đã thuộc' : markVal === 'unknown' ? '✕ Chưa thuộc' : '○ Chưa đánh dấu';
    btnKnown.classList.toggle('btn-mint', markVal !== 'known');
    btnUnknown.classList.toggle('btn-danger', markVal !== 'unknown');
  }

  function flip() {
    card.classList.toggle('flipped');
    card.setAttribute('aria-pressed', card.classList.contains('flipped'));
  }

  function go(delta) {
    if (!currentBatch.length) return;
    if (delta > 0) {
      if (pos + 1 < currentBatch.length) {
        pos += 1;
        render();
      } else {
        /* Đã hết thẻ thứ 8/8 -> tự động hiện 8 từ mới tiếp theo */
        advanceToNextBatch(true);
      }
    } else if (delta < 0) {
      if (pos > 0) {
        pos -= 1;
        render();
      } else if (!onlyUnknown && batchIdx > 0) {
        loadBatch(batchIdx - 1, false);
        pos = Math.max(0, currentBatch.length - 1);
        render();
      } else {
        pos = currentBatch.length - 1;
        render();
      }
    }
  }

  function mark(kind) {
    if (!currentBatch.length) return;
    const c = activeDeck[currentBatch[pos]];
    marks[c.w] = kind;
    markedInRound.add(pos);
    saveMarks();

    /* Nếu đang ở thẻ cuối (8/8) hoặc đã đánh dấu xong đủ cả 8 từ trong đợt này -> chuyển sang 8 từ mới */
    if (pos + 1 >= currentBatch.length || markedInRound.size >= currentBatch.length) {
      advanceToNextBatch(true);
      return;
    }
    pos += 1;
    render();
  }

  function speakCurrentWord() {
    if (!currentBatch.length) return;
    if (!('speechSynthesis' in global)) {
      global.showToast('⚠ Trình duyệt không hỗ trợ phát âm TTS.');
      return;
    }
    const c = activeDeck[currentBatch[pos]];
    global.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(c.w);
    u.lang = 'en-US';
    u.rate = 0.88;
    global.speechSynthesis.speak(u);
  }

  function shuffleCurrentQueue() {
    for (let i = activeDeck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [activeDeck[i], activeDeck[j]] = [activeDeck[j], activeDeck[i]];
    }
    loadBatch(0, true);
    render();
    global.showToast('🔀 Đã trộn thẻ — hiển thị đợt 8 từ ngẫu nhiên mới!');
  }

  function blurIfMouse(e) {
    if (e.detail > 0 && e.currentTarget instanceof HTMLElement) e.currentTarget.blur();
  }

  card.addEventListener('click', e => { blurIfMouse(e); flip(); });
  btnFlip.addEventListener('click', e => { blurIfMouse(e); flip(); });
  btnPrev.addEventListener('click', e => { blurIfMouse(e); go(-1); });
  btnNext.addEventListener('click', e => { blurIfMouse(e); go(1); });
  btnKnown.addEventListener('click', e => { blurIfMouse(e); mark('known'); });
  btnUnknown.addEventListener('click', e => { blurIfMouse(e); mark('unknown'); });
  if (btnSpeakWord) btnSpeakWord.addEventListener('click', e => { blurIfMouse(e); speakCurrentWord(); });
  if (btnShuffleDeck) btnShuffleDeck.addEventListener('click', e => { blurIfMouse(e); shuffleCurrentQueue(); });
  if (btnNextBatch) btnNextBatch.addEventListener('click', e => { blurIfMouse(e); advanceToNextBatch(true); });

  if (deckSelect) {
    deckSelect.addEventListener('change', () => {
      selectedTopic = deckSelect.value || 'all';
      global.localStorage.setItem(DECK_PREF_KEY, selectedTopic);
      applySelectedDeck();
    });
  }

  chkOnlyUnknown.addEventListener('click', blurIfMouse);
  chkOnlyUnknown.addEventListener('change', () => {
    onlyUnknown = chkOnlyUnknown.checked;
    loadBatch(onlyUnknown ? 0 : (batchMap[selectedTopic] || 0), true);
    render();
  });
  btnReset.addEventListener('click', e => {
    blurIfMouse(e);
    activeDeck.forEach(c => { delete marks[c.w]; });
    saveMarks();
    loadBatch(0, true);
    render();
    global.showToast('↻ Đã xóa đánh dấu và quay về 8 từ đầu tiên.');
  });

  function isFlashcardActive() {
    const view = document.getElementById('view-flashcard');
    if (!view || view.hidden) return false;
    if (document.querySelector('.modal-backdrop:not([hidden])')) return false;
    return true;
  }

  let spaceSwallow = false;
  document.addEventListener('keydown', e => {
    if (!isFlashcardActive()) return;
    const t = e.target;
    if (t instanceof Element && t.matches('input, textarea, select, [contenteditable]')) return;
    if (e.key === ' ') {
      const btn = t instanceof Element ? t.closest('button') : null;
      if (btn && btn !== card && btn !== btnFlip) return;
      e.preventDefault();
      spaceSwallow = true;
      if (!e.repeat) flip();
      return;
    }
    if (!e.ctrlKey && !e.altKey && !e.metaKey) {
      if (e.key === 'ArrowLeft' || e.key === '<' || e.key === ',' || e.code === 'Comma') {
        e.preventDefault();
        go(-1);
      } else if (e.key === 'ArrowRight' || e.key === '>' || e.key === '.' || e.code === 'Period') {
        e.preventDefault();
        go(1);
      }
    }
  });
  document.addEventListener('keyup', e => {
    if (e.key === ' ' && spaceSwallow) {
      e.preventDefault();
      spaceSwallow = false;
    }
  });

  function refreshDecks() {
    loadAllCards();
    populateDeckSelector();
    applySelectedDeck();
  }

  refreshDecks();

  if (global.FlashRouter) {
    global.FlashRouter.onEnter('flashcard', refreshDecks);
  }
  global.addEventListener('fs:data-change', e => {
    if (!e.detail || e.detail.collection === 'vocab' || e.detail.collection === 'all') {
      refreshDecks();
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);


/* ============================================================
   MODULE 6: LUYỆN NGHE SINH VIÊN — 10 BÀI NGHE ĐA THỂ LOẠI (A1–C1) + ĐỒNG BỘ BÀI GIẢNG VIÊN
   ============================================================ */
(function (global) {
  'use strict';

  const viewListening = document.getElementById('view-listening');
  if (!viewListening) return;

  const playButton       = viewListening.querySelector('[data-audio-play]');
  const stopButton       = viewListening.querySelector('[data-audio-stop]');
  const audioStatus      = viewListening.querySelector('[data-audio-status]');
  const audioNotice      = viewListening.querySelector('[data-audio-notice]');
  const speakerNote      = document.getElementById('lisSpeakerNote');
  const transcript       = viewListening.querySelector('[data-listening-script]');
  const transcriptToggle = viewListening.querySelector('[data-transcript-toggle]');
  const form             = viewListening.querySelector('[data-listening-form]');
  const questionsBox     = document.getElementById('lisQuestionsBox');
  const resultPanel      = viewListening.querySelector('[data-listening-result]');

  const lessonSelect     = document.getElementById('lisLessonSelect');
  const rateSelect       = document.getElementById('lisRateSelect');
  const chipsBox         = document.getElementById('lisLessonChips');
  const statTotalEl      = document.getElementById('lisStatTotal');
  const statDoneEl       = document.getElementById('lisStatDone');
  const statBestEl       = document.getElementById('lisStatBest');
  const levelBadgeEl     = document.getElementById('lisLevelBadge');
  const genreBadgeEl     = document.getElementById('lisGenreBadge');
  const durationEl       = document.getElementById('lisDurationText');
  const titleEl          = document.getElementById('lisTitle');
  const summaryEl        = document.getElementById('lisSummary');
  const questionTagEl    = document.getElementById('lisQuestionCountTag');
  const btnPrevLesson    = document.getElementById('lisBtnPrevLesson');
  const btnNextLesson    = document.getElementById('lisBtnNextLesson');

  if (!form || !questionsBox) return;

  const SCORE_STORE_KEY = 'fs-listening-scores-v1';
  const CUR_LESSON_KEY  = 'fs-listening-current-v1';
  const TEACHER_STORE   = 'fs-listening-v1';
  const SEED_TEACHER_IDS = new Set(['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8']);
  const speechSupported = 'speechSynthesis' in global && 'SpeechSynthesisUtterance' in global;

  const BUILTIN_LESSONS = [
    {
      id: 'lis-coffee',
      chip: '☕ A1/A2 · Quán cà phê',
      levelBadge: 'A1/A2 · EVERYDAY DIALOGUE',
      badgeClass: 'tag-mint',
      genre: 'Hội thoại đời sống',
      duration: '⏱ 01:10 phút',
      title: '1. At the Coffee Shop — Gọi đồ uống & bánh ngọt',
      summary: 'Hội thoại thực tế giữa khách hàng và nhân viên pha chế về kích cỡ đồ uống, loại sữa thực vật và tổng hóa đơn.',
      lines: [
        { speaker: 'Customer', pitch: 1.08, en: 'Good morning. Can I have a medium latte, please?', vi: 'Chào buổi sáng. Cho tôi một ly latte cỡ vừa nhé?' },
        { speaker: 'Barista',  pitch: 0.94, en: 'Of course. Would you like it hot or iced today?', vi: 'Được chứ ạ. Hôm nay bạn muốn uống nóng hay đá?' },
        { speaker: 'Customer', pitch: 1.08, en: 'Iced, please. And can I have it with oat milk instead of regular milk?', vi: 'Cho tôi uống đá nhé. Và pha bằng sữa yến mạch thay cho sữa thường được không?' },
        { speaker: 'Barista',  pitch: 0.94, en: 'Certainly. Would you like a blueberry muffin or a croissant with that?', vi: 'Chắc chắn rồi. Bạn có muốn dùng kèm bánh muffin việt quất hay bánh sừng bò không?' },
        { speaker: 'Customer', pitch: 1.08, en: "That's all, thank you. How much is it?", vi: 'Vậy thôi, cảm ơn bạn. Tổng cộng bao nhiêu tiền nhỉ?' },
        { speaker: 'Barista',  pitch: 0.94, en: "It's four dollars and fifty cents. You can tap your card right here.", vi: 'Của bạn hết 4 đô la 50 xu. Bạn có thể chạm thẻ thanh toán ngay tại đây.' }
      ],
      vocab: [
        { word: 'medium latte', mean: 'cà phê sữa cỡ vừa' },
        { word: 'oat milk', mean: 'sữa yến mạch' },
        { word: 'instead of', mean: 'thay vì' },
        { word: 'tap your card', mean: 'chạm thẻ thanh toán' }
      ],
      questions: [
        {
          type: 'choice',
          prompt: '1. Khách hàng đã gọi loại đồ uống nào?',
          options: [
            { value: 'small-tea', label: 'Một ly trà xanh cỡ nhỏ' },
            { value: 'medium-latte', label: 'Một ly latte cỡ vừa (medium latte)' },
            { value: 'large-americano', label: 'Một ly Americano cỡ lớn' }
          ],
          answer: 'medium-latte',
          explanation: 'Ngay câu đầu khách nói: "Can I have a medium latte, please?"'
        },
        {
          type: 'choice',
          prompt: '2. Khách muốn dùng đồ uống nóng hay lạnh?',
          options: [
            { value: 'hot', label: 'Uống nóng (Hot)' },
            { value: 'iced', label: 'Uống đá / lạnh (Iced)' },
            { value: 'warm', label: 'Uống ấm vừa phải (Warm)' }
          ],
          answer: 'iced',
          explanation: 'Khách trả lời rõ: "Iced, please."'
        },
        {
          type: 'text',
          prompt: '3. Điền từ tiếng Anh: Khách yêu cầu loại sữa nào thay cho sữa thường?',
          placeholder: 'Ví dụ: soy milk...',
          answers: ['oat milk', 'oatmilk', 'oat'],
          explanation: 'Khách yêu cầu "oat milk" (sữa yến mạch).'
        },
        {
          type: 'choice',
          prompt: '4. Khách có mua thêm bánh ngọt không?',
          options: [
            { value: 'muffin', label: 'Có, mua thêm bánh muffin việt quất' },
            { value: 'croissant', label: 'Có, mua thêm bánh sừng bò' },
            { value: 'none', label: 'Không mua thêm gì cả ("That\'s all, thank you")' }
          ],
          answer: 'none',
          explanation: 'Khách từ chối lịch sự bằng câu "That\'s all, thank you."'
        },
        {
          type: 'choice',
          prompt: '5. Tổng số tiền khách cần thanh toán là bao nhiêu?',
          options: [
            { value: '3.50', label: '$3.50' },
            { value: '4.50', label: '$4.50' },
            { value: '5.40', label: '$5.40' }
          ],
          answer: '4.50',
          explanation: 'Nhân viên báo giá: "four dollars and fifty cents" ($4.50).'
        }
      ]
    },
    {
      id: 'lis-directions',
      chip: '🗺️ A1/A2 · Hỏi đường & Tàu điện',
      levelBadge: 'A1/A2 · CITY NAVIGATION',
      badgeClass: 'tag-mint',
      genre: 'Hội thoại du lịch',
      duration: '⏱ 01:15 phút',
      title: '2. Finding the Science Museum — Hỏi đường đi tàu điện ngầm',
      summary: 'Du khách hỏi người dân địa phương cách đi tàu điện ngầm tới Bảo tàng Khoa học mà không bị nhầm tuyến.',
      lines: [
        { speaker: 'Tourist', pitch: 1.06, en: 'Excuse me, could you tell me how to get to the National Science Museum?', vi: 'Xin lỗi, bạn có thể chỉ giúp tôi đường tới Bảo tàng Khoa học Quốc gia không?' },
        { speaker: 'Local',   pitch: 0.92, en: 'Sure! It is pretty far to walk, so you should take the subway from here.', vi: 'Chắc chắn rồi! Đi bộ thì khá xa nên bạn hãy bắt tàu điện ngầm từ đây nhé.' },
        { speaker: 'Tourist', pitch: 1.06, en: 'Which line should I take, and where do I get off?', vi: 'Tôi nên đi tuyến nào và xuống ở ga nào vậy?' },
        { speaker: 'Local',   pitch: 0.92, en: 'Take the Green Line northbound for three stops and get off at Central Park Station.', vi: 'Hãy đi tuyến Xanh lá hướng Bắc 3 trạm rồi xuống tại ga Central Park.' },
        { speaker: 'Tourist', pitch: 1.06, en: 'Thank you! Is the museum close to the station exit?', vi: 'Cảm ơn bạn! Bảo tàng có gần lối ra nhà ga không?' },
        { speaker: 'Local',   pitch: 0.92, en: 'Yes, take Exit B and walk straight for two minutes. It is right across from the public library.', vi: 'Có, bạn đi lối ra B rồi đi thẳng 2 phút. Nó nằm ngay đối diện thư viện công cộng.' }
      ],
      vocab: [
        { word: 'take the subway', mean: 'đi tàu điện ngầm' },
        { word: 'get off', mean: 'xuống tàu / xe' },
        { word: 'northbound', mean: 'hướng đi về phía Bắc' },
        { word: 'across from', mean: 'đối diện với' }
      ],
      questions: [
        {
          type: 'choice',
          prompt: '1. Người dân khuyên du khách nên di chuyển bằng phương tiện gì?',
          options: [
            { value: 'walk', label: 'Đi bộ suốt quãng đường' },
            { value: 'subway', label: 'Đi tàu điện ngầm (subway)' },
            { value: 'taxi', label: 'Bắt taxi tại ngã tư' }
          ],
          answer: 'subway',
          explanation: 'Người dân nói: "It is pretty far to walk, so you should take the subway."'
        },
        {
          type: 'choice',
          prompt: '2. Du khách cần đi tuyến tàu nào và qua mấy trạm dừng?',
          options: [
            { value: 'green-3', label: 'Tuyến Green Line — đi 3 trạm dừng' },
            { value: 'blue-5', label: 'Tuyến Blue Line — đi 5 trạm dừng' },
            { value: 'red-2', label: 'Tuyến Red Line — đi 2 trạm dừng' }
          ],
          answer: 'green-3',
          explanation: 'Hướng dẫn trong bài: "Take the Green Line northbound for three stops."'
        },
        {
          type: 'text',
          prompt: '3. Điền tên ga tiếng Anh nơi du khách cần xuống tàu:',
          placeholder: 'Ví dụ: Union Station...',
          answers: ['central park station', 'central park'],
          explanation: 'Du khách cần xuống ở "Central Park Station".'
        },
        {
          type: 'choice',
          prompt: '4. Khi ra khỏi ga, du khách nên chọn lối ra nào?',
          options: [
            { value: 'exit-a', label: 'Exit A' },
            { value: 'exit-b', label: 'Exit B' },
            { value: 'exit-d', label: 'Exit D' }
          ],
          answer: 'exit-b',
          explanation: 'Người dân dặn: "take Exit B and walk straight for two minutes."'
        },
        {
          type: 'choice',
          prompt: '5. Bảo tàng nằm đối diện địa điểm nào?',
          options: [
            { value: 'shopping-mall', label: 'Trung tâm thương mại' },
            { value: 'public-library', label: 'Thư viện công cộng (public library)' },
            { value: 'post-office', label: 'Bưu điện thành phố' }
          ],
          answer: 'public-library',
          explanation: 'Câu cuối nêu rõ: "It is right across from the public library."'
        }
      ]
    },
    {
      id: 'lis-airport',
      chip: '✈️ A2 · Sân bay quốc tế',
      levelBadge: 'A2 · AIRPORT ANNOUNCEMENT',
      badgeClass: 'tag-blue',
      genre: 'Thông báo sân bay',
      duration: '⏱ 01:20 phút',
      title: '3. Airport Gate Change — Thông báo đổi cổng bay đi Tokyo',
      summary: 'Thông báo phát thanh tại sân bay quốc tế về việc thay đổi cổng khởi hành, giờ lên máy bay và quy định hành lý xách tay.',
      lines: [
        { speaker: 'Announcer', pitch: 1.02, en: 'Attention passengers booked on Pacific Air flight PA 208 to Tokyo.', vi: 'Xin lưu ý các hành khách đặt vé chuyến bay Pacific Air PA 208 đi Tokyo.' },
        { speaker: 'Announcer', pitch: 1.02, en: 'Due to aircraft maintenance, your departure gate has changed from Gate 14 to Gate 22B.', vi: 'Do bảo trì tàu bay, cổng khởi hành của quý khách đã đổi từ Cổng 14 sang Cổng 22B.' },
        { speaker: 'Announcer', pitch: 1.02, en: 'Boarding will now begin at ten forty-five, thirty minutes later than originally scheduled.', vi: 'Việc lên máy bay sẽ bắt đầu lúc 10:45, muộn hơn 30 phút so với lịch ban đầu.' },
        { speaker: 'Announcer', pitch: 1.02, en: 'Please have your passport and boarding pass ready for inspection at the gate.', vi: 'Vui lòng chuẩn bị sẵn hộ chiếu và thẻ lên máy bay để kiểm tra tại cổng.' },
        { speaker: 'Announcer', pitch: 1.02, en: 'Remember that each passenger is allowed only one carry-on bag plus one personal item.', vi: 'Xin lưu ý mỗi hành khách chỉ được phép mang một kiện xách tay cùng một vật dụng cá nhân.' }
      ],
      vocab: [
        { word: 'departure gate', mean: 'cổng khởi hành' },
        { word: 'aircraft maintenance', mean: 'bảo trì máy bay' },
        { word: 'boarding pass', mean: 'thẻ lên máy bay' },
        { word: 'carry-on bag', mean: 'hành lý xách tay' }
      ],
      questions: [
        {
          type: 'choice',
          prompt: '1. Chuyến bay PA 208 đang bay tới thành phố nào?',
          options: [
            { value: 'seoul', label: 'Seoul' },
            { value: 'tokyo', label: 'Tokyo' },
            { value: 'singapore', label: 'Singapore' }
          ],
          answer: 'tokyo',
          explanation: 'Thông báo mở đầu: "Pacific Air flight PA 208 to Tokyo."'
        },
        {
          type: 'text',
          prompt: '2. Điền mã cổng khởi hành MỚI của chuyến bay (ví dụ: 18A):',
          placeholder: 'Nhập số cổng mới...',
          answers: ['22b', 'gate 22b'],
          explanation: 'Cổng khởi hành đổi từ Gate 14 sang "Gate 22B".'
        },
        {
          type: 'choice',
          prompt: '3. Nguyên nhân đổi cổng và lùi giờ bay là gì?',
          options: [
            { value: 'weather', label: 'Thời tiết xấu tại sân bay đến' },
            { value: 'maintenance', label: 'Bảo trì kỹ thuật tàu bay (aircraft maintenance)' },
            { value: 'crew', label: 'Tổ bay đến trễ' }
          ],
          answer: 'maintenance',
          explanation: 'Thông báo nêu: "Due to aircraft maintenance..."'
        },
        {
          type: 'choice',
          prompt: '4. Giờ bắt đầu lên máy bay (boarding) mới là mấy giờ?',
          options: [
            { value: '10:15', label: '10:15' },
            { value: '10:45', label: '10:45' },
            { value: '11:15', label: '11:15' }
          ],
          answer: '10:45',
          explanation: '"Boarding will now begin at ten forty-five (10:45)."'
        },
        {
          type: 'choice',
          prompt: '5. Mỗi hành khách được mang tối đa bao nhiêu kiện xách tay lên khoang?',
          options: [
            { value: '1-plus-1', label: '1 kiện xách tay (carry-on bag) + 1 vật dụng cá nhân' },
            { value: '2-bags', label: '2 vali xách tay cỡ lớn' },
            { value: 'no-bag', label: 'Không được mang hành lý xách tay' }
          ],
          answer: '1-plus-1',
          explanation: '"only one carry-on bag plus one personal item."'
        }
      ]
    },
    {
      id: 'lis-clinic',
      chip: '🩺 A2/B1 · Khám sức khỏe',
      levelBadge: 'A2/B1 · HEALTH & CLINIC',
      badgeClass: 'tag-blue',
      genre: 'Đặt lịch khám bệnh',
      duration: '⏱ 01:25 phút',
      title: '4. Campus Health Clinic — Đặt lịch khám và mô tả triệu chứng',
      summary: 'Sinh viên gọi điện tới phòng y tế trường đại học để đặt lịch khám vì bị sốt nhẹ và đau họng trước kỳ thi.',
      lines: [
        { speaker: 'Receptionist', pitch: 1.08, en: 'Good afternoon, University Health Clinic. How can I help you today?', vi: 'Chào buổi chiều, Phòng Y tế Trường Đại học xin nghe. Hôm nay tôi giúp gì được cho bạn?' },
        { speaker: 'Student',      pitch: 0.93, en: 'Hi, I would like to book an appointment with a doctor. I have had a sore throat and a mild fever since yesterday.', vi: 'Chào chị, em muốn đặt lịch khám bác sĩ. Em bị đau họng và sốt nhẹ từ hôm qua.' },
        { speaker: 'Receptionist', pitch: 1.08, en: 'I am sorry to hear that. Do you also have a cough or any allergies to medication?', vi: 'Rất tiếc khi nghe vậy. Em có bị ho hay dị ứng với loại thuốc nào không?' },
        { speaker: 'Student',      pitch: 0.93, en: 'A dry cough, yes, but no allergies at all.', vi: 'Em có ho khan ạ, nhưng hoàn toàn không bị dị ứng thuốc nào.' },
        { speaker: 'Receptionist', pitch: 1.08, en: 'Dr. Miller has an opening at three thirty this afternoon. Please bring your student ID and insurance card.', vi: 'Bác sĩ Miller còn trống lịch lúc 3 giờ 30 chiều nay. Em nhớ mang thẻ sinh viên và thẻ bảo hiểm nhé.' },
        { speaker: 'Student',      pitch: 0.93, en: 'Three thirty works great. I will arrive ten minutes early to fill out the form.', vi: '3 giờ 30 rất phù hợp ạ. Em sẽ đến sớm 10 phút để điền phiếu thông tin.' }
      ],
      vocab: [
        { word: 'book an appointment', mean: 'đặt lịch hẹn khám' },
        { word: 'sore throat', mean: 'đau họng' },
        { word: 'mild fever', mean: 'sốt nhẹ' },
        { word: 'insurance card', mean: 'thẻ bảo hiểm y tế' }
      ],
      questions: [
        {
          type: 'choice',
          prompt: '1. Sinh viên gặp những triệu chứng chính nào từ hôm qua?',
          options: [
            { value: 'stomachache', label: 'Đau bụng và chóng mặt' },
            { value: 'throat-fever', label: 'Đau họng, sốt nhẹ và ho khan' },
            { value: 'back-pain', label: 'Đau lưng và trật khớp cổ chân' }
          ],
          answer: 'throat-fever',
          explanation: 'Sinh viên mô tả: "a sore throat and a mild fever" kèm theo "a dry cough".'
        },
        {
          type: 'choice',
          prompt: '2. Sinh viên có bị dị ứng thuốc (allergies to medication) không?',
          options: [
            { value: 'no', label: 'Không bị dị ứng thuốc nào' },
            { value: 'penicillin', label: 'Dị ứng với thuốc kháng sinh' },
            { value: 'aspirin', label: 'Dị ứng với thuốc giảm đau' }
          ],
          answer: 'no',
          explanation: 'Sinh viên xác nhận: "no allergies at all."'
        },
        {
          type: 'choice',
          prompt: '3. Lịch hẹn với Bác sĩ Miller được chốt vào lúc mấy giờ?',
          options: [
            { value: '2:30', label: '2:30 chiều' },
            { value: '3:30', label: '3:30 chiều' },
            { value: '4:15', label: '4:15 chiều' }
          ],
          answer: '3:30',
          explanation: '"Dr. Miller has an opening at three thirty this afternoon."'
        },
        {
          type: 'text',
          prompt: '4. Ngoài thẻ sinh viên (student ID), nhân viên nhắc mang thêm thẻ gì? (tiếng Anh)',
          placeholder: 'Ví dụ: library card...',
          answers: ['insurance card', 'insurance'],
          explanation: 'Nhân viên dặn: "Please bring your student ID and insurance card."'
        },
        {
          type: 'choice',
          prompt: '5. Sinh viên dự định đến sớm 10 phút để làm gì?',
          options: [
            { value: 'buy-water', label: 'Mua nước ấm ở căng-tin' },
            { value: 'fill-form', label: 'Điền phiếu thông tin khám bệnh (fill out the form)' },
            { value: 'call-parents', label: 'Gọi điện báo cho gia đình' }
          ],
          answer: 'fill-form',
          explanation: '"I will arrive ten minutes early to fill out the form."'
        }
      ]
    },
    {
      id: 'lis-hotel',
      chip: '🏨 B1 · Khách sạn & Lưu trú',
      levelBadge: 'B1 · HOTEL CHECK-IN',
      badgeClass: 'tag-yellow',
      genre: 'Dịch vụ khách sạn',
      duration: '⏱ 01:30 phút',
      title: '5. Hotel Reception — Nhận phòng, nâng hạng phòng & giờ ăn sáng',
      summary: 'Khách công tác làm thủ tục nhận phòng tại khách sạn, được nâng hạng miễn phí lên phòng hướng biển và hỏi giờ ăn sáng.',
      lines: [
        { speaker: 'Guest', pitch: 0.94, en: 'Good evening. I have a reservation under the name Nguyen for three nights.', vi: 'Chào buổi tối. Tôi có đặt phòng dưới tên Nguyễn trong ba đêm.' },
        { speaker: 'Clerk', pitch: 1.07, en: 'Welcome to Harbor View Hotel, Mr. Nguyen! Let me check your booking right away.', vi: 'Chào mừng ông Nguyễn đến với khách sạn Harbor View! Để tôi kiểm tra đặt phòng ngay ạ.' },
        { speaker: 'Clerk', pitch: 1.07, en: 'Good news: since our standard rooms are full, we have upgraded you to a deluxe ocean-view room at no extra charge.', vi: 'Tin vui là vì phòng tiêu chuẩn đã kín, chúng tôi nâng hạng miễn phí cho ông lên phòng Deluxe hướng biển.' },
        { speaker: 'Guest', pitch: 0.94, en: 'That is wonderful, thank you! What time is breakfast served in the morning?', vi: 'Tuyệt vời quá, cảm ơn bạn! Buổi sáng bữa điểm tâm phục vụ từ mấy giờ nhỉ?' },
        { speaker: 'Clerk', pitch: 1.07, en: 'Breakfast buffet is served from six thirty to ten o’clock on the second floor. Here is your key card for Room 806.', vi: 'Buffet sáng phục vụ từ 6:30 đến 10:00 tại tầng 2. Đây là thẻ từ phòng 806 của ông.' },
        { speaker: 'Guest', pitch: 0.94, en: 'Great. Also, could I request a wake-up call at six tomorrow morning?', vi: 'Tốt quá. Ngoài ra, cho tôi đặt cuộc gọi báo thức lúc 6 giờ sáng mai được không?' }
      ],
      vocab: [
        { word: 'reservation', mean: 'đặt chỗ / đặt phòng trước' },
        { word: 'at no extra charge', mean: 'miễn phí, không thu thêm phụ phí' },
        { word: 'breakfast buffet', mean: 'tiệc đứng ăn sáng' },
        { word: 'wake-up call', mean: 'cuộc gọi báo thức từ lễ tân' }
      ],
      questions: [
        {
          type: 'choice',
          prompt: '1. Vị khách đã đặt lưu trú tại khách sạn trong bao lâu?',
          options: [
            { value: '2-nights', label: '2 đêm (two nights)' },
            { value: '3-nights', label: '3 đêm (three nights)' },
            { value: '5-nights', label: '5 đêm (five nights)' }
          ],
          answer: '3-nights',
          explanation: 'Khách nói: "I have a reservation under the name Nguyen for three nights."'
        },
        {
          type: 'choice',
          prompt: '2. Vì sao khách được nâng lên phòng Deluxe hướng biển miễn phí?',
          options: [
            { value: 'full', label: 'Vì hạng phòng tiêu chuẩn đã kín chỗ (standard rooms are full)' },
            { value: 'coupon', label: 'Vì khách sử dụng phiếu giảm giá VIP' },
            { value: 'birthday', label: 'Vì hôm nay là sinh nhật của khách' }
          ],
          answer: 'full',
          explanation: 'Lễ tân giải thích: "since our standard rooms are full, we have upgraded you..."'
        },
        {
          type: 'choice',
          prompt: '3. Buffet sáng được phục vụ ở đâu và trong khung giờ nào?',
          options: [
            { value: 'f1-6-9', label: 'Tầng 1, từ 6:00 đến 9:00' },
            { value: 'f2-630-10', label: 'Tầng 2, từ 6:30 đến 10:00' },
            { value: 'rooftop-7-11', label: 'Tầng thượng, từ 7:00 đến 11:00' }
          ],
          answer: 'f2-630-10',
          explanation: '"from six thirty to ten o’clock on the second floor."'
        },
        {
          type: 'text',
          prompt: '4. Điền số phòng mà lễ tân giao thẻ từ cho khách:',
          placeholder: 'Nhập số phòng (3 chữ số)...',
          answers: ['806', 'room 806'],
          explanation: 'Lễ tân đưa thẻ: "Here is your key card for Room 806."'
        },
        {
          type: 'choice',
          prompt: '5. Cuối đoạn hội thoại, khách yêu cầu thêm dịch vụ gì vào 6 giờ sáng mai?',
          options: [
            { value: 'laundry', label: 'Giặt ủi quần áo gấp' },
            { value: 'wakeup', label: 'Cuộc gọi báo thức (wake-up call)' },
            { value: 'shuttle', label: 'Xe đưa đón ra sân bay' }
          ],
          answer: 'wakeup',
          explanation: '"could I request a wake-up call at six tomorrow morning?"'
        }
      ]
    },
    {
      id: 'lis-lecture',
      chip: '🎓 B1 · Bài giảng đại học',
      levelBadge: 'B1 · UNIVERSITY LECTURE',
      badgeClass: 'tag-yellow',
      genre: 'Bài giảng học thuật',
      duration: '⏱ 01:40 phút',
      title: '6. Psychology Mini-Lecture — Bí quyết ghi nhớ từ vựng bằng Spaced Repetition',
      summary: 'Giảng viên giải thích đường cong quên lãng và cách ôn tập ngắt quãng kết hợp gợi nhớ chủ động giúp nhớ từ lâu gấp nhiều lần học nhồi.',
      lines: [
        { speaker: 'Professor', pitch: 0.92, en: 'Welcome back, everyone. Today we are exploring why cramming the night before an exam rarely builds long-term memory.', vi: 'Chào mừng cả lớp quay lại. Hôm nay chúng ta tìm hiểu vì sao học nhồi nhét đêm trước kỳ thi hiếm khi tạo ra trí nhớ dài hạn.' },
        { speaker: 'Professor', pitch: 0.92, en: 'According to the forgetting curve, learners can lose nearly seventy percent of new information within twenty-four hours if they never review it.', vi: 'Theo lý thuyết đường cong quên lãng, người học có thể quên gần 70% thông tin mới trong vòng 24 giờ nếu không ôn lại.' },
        { speaker: 'Professor', pitch: 0.92, en: 'The solution is spaced repetition: reviewing vocabulary after one day, three days, seven days, and two weeks.', vi: 'Giải pháp là lặp lại ngắt quãng: ôn từ vựng sau 1 ngày, 3 ngày, 7 ngày và 2 tuần.' },
        { speaker: 'Professor', pitch: 0.92, en: 'Equally important is active recall, such as flipping flashcards or writing dictation instead of passively rereading your notes.', vi: 'Quan trọng không kém là gợi nhớ chủ động, như lật thẻ flashcard hoặc chép chính tả thay vì chỉ đọc lại vở một cách thụ động.' },
        { speaker: 'Professor', pitch: 0.92, en: 'Even fifteen focused minutes every day outperforms a three-hour marathon session once a week.', vi: 'Chỉ cần 15 phút tập trung mỗi ngày cũng hiệu quả vượt trội so với một buổi học kéo dài 3 tiếng mỗi tuần một lần.' }
      ],
      vocab: [
        { word: 'cramming', mean: 'học nhồi nhét sát giờ thi' },
        { word: 'forgetting curve', mean: 'đường cong quên lãng' },
        { word: 'spaced repetition', mean: 'ôn tập lặp lại ngắt quãng' },
        { word: 'active recall', mean: 'gợi nhớ chủ động' }
      ],
      questions: [
        {
          type: 'choice',
          prompt: '1. Theo bài giảng, việc học nhồi nhét đêm trước kỳ thi (cramming) có nhược điểm gì?',
          options: [
            { value: 'no-long-term', label: 'Hiếm khi tạo được trí nhớ dài hạn (long-term memory)' },
            { value: 'too-expensive', label: 'Tốn quá nhiều chi phí mua tài liệu' },
            { value: 'no-grammar', label: 'Chỉ học được từ vựng mà không học được phát âm' }
          ],
          answer: 'no-long-term',
          explanation: '"cramming the night before an exam rarely builds long-term memory."'
        },
        {
          type: 'choice',
          prompt: '2. Nếu không ôn tập lại, người học có thể quên bao nhiêu phần trăm thông tin mới sau 24 giờ?',
          options: [
            { value: '30', label: 'Khoảng 30%' },
            { value: '50', label: 'Khoảng 50%' },
            { value: '70', label: 'Gần 70% (nearly seventy percent)' }
          ],
          answer: '70',
          explanation: '"lose nearly seventy percent of new information within twenty-four hours."'
        },
        {
          type: 'text',
          prompt: '3. Điền thuật ngữ tiếng Anh (2 từ) chỉ phương pháp ôn tập theo các mốc 1, 3, 7, 14 ngày:',
          placeholder: 'Ví dụ: passive reading...',
          answers: ['spaced repetition'],
          explanation: 'Thuật ngữ được nhấn mạnh là "spaced repetition".'
        },
        {
          type: 'choice',
          prompt: '4. Hoạt động nào được nêu làm ví dụ cho "active recall" (gợi nhớ chủ động)?',
          options: [
            { value: 'rereading', label: 'Đọc lướt lại vở ghi nhiều lần' },
            { value: 'flashcard-dictation', label: 'Lật thẻ flashcard hoặc nghe chép chính tả (dictation)' },
            { value: 'music', label: 'Nghe nhạc không lời khi ngủ' }
          ],
          answer: 'flashcard-dictation',
          explanation: '"flipping flashcards or writing dictation instead of passively rereading your notes."'
        },
        {
          type: 'choice',
          prompt: '5. Thói quen nào hiệu quả hơn buổi học kéo dài 3 tiếng mỗi tuần một lần?',
          options: [
            { value: '15-min-daily', label: '15 phút tập trung đều đặn mỗi ngày' },
            { value: '5-min-month', label: '5 phút mỗi tháng một lần' },
            { value: 'skip-review', label: 'Chỉ học từ mới, không bao giờ ôn từ cũ' }
          ],
          answer: '15-min-daily',
          explanation: '"Even fifteen focused minutes every day outperforms a three-hour marathon session..."'
        }
      ]
    },
    {
      id: 'lis-voicemail',
      chip: '📦 B1/B2 · Tin nhắn thoại TOEIC',
      levelBadge: 'B1/B2 · TOEIC BUSINESS VOICEMAIL',
      badgeClass: 'tag-yellow',
      genre: 'Tin nhắn thoại công sở',
      duration: '⏱ 01:30 phút',
      title: '7. Office Supply Voicemail — Thông báo giao hàng thiết bị văn phòng',
      summary: 'Bài nghe chuẩn phong cách TOEIC Part 4: Nhà cung cấp gọi điện thông báo đơn hàng máy in laser bị trễ 2 ngày và tặng ưu đãi bù đắp.',
      lines: [
        { speaker: 'Caller', pitch: 1.04, en: 'Hello Ms. Tran, this is David Park calling from Apex Office Solutions regarding your order number 4092.', vi: 'Xin chào bà Trần, tôi là David Park gọi từ Apex Office Solutions về đơn hàng số 4092 của bà.' },
        { speaker: 'Caller', pitch: 1.04, en: 'The twenty ergonomic chairs you ordered are already packed and will arrive tomorrow morning at nine.', vi: '20 chiếc ghế công thái học bà đặt đã được đóng gói và sẽ giao tới vào 9 giờ sáng mai.' },
        { speaker: 'Caller', pitch: 1.04, en: 'However, the two color laser printers are currently out of stock at our local warehouse.', vi: 'Tuy nhiên, 2 máy in laser màu hiện đang tạm hết hàng tại kho khu vực của chúng tôi.' },
        { speaker: 'Caller', pitch: 1.04, en: 'We are shipping them directly from our regional hub, so they will be delivered this Thursday instead of Tuesday.', vi: 'Chúng tôi đang chuyển trực tiếp từ trung tâm vùng nên máy in sẽ được giao vào thứ Năm thay vì thứ Ba.' },
        { speaker: 'Caller', pitch: 1.04, en: 'To apologize for the inconvenience, we have applied a fifteen percent discount to your invoice. Please call me back at extension 318 if you need any changes.', vi: 'Để xin lỗi vì sự bất tiện này, chúng tôi đã giảm 15% trên hóa đơn của bà. Vui lòng gọi lại số máy lẻ 318 nếu cần thay đổi.' }
      ],
      vocab: [
        { word: 'ergonomic chairs', mean: 'ghế công thái học' },
        { word: 'out of stock', mean: 'tạm hết hàng' },
        { word: 'warehouse', mean: 'kho chứa hàng' },
        { word: 'invoice', mean: 'hóa đơn thanh toán' }
      ],
      questions: [
        {
          type: 'choice',
          prompt: '1. Mặt hàng nào sẽ vẫn được giao đúng hẹn vào 9 giờ sáng mai?',
          options: [
            { value: 'chairs', label: '20 chiếc ghế công thái học (twenty ergonomic chairs)' },
            { value: 'printers', label: '2 máy in laser màu' },
            { value: 'laptops', label: '15 máy tính xách tay' }
          ],
          answer: 'chairs',
          explanation: '"The twenty ergonomic chairs you ordered... will arrive tomorrow morning at nine."'
        },
        {
          type: 'choice',
          prompt: '2. Vì sao 2 chiếc máy in laser màu bị giao muộn?',
          options: [
            { value: 'wrong-address', label: 'Ghi sai địa chỉ văn phòng' },
            { value: 'out-of-stock', label: 'Hết hàng tại kho địa phương (out of stock at local warehouse)' },
            { value: 'payment-issue', label: 'Chưa xác nhận thanh toán thẻ' }
          ],
          answer: 'out-of-stock',
          explanation: '"currently out of stock at our local warehouse."'
        },
        {
          type: 'choice',
          prompt: '3. Hai máy in sẽ được giao vào ngày nào thay vì thứ Ba?',
          options: [
            { value: 'wednesday', label: 'Thứ Tư (Wednesday)' },
            { value: 'thursday', label: 'Thứ Năm (Thursday)' },
            { value: 'friday', label: 'Thứ Sáu (Friday)' }
          ],
          answer: 'thursday',
          explanation: '"they will be delivered this Thursday instead of Tuesday."'
        },
        {
          type: 'choice',
          prompt: '4. Công ty Apex dành ưu đãi gì để xin lỗi khách hàng?',
          options: [
            { value: 'free-paper', label: 'Tặng kèm 10 thùng giấy in A4' },
            { value: '15-discount', label: 'Giảm giá 15% trực tiếp trên hóa đơn' },
            { value: 'voucher-50', label: 'Phiếu mua hàng trị giá $50 cho năm sau' }
          ],
          answer: '15-discount',
          explanation: '"applied a fifteen percent discount to your invoice."'
        },
        {
          type: 'text',
          prompt: '5. Điền số máy lẻ (extension) để khách gọi lại cho David Park:',
          placeholder: 'Nhập 3 chữ số...',
          answers: ['318', 'extension 318', 'ext 318'],
          explanation: '"Please call me back at extension 318..."'
        }
      ]
    },
    {
      id: 'lis-interview',
      chip: '💼 B2 · Phỏng vấn IT',
      levelBadge: 'B2 · TECH JOB INTERVIEW',
      badgeClass: 'tag-mint',
      genre: 'Phỏng vấn nghề nghiệp',
      duration: '⏱ 01:45 phút',
      title: '8. Frontend Developer Interview — Kinh nghiệm tối ưu Web & Làm việc nhóm',
      summary: 'Nhà tuyển dụng phỏng vấn ứng viên Frontend về dự án tâm đắc nhất, cách cải thiện tốc độ tải trang và giải quyết bất đồng kỹ thuật.',
      lines: [
        { speaker: 'Interviewer', pitch: 1.06, en: 'Thanks for coming in, Minh. Could you tell me about a recent frontend project you are particularly proud of?', vi: 'Cảm ơn Minh đã đến buổi phỏng vấn. Bạn có thể chia sẻ về một dự án frontend gần đây khiến bạn tự hào nhất không?' },
        { speaker: 'Candidate',   pitch: 0.93, en: 'Certainly. Last semester my team built an interactive English learning platform with flashcards, shadowing, and dictation.', vi: 'Chắc chắn rồi ạ. Học kỳ trước nhóm tôi đã xây dựng nền tảng học tiếng Anh tương tác gồm flashcard, shadowing và dictation.' },
        { speaker: 'Interviewer', pitch: 1.06, en: 'Impressive. What was the biggest technical challenge you faced during development?', vi: 'Ấn tượng đấy. Thách thức kỹ thuật lớn nhất bạn gặp phải trong quá trình phát triển là gì?' },
        { speaker: 'Candidate',   pitch: 0.93, en: 'Merging multiple stylesheets without breaking layout was tricky, so we scoped CSS selectors and cut initial load time by forty percent.', vi: 'Việc gộp nhiều tệp CSS mà không vỡ bố cục khá phức tạp, nên chúng tôi đã khoanh vùng selector và giảm 40% thời gian tải trang ban đầu.' },
        { speaker: 'Interviewer', pitch: 1.06, en: 'How do you usually handle disagreements during code reviews?', vi: 'Bạn thường xử lý thế nào khi có ý kiến trái chiều trong lúc review code?' },
        { speaker: 'Candidate',   pitch: 0.93, en: 'I focus on measurable user experience and clean maintainability rather than personal preference, and we test prototypes together.', vi: 'Tôi tập trung vào trải nghiệm người dùng đo lường được và khả năng bảo trì code thay vì sở thích cá nhân, rồi cả nhóm cùng thử nghiệm bản mẫu.' }
      ],
      vocab: [
        { word: 'interactive platform', mean: 'nền tảng tương tác' },
        { word: 'technical challenge', mean: 'thách thức kỹ thuật' },
        { word: 'initial load time', mean: 'thời gian tải trang ban đầu' },
        { word: 'maintainability', mean: 'khả năng dễ bảo trì, nâng cấp' }
      ],
      questions: [
        {
          type: 'choice',
          prompt: '1. Dự án học kỳ trước của ứng viên Minh thuộc lĩnh vực nào?',
          options: [
            { value: 'ecommerce', label: 'Sàn thương mại điện tử bán đồ gia dụng' },
            { value: 'english-app', label: 'Nền tảng học tiếng Anh tương tác (flashcard, shadowing, dictation)' },
            { value: 'banking', label: 'Ứng dụng ví điện tử ngân hàng' }
          ],
          answer: 'english-app',
          explanation: '"built an interactive English learning platform with flashcards, shadowing, and dictation."'
        },
        {
          type: 'choice',
          prompt: '2. Thách thức kỹ thuật lớn nhất mà nhóm của Minh gặp phải là gì?',
          options: [
            { value: 'css-merge', label: 'Gộp nhiều bảng CSS mà không làm vỡ bố cục giao diện' },
            { value: 'server-crash', label: 'Máy chủ cơ sở dữ liệu bị quá tải' },
            { value: 'missing-data', label: 'Thiếu dữ liệu âm thanh bản xứ' }
          ],
          answer: 'css-merge',
          explanation: '"Merging multiple stylesheets without breaking layout was tricky..."'
        },
        {
          type: 'choice',
          prompt: '3. Nhóm của Minh đã giảm được bao nhiêu phần trăm thời gian tải trang ban đầu?',
          options: [
            { value: '15', label: '15%' },
            { value: '25', label: '25%' },
            { value: '40', label: '40%' }
          ],
          answer: '40',
          explanation: '"cut initial load time by forty percent."'
        },
        {
          type: 'text',
          prompt: '4. Điền từ tiếng Anh: Nhóm đã cùng nhau kiểm thử cái gì khi có tranh luận? ("test ___ together")',
          placeholder: 'Nhập 1 từ tiếng Anh...',
          answers: ['prototypes', 'prototype'],
          explanation: 'Ứng viên nói: "and we test prototypes together."'
        },
        {
          type: 'choice',
          prompt: '5. Khi review code, ứng viên ưu tiên tiêu chí nào thay vì sở thích cá nhân?',
          options: [
            { value: 'ux-maintain', label: 'Trải nghiệm người dùng đo lường được & khả năng bảo trì (maintainability)' },
            { value: 'shortest-file', label: 'Viết càng ít dòng bất kể khó đọc' },
            { value: 'newest-lib', label: 'Luôn dùng thư viện mới ra mắt nhất' }
          ],
          answer: 'ux-maintain',
          explanation: '"focus on measurable user experience and clean maintainability rather than personal preference."'
        }
      ]
    },
    {
      id: 'lis-podcast',
      chip: '🤖 B2 · Podcast Công nghệ & AI',
      levelBadge: 'B2 · TECH & EDUCATION PODCAST',
      badgeClass: 'tag-mint',
      genre: 'Podcast đối thoại',
      duration: '⏱ 01:50 phút',
      title: '9. EdTech Podcast — Gia sư AI thay đổi việc học ngoại ngữ thế nào?',
      summary: 'Hai host thảo luận về việc dùng AI luyện phát âm không sợ bị phán xét, nhưng nhấn mạnh giao tiếp cảm xúc thật với con người vẫn không thể thay thế.',
      lines: [
        { speaker: 'Host Maya', pitch: 1.09, en: 'Welcome to Future Classroom! Alex, millions of students now practice speaking with AI voice tutors every night. Are human teachers in trouble?', vi: 'Chào mừng đến với Future Classroom! Alex này, hàng triệu học viên đang luyện nói với gia sư giọng nói AI mỗi tối. Liệu giáo viên con người có gặp nguy không?' },
        { speaker: 'Host Alex', pitch: 0.91, en: 'Not at all, Maya. AI tutors are fantastic because shy learners can repeat a sentence twenty times without feeling embarrassed.', vi: 'Không hề đâu Maya. Gia sư AI rất tuyệt vì người học nhút nhát có thể lặp lại một câu 20 lần mà không thấy ngại ngùng.' },
        { speaker: 'Host Maya', pitch: 1.09, en: 'True! Instant feedback on pronunciation and word stress helps build daily confidence before stepping into a real conversation.', vi: 'Đúng vậy! Phản hồi tức thì về phát âm và trọng âm giúp xây dựng sự tự tin hằng ngày trước khi bước vào hội thoại thật.' },
        { speaker: 'Host Alex', pitch: 0.91, en: 'Exactly. However, language is more than accuracy—it is cultural nuance, humor, and empathy, where human teachers truly shine.', vi: 'Chính xác. Tuy nhiên, ngôn ngữ không chỉ là độ chính xác—mà còn là sắc thái văn hóa, sự hài hước và thấu cảm, nơi giáo viên thật sự tỏa sáng.' },
        { speaker: 'Host Maya', pitch: 1.09, en: 'So the winning formula is hybrid learning: daily AI drills at home combined with collaborative discussions in class.', vi: 'Vậy công thức chiến thắng là học tập kết hợp: luyện phản xạ với AI mỗi ngày ở nhà đi cùng thảo luận tương tác trên lớp.' }
      ],
      vocab: [
        { word: 'embarrassed', mean: 'ngại ngùng, xấu hổ' },
        { word: 'instant feedback', mean: 'phản hồi ngay tức thì' },
        { word: 'cultural nuance', mean: 'sắc thái văn hóa tinh tế' },
        { word: 'hybrid learning', mean: 'mô hình học tập kết hợp' }
      ],
      questions: [
        {
          type: 'choice',
          prompt: '1. Theo Alex, lợi thế lớn nhất của gia sư AI đối với người học nhút nhát là gì?',
          options: [
            { value: 'no-homework', label: 'Không bao giờ giao bài tập về nhà' },
            { value: 'no-embarrassment', label: 'Có thể tập lặp lại hàng chục lần mà không sợ ngại ngùng (without feeling embarrassed)' },
            { value: 'free-certificate', label: 'Cấp bằng đại học quốc tế tự động' }
          ],
          answer: 'no-embarrassment',
          explanation: '"shy learners can repeat a sentence twenty times without feeling embarrassed."'
        },
        {
          type: 'choice',
          prompt: '2. Phản hồi tức thì (instant feedback) của AI giúp ích gì cho người học?',
          options: [
            { value: 'confidence', label: 'Cải thiện phát âm, trọng âm và xây dựng sự tự tin hằng ngày' },
            { value: 'translation', label: 'Thay thế hoàn toàn nhu cầu học từ vựng' },
            { value: 'writing-only', label: 'Chỉ sửa lỗi dấu câu trong văn bản pháp lý' }
          ],
          answer: 'confidence',
          explanation: '"Instant feedback on pronunciation and word stress helps build daily confidence..."'
        },
        {
          type: 'choice',
          prompt: '3. Giáo viên con người vượt trội hơn AI ở những khía cạnh nào?',
          options: [
            { value: 'battery', label: 'Hoạt động 24/7 không cần nghỉ ngơi' },
            { value: 'nuance-empathy', label: 'Sắc thái văn hóa, sự hài hước và lòng thấu cảm (nuance, humor, empathy)' },
            { value: 'speed', label: 'Chấm 10.000 bài trắc nghiệm trong một giây' }
          ],
          answer: 'nuance-empathy',
          explanation: '"it is cultural nuance, humor, and empathy, where human teachers truly shine."'
        },
        {
          type: 'text',
          prompt: '4. Điền cụm từ tiếng Anh (2 từ) chỉ mô hình "học tập kết hợp" được Maya chốt lại ở câu cuối:',
          placeholder: 'Ví dụ: online learning...',
          answers: ['hybrid learning'],
          explanation: '"So the winning formula is hybrid learning..."'
        },
        {
          type: 'choice',
          prompt: '5. Công thức học hiệu quả nhất được hai host thống nhất là gì?',
          options: [
            { value: 'ai-only', label: 'Chỉ tự học với AI và bỏ hẳn lớp học' },
            { value: 'class-only', label: 'Cấm hoàn toàn công nghệ khi học ngoại ngữ' },
            { value: 'both', label: 'Luyện AI hằng ngày ở nhà kết hợp thảo luận hợp tác trên lớp' }
          ],
          answer: 'both',
          explanation: '"daily AI drills at home combined with collaborative discussions in class."'
        }
      ]
    },
    {
      id: 'lis-green',
      chip: '🌍 C1 · Bản tin khoa học IELTS',
      levelBadge: 'C1 · IELTS SCIENCE REPORT',
      badgeClass: 'tag-coral',
      genre: 'Bản tin khoa học & Môi trường',
      duration: '⏱ 01:55 phút',
      title: '10. Urban Green Roofs — Giải pháp mái nhà xanh chống đảo nhiệt đô thị',
      summary: 'Bản tin khoa học trình độ C1 (chuẩn IELTS Listening Section 4) phân tích số liệu thực nghiệm về mái nhà phủ cây xanh tại các siêu đô thị.',
      lines: [
        { speaker: 'Reporter', pitch: 0.96, en: 'As concrete skyscrapers absorb solar radiation, modern megacities often become up to five degrees warmer than surrounding rural areas.', vi: 'Khi các tòa nhà bê tông hấp thụ bức xạ mặt trời, các siêu đô thị hiện đại thường nóng hơn tới 5 độ so với vùng nông thôn lân cận.' },
        { speaker: 'Reporter', pitch: 0.96, en: 'To combat this urban heat island effect, architects in Singapore, Copenhagen, and Toronto are transforming barren rooftops into living ecosystems.', vi: 'Để chống lại hiệu ứng đảo nhiệt đô thị này, các kiến trúc sư ở Singapore, Copenhagen và Toronto đang biến những mái nhà trơ trọi thành hệ sinh thái sống.' },
        { speaker: 'Reporter', pitch: 0.96, en: 'Recent field studies reveal that vegetation-covered roofs can reduce indoor cooling demand by twenty-five percent during peak summer months.', vi: 'Các nghiên cứu thực địa gần đây cho thấy mái nhà phủ thực vật có thể giảm 25% nhu cầu làm mát trong nhà vào những tháng cao điểm mùa hè.' },
        { speaker: 'Reporter', pitch: 0.96, en: 'Beyond energy savings, soil layers retain up to sixty percent of heavy rainwater, easing pressure on aging municipal drainage systems.', vi: 'Ngoài tiết kiệm năng lượng, lớp đất trồng còn giữ lại tới 60% lượng nước mưa lớn, giảm tải cho hệ thống thoát nước đô thị lâu năm.' },
        { speaker: 'Reporter', pitch: 0.96, en: 'Although installation costs remain relatively high, municipal tax incentives are accelerating adoption across commercial districts.', vi: 'Dù chi phí lắp đặt ban đầu còn khá cao, các chính sách ưu đãi thuế của thành phố đang thúc đẩy việc áp dụng rộng rãi tại các khu thương mại.' }
      ],
      vocab: [
        { word: 'urban heat island', mean: 'hiệu ứng đảo nhiệt đô thị' },
        { word: 'vegetation-covered', mean: 'được phủ thảm thực vật' },
        { word: 'drainage systems', mean: 'hệ thống thoát nước' },
        { word: 'tax incentives', mean: 'ưu đãi về thuế' }
      ],
      questions: [
        {
          type: 'choice',
          prompt: '1. Các siêu đô thị có thể nóng hơn vùng nông thôn xung quanh tới bao nhiêu độ?',
          options: [
            { value: '2', label: 'Tới 2 độ' },
            { value: '5', label: 'Tới 5 độ (up to five degrees)' },
            { value: '10', label: 'Tới 10 độ' }
          ],
          answer: '5',
          explanation: '"up to five degrees warmer than surrounding rural areas."'
        },
        {
          type: 'choice',
          prompt: '2. Mái nhà phủ cây xanh giúp giảm bao nhiêu phần trăm nhu cầu làm mát trong nhà vào mùa hè?',
          options: [
            { value: '15', label: '15%' },
            { value: '25', label: '25%' },
            { value: '45', label: '45%' }
          ],
          answer: '25',
          explanation: '"reduce indoor cooling demand by twenty-five percent during peak summer months."'
        },
        {
          type: 'choice',
          prompt: '3. Lớp đất trên mái nhà xanh mang lại lợi ích gì khi trời mưa lớn?',
          options: [
            { value: 'rainwater', label: 'Giữ lại tới 60% nước mưa, giảm áp lực cho hệ thống thoát nước' },
            { value: 'solar', label: 'Tự động sản xuất điện mặt trời ban đêm' },
            { value: 'wind', label: 'Ngăn hoàn toàn gió bão cấp cao' }
          ],
          answer: 'rainwater',
          explanation: '"soil layers retain up to sixty percent of heavy rainwater, easing pressure on aging municipal drainage systems."'
        },
        {
          type: 'text',
          prompt: '4. Điền cụm từ tiếng Anh (2 từ): Chính sách gì của thành phố đang thúc đẩy các tòa nhà lắp đặt mái xanh? ("municipal ___ ___")',
          placeholder: 'Ví dụ: tax incentives...',
          answers: ['tax incentives', 'tax incentive'],
          explanation: '"municipal tax incentives are accelerating adoption across commercial districts."'
        },
        {
          type: 'choice',
          prompt: '5. Rào cản chính của mái nhà xanh được nhắc tới ở câu cuối là gì?',
          options: [
            { value: 'cost', label: 'Chi phí lắp đặt ban đầu còn tương đối cao (installation costs remain relatively high)' },
            { value: 'insects', label: 'Không tìm được giống cây chịu nắng' },
            { value: 'laws', label: 'Bị cấm tại các khu thương mại' }
          ],
          answer: 'cost',
          explanation: '"Although installation costs remain relatively high..."'
        }
      ]
    }
  ];

  let allLessons = [];
  let currentIdx = 0;
  let isPlaying = false;
  let playToken = 0;
  let scoresMap = {};

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function loadScores() {
    try {
      const raw = JSON.parse(global.localStorage.getItem(SCORE_STORE_KEY));
      if (raw && typeof raw === 'object') scoresMap = raw;
    } catch {
      scoresMap = {};
    }
  }

  function saveScores() {
    try {
      global.localStorage.setItem(SCORE_STORE_KEY, JSON.stringify(scoresMap));
    } catch {}
  }

  function buildTeacherCustomLessons() {
    const custom = [];
    try {
      const raw = JSON.parse(global.localStorage.getItem(TEACHER_STORE));
      if (!Array.isArray(raw)) return custom;
      raw.forEach((item, idx) => {
        if (!item || SEED_TEACHER_IDS.has(item.id)) return;
        const rawLines = Array.isArray(item.lines) ? item.lines.filter(Boolean) : [];
        if (!rawLines.length) return;
        const lines = rawLines.map((ln, i) => ({
          speaker: 'Line ' + (i + 1),
          pitch: 1,
          en: String(ln).trim(),
          vi: 'Bài nghe mở rộng do Giảng viên biên soạn.'
        }));
        const questions = lines.slice(0, 5).map((ln, qIdx) => {
          const words = ln.en.split(/\s+/).map(w => w.replace(/[^a-zA-Z'-]/g, '')).filter(w => w.length >= 4);
          const targetWord = words[words.length - 1] || words[0] || 'word';
          const blanked = ln.en.replace(new RegExp('\\b' + targetWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i'), '_____');
          return {
            type: 'text',
            prompt: (qIdx + 1) + '. Nghe và điền từ còn thiếu trong câu: "' + blanked + '"',
            placeholder: 'Nhập 1 từ tiếng Anh...',
            answers: [targetWord.toLowerCase()],
            explanation: 'Câu đầy đủ trong bài: "' + ln.en + '"'
          };
        });
        custom.push({
          id: 'teacher-' + (item.id || idx),
          chip: '👩‍🏫 Bài GV · ' + (item.title || ('Bài ' + (idx + 1))),
          levelBadge: 'TEACHER CUSTOM · BÀI GIẢNG VIÊN',
          badgeClass: 'tag-mint',
          genre: 'Kho đề Giảng viên',
          duration: '⏱ ' + Math.max(1, Math.round(lines.length * 0.22)) + ':00 phút',
          title: '👩‍🏫 ' + (item.title || 'Bài nghe Giảng viên'),
          summary: 'Bài nghe đồng bộ trực tiếp từ mục Tạo bài nghe của Giảng viên.',
          lines: lines,
          vocab: [],
          questions: questions
        });
      });
    } catch {}
    return custom;
  }

  function rebuildLessonCatalog() {
    const prevId = allLessons[currentIdx] ? allLessons[currentIdx].id : (global.localStorage.getItem(CUR_LESSON_KEY) || '');
    allLessons = BUILTIN_LESSONS.concat(buildTeacherCustomLessons());
    const found = allLessons.findIndex(l => l.id === prevId);
    currentIdx = found >= 0 ? found : 0;
  }

  function updateHeaderStats() {
    if (statTotalEl) statTotalEl.textContent = String(allLessons.length);
    const validIds = new Set(allLessons.map(l => l.id));
    let doneCount = 0;
    let bestPct = -1;
    Object.keys(scoresMap).forEach(id => {
      if (!validIds.has(id)) return;
      const entry = scoresMap[id];
      if (entry && typeof entry.pct === 'number') {
        doneCount += 1;
        if (entry.pct > bestPct) bestPct = entry.pct;
      }
    });
    if (statDoneEl) statDoneEl.textContent = doneCount + '/' + allLessons.length;
    if (statBestEl) statBestEl.textContent = bestPct >= 0 ? (bestPct + '%') : '—';
  }

  function renderSelectors() {
    if (lessonSelect) {
      lessonSelect.innerHTML = allLessons.map((les, i) => {
        const sc = scoresMap[les.id];
        const suffix = sc ? (' ✓ (' + sc.score + '/' + sc.total + ')') : '';
        return '<option value="' + i + '"' + (i === currentIdx ? ' selected' : '') + '>' +
          escHtml(les.title + suffix) +
        '</option>';
      }).join('');
    }

    if (chipsBox) {
      chipsBox.innerHTML = allLessons.map((les, i) => {
        const active = i === currentIdx;
        const done = Boolean(scoresMap[les.id]);
        const cls = 'tag chip ' + (active ? 'tag-solid' : (done ? 'tag-mint' : 'tag-outline'));
        return '<button type="button" class="' + cls + '" data-lis-idx="' + i + '">' +
          escHtml(les.chip) + (done ? ' ✓' : '') +
        '</button>';
      }).join('');
    }
  }

  function highlightLine(lineIndex) {
    if (!transcript) return;
    transcript.querySelectorAll('[data-lis-line]').forEach((el, idx) => {
      el.classList.toggle('is-speaking', idx === lineIndex);
    });
  }

  function setAudioStatus(message) {
    if (audioStatus) audioStatus.textContent = message;
  }

  function stopAudio(silent) {
    playToken += 1;
    isPlaying = false;
    if (speechSupported) {
      try { global.speechSynthesis.cancel(); } catch {}
    }
    highlightLine(-1);
    if (!silent) setAudioStatus('Đã dừng đoạn nghe');
    if (playButton) playButton.textContent = '▶';
  }

  function speakSingleLine(lineObj, idx) {
    if (!speechSupported || !lineObj) return;
    stopAudio(true);
    const token = ++playToken;
    isPlaying = true;
    const rate = rateSelect ? (parseFloat(rateSelect.value) || 0.9) : 0.9;
    const u = new SpeechSynthesisUtterance(lineObj.en);
    u.lang = 'en-US';
    u.rate = rate;
    u.pitch = lineObj.pitch || 1;
    u.onstart = () => {
      if (token !== playToken) return;
      highlightLine(idx);
      setAudioStatus('Đang đọc câu ' + (idx + 1) + ' (' + lineObj.speaker + ')...');
      if (playButton) playButton.textContent = 'Ⅱ';
    };
    u.onend = () => {
      if (token !== playToken) return;
      isPlaying = false;
      highlightLine(-1);
      setAudioStatus('Đã phát xong câu ' + (idx + 1));
      if (playButton) playButton.textContent = '▶';
    };
    u.onerror = () => {
      if (token !== playToken) return;
      isPlaying = false;
      highlightLine(-1);
      setAudioStatus('Không thể phát âm thanh trên trình duyệt này');
      if (playButton) playButton.textContent = '▶';
    };
    global.speechSynthesis.speak(u);
  }

  function playFullLesson() {
    const lesson = allLessons[currentIdx];
    if (!lesson) return;
    if (!speechSupported) {
      if (audioNotice) {
        audioNotice.textContent = 'Trình duyệt này chưa hỗ trợ đọc văn bản tự động. Hãy thử mở bằng Chrome, Edge hoặc Safari mới hơn.';
      }
      return;
    }

    stopAudio(true);
    const token = ++playToken;
    isPlaying = true;
    const rate = rateSelect ? (parseFloat(rateSelect.value) || 0.9) : 0.9;
    if (playButton) playButton.textContent = 'Ⅱ';

    let i = 0;
    function nextUtterance() {
      if (token !== playToken) return;
      if (i >= lesson.lines.length) {
        isPlaying = false;
        highlightLine(-1);
        setAudioStatus('Đã phát xong bài nghe (' + lesson.lines.length + ' lượt thoại)');
        if (playButton) playButton.textContent = '▶';
        return;
      }
      const line = lesson.lines[i];
      const u = new SpeechSynthesisUtterance(line.en);
      u.lang = 'en-US';
      u.rate = rate;
      u.pitch = line.pitch || 1;
      const curLineIdx = i;
      u.onstart = () => {
        if (token !== playToken) return;
        highlightLine(curLineIdx);
        setAudioStatus('Đang phát (' + (curLineIdx + 1) + '/' + lesson.lines.length + ') — ' + line.speaker + '...');
      };
      u.onend = () => {
        if (token !== playToken) return;
        i += 1;
        nextUtterance();
      };
      u.onerror = () => {
        if (token !== playToken) return;
        isPlaying = false;
        highlightLine(-1);
        setAudioStatus('Không thể phát âm thanh trên trình duyệt này');
        if (playButton) playButton.textContent = '▶';
      };
      global.speechSynthesis.speak(u);
    }

    nextUtterance();
  }

  function renderTranscript(lesson) {
    if (!transcript) return;
    const linesHtml = lesson.lines.map((ln, idx) =>
      '<div class="lis-line" data-lis-line="' + idx + '" title="Bấm để nghe riêng câu này">' +
        '<div class="lis-line-en"><strong>' + escHtml(ln.speaker) + ':</strong> ' + escHtml(ln.en) + ' <span class="lis-replay-tip">🔊</span></div>' +
        '<div class="lis-line-vi">' + escHtml(ln.vi) + '</div>' +
      '</div>'
    ).join('');

    const vocabHtml = (lesson.vocab && lesson.vocab.length)
      ? '<div class="lis-vocab-strip">' +
          '<span class="small muted" style="font-weight:700;align-self:center">📌 Từ vựng trọng tâm:</span>' +
          lesson.vocab.map(v =>
            '<span class="tag tag-mint">' + escHtml(v.word) + ' = ' + escHtml(v.mean) + '</span>'
          ).join('') +
        '</div>'
      : '';

    transcript.innerHTML =
      '<p class="small muted" style="margin-bottom:var(--space-3)">💡 Bấm vào bất kỳ câu nào bên dưới để nghe lại riêng câu đó:</p>' +
      '<div class="lis-script-lines">' + linesHtml + '</div>' +
      vocabHtml;
  }

  function renderQuestions(lesson) {
    const qs = lesson.questions || [];
    if (questionTagEl) {
      questionTagEl.textContent = qs.length + ' câu hỏi · ' + qs.length + ' điểm';
    }
    questionsBox.innerHTML = qs.map((q, idx) => {
      const qName = 'q_' + lesson.id + '_' + idx;
      if (q.type === 'choice') {
        const optsHtml = (q.options || []).map(opt =>
          '<label>' +
            '<input type="radio" name="' + escHtml(qName) + '" value="' + escHtml(opt.value) + '"> ' +
            '<span>' + escHtml(opt.label) + '</span>' +
          '</label>'
        ).join('');
        return '<fieldset class="question-card">' +
          '<legend><strong>' + escHtml(q.prompt) + '</strong></legend>' +
          optsHtml +
        '</fieldset>';
      }
      return '<div class="question-card">' +
        '<label for="inp_' + escHtml(qName) + '"><strong>' + escHtml(q.prompt) + '</strong></label>' +
        '<input id="inp_' + escHtml(qName) + '" name="' + escHtml(qName) + '" type="text" autocomplete="off" placeholder="' + escHtml(q.placeholder || 'Nhập câu trả lời bằng tiếng Anh...') + '">' +
      '</div>';
    }).join('');
  }

  function renderCurrentLesson() {
    const lesson = allLessons[currentIdx];
    if (!lesson) return;
    stopAudio(true);

    try { global.localStorage.setItem(CUR_LESSON_KEY, lesson.id); } catch {}

    if (levelBadgeEl) {
      levelBadgeEl.className = 'tag ' + (lesson.badgeClass || 'tag-blue');
      levelBadgeEl.textContent = lesson.levelBadge;
    }
    if (genreBadgeEl) genreBadgeEl.textContent = lesson.genre;
    if (durationEl) durationEl.textContent = lesson.duration;
    if (titleEl) titleEl.textContent = lesson.title;
    if (summaryEl) summaryEl.textContent = lesson.summary;

    const speakers = [...new Set(lesson.lines.map(l => l.speaker))];
    if (speakerNote) {
      speakerNote.textContent = 'Giọng đọc ' + speakers.join(' & ') + ' · ' + lesson.lines.length + ' câu thoại (bấm ▶ để nghe toàn bài)';
    }
    setAudioStatus('Sẵn sàng phát: ' + lesson.chip);

    if (transcript && transcriptToggle) {
      transcript.hidden = true;
      transcriptToggle.setAttribute('aria-expanded', 'false');
      transcriptToggle.textContent = 'Hiện transcript';
    }

    renderTranscript(lesson);
    renderQuestions(lesson);
    renderSelectors();
    updateHeaderStats();

    if (resultPanel) {
      const prevScore = scoresMap[lesson.id];
      if (prevScore) {
        resultPanel.innerHTML =
          '<div class="small muted">🏆 Kỷ lục gần nhất của bạn ở bài này: <strong>' +
          prevScore.score + '/' + prevScore.total + ' điểm (' + prevScore.pct + '%)</strong>. Bạn có thể nghe và làm lại bất cứ lúc nào!</div>';
        resultPanel.hidden = false;
      } else {
        resultPanel.hidden = true;
        resultPanel.textContent = '';
      }
    }

    if (btnPrevLesson) btnPrevLesson.disabled = currentIdx <= 0;
    if (btnNextLesson) btnNextLesson.disabled = currentIdx >= allLessons.length - 1;
  }

  function normalize(value) {
    return String(value || '')
      .trim()
      .toLowerCase()
      .replace(/[’']/g, "'")
      .replace(/[.,!?$]/g, '')
      .replace(/\s+/g, ' ');
  }

  if (playButton) {
    playButton.addEventListener('click', () => {
      if (isPlaying || (speechSupported && global.speechSynthesis.speaking)) {
        stopAudio(false);
      } else {
        playFullLesson();
      }
    });
  }

  if (stopButton) stopButton.addEventListener('click', () => stopAudio(false));

  if (lessonSelect) {
    lessonSelect.addEventListener('change', () => {
      const idx = parseInt(lessonSelect.value, 10);
      if (!Number.isNaN(idx) && idx >= 0 && idx < allLessons.length) {
        currentIdx = idx;
        renderCurrentLesson();
      }
    });
  }

  if (chipsBox) {
    chipsBox.addEventListener('click', e => {
      const btn = e.target.closest('[data-lis-idx]');
      if (!btn) return;
      const idx = parseInt(btn.getAttribute('data-lis-idx'), 10);
      if (!Number.isNaN(idx) && idx >= 0 && idx < allLessons.length) {
        currentIdx = idx;
        renderCurrentLesson();
      }
    });
  }

  if (btnPrevLesson) {
    btnPrevLesson.addEventListener('click', () => {
      if (currentIdx > 0) {
        currentIdx -= 1;
        renderCurrentLesson();
      }
    });
  }

  if (btnNextLesson) {
    btnNextLesson.addEventListener('click', () => {
      if (currentIdx < allLessons.length - 1) {
        currentIdx += 1;
        renderCurrentLesson();
      }
    });
  }

  if (transcript) {
    transcript.addEventListener('click', e => {
      const lineEl = e.target.closest('[data-lis-line]');
      if (!lineEl) return;
      const idx = parseInt(lineEl.getAttribute('data-lis-line'), 10);
      const lesson = allLessons[currentIdx];
      if (lesson && lesson.lines[idx]) {
        speakSingleLine(lesson.lines[idx], idx);
      }
    });
  }

  if (transcriptToggle && transcript) {
    transcriptToggle.addEventListener('click', () => {
      const willShow = transcript.hidden;
      transcript.hidden = !willShow;
      transcriptToggle.setAttribute('aria-expanded', String(willShow));
      transcriptToggle.textContent = willShow ? 'Ẩn transcript' : 'Hiện transcript';
    });
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const lesson = allLessons[currentIdx];
    if (!lesson) return;

    const qs = lesson.questions || [];
    let score = 0;
    const feedback = [];

    qs.forEach((q, idx) => {
      const qName = 'q_' + lesson.id + '_' + idx;
      let userAnswer = '';
      let correct = false;
      let answerText = '';

      if (q.type === 'choice') {
        const selected = form.querySelector('input[name="' + qName + '"]:checked');
        userAnswer = selected ? selected.value : '';
        correct = userAnswer === q.answer;
        const rightOpt = (q.options || []).find(o => o.value === q.answer);
        answerText = rightOpt ? rightOpt.label : q.answer;
      } else {
        const field = form.querySelector('[name="' + qName + '"]');
        userAnswer = field ? field.value : '';
        const norm = normalize(userAnswer);
        correct = (q.answers || []).some(a => normalize(a) === norm);
        answerText = (q.answers && q.answers[0]) ? q.answers[0] : '';
      }

      if (correct) score += 1;

      feedback.push(
        '<li class="' + (correct ? 'is-correct' : 'is-incorrect') + '">' +
          '<strong>Câu ' + (idx + 1) + ': ' + (correct ? '✓ Chính xác' : '✕ Chưa đúng') + '.</strong> ' +
          escHtml(q.explanation || '') +
          (correct ? '' : ' <span>→ Đáp án đúng: <strong>' + escHtml(answerText) + '</strong></span>') +
        '</li>'
      );
    });

    const total = Math.max(1, qs.length);
    const percentage = Math.round((score / total) * 100);
    const prev = scoresMap[lesson.id];
    if (!prev || percentage >= prev.pct) {
      scoresMap[lesson.id] = { score: score, total: total, pct: percentage, ts: Date.now() };
      saveScores();
    }
    renderSelectors();
    updateHeaderStats();

    let message = 'Hãy mở Transcript và bấm nghe lại từng câu chưa đúng nhé!';
    if (score === total) message = '🎉 Xuất sắc! Bạn nghe chuẩn toàn bộ bài này. Hãy thử chuyển sang bài tiếp theo!';
    else if (percentage >= 60) message = '👍 Khá tốt! Hãy nghe lại những chi tiết còn nhầm để đạt điểm tối đa.';

    resultPanel.innerHTML =
      '<div class="result-summary">' +
        '<strong>Kết quả: ' + score + '/' + total + ' điểm (' + percentage + '%) — ' + escHtml(lesson.chip) + '</strong>' +
        '<p style="margin:4px 0 8px">' + message + '</p>' +
      '</div>' +
      '<ol class="result-feedback">' + feedback.join('') + '</ol>';
    resultPanel.hidden = false;
    resultPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  form.addEventListener('reset', () => {
    global.setTimeout(() => {
      if (resultPanel) {
        resultPanel.hidden = true;
        resultPanel.textContent = '';
      }
    }, 0);
  });

  loadScores();
  rebuildLessonCatalog();
  renderCurrentLesson();

  global.addEventListener('fs:data-change', e => {
    if (!e.detail || e.detail.collection === 'listening' || e.detail.collection === 'all') {
      rebuildLessonCatalog();
      renderSelectors();
      updateHeaderStats();
    }
  });

  global.addEventListener('pagehide', () => stopAudio(true));
  if (global.FlashRouter) {
    global.FlashRouter.onLeave('listening', () => stopAudio(true));
  }
})(typeof window !== 'undefined' ? window : globalThis);


/* ============================================================
   MODULE 7: QUIZ ĐẾM GIỜ (từ js/quiz.js — bọc IIFE & chỉ đếm giờ khi mở màn Quiz)
   ============================================================ */
(function (global) {
  'use strict';

  const quizBox = document.getElementById('quizBox');
  if (!quizBox) return;

  const QUESTIONS = [
    { q: 'She ___ at this university since 2023.',
      opts: ['studies', 'has studied', 'studied', 'is studying'], ans: 1,
      ex: 'Since + mốc thời gian → hiện tại hoàn thành: has studied.' },
    { q: '"Deadline" trong câu "The deadline is Friday" nghĩa là gì?',
      opts: ['Đường kẻ chết', 'Hạn chót', 'Thời khóa biểu', 'Bài kiểm tra'], ans: 1,
      ex: 'Deadline = hạn chót phải nộp bài hoặc hoàn thành việc gì đó.' },
    { q: 'The report ___ by the students last week.',
      opts: ['completed', 'was completed', 'has completed', 'completes'], ans: 1,
      ex: 'Bị động quá khứ đơn: was + V3 — báo cáo ĐƯỢC hoàn thành.' },
    { q: 'Từ nào là "môn học tiên quyết"?',
      opts: ['assignment', 'curriculum', 'prerequisite', 'plagiarism'], ans: 2,
      ex: 'Prerequisite = môn phải học trước khi được đăng ký môn khác.' },
    { q: 'If I ___ harder last term, I would have passed.',
      opts: ['worked', 'had worked', 'have worked', 'work'], ans: 1,
      ex: 'Câu điều kiện loại 3 (trái quá khứ): If + had + V3, would have + V3.' },
    { q: '"Transcript" trong ngữ cảnh đại học nghĩa là gì?',
      opts: ['Bản ghi âm', 'Bảng điểm', 'Bài phát biểu', 'Giáo trình'], ans: 1,
      ex: 'Transcript = bảng điểm chính thức của sinh viên.' },
    { q: 'You ___ wear a helmet in the lab. It is required.',
      opts: ['might', 'can', 'must', 'would'], ans: 2,
      ex: 'Must = bắt buộc theo quy định; might/can/would không diễn tả nghĩa vụ.' },
    { q: 'The lecture was postponed ___ the heavy rain.',
      opts: ['because', 'because of', 'although', 'so that'], ans: 1,
      ex: 'Because of + danh từ/cụm danh từ (the heavy rain); because + mệnh đề.' }
  ];

  const QUIZ_SECONDS = 180;
  const BEST_KEY = 'fs-quiz-best-v1';

  let idx = 0;
  let points = 0;
  let answers = [];
  let secondsLeft = QUIZ_SECONDS;
  let timerId = null;
  let finished = false;

  const elStep     = document.getElementById('qzStep');
  const elScore    = document.getElementById('qzScore');
  const elBar      = document.getElementById('qzBar');
  const elTimer    = document.getElementById('qzTimer');
  const elQuestion = document.getElementById('qzQuestion');
  const elOptions  = document.getElementById('qzOptions');
  const elExplain  = document.getElementById('qzExplain');
  const btnNext    = document.getElementById('qzNext');
  const resultBox  = document.getElementById('qzResult');
  const elFinal    = document.getElementById('qzFinal');
  const elVerdict  = document.getElementById('qzVerdict');
  const elReview   = document.getElementById('qzReview');
  const elBest     = document.getElementById('qzBest');
  const elTimeUsed = document.getElementById('qzTimeUsed');

  function fmtTime(s) {
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }

  function showBest() {
    const best = Number(global.localStorage.getItem(BEST_KEY) || 0);
    elBest.textContent = best ? 'Kỷ lục: ' + best + '/' + QUESTIONS.length * 2 + ' điểm' : 'Chưa có kỷ lục';
  }

  function pauseTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function tick() {
    secondsLeft--;
    elTimer.textContent = '⏱ ' + fmtTime(Math.max(0, secondsLeft));
    elTimer.classList.toggle('timer-low', secondsLeft <= 30);
    if (secondsLeft <= 0) finish(true);
  }

  function startTimer() {
    if (finished) return;
    pauseTimer();
    timerId = setInterval(tick, 1000);
  }

  function renderQuestion() {
    const item = QUESTIONS[idx];
    elExplain.textContent = '';
    btnNext.hidden = true;
    elStep.textContent = 'Câu ' + (idx + 1) + '/' + QUESTIONS.length;
    elScore.textContent = 'Điểm: ' + points;
    elBar.style.width = (idx / QUESTIONS.length * 100) + '%';
    elQuestion.textContent = item.q;
    elOptions.textContent = '';
    item.opts.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-option';
      const key = document.createElement('span');
      key.className = 'opt-key';
      key.textContent = 'ABCD'[i];
      const txt = document.createElement('span');
      txt.textContent = opt;
      btn.append(key, txt);
      btn.addEventListener('click', () => answer(i));
      elOptions.appendChild(btn);
    });
  }

  function alertBox(kind, title, msg) {
    const div = document.createElement('div');
    div.className = 'alert alert-' + kind;
    const icon = document.createElement('span');
    icon.className = 'alert-icon';
    icon.textContent = { success: '✓', danger: '✕', warning: '⚠', info: 'ℹ' }[kind];
    const body = document.createElement('div');
    const b = document.createElement('strong');
    b.textContent = title;
    body.appendChild(b);
    body.appendChild(document.createTextNode(msg));
    div.append(icon, body);
    return div;
  }

  function answer(i) {
    if (finished || answers[idx] !== undefined) return;
    answers[idx] = i;
    const item = QUESTIONS[idx];
    const btns = [...elOptions.children];
    btns.forEach(b => { b.disabled = true; });
    btns[item.ans].classList.add('correct');
    if (i === item.ans) {
      points += 2;
      elExplain.appendChild(alertBox('success', 'Đúng! +2 điểm. ', item.ex));
    } else {
      btns[i].classList.add('wrong');
      elExplain.appendChild(alertBox('danger', 'Chưa đúng. ', item.ex));
    }
    elScore.textContent = 'Điểm: ' + points;
    btnNext.hidden = false;
    btnNext.textContent = idx === QUESTIONS.length - 1 ? 'Xem kết quả →' : 'Câu tiếp →';
  }

  function finish(timeout) {
    if (finished) return;
    finished = true;
    pauseTimer();
    quizBox.hidden = true;
    resultBox.hidden = false;

    const max = QUESTIONS.length * 2;
    elFinal.textContent = points + '/' + max + ' điểm';
    const used = QUIZ_SECONDS - secondsLeft;
    elTimeUsed.textContent = 'Thời gian làm bài: ' + fmtTime(Math.max(0, used)) +
      (timeout ? ' (hết giờ, tự nộp)' : '');
    elVerdict.textContent =
      timeout && answers.length < QUESTIONS.length ? 'Hết giờ! Các câu chưa làm tính 0 điểm — lần sau canh giờ nhé.' :
      points >= max * 0.8 ? 'Xuất sắc — sẵn sàng cho bài thi thật!' :
      points >= max * 0.6 ? 'Khá tốt — xem lại câu sai rồi thử lại.' :
      'Cần ôn thêm — đọc kỹ giải thích các câu sai bên dưới.';

    const best = Number(global.localStorage.getItem(BEST_KEY) || 0);
    if (points > best) global.localStorage.setItem(BEST_KEY, String(points));
    showBest();

    elReview.textContent = '';
    QUESTIONS.forEach((item, i) => {
      const picked = answers[i];
      if (picked === item.ans) return;
      const msg = picked === undefined
        ? ' Bỏ trống (chưa làm). Đáp án: ' + item.opts[item.ans] + '. ' + item.ex
        : ' Bạn chọn: ' + item.opts[picked] + ' · Đáp án: ' + item.opts[item.ans] + '. ' + item.ex;
      const box = alertBox('warning', 'Câu ' + (i + 1) + ': ' + item.q, msg);
      box.style.marginBottom = 'var(--space-2)';
      elReview.appendChild(box);
    });
    if (!elReview.children.length) {
      elReview.appendChild(alertBox('success', 'Trọn vẹn! ', 'Bạn trả lời đúng toàn bộ câu hỏi.'));
    }
  }

  btnNext.addEventListener('click', () => {
    idx++;
    if (idx >= QUESTIONS.length) { finish(false); return; }
    renderQuestion();
  });

  document.getElementById('qzRestart').addEventListener('click', () => {
    idx = 0; points = 0; answers = [];
    secondsLeft = QUIZ_SECONDS; finished = false;
    elTimer.textContent = '⏱ ' + fmtTime(secondsLeft);
    elTimer.classList.remove('timer-low');
    resultBox.hidden = true;
    quizBox.hidden = false;
    renderQuestion();
    startTimer();
  });

  showBest();
  elTimer.textContent = '⏱ ' + fmtTime(secondsLeft);
  renderQuestion();

  /* Fix xung đột đồng hồ chạy ngầm: chỉ đếm giờ khi màn Quiz đang mở và đủ quyền */
  if (global.FlashRouter) {
    global.FlashRouter.onEnter('quiz', () => startTimer());
    global.FlashRouter.onLeave('quiz', () => pauseTimer());
  }
  global.addEventListener('fs:view-authorized', e => {
    if (e.detail && e.detail.slug === 'quiz') startTimer();
  });
  global.addEventListener('fs:auth-change', () => {
    const view = document.getElementById('view-quiz');
    if (!view || view.hidden) pauseTimer();
  });
})(typeof window !== 'undefined' ? window : globalThis);


/* ============================================================
   MODULE 8: NỘP BÀI TẬP SINH VIÊN (từ js/submit.js — bọc IIFE & đồng bộ hai chiều)
   ============================================================ */
(function (global) {
  'use strict';

  const submitForm = document.getElementById('submitForm');
  if (!submitForm) return;

  const STORE = 'fs-submissions-v1';

  function readStore() {
    try {
      const data = JSON.parse(global.localStorage.getItem(STORE));
      return Array.isArray(data) ? data : null;
    } catch { return null; }
  }

  function writeStore(list) {
    global.localStorage.setItem(STORE, JSON.stringify(list));
    if (typeof global.emitFlashDataChange === 'function') {
      global.emitFlashDataChange('submissions');
    }
  }

  const mockApi = {
    submit(record) {
      return new Promise(resolve => {
        setTimeout(() => {
          const list = readStore() || [];
          list.unshift(record);
          writeStore(list);
          resolve({ ok: true, id: record.id, receivedAt: new Date().toISOString() });
        }, 450);
      });
    },
    withdraw(id) {
      return new Promise(resolve => {
        setTimeout(() => {
          const list = (readStore() || []).filter(h => h.id !== id);
          writeStore(list);
          resolve({ ok: true });
        }, 180);
      });
    }
  };

  const now = Date.now();
  const seed = [
    {
      id: 'h1',
      studentName: 'Nguyễn Minh Quang',
      studentEmail: 'quang.sv@e.tlu.edu.vn',
      task: 'Unit 2: Essay — My University Life (150 từ)',
      files: ['essay-unit2-quang.pdf'],
      note: 'Em đã soát kỹ chính tả và từ vựng Unit 2.',
      ts: now - 26 * 3600e3,
      status: 'graded',
      score: '8.5/10',
      numericScore: 8.5,
      feedback: 'Mở bài tốt, bố cục rõ ràng. Chú ý chia thì hiện tại hoàn thành ở đoạn 2.'
    },
    {
      id: 'h2',
      studentName: 'Nguyễn Minh Quang',
      studentEmail: 'quang.sv@e.tlu.edu.vn',
      task: 'Unit 3: Bài tập ngữ pháp thì (15 câu)',
      files: ['grammar-unit3.docx'],
      note: 'Em làm đủ 15 câu, nhờ cô xem giúp câu 12.',
      ts: now - 3 * 3600e3,
      status: 'submitted',
      score: null,
      numericScore: null,
      feedback: ''
    }
  ];

  let history = readStore() || seed;
  if (!readStore()) global.localStorage.setItem(STORE, JSON.stringify(history));

  function timeAgo(ts) {
    const s = Math.max(0, Math.floor((Date.now() - Number(ts || Date.now())) / 1000));
    if (s < 60) return 'vừa xong';
    if (s < 3600) return Math.floor(s / 60) + ' phút trước';
    if (s < 86400) return Math.floor(s / 3600) + ' giờ trước';
    return Math.floor(s / 86400) + ' ngày trước';
  }

  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('fileInput');
  const fileList = document.getElementById('fileList');
  const OK_EXT = ['pdf', 'doc', 'docx', 'mp3', 'png', 'jpg', 'jpeg'];
  const MAX = 10 * 1024 * 1024;
  let files = [];

  function fmtSize(n) {
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1024 / 1024).toFixed(1) + ' MB';
  }
  function fileIcon(name) {
    const ext = name.split('.').pop().toLowerCase();
    return { pdf: '📕', doc: '📘', docx: '📘', mp3: '🎧', png: '🖼', jpg: '🖼', jpeg: '🖼' }[ext] || '📄';
  }
  function renderFiles() {
    fileList.textContent = '';
    files.forEach((f, i) => {
      const row = document.createElement('div');
      row.className = 'file-row';
      const ic = document.createElement('span');
      ic.className = 'file-icon';
      ic.textContent = fileIcon(f.name);
      const name = document.createElement('span');
      name.className = 'file-name';
      name.textContent = f.name;
      const size = document.createElement('span');
      size.className = 'file-size';
      size.textContent = fmtSize(f.size);
      const rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'file-remove';
      rm.textContent = '✕';
      rm.setAttribute('aria-label', 'Bỏ file ' + f.name);
      rm.addEventListener('click', () => { files.splice(i, 1); renderFiles(); });
      row.append(ic, name, size, rm);
      fileList.appendChild(row);
    });
    if (files.length) document.getElementById('f-files').classList.remove('invalid');
  }
  function addFiles(list) {
    const rejected = [];
    [...list].forEach(f => {
      const ext = f.name.split('.').pop().toLowerCase();
      if (!OK_EXT.includes(ext)) { rejected.push(f.name + ' (sai định dạng)'); return; }
      if (f.size > MAX) { rejected.push(f.name + ' (quá 10MB)'); return; }
      if (files.some(x => x.name === f.name && x.size === f.size)) return;
      files.push(f);
    });
    renderFiles();
    if (rejected.length) global.showToast('⚠ Không nhận: ' + rejected.join(', '));
  }

  dropzone.addEventListener('click', () => fileInput.click());
  dropzone.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); } });
  fileInput.addEventListener('change', () => { addFiles(fileInput.files); fileInput.value = ''; });
  ['dragenter', 'dragover'].forEach(ev => dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.add('dragover'); }));
  ['dragleave', 'drop'].forEach(ev => dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.remove('dragover'); }));
  dropzone.addEventListener('drop', e => addFiles(e.dataTransfer.files));

  const historyList = document.getElementById('historyList');
  function syncAndRenderHistory() {
    history = readStore() || history;
    historyList.textContent = '';
    document.getElementById('historyCount').textContent = history.length + ' bài';
    if (!history.length) {
      const div = document.createElement('p');
      div.className = 'muted small';
      div.style.textAlign = 'center';
      div.textContent = 'Chưa nộp bài nào — nộp bài đầu tiên ở form bên cạnh nhé!';
      historyList.appendChild(div);
      return;
    }
    history.forEach(h => {
      const row = document.createElement('div');
      row.className = 'submit-row';
      const body = document.createElement('div');
      body.className = 'post-body';
      const title = document.createElement('p');
      title.className = 'submit-title';
      title.textContent = h.task;
      const meta = document.createElement('p');
      meta.className = 'submit-meta';
      const filesArr = Array.isArray(h.files) ? h.files : [];
      meta.textContent = '📎 ' + filesArr.join(', ') + ' · ' + timeAgo(h.ts) + (h.note ? ' · ' + h.note : '');
      body.append(title, meta);
      if (h.status === 'graded' && h.feedback) {
        const fb = document.createElement('p');
        fb.className = 'submit-meta';
        fb.style.color = 'var(--success)';
        fb.style.marginTop = '4px';
        fb.textContent = '💬 Phản hồi GV: ' + h.feedback;
        body.appendChild(fb);
      }
      const badge = document.createElement('span');
      badge.className = 'status-badge ' + (h.status === 'graded' ? 'status-graded' : 'status-submitted');
      badge.textContent = h.status === 'graded' ? '✓ Đã chấm · ' + h.score : '● Đã nộp · chờ chấm';
      const undo = document.createElement('button');
      undo.type = 'button';
      undo.className = 'btn btn-ghost btn-sm';
      undo.textContent = 'Thu hồi';
      undo.addEventListener('click', () => withdraw(h.id));
      row.append(body, badge, undo);
      historyList.appendChild(row);
    });
  }

  async function withdraw(id) {
    history = readStore() || history;
    const idx = history.findIndex(h => h.id === id);
    if (idx < 0) return;
    const gone = history[idx];
    await mockApi.withdraw(id);
    syncAndRenderHistory();
    global.showToast('Đã thu hồi bài nộp.', {
      label: 'Hoàn tác',
      fn: async () => {
        await mockApi.submit(gone);
        syncAndRenderHistory();
        global.showToast('✓ Đã khôi phục bài nộp.');
      }
    });
  }

  syncAndRenderHistory();
  setInterval(syncAndRenderHistory, 60000);

  const note = document.getElementById('in-note');
  note.addEventListener('input', () => { document.getElementById('noteCount').textContent = note.value.length; });
  const task = document.getElementById('in-task');
  task.addEventListener('change', () => document.getElementById('f-task').classList.remove('invalid'));
  const btnSubmit = document.getElementById('btnSubmit');

  submitForm.addEventListener('submit', async e => {
    e.preventDefault();
    const okTask = !!task.value;
    const okFiles = files.length > 0;
    document.getElementById('f-task').classList.toggle('invalid', !okTask);
    document.getElementById('f-files').classList.toggle('invalid', !okFiles);
    if (!okTask || !okFiles) {
      global.showToast('⚠ Kiểm tra lại các mục bị viền đỏ nhé.');
      (okTask ? dropzone : task).focus();
      return;
    }
    const curUser = global.FlashAuth ? global.FlashAuth.getCurrentUser() : null;
    const record = {
      id: 's' + Date.now(),
      studentId: curUser ? curUser.id : 'u1',
      studentName: curUser ? curUser.name : 'Nguyễn Minh Quang',
      studentEmail: curUser ? curUser.email : 'quang.sv@e.tlu.edu.vn',
      task: task.value,
      files: files.map(f => f.name),
      note: note.value.trim(),
      ts: Date.now(),
      status: 'submitted',
      score: null,
      numericScore: null,
      feedback: '',
      rubric: []
    };

    btnSubmit.disabled = true;
    btnSubmit.textContent = '⏳ Đang gửi lên hệ thống…';
    const res = await mockApi.submit(record);
    btnSubmit.disabled = false;
    btnSubmit.textContent = '📤 Nộp bài';

    if (res.ok) {
      syncAndRenderHistory();
      global.showToast('✓ Đã nộp "' + record.task.slice(0, 34) + '…" — mã bài nộp ' + res.id + '. Chờ giảng viên chấm.');
      files = [];
      renderFiles();
      e.target.reset();
      document.getElementById('noteCount').textContent = '0';
    } else {
      global.showToast('✕ Gửi thất bại — thử lại nhé.');
    }
  });

  if (global.FlashRouter) {
    global.FlashRouter.onEnter('submit', syncAndRenderHistory);
  }
  global.addEventListener('fs:data-change', e => {
    if (!e.detail || e.detail.collection === 'submissions' || e.detail.collection === 'all') {
      syncAndRenderHistory();
    }
  });
  global.addEventListener('storage', e => {
    if (e.key === STORE) syncAndRenderHistory();
  });
})(typeof window !== 'undefined' ? window : globalThis);


/* ============================================================
   MODULE 9: QUẢN LÝ TỪ VỰNG (từ js/vocab-admin.js — khoanh vùng .sort-btn & chuẩn hóa schema)
   ============================================================ */
(function (global) {
  'use strict';

  const VKEY = 'fs-vocab-v1';
  const VSEED_VER_KEY = 'fs-vocab-seed-ver';
  const VSEED_VER = 'v4-384words';

  const topicName = {
    daily:    'Giao tiếp & Đời sống',
    travel:   'Du lịch & Ẩm thực',
    campus:   'Đời sống campus',
    academic: 'Từ vựng học thuật',
    toeic:    'Công sở & TOEIC',
    tech:     'Công nghệ & AI',
    ielts:    'Luyện thi IELTS',
    idioms:   'Thành ngữ & Phrasal Verbs'
  };
  const topicTag = {
    daily:    'tag-mint',
    travel:   'tag-blue',
    campus:   'tag-blue',
    academic: 'tag-mint',
    toeic:    'tag-yellow',
    tech:     'tag-blue',
    ielts:    'tag-coral',
    idioms:   'tag-yellow'
  };

  const viewVocab = document.getElementById('view-vocab-admin');
  const $ = id => document.getElementById(id);
  const form = $('vocabForm');
  const tbody = $('vocabTbody');
  if (!viewVocab || !form || !tbody) return;

  const seedWords = (global.FLASH_RICH_VOCAB || []).slice();

  function normalizeWord(w, idx) {
    return {
      id: w.id || ('w_' + idx + '_' + Date.now()),
      word: w.word || '',
      ph: w.ph || w.phonetic || '',
      mean: w.mean || w.meaning || '',
      ex: w.ex || w.example || '',
      topic: topicName[w.topic] ? w.topic : 'academic',
      ts: Number(w.ts) || (w.createdAt ? new Date(w.createdAt).getTime() : Date.now() - 86400e3)
    };
  }

  function loadWords() {
    try {
      const raw = JSON.parse(global.localStorage.getItem(VKEY));
      const ver = global.localStorage.getItem(VSEED_VER_KEY);
      if (Array.isArray(raw) && raw.length) {
        const list = raw.map(normalizeWord);
        /* Nâng cấp kho từ cũ (10 từ) lên kho 96 từ mà vẫn giữ nguyên các từ người dùng tự thêm */
        if (ver !== VSEED_VER) {
          const existing = new Set(list.map(x => x.word.toLowerCase()));
          seedWords.forEach(sw => {
            if (!existing.has(sw.word.toLowerCase())) {
              list.push(normalizeWord(sw, list.length));
            }
          });
          global.localStorage.setItem(VKEY, JSON.stringify(list));
          global.localStorage.setItem(VSEED_VER_KEY, VSEED_VER);
        }
        return list;
      }
    } catch {}
    global.localStorage.setItem(VKEY, JSON.stringify(seedWords));
    global.localStorage.setItem(VSEED_VER_KEY, VSEED_VER);
    return seedWords.slice();
  }

  let words = loadWords();
  function saveWords() {
    global.localStorage.setItem(VKEY, JSON.stringify(words));
    if (typeof global.emitFlashDataChange === 'function') global.emitFlashDataChange('vocab');
  }

  const vWord = $('v-word');
  const vPh = $('v-phonetic');
  const vMean = $('v-meaning');
  const vEx = $('v-example');
  const vTopic = $('v-topic');
  const searchInput = $('vocabSearch');
  const topicFilter = $('vocabTopicFilter');
  /* Fix xung đột: chỉ truy vấn .sort-btn bên trong #view-vocab-admin */
  const sortBtns = [...viewVocab.querySelectorAll('.sort-btn')];

  let editingId = null;
  let sortKey = 'word';
  let sortDir = 1;
  let searchTerm = '';
  let selectedTopic = 'all';

  function renderPreview() {
    $('pvWord').textContent = vWord.value.trim() || 'scholarship';
    $('pvPh').textContent = vPh.value.trim() || '/ˈskɒləʃɪp/';
    $('pvMean').textContent = vMean.value.trim() || 'học bổng';
    $('pvEx').textContent = vEx.value.trim() || 'She won a scholarship to study abroad.';
    const tag = $('pvTopic');
    tag.textContent = topicName[vTopic.value] || vTopic.value;
    tag.className = 'tag ' + (topicTag[vTopic.value] || 'tag-mint');
  }

  [vWord, vPh, vMean, vEx].forEach(el => el.addEventListener('input', () => {
    renderPreview();
    const field = el.closest('.field');
    if (field) field.classList.remove('invalid');
  }));
  vTopic.addEventListener('change', renderPreview);
  renderPreview();

  function renderStats() {
    $('statWords').textContent = words.length;
    $('statTopics').textContent = new Set(words.map(w => w.topic)).size;
    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);
    $('statNew').textContent = words.filter(w => w.ts >= dayStart.getTime()).length;
  }

  function renderTable() {
    tbody.textContent = '';
    const shown = words.filter(w => {
      const matchTopic = selectedTopic === 'all' || w.topic === selectedTopic;
      const hay = (w.word + ' ' + w.mean + ' ' + (w.ex || '') + ' ' + (w.ph || '')).toLowerCase();
      return matchTopic && hay.includes(searchTerm);
    });

    shown.sort((a, b) => {
      const va = String(a[sortKey] || '').toLowerCase();
      const vb = String(b[sortKey] || '').toLowerCase();
      return (va < vb ? -1 : va > vb ? 1 : 0) * sortDir;
    });

    $('vocabCount').textContent = shown.length + ' từ';
    sortBtns.forEach(b => {
      const arrow = b.querySelector('.sort-arrow');
      if (arrow) arrow.textContent = b.dataset.sort === sortKey ? (sortDir === 1 ? '▲' : '▼') : '';
    });

    if (!shown.length) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 4;
      td.className = 'table-empty';
      td.textContent = 'Không tìm thấy từ nào khớp bộ lọc.';
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    shown.forEach(w => {
      const tr = document.createElement('tr');

      const td1 = document.createElement('td');
      const t = document.createElement('div');
      t.className = 'cell-title';
      t.textContent = w.word;
      const sub = document.createElement('div');
      sub.className = 'cell-sub';
      sub.textContent = w.ph || 'chưa có phiên âm';
      td1.append(t, sub);

      const td2 = document.createElement('td');
      td2.textContent = w.mean;

      const td3 = document.createElement('td');
      const tag = document.createElement('span');
      tag.className = 'tag ' + (topicTag[w.topic] || 'tag-mint');
      tag.textContent = topicName[w.topic] || w.topic;
      td3.appendChild(tag);

      const td4 = document.createElement('td');
      const act = document.createElement('div');
      act.className = 'table-actions';

      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'btn btn-ghost btn-sm';
      edit.textContent = 'Sửa';
      edit.addEventListener('click', () => startEdit(w.id));

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn btn-danger btn-sm';
      del.textContent = 'Xóa';
      del.addEventListener('click', () => {
        const idx = words.findIndex(x => x.id === w.id);
        if (idx === -1) return;
        const [gone] = words.splice(idx, 1);
        if (editingId === gone.id) cancelEdit();
        saveWords();
        renderTable();
        renderStats();
        global.showToast('Đã xóa từ "' + gone.word + '"', {
          label: 'Hoàn tác',
          fn: () => {
            words.splice(Math.min(idx, words.length), 0, gone);
            saveWords();
            renderTable();
            renderStats();
            global.showToast('✓ Đã khôi phục từ.');
          }
        });
      });

      act.append(edit, del);
      td4.appendChild(act);
      tr.append(td1, td2, td3, td4);
      tbody.appendChild(tr);
    });
  }

  function startEdit(id) {
    const w = words.find(x => x.id === id);
    if (!w) return;
    editingId = id;
    vWord.value = w.word;
    vPh.value = w.ph || '';
    vMean.value = w.mean;
    vEx.value = w.ex || '';
    vTopic.value = w.topic || 'academic';
    $('btnAddWord').hidden = true;
    $('btnUpdateWord').hidden = false;
    $('btnCancelWord').hidden = false;
    renderPreview();
    vWord.focus();
    global.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelEdit() {
    editingId = null;
    form.reset();
    $('btnAddWord').hidden = false;
    $('btnUpdateWord').hidden = true;
    $('btnCancelWord').hidden = true;
    $('f-vword').classList.remove('invalid');
    $('f-vmean').classList.remove('invalid');
    renderPreview();
  }

  if (searchInput) {
    searchInput.addEventListener('input', e => {
      searchTerm = e.target.value.trim().toLowerCase();
      renderTable();
    });
  }

  if (topicFilter) {
    topicFilter.addEventListener('change', e => {
      selectedTopic = e.target.value || 'all';
      renderTable();
    });
  }

  sortBtns.forEach(b => b.addEventListener('click', () => {
    if (sortKey === b.dataset.sort) sortDir *= -1;
    else { sortKey = b.dataset.sort; sortDir = 1; }
    renderTable();
  }));

  $('btnCancelWord').addEventListener('click', cancelEdit);

  form.addEventListener('submit', e => {
    e.preventDefault();
    const okW = !!vWord.value.trim();
    const okM = !!vMean.value.trim();
    $('f-vword').classList.toggle('invalid', !okW);
    $('f-vmean').classList.toggle('invalid', !okM);
    if (!okW || !okM) {
      global.showToast('⚠ Cần nhập cả từ và nghĩa nhé.');
      return;
    }

    const cleanWord = vWord.value.trim();
    if (editingId) {
      const w = words.find(x => x.id === editingId);
      if (w) {
        w.word = cleanWord;
        w.ph = vPh.value.trim();
        w.mean = vMean.value.trim();
        w.ex = vEx.value.trim();
        w.topic = vTopic.value;
        w.ts = Date.now();
      }
      global.showToast('✓ Đã cập nhật từ "' + cleanWord + '".');
    } else {
      words.unshift({
        id: 'w' + Date.now(),
        word: cleanWord,
        ph: vPh.value.trim(),
        mean: vMean.value.trim(),
        ex: vEx.value.trim(),
        topic: vTopic.value,
        ts: Date.now()
      });
      global.showToast('✓ Đã thêm từ "' + cleanWord + '" vào kho.');
    }

    saveWords();
    cancelEdit();
    renderTable();
    renderStats();
  });

  renderTable();
  renderStats();

  if (global.FlashRouter) {
    global.FlashRouter.onEnter('vocab-admin', () => {
      words = loadWords();
      renderTable();
      renderStats();
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);


/* ============================================================
   MODULE 10: TẠO & QUẢN LÝ BÀI NGHE (từ js/listening-admin.js)
   ============================================================ */
(function (global) {
  'use strict';

  const LKEY = 'fs-listening-v1';
  const DB_NAME = 'NQPEnglishListeningDB';
  const DB_VERSION = 1;
  const AUDIO_STORE = 'audioFiles';

  const $ = id => document.getElementById(id);
  const form = $('listenForm');
  const tbody = $('listenTbody');
  if (!form || !tbody) return;

  function openAudioDB() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in global)) {
        reject(new Error('Trình duyệt không hỗ trợ IndexedDB'));
        return;
      }
      const req = global.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(AUDIO_STORE)) {
          db.createObjectStore(AUDIO_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveAudioBlob(id, file) {
    const db = await openAudioDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(AUDIO_STORE, 'readwrite');
      tx.objectStore(AUDIO_STORE).put({
        id: id,
        name: file.name,
        type: file.type,
        blob: file,
        updatedAt: Date.now()
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function getAudioBlob(id) {
    try {
      const db = await openAudioDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(AUDIO_STORE, 'readonly');
        const req = tx.objectStore(AUDIO_STORE).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return null;
    }
  }

  async function deleteAudioBlob(id) {
    try {
      const db = await openAudioDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(AUDIO_STORE, 'readwrite');
        tx.objectStore(AUDIO_STORE).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {}
  }

  const now = Date.now();
  const LSEED_VER_KEY = 'fs-listening-seed-ver';
  const LSEED_VER = 'v2-8items';
  const seedItems = [
    {
      id: 'l1',
      title: 'Unit 1 (A1) — Campus Library Orientation',
      rate: 0.85,
      audioType: 'tts',
      audioUrl: '',
      audioFileName: '',
      ts: now - 8 * 86400e3,
      lines: [
        'The university library opens at eight in the morning on weekdays.',
        'Students can borrow up to five books for two weeks.',
        'Please scan your student card at the front desk before entering.',
        'Quiet study rooms are available on the third floor.'
      ]
    },
    {
      id: 'l2',
      title: 'Unit 2 (A2) — Ordering Drinks at a Café',
      rate: 0.9,
      audioType: 'tts',
      audioUrl: '',
      audioFileName: '',
      ts: now - 7 * 86400e3,
      lines: [
        'Good morning, can I get an iced matcha latte with oat milk?',
        'Sure! Would you like to add a freshly baked croissant today?',
        'Just the drink, please. Can I pay by contactless card?',
        'Of course. Your receipt will print in just a second.'
      ]
    },
    {
      id: 'l3',
      title: 'Unit 3 (A2) — International Airport Gate Change',
      rate: 0.9,
      audioType: 'tts',
      audioUrl: '',
      audioFileName: '',
      ts: now - 6 * 86400e3,
      lines: [
        'Attention passengers on flight PA 208 departing for Tokyo.',
        'Your departure gate has changed from Gate 14 to Gate 22B.',
        'Boarding will begin in twenty minutes, starting with rows twenty to thirty-five.',
        'Please keep your passport and boarding pass ready for inspection.'
      ]
    },
    {
      id: 'l4',
      title: 'Unit 4 (B1) — Campus Health Clinic Advice',
      rate: 0.95,
      audioType: 'tts',
      audioUrl: '',
      audioFileName: '',
      ts: now - 5 * 86400e3,
      lines: [
        'Drink plenty of warm water and rest your voice for the next two days.',
        'Take one tablet after meals twice a day until your fever subsides.',
        'Avoid cold beverages and stay indoors if it rains heavily.',
        'Come back for a check-up on Friday if your cough persists.'
      ]
    },
    {
      id: 'l5',
      title: 'Unit 5 (B1) — Academic Writing Lecture Notes',
      rate: 1,
      audioType: 'tts',
      audioUrl: '',
      audioFileName: '',
      ts: now - 4 * 86400e3,
      lines: [
        'The lecture on academic essay structure starts promptly at nine.',
        'Every body paragraph should begin with a clear topic sentence.',
        'Remember to cite peer-reviewed journals to avoid accidental plagiarism.',
        'Upload your draft before midnight on Thursday for peer feedback.'
      ]
    },
    {
      id: 'l6',
      title: 'Unit 6 (B1/B2) — TOEIC Office Shipment Update',
      rate: 1,
      audioType: 'tts',
      audioUrl: '',
      audioFileName: '',
      ts: now - 3 * 86400e3,
      lines: [
        'This is a message regarding your office equipment order number 4092.',
        'The conference room monitors have shipped from our central warehouse.',
        'Delivery is scheduled between nine and eleven tomorrow morning.',
        'Please have a receptionist sign the digital delivery confirmation.'
      ]
    },
    {
      id: 'l7',
      title: 'Unit 7 (B2) — Software Team Agile Stand-up',
      rate: 1,
      audioType: 'tts',
      audioUrl: '',
      audioFileName: '',
      ts: now - 2 * 86400e3,
      lines: [
        'Yesterday we deployed the vocabulary API and fixed mobile navbar spacing.',
        'Today we are testing speech recognition across Chrome and Edge browsers.',
        'Latency dropped by thirty percent after caching static assets.',
        'Let us sync at four o’clock to finalize the release checklist.'
      ]
    },
    {
      id: 'l8',
      title: 'Unit 8 (C1) — IELTS Report on Urban Green Roofs',
      rate: 1,
      audioType: 'tts',
      audioUrl: '',
      audioFileName: '',
      ts: now - 86400e3,
      lines: [
        'Rooftop gardens significantly mitigate the urban heat island phenomenon.',
        'Empirical studies show a twenty-five percent drop in summer air-conditioning use.',
        'Moreover, planted substrates absorb stormwater during seasonal downpours.',
        'Municipal subsidies are encouraging commercial developers to adopt green architecture.'
      ]
    }
  ];

  /* Chuẩn hóa để tương thích cả bản ghi có transcript chuỗi từ data.json */
  function normalizeListenItem(it, idx) {
    let lines = Array.isArray(it.lines) ? it.lines.filter(Boolean) : [];
    if (!lines.length && it.transcript) {
      lines = String(it.transcript).split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean);
    }
    return {
      id: it.id || ('l_' + idx + '_' + Date.now()),
      title: it.title || 'Bài nghe chưa đặt tên',
      rate: Number(it.rate) || 1,
      audioType: it.audioType || 'tts',
      audioUrl: it.audioUrl || '',
      audioFileName: it.audioFileName || '',
      ts: Number(it.ts) || Date.now(),
      lines: lines
    };
  }

  function loadItems() {
    try {
      const raw = JSON.parse(global.localStorage.getItem(LKEY));
      if (Array.isArray(raw) && raw.length) {
        const normalized = raw.map(normalizeListenItem);
        if (global.localStorage.getItem(LSEED_VER_KEY) !== LSEED_VER) {
          const seedMap = new Map(seedItems.map(s => [s.id, s]));
          const existingIds = new Set();
          const upgraded = normalized.map(item => {
            existingIds.add(item.id);
            if ((item.id === 'l1' || item.id === 'l2') && item.audioType === 'tts' && seedMap.has(item.id)) {
              return seedMap.get(item.id);
            }
            return item;
          });
          seedItems.forEach(s => {
            if (!existingIds.has(s.id)) upgraded.push(s);
          });
          global.localStorage.setItem(LKEY, JSON.stringify(upgraded));
          global.localStorage.setItem(LSEED_VER_KEY, LSEED_VER);
          return upgraded;
        }
        return normalized;
      }
    } catch {}
    try {
      global.localStorage.setItem(LKEY, JSON.stringify(seedItems));
      global.localStorage.setItem(LSEED_VER_KEY, LSEED_VER);
    } catch {}
    return seedItems.slice();
  }

  let items = loadItems();
  function saveItems() {
    global.localStorage.setItem(LKEY, JSON.stringify(items));
    if (typeof global.emitFlashDataChange === 'function') global.emitFlashDataChange('listening');
  }

  const lsTitle = $('ls-title');
  const lsText = $('ls-transcript');
  const lsRate = $('ls-rate');
  const lsAudioType = $('ls-audio-type');
  const lsAudioUrlWrap = $('ls-audio-url-wrap');
  const lsAudioFileWrap = $('ls-audio-file-wrap');
  const lsAudioUrl = $('ls-audio-url');
  const lsAudioFile = $('ls-audio-file');
  const lsAudioNote = $('ls-audio-note');
  const lsAudioPreview = $('ls-audio-preview');
  const btnCancelEdit = $('btnCancelListen');
  const btnSave = $('btnSaveListen');

  let editingId = null;
  let pendingFile = null;
  let activeObjectUrl = null;

  const ttsOK = 'speechSynthesis' in global;
  if (!ttsOK) {
    $('ttsWarn').hidden = false;
    $('btnPlay').disabled = true;
    $('statVoice').textContent = 'không có';
  } else {
    $('statVoice').textContent = 'en-US';
  }

  function revokeObjectUrl() {
    if (activeObjectUrl) {
      URL.revokeObjectURL(activeObjectUrl);
      activeObjectUrl = null;
    }
  }

  function updateAudioSourceUI() {
    if (!lsAudioType) return;
    const mode = lsAudioType.value;
    if (lsAudioUrlWrap) lsAudioUrlWrap.hidden = mode !== 'url';
    if (lsAudioFileWrap) lsAudioFileWrap.hidden = mode !== 'file';

    if (mode === 'tts' && lsAudioPreview) {
      lsAudioPreview.pause();
      lsAudioPreview.hidden = true;
    } else if (mode === 'url' && lsAudioPreview && lsAudioUrl) {
      const url = lsAudioUrl.value.trim();
      if (url) {
        lsAudioPreview.src = url;
        lsAudioPreview.hidden = false;
      } else {
        lsAudioPreview.hidden = true;
      }
    }
  }

  if (lsAudioType) lsAudioType.addEventListener('change', updateAudioSourceUI);
  if (lsAudioUrl) lsAudioUrl.addEventListener('input', updateAudioSourceUI);
  if (lsAudioFile) {
    lsAudioFile.addEventListener('change', () => {
      const file = lsAudioFile.files && lsAudioFile.files[0];
      pendingFile = file || null;
      revokeObjectUrl();
      if (file && lsAudioPreview) {
        activeObjectUrl = URL.createObjectURL(file);
        lsAudioPreview.src = activeObjectUrl;
        lsAudioPreview.hidden = false;
        if (lsAudioNote) lsAudioNote.textContent = 'Đã chọn tệp: ' + file.name + ' (sẽ lưu trong IndexedDB)';
      } else if (lsAudioNote) {
        lsAudioNote.textContent = 'Chấp nhận tệp âm thanh .mp3, .wav, .ogg (lưu trên trình duyệt bằng IndexedDB).';
      }
    });
  }

  function parseLines(text) {
    return String(text || '').split('\n').map(s => s.trim()).filter(Boolean);
  }

  function renderPreview() {
    $('pvTitle').textContent = lsTitle.value.trim() || 'Bài nghe chưa đặt tên';
    $('pvRate').textContent = Number(lsRate.value).toFixed(1) + '×';
    const box = $('pvLines');
    box.textContent = '';
    const lines = parseLines(lsText.value);
    if (!lines.length) {
      const p = document.createElement('p');
      p.className = 'muted small';
      p.textContent = 'Các câu sẽ hiện dần khi bạn gõ transcript.';
      box.appendChild(p);
      return;
    }
    lines.forEach((ln, i) => {
      const div = document.createElement('div');
      div.className = 'line-item';
      const n = document.createElement('span');
      n.className = 'ln';
      n.textContent = String(i + 1).padStart(2, '0');
      const t = document.createElement('span');
      t.textContent = ln;
      div.append(n, t);
      box.appendChild(div);
    });
  }

  [lsTitle, lsText].forEach(el => el.addEventListener('input', () => {
    renderPreview();
    const field = el.closest('.field');
    if (field) field.classList.remove('invalid');
  }));
  lsRate.addEventListener('change', renderPreview);
  renderPreview();
  updateAudioSourceUI();

  let speaking = false;
  function stopSpeak() {
    if (ttsOK) global.speechSynthesis.cancel();
    if (lsAudioPreview && !lsAudioPreview.paused) lsAudioPreview.pause();
    speaking = false;
    $('btnPlay').disabled = !ttsOK;
    $('btnStop').disabled = true;
    document.querySelectorAll('#pvLines .line-item').forEach(el => el.classList.remove('speaking'));
  }

  function speakLines(lines, rate) {
    if (!ttsOK || !lines.length) {
      global.showToast('⚠ Chưa có câu nào để đọc.');
      return;
    }
    stopSpeak();
    speaking = true;
    $('btnPlay').disabled = true;
    $('btnStop').disabled = false;
    const rows = [...document.querySelectorAll('#pvLines .line-item')];
    let i = 0;
    const start = () => {
      if (!speaking) return;
      const idx = i;
      if (idx >= lines.length) {
        stopSpeak();
        global.showToast('✓ Nghe thử xong ' + lines.length + ' câu.');
        return;
      }
      rows.forEach(r => r.classList.remove('speaking'));
      if (rows[idx]) rows[idx].classList.add('speaking');
      const u = new SpeechSynthesisUtterance(lines[idx]);
      u.lang = 'en-US';
      u.rate = rate;
      u.onend = () => { i = idx + 1; start(); };
      u.onerror = () => { stopSpeak(); };
      global.speechSynthesis.speak(u);
    };
    start();
  }

  $('btnPlay').addEventListener('click', () => {
    if (lsAudioType && lsAudioType.value !== 'tts' && lsAudioPreview && lsAudioPreview.src && !lsAudioPreview.hidden) {
      stopSpeak();
      lsAudioPreview.currentTime = 0;
      lsAudioPreview.play().catch(() => speakLines(parseLines(lsText.value), Number(lsRate.value)));
      $('btnStop').disabled = false;
      return;
    }
    speakLines(parseLines(lsText.value), Number(lsRate.value));
  });
  $('btnStop').addEventListener('click', stopSpeak);
  global.addEventListener('beforeunload', () => {
    stopSpeak();
    revokeObjectUrl();
  });

  if (global.FlashRouter) {
    global.FlashRouter.onLeave('listening-admin', stopSpeak);
    global.FlashRouter.onEnter('listening-admin', () => {
      items = loadItems();
      renderTable();
    });
  }

  function resetForm() {
    editingId = null;
    pendingFile = null;
    revokeObjectUrl();
    form.reset();
    if (lsAudioType) lsAudioType.value = 'tts';
    if (lsAudioNote) lsAudioNote.textContent = 'Chấp nhận tệp âm thanh .mp3, .wav, .ogg (lưu trên trình duyệt bằng IndexedDB).';
    if (lsAudioPreview) {
      lsAudioPreview.pause();
      lsAudioPreview.removeAttribute('src');
      lsAudioPreview.hidden = true;
    }
    if (btnSave) btnSave.textContent = '💾 Lưu bài nghe';
    if (btnCancelEdit) btnCancelEdit.hidden = true;
    $('f-lstitle').classList.remove('invalid');
    $('f-lslines').classList.remove('invalid');
    updateAudioSourceUI();
    renderPreview();
  }

  if (btnCancelEdit) btnCancelEdit.addEventListener('click', resetForm);

  async function startEdit(it) {
    editingId = it.id;
    pendingFile = null;
    revokeObjectUrl();
    lsTitle.value = it.title;
    lsText.value = (it.lines || []).join('\n');
    lsRate.value = String(it.rate || 1);
    if (lsAudioType) lsAudioType.value = it.audioType || 'tts';
    if (lsAudioUrl) lsAudioUrl.value = it.audioUrl || '';
    updateAudioSourceUI();

    if (it.audioType === 'file') {
      const record = await getAudioBlob(it.id);
      if (record && record.blob && lsAudioPreview) {
        activeObjectUrl = URL.createObjectURL(record.blob);
        lsAudioPreview.src = activeObjectUrl;
        lsAudioPreview.hidden = false;
        if (lsAudioNote) lsAudioNote.textContent = 'Tệp đang lưu trong IndexedDB: ' + (record.name || it.audioFileName || 'audio');
      }
    }

    if (btnSave) btnSave.textContent = '💾 Cập nhật bài nghe';
    if (btnCancelEdit) btnCancelEdit.hidden = false;
    renderPreview();
    lsTitle.focus();
    global.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function playSavedItem(it) {
    lsTitle.value = it.title;
    lsText.value = (it.lines || []).join('\n');
    lsRate.value = String(it.rate || 1);
    renderPreview();
    global.scrollTo({ top: 0, behavior: 'smooth' });

    if (it.audioType === 'file') {
      const record = await getAudioBlob(it.id);
      if (record && record.blob && lsAudioPreview) {
        stopSpeak();
        revokeObjectUrl();
        activeObjectUrl = URL.createObjectURL(record.blob);
        lsAudioPreview.src = activeObjectUrl;
        lsAudioPreview.hidden = false;
        lsAudioPreview.play().catch(() => speakLines(it.lines, Number(it.rate || 1)));
        $('btnStop').disabled = false;
        return;
      }
    }
    if (it.audioType === 'url' && it.audioUrl && lsAudioPreview) {
      stopSpeak();
      lsAudioPreview.src = it.audioUrl;
      lsAudioPreview.hidden = false;
      lsAudioPreview.play().catch(() => speakLines(it.lines, Number(it.rate || 1)));
      $('btnStop').disabled = false;
      return;
    }
    speakLines(it.lines, Number(it.rate || 1));
  }

  function renderStats() {
    $('statItems').textContent = items.length;
    $('statLines').textContent = items.reduce((a, x) => a + (x.lines ? x.lines.length : 0), 0);
  }

  function audioSourceLabel(it) {
    if (it.audioType === 'file') return '📁 ' + (it.audioFileName || 'File IndexedDB');
    if (it.audioType === 'url' && it.audioUrl) return '🔗 Audio URL';
    return '🗣️ TTS ' + Number(it.rate || 1).toFixed(1) + '×';
  }

  function renderTable() {
    tbody.textContent = '';
    $('listenCount').textContent = items.length + ' bài';
    renderStats();

    if (!items.length) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 4;
      td.className = 'table-empty';
      td.textContent = 'Chưa lưu bài nghe nào.';
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    items.forEach(it => {
      const tr = document.createElement('tr');

      const td1 = document.createElement('td');
      const t = document.createElement('div');
      t.className = 'cell-title';
      t.textContent = it.title;
      const sub = document.createElement('div');
      sub.className = 'cell-sub';
      sub.textContent = (it.lines && it.lines[0]) || '';
      td1.append(t, sub);

      const td2 = document.createElement('td');
      const tag = document.createElement('span');
      tag.className = 'tag tag-mint';
      tag.textContent = (it.lines ? it.lines.length : 0) + ' câu';
      td2.appendChild(tag);

      const td3 = document.createElement('td');
      td3.textContent = audioSourceLabel(it);

      const td4 = document.createElement('td');
      const act = document.createElement('div');
      act.className = 'table-actions';

      const play = document.createElement('button');
      play.type = 'button';
      play.className = 'btn btn-ghost btn-sm';
      play.textContent = '▶ Phát';
      play.disabled = !ttsOK && (!it.audioType || it.audioType === 'tts');
      play.addEventListener('click', () => playSavedItem(it));

      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'btn btn-ghost btn-sm';
      edit.textContent = 'Sửa';
      edit.addEventListener('click', () => startEdit(it));

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn btn-danger btn-sm';
      del.textContent = 'Xóa';
      del.addEventListener('click', () => {
        const idx = items.findIndex(x => x.id === it.id);
        if (idx === -1) return;
        const [gone] = items.splice(idx, 1);
        if (editingId === gone.id) resetForm();
        saveItems();
        renderTable();
        global.showToast('Đã xóa bài "' + gone.title.slice(0, 28) + '"', {
          label: 'Hoàn tác',
          fn: () => {
            items.splice(Math.min(idx, items.length), 0, gone);
            saveItems();
            renderTable();
            global.showToast('✓ Đã khôi phục bài nghe.');
          }
        });
      });

      act.append(play, edit, del);
      td4.appendChild(act);
      tr.append(td1, td2, td3, td4);
      tbody.appendChild(tr);
    });
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const okT = !!lsTitle.value.trim();
    const lines = parseLines(lsText.value);
    const okL = lines.length > 0;
    $('f-lstitle').classList.toggle('invalid', !okT);
    $('f-lslines').classList.toggle('invalid', !okL);
    if (!okT || !okL) {
      global.showToast('⚠ Cần tên bài và ít nhất một câu transcript.');
      return;
    }

    const mode = lsAudioType ? lsAudioType.value : 'tts';
    const audioUrl = mode === 'url' && lsAudioUrl ? lsAudioUrl.value.trim() : '';
    const itemId = editingId || ('l' + Date.now());
    let audioFileName = '';

    if (mode === 'file') {
      if (pendingFile) {
        try {
          await saveAudioBlob(itemId, pendingFile);
          audioFileName = pendingFile.name;
        } catch {
          global.showToast('⚠ Không lưu được tệp âm thanh vào IndexedDB, chuyển sang giọng đọc TTS.');
        }
      } else if (editingId) {
        const prev = items.find(x => x.id === editingId);
        audioFileName = prev ? prev.audioFileName || '' : '';
      }
    } else if (editingId) {
      await deleteAudioBlob(editingId);
    }

    const payload = {
      id: itemId,
      title: lsTitle.value.trim(),
      lines: lines,
      rate: Number(lsRate.value),
      audioType: mode === 'file' && !audioFileName ? 'tts' : mode,
      audioUrl: audioUrl,
      audioFileName: audioFileName,
      ts: Date.now()
    };

    if (editingId) {
      const idx = items.findIndex(x => x.id === editingId);
      if (idx !== -1) items[idx] = payload;
      global.showToast('✅ Đã cập nhật bài nghe "' + payload.title.slice(0, 30) + '".');
    } else {
      items.unshift(payload);
      global.showToast('✅ Đã lưu bài nghe "' + payload.title.slice(0, 30) + '" (' + lines.length + ' câu).');
    }

    saveItems();
    renderTable();
    resetForm();
  });

  renderTable();
})(typeof window !== 'undefined' ? window : globalThis);


/* ============================================================
   MODULE 11: XƯỞNG TẠO QUIZ (từ js/quiz-admin.js)
   ============================================================ */
(function (global) {
  'use strict';

  const viewQuizAdmin = document.getElementById('view-quiz-admin');
  const quizForm = document.getElementById('quizForm');
  if (!viewQuizAdmin || !quizForm) return;

  const QKEY = 'fs-quizzes-v1';
  const now = Date.now();

  const seedSaved = [{
    id: 'qz1',
    title: 'Unit 2: Academic Vocabulary',
    desc: 'Ôn từ vựng học thuật trước giữa kỳ',
    ts: now - 2 * 86400e3,
    questions: [
      { id: 's1', text: 'Từ "assignment" trong tiếng Anh đại học nghĩa là gì?', options: ['Bài tập được giao', 'Kỳ nghỉ lễ', 'Phòng thí nghiệm'], correct: 0, explain: 'assignment = bài tập / nhiệm vụ được giao về nhà.' },
      { id: 's2', text: 'Chọn từ nghĩa là "hạn chót nộp bài":', options: ['semester', 'deadline', 'lecture'], correct: 1, explain: 'deadline = hạn chót; submit your assignment before the deadline.' },
      { id: 's3', text: '"Plagiarism" là hành vi nào?', options: ['Học nhóm', 'Đạo văn', 'Nghỉ học'], correct: 1, explain: 'plagiarism = đạo văn, sao chép bài của người khác.' }
    ]
  }];

  function loadSaved() {
    try {
      const raw = JSON.parse(global.localStorage.getItem(QKEY));
      if (Array.isArray(raw) && raw.length) return raw;
    } catch {}
    return seedSaved.slice();
  }

  let saved = loadSaved();
  function saveSaved() {
    global.localStorage.setItem(QKEY, JSON.stringify(saved));
    if (typeof global.emitFlashDataChange === 'function') global.emitFlashDataChange('quizzes');
  }

  let draft = [
    { id: 'd1', text: 'Từ "curriculum" nghĩa là gì?', options: ['Chương trình học', 'Bảng điểm', 'Học bổng'], correct: 0, explain: 'curriculum = toàn bộ chương trình / khung môn học của một khóa.' },
    { id: 'd2', text: 'Chọn nghĩa đúng của "transcript":', options: ['Bản ghi âm', 'Bảng điểm chính thức', 'Thẻ sinh viên'], correct: 1, explain: 'transcript = bảng điểm chính thức do trường cấp.' }
  ];
  let editingId = null;

  const $ = id => document.getElementById(id);
  const qTitle = $('q-title'), qDesc = $('q-desc'), qText = $('q-text'), qExplain = $('q-explain');
  const optInputs = [0, 1, 2, 3].map(i => $('opt-' + i));
  const radios = [...viewQuizAdmin.querySelectorAll('input[name="q-correct"]')];

  function paintCorrect() {
    const sel = radios.find(r => r.checked);
    optInputs.forEach((inp, i) => inp.closest('.opt-row').classList.toggle('is-correct', !!sel && Number(sel.value) === i));
  }
  radios.forEach(r => r.addEventListener('change', paintCorrect));

  const qList = $('qList');
  function renderDraft() {
    qList.textContent = '';
    $('draftCount').textContent = draft.length;
    $('statDraft').textContent = draft.length;
    if (!draft.length) {
      const p = document.createElement('p');
      p.className = 'muted small';
      p.textContent = 'Bản nháp đang trống — thêm câu hỏi đầu tiên ở form phía trên.';
      qList.appendChild(p);
      return;
    }
    draft.forEach((q, i) => {
      const item = document.createElement('div');
      item.className = 'q-item' + (q.id === editingId ? ' editing' : '');
      const num = document.createElement('span');
      num.className = 'q-num';
      num.textContent = i + 1;
      const body = document.createElement('div');
      body.className = 'q-body';
      const t = document.createElement('div');
      t.className = 'q-text';
      t.textContent = q.text;
      const a = document.createElement('div');
      a.className = 'q-ans';
      a.textContent = '✔ Đáp án đúng: ' + 'ABCD'[q.correct] + '. ' + q.options[q.correct];
      body.append(t, a);
      const act = document.createElement('div');
      act.className = 'q-actions';
      const mk = (label, title, fn, cls) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn btn-sm ' + (cls || 'btn-ghost');
        b.textContent = label;
        b.title = title;
        b.addEventListener('click', fn);
        return b;
      };
      act.append(
        mk('↑', 'Lên một bậc', () => move(i, -1)),
        mk('↓', 'Xuống một bậc', () => move(i, 1)),
        mk('✏️', 'Sửa câu này', () => startEdit(q.id)),
        mk('✕', 'Xóa câu này', () => removeQuestion(i), 'btn-danger')
      );
      item.append(num, body, act);
      qList.appendChild(item);
    });
  }

  function move(i, dir) {
    const j = i + dir;
    if (j < 0 || j >= draft.length) return;
    [draft[i], draft[j]] = [draft[j], draft[i]];
    renderDraft(); resetPreview();
  }

  function removeQuestion(i) {
    const [gone] = draft.splice(i, 1);
    if (editingId === gone.id) cancelEdit();
    renderDraft(); resetPreview();
    global.showToast('Đã xóa câu ' + (i + 1) + '.', {
      label: 'Hoàn tác',
      fn: () => {
        draft.splice(Math.min(i, draft.length), 0, gone);
        renderDraft(); resetPreview();
        global.showToast('✓ Đã khôi phục câu hỏi.');
      }
    });
  }

  function readForm() {
    const options = optInputs.map(o => o.value.trim());
    const sel = radios.find(r => r.checked);
    return {
      text: qText.value.trim(),
      options,
      correct: sel ? Number(sel.value) : -1,
      explain: qExplain.value.trim()
    };
  }

  function validQuestion(f) {
    const filled = f.options.filter(Boolean).length;
    const okText = !!f.text;
    const okOpts = filled >= 2 && f.correct >= 0 && !!f.options[f.correct];
    $('f-qtext').classList.toggle('invalid', !okText);
    $('f-opts').classList.toggle('invalid', !okOpts);
    if (!okText || !okOpts) {
      global.showToast('⚠ Kiểm tra câu hỏi: cần nội dung, ≥2 đáp án và tick đáp án đúng.');
      return false;
    }
    return true;
  }

  function compactOptions(f) {
    const keep = f.options.map((o, i) => ({ o, i })).filter(x => x.o);
    const correct = keep.findIndex(x => x.i === f.correct);
    return { options: keep.map(x => x.o), correct };
  }

  function clearForm() {
    qText.value = ''; qExplain.value = '';
    optInputs.forEach(o => { o.value = ''; });
    radios.forEach(r => { r.checked = false; });
    paintCorrect();
    $('f-qtext').classList.remove('invalid');
    $('f-opts').classList.remove('invalid');
  }

  $('btnAdd').addEventListener('click', () => {
    const f = readForm();
    if (!validQuestion(f)) return;
    const c = compactOptions(f);
    draft.push({ id: 'q' + Date.now(), text: f.text, options: c.options, correct: c.correct, explain: f.explain });
    clearForm(); renderDraft(); resetPreview();
    global.showToast('✓ Đã thêm câu ' + draft.length + ' vào bản nháp.');
  });

  function startEdit(id) {
    const q = draft.find(x => x.id === id);
    if (!q) return;
    editingId = id;
    qText.value = q.text;
    qExplain.value = q.explain || '';
    optInputs.forEach((o, i) => { o.value = q.options[i] || ''; });
    radios.forEach(r => { r.checked = Number(r.value) === q.correct; });
    paintCorrect();
    $('btnAdd').hidden = true;
    $('btnUpdate').hidden = false;
    $('btnCancelEdit').hidden = false;
    renderDraft();
    qText.focus();
  }

  function cancelEdit() {
    editingId = null;
    clearForm();
    $('btnAdd').hidden = false;
    $('btnUpdate').hidden = true;
    $('btnCancelEdit').hidden = true;
    renderDraft();
  }

  $('btnCancelEdit').addEventListener('click', cancelEdit);
  $('btnUpdate').addEventListener('click', () => {
    const f = readForm();
    if (!validQuestion(f)) return;
    const q = draft.find(x => x.id === editingId);
    if (!q) { cancelEdit(); return; }
    const c = compactOptions(f);
    q.text = f.text; q.options = c.options; q.correct = c.correct; q.explain = f.explain;
    cancelEdit(); renderDraft(); resetPreview();
    global.showToast('✓ Đã cập nhật câu hỏi.');
  });
  [qText, qExplain, ...optInputs].forEach(el => el.addEventListener('input', () => el.closest('.field').classList.remove('invalid')));

  let pIdx = 0, pPoints = 0, pLocked = false, pDone = false;
  const pvEmpty = $('pvEmpty'), pvPlay = $('pvPlay'), pvResult = $('pvResult');

  function resetPreview() {
    pIdx = 0; pPoints = 0; pLocked = false; pDone = false;
    $('statPreview').textContent = '—';
    renderPreview();
  }

  function renderPreview() {
    if (!draft.length) {
      pvEmpty.hidden = false; pvPlay.hidden = true; pvResult.hidden = true;
      return;
    }
    pvEmpty.hidden = true;
    if (pDone) {
      pvPlay.hidden = true; pvResult.hidden = false;
      $('pvFinalScore').textContent = pPoints + '/' + draft.length;
      const pct = pPoints / draft.length;
      $('pvVerdict').textContent = pct === 1 ? 'Tuyệt đối! Đề này vừa sức lớp mình 🎉' : pct >= 0.6 ? 'Khá ổn — rà lại câu sai trước khi giao cho lớp.' : 'Đề hơi khó hoặc đáp án chưa rõ — nên sửa lại câu sai.';
      $('statPreview').textContent = pPoints + '/' + draft.length;
      return;
    }
    pvPlay.hidden = false; pvResult.hidden = true;
    const q = draft[pIdx];
    $('pvStep').textContent = 'Câu ' + (pIdx + 1) + ' / ' + draft.length + ' · ' + (qTitle.value.trim() || 'Quiz chưa đặt tên');
    $('pvQuestion').textContent = q.text;
    const box = $('pvOptions');
    box.textContent = '';
    q.options.forEach((opt, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'quiz-option';
      const key = document.createElement('span');
      key.className = 'opt-key';
      key.textContent = 'ABCD'[i];
      const txt = document.createElement('span');
      txt.textContent = opt;
      b.append(key, txt);
      b.addEventListener('click', () => pickPreview(i, b));
      box.appendChild(b);
    });
    $('pvExplain').hidden = true;
    $('pvScore').textContent = pPoints + ' điểm';
    const next = $('pvNext');
    next.disabled = true;
    next.textContent = pIdx === draft.length - 1 ? 'Xem kết quả 🏁' : 'Câu tiếp →';
    pLocked = false;
  }

  function pickPreview(i, btn) {
    if (pLocked) return;
    pLocked = true;
    const q = draft[pIdx];
    const opts = [...$('pvOptions').children];
    opts.forEach(o => { o.disabled = true; });
    if (opts[q.correct]) opts[q.correct].classList.add('correct');
    if (i === q.correct) { pPoints++; }
    else { btn.classList.add('wrong'); }
    $('pvScore').textContent = pPoints + ' điểm';
    if (q.explain) {
      const ex = $('pvExplain');
      ex.textContent = '💡 ' + q.explain;
      ex.hidden = false;
    }
    $('pvNext').disabled = false;
  }

  $('pvNext').addEventListener('click', () => {
    if (pIdx === draft.length - 1) { pDone = true; }
    else { pIdx++; }
    renderPreview();
  });
  $('pvRestart').addEventListener('click', resetPreview);

  function timeAgo(ts) {
    const s = Math.max(0, Math.floor((Date.now() - Number(ts || Date.now())) / 1000));
    if (s < 60) return 'vừa xong';
    if (s < 3600) return Math.floor(s / 60) + ' phút trước';
    if (s < 86400) return Math.floor(s / 3600) + ' giờ trước';
    return Math.floor(s / 86400) + ' ngày trước';
  }

  const savedTbody = $('savedTbody');
  function renderSaved() {
    savedTbody.textContent = '';
    $('savedCount').textContent = saved.length + ' quiz';
    $('statSaved').textContent = saved.length;
    if (!saved.length) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 4;
      td.className = 'table-empty';
      td.textContent = 'Chưa lưu quiz nào — soạn câu hỏi rồi bấm “Lưu quiz”.';
      tr.appendChild(td);
      savedTbody.appendChild(tr);
      return;
    }
    saved.forEach(qz => {
      const tr = document.createElement('tr');
      const td1 = document.createElement('td');
      const t = document.createElement('div');
      t.className = 'cell-title';
      t.textContent = qz.title;
      const sub = document.createElement('div');
      sub.className = 'cell-sub';
      sub.textContent = qz.desc || 'Không có mô tả';
      td1.append(t, sub);
      const td2 = document.createElement('td');
      const tag = document.createElement('span');
      tag.className = 'tag tag-mint';
      tag.textContent = (qz.questions ? qz.questions.length : 0) + ' câu';
      td2.appendChild(tag);
      const td3 = document.createElement('td');
      td3.textContent = timeAgo(qz.ts);
      const td4 = document.createElement('td');
      const act = document.createElement('div');
      act.className = 'table-actions';
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'btn btn-ghost btn-sm';
      open.textContent = 'Mở';
      open.addEventListener('click', () => {
        draft = (qz.questions || []).map(q => ({ ...q, options: [...q.options] }));
        qTitle.value = qz.title;
        qDesc.value = qz.desc || '';
        cancelEdit(); renderDraft(); resetPreview();
        global.showToast('✓ Đã nạp "' + qz.title.slice(0, 30) + '" vào bản nháp.');
        global.scrollTo({ top: 0, behavior: 'smooth' });
      });
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn btn-danger btn-sm';
      del.textContent = 'Xóa';
      del.addEventListener('click', () => {
        const idx = saved.findIndex(x => x.id === qz.id);
        if (idx < 0) return;
        const [gone] = saved.splice(idx, 1);
        saveSaved(); renderSaved();
        global.showToast('Đã xóa quiz "' + gone.title.slice(0, 28) + '"', {
          label: 'Hoàn tác',
          fn: () => {
            saved.splice(Math.min(idx, saved.length), 0, gone);
            saveSaved(); renderSaved();
            global.showToast('✓ Đã khôi phục quiz.');
          }
        });
      });
      act.append(open, del);
      td4.appendChild(act);
      tr.append(td1, td2, td3, td4);
      savedTbody.appendChild(tr);
    });
  }

  quizForm.addEventListener('submit', e => {
    e.preventDefault();
    const okTitle = !!qTitle.value.trim();
    $('f-qtitle').classList.toggle('invalid', !okTitle);
    if (!okTitle) { global.showToast('⚠ Đặt tên quiz trước khi lưu nhé.'); qTitle.focus(); return; }
    if (!draft.length) { global.showToast('⚠ Quiz chưa có câu hỏi nào — thêm ít nhất 1 câu.'); return; }
    saved.unshift({
      id: 'qz' + Date.now(),
      title: qTitle.value.trim(),
      desc: qDesc.value.trim(),
      ts: Date.now(),
      questions: draft.map(q => ({ ...q, options: [...q.options] }))
    });
    saveSaved(); renderSaved();
    global.showToast('✅ Đã lưu quiz "' + qTitle.value.trim().slice(0, 30) + '" (' + draft.length + ' câu) vào kho đề!');
    draft = [];
    qTitle.value = ''; qDesc.value = '';
    cancelEdit(); renderDraft(); resetPreview();
  });
  qTitle.addEventListener('input', () => $('f-qtitle').classList.remove('invalid'));

  renderDraft();
  renderSaved();
  resetPreview();

  if (global.FlashRouter) {
    global.FlashRouter.onEnter('quiz-admin', () => {
      saved = loadSaved();
      renderSaved();
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);


/* ============================================================
   MODULE 12: DANH SÁCH BÀI NỘP & BÀN CHẤM BÀI (từ js/grading.js)
   (Đã tách ID thống kê riêng #subStat* và #grdStat* & nhận ?id=... qua SPA)
   ============================================================ */
(function (global) {
  'use strict';

  const SKEY = 'fs-submissions-v1';

  function createSeed() {
    const now = Date.now();
    return [
      {
        id: 'h1',
        studentName: 'Nguyễn Minh Quang',
        studentEmail: 'quang.sv@e.tlu.edu.vn',
        task: 'Unit 2: Essay — My University Life (150 từ)',
        files: ['essay-unit2-quang.pdf'],
        note: 'Em đã soát kỹ chính tả và từ vựng Unit 2.',
        ts: now - 26 * 3600e3,
        status: 'graded',
        score: '8.5/10',
        numericScore: 8.5,
        feedback: 'Mở bài tốt, bố cục rõ ràng. Chú ý chia thì hiện tại hoàn thành ở đoạn 2.',
        rubric: [true, true, true, false],
        gradedAt: new Date(now - 20 * 3600e3).toISOString(),
        gradedBy: 'ThS. Trần Thị Bích'
      },
      {
        id: 'h2',
        studentName: 'Nguyễn Minh Quang',
        studentEmail: 'quang.sv@e.tlu.edu.vn',
        task: 'Unit 3: Bài tập ngữ pháp thì (15 câu)',
        files: ['grammar-unit3.docx'],
        note: 'Em làm đủ 15 câu, nhờ cô xem giúp câu 12.',
        ts: now - 3 * 3600e3,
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
        studentName: 'Lê Thảo Vy',
        studentEmail: 'vy.sv@e.tlu.edu.vn',
        task: 'Unit 4: Ghi âm luyện nói — Introduce Your Hometown (2 phút)',
        files: ['speaking-hometown-vy.mp3', 'script-vy.pdf'],
        note: 'Em có đính kèm kịch bản bài nói ạ.',
        ts: now - 5 * 3600e3,
        status: 'submitted',
        score: null,
        numericScore: null,
        feedback: '',
        rubric: [],
        gradedAt: null,
        gradedBy: null
      },
      {
        id: 'h4',
        studentName: 'Trần Thu Hà',
        studentEmail: 'ha.sv@e.tlu.edu.vn',
        task: 'Unit 2: Essay — My University Life (150 từ)',
        files: ['essay-unit2-thuha.pdf'],
        note: 'Bài viết dài 168 từ, dùng 6 từ vựng mới.',
        ts: now - 30 * 3600e3,
        status: 'graded',
        score: '9.5/10',
        numericScore: 9.5,
        feedback: 'Bài viết mạch lạc, vận dụng từ vựng học thuật rất tự nhiên!',
        rubric: [true, true, true, true],
        gradedAt: new Date(now - 24 * 3600e3).toISOString(),
        gradedBy: 'ThS. Trần Thị Bích'
      },
      {
        id: 'h5',
        studentName: 'Trần Thu Hà',
        studentEmail: 'ha.sv@e.tlu.edu.vn',
        task: 'Unit 5: Tóm tắt bài nghe Daily Stand-up Meeting',
        files: ['summary-standup-ha.docx'],
        note: 'Em tóm tắt 3 ý chính theo cấu trúc Yesterday / Today / Blockers.',
        ts: now - 1 * 3600e3,
        status: 'submitted',
        score: null,
        numericScore: null,
        feedback: '',
        rubric: [],
        gradedAt: null,
        gradedBy: null
      }
    ];
  }

  function normalizeSub(item) {
    const scoreNum = typeof item.numericScore === 'number'
      ? item.numericScore
      : (item.score ? parseFloat(item.score) : null);
    return {
      id: item.id || ('s' + Date.now()),
      studentName: item.studentName || 'Sinh viên lớp CSE122',
      studentEmail: item.studentEmail || '',
      task: item.task || 'Bài tập chưa đặt tên',
      files: Array.isArray(item.files) ? item.files : [],
      note: item.note || '',
      ts: Number(item.ts) || Date.now(),
      status: item.status === 'graded' ? 'graded' : 'submitted',
      score: item.score || (scoreNum !== null && !Number.isNaN(scoreNum) ? scoreNum + '/10' : null),
      numericScore: (scoreNum !== null && !Number.isNaN(scoreNum)) ? scoreNum : null,
      feedback: item.feedback || '',
      rubric: Array.isArray(item.rubric) ? item.rubric : [],
      gradedAt: item.gradedAt || null,
      gradedBy: item.gradedBy || null
    };
  }

  function readSubsSync() {
    try {
      const raw = JSON.parse(global.localStorage.getItem(SKEY));
      if (Array.isArray(raw) && raw.length) return raw.map(normalizeSub);
    } catch {}
    const seeded = createSeed();
    global.localStorage.setItem(SKEY, JSON.stringify(seeded));
    return seeded;
  }

  function writeSubsSync(list) {
    global.localStorage.setItem(SKEY, JSON.stringify(list));
    if (typeof global.emitFlashDataChange === 'function') {
      global.emitFlashDataChange('submissions');
    }
  }

  async function loadSubmissions() {
    if (global.FlashAPI && global.FlashAPI.submissions) {
      try {
        const list = await global.FlashAPI.submissions.list();
        if (Array.isArray(list) && list.length) return list.map(normalizeSub);
      } catch {}
    }
    return readSubsSync();
  }

  async function saveGradeRecord(id, payload) {
    if (global.FlashAPI && global.FlashAPI.submissions) {
      try {
        await global.FlashAPI.submissions.grade(id, payload);
        return await loadSubmissions();
      } catch {}
    }
    const list = readSubsSync();
    const target = list.find(x => x.id === id);
    if (target) {
      target.status = 'graded';
      target.numericScore = Number(payload.score);
      target.score = Number(payload.score) + '/10';
      target.feedback = payload.feedback;
      target.rubric = payload.rubric;
      target.gradedAt = new Date().toISOString();
      target.gradedBy = payload.gradedBy || 'Giảng viên';
      writeSubsSync(list);
    }
    return list;
  }

  const $ = id => document.getElementById(id);

  function initials(name) {
    const parts = String(name || 'SV').trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function timeAgo(ts) {
    const s = Math.max(0, Math.floor((Date.now() - Number(ts || Date.now())) / 1000));
    if (s < 60) return 'vừa xong';
    if (s < 3600) return Math.floor(s / 60) + ' phút trước';
    if (s < 86400) return Math.floor(s / 3600) + ' giờ trước';
    return Math.floor(s / 86400) + ' ngày trước';
  }

  function calcAverage(list) {
    const graded = list.filter(s => s.status === 'graded' && s.numericScore !== null);
    if (!graded.length) return '—';
    const avg = graded.reduce((acc, s) => acc + s.numericScore, 0) / graded.length;
    return avg.toFixed(1) + '/10';
  }

  /* ----- 12.1 Màn hình Danh sách bài nộp (#view-submissions) ----- */
  function initSubmissionsPage(initialList) {
    const viewSub = $('view-submissions');
    const tbody = $('subTbody');
    if (!viewSub || !tbody) return;

    let subs = initialList;
    let filter = '';
    let searchTerm = '';
    let sortDir = -1;

    function renderStats() {
      if ($('subStatTotal'))   $('subStatTotal').textContent   = subs.length;
      if ($('subStatPending')) $('subStatPending').textContent = subs.filter(s => s.status === 'submitted').length;
      if ($('subStatGraded'))  $('subStatGraded').textContent  = subs.filter(s => s.status === 'graded').length;
      if ($('subStatAvg'))     $('subStatAvg').textContent     = calcAverage(subs);
    }

    function renderTable() {
      tbody.textContent = '';
      const shown = subs
        .filter(s => !filter || s.status === filter)
        .filter(s => {
          if (!searchTerm) return true;
          const hay = (s.task + ' ' + s.studentName + ' ' + s.files.join(' ') + ' ' + s.id).toLowerCase();
          return hay.includes(searchTerm);
        })
        .sort((a, b) => (a.ts - b.ts) * sortDir);

      if ($('subCount')) $('subCount').textContent = shown.length + ' bài';
      const arrow = viewSub.querySelector('[data-sort="ts"] .sort-arrow');
      if (arrow) arrow.textContent = sortDir === 1 ? '▲' : '▼';
      renderStats();

      if (!shown.length) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 5;
        td.className = 'table-empty';
        td.textContent = 'Không có bài nộp nào khớp bộ lọc hiện tại.';
        tr.appendChild(td);
        tbody.appendChild(tr);
        return;
      }

      shown.forEach(s => {
        const tr = document.createElement('tr');

        const td1 = document.createElement('td');
        const wrap = document.createElement('div');
        wrap.className = 'student-cell';
        const av = document.createElement('span');
        av.className = 'avatar';
        av.textContent = initials(s.studentName);
        const info = document.createElement('div');
        const t = document.createElement('div');
        t.className = 'cell-title';
        t.textContent = s.task;
        const sub = document.createElement('div');
        sub.className = 'cell-sub';
        sub.textContent = s.studentName + ' · mã ' + s.id;
        info.append(t, sub);
        wrap.append(av, info);
        td1.appendChild(wrap);

        const td2 = document.createElement('td');
        td2.textContent = s.files.length ? s.files.join(', ') : 'Không có tệp';

        const td3 = document.createElement('td');
        td3.textContent = timeAgo(s.ts);

        const td4 = document.createElement('td');
        const badge = document.createElement('span');
        badge.className = 'status-badge ' + (s.status === 'graded' ? 'status-graded' : 'status-submitted');
        badge.textContent = s.status === 'graded' ? '✓ Đã chấm · ' + s.score : '● Chờ chấm';
        td4.appendChild(badge);

        const td5 = document.createElement('td');
        const act = document.createElement('div');
        act.className = 'table-actions';

        const viewBtn = document.createElement('button');
        viewBtn.type = 'button';
        viewBtn.className = 'btn btn-ghost btn-sm';
        viewBtn.textContent = 'Xem';
        viewBtn.addEventListener('click', () => openDetail(s.id));

        const gradeLink = document.createElement('a');
        gradeLink.className = s.status === 'submitted' ? 'btn btn-mint btn-sm' : 'btn btn-outline btn-sm';
        gradeLink.href = 'grading.html?id=' + encodeURIComponent(s.id);
        gradeLink.textContent = s.status === 'submitted' ? 'Chấm →' : 'Sửa điểm';

        act.append(viewBtn, gradeLink);
        td5.appendChild(act);

        tr.append(td1, td2, td3, td4, td5);
        tbody.appendChild(tr);
      });
    }

    function openDetail(id) {
      const s = subs.find(x => x.id === id);
      if (!s) return;
      $('detailCard').hidden = false;
      if ($('dStudent')) $('dStudent').textContent = s.studentName + (s.studentEmail ? ' · ' + s.studentEmail : '');
      $('dTask').textContent = s.task;

      const fb = $('dFiles');
      fb.textContent = '';
      s.files.forEach(f => {
        const chip = document.createElement('span');
        chip.className = 'file-chip';
        chip.textContent = '📄 ' + f;
        fb.appendChild(chip);
      });

      $('dMeta').textContent = 'Nộp ' + timeAgo(s.ts) + ' · mã bài ' + s.id;
      $('dNote').textContent = s.note ? 'Ghi chú của sinh viên: ' + s.note : 'Sinh viên không để lại ghi chú.';

      const box = $('dGradeBox');
      box.textContent = '';
      if (s.status === 'graded') {
        const panel = document.createElement('div');
        panel.className = 'grade-done';
        panel.style.padding = 'var(--space-4)';
        const score = document.createElement('div');
        score.className = 'result-score';
        score.textContent = s.score;
        const fbBox = document.createElement('div');
        fbBox.className = 'feedback-preview';
        fbBox.textContent = s.feedback ? '💬 Nhận xét: ' + s.feedback : 'Chưa có nhận xét kèm theo.';
        const meta = document.createElement('p');
        meta.className = 'small muted';
        meta.style.marginTop = 'var(--space-3)';
        meta.textContent = 'Người chấm: ' + (s.gradedBy || 'Giảng viên');
        const editLink = document.createElement('a');
        editLink.className = 'btn btn-outline btn-sm';
        editLink.href = 'grading.html?id=' + encodeURIComponent(s.id);
        editLink.textContent = '✏️ Sửa điểm & phản hồi';
        panel.append(score, fbBox, meta, editLink);
        box.appendChild(panel);
      } else {
        const alertEl = document.createElement('div');
        alertEl.className = 'alert alert-info';
        alertEl.textContent = 'Bài chưa chấm. Chuyển sang Bàn chấm bài để nhập điểm theo rubric và lưu nhận xét.';
        const a = document.createElement('a');
        a.className = 'btn btn-primary btn-sm';
        a.href = 'grading.html?id=' + encodeURIComponent(s.id);
        a.style.marginTop = 'var(--space-3)';
        a.textContent = '✅ Chấm bài này ngay';
        const wrap = document.createElement('div');
        wrap.append(alertEl, a);
        box.appendChild(wrap);
      }
      $('detailCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    if ($('subSearch')) {
      $('subSearch').addEventListener('input', e => {
        searchTerm = e.target.value.trim().toLowerCase();
        renderTable();
      });
    }
    const sortBtn = viewSub.querySelector('[data-sort="ts"]');
    if (sortBtn) {
      sortBtn.addEventListener('click', () => {
        sortDir *= -1;
        renderTable();
      });
    }
    const chips = [...viewSub.querySelectorAll('#filterRow .chip')];
    chips.forEach(c => c.addEventListener('click', () => {
      filter = c.dataset.f;
      chips.forEach(x => {
        const on = x === c;
        x.classList.toggle('tag-solid', on);
        x.classList.toggle('tag-outline', !on);
      });
      renderTable();
    }));
    if ($('dClose')) {
      $('dClose').addEventListener('click', () => { $('detailCard').hidden = true; });
    }
    if ($('btnResetDemo')) {
      $('btnResetDemo').addEventListener('click', async () => {
        if (global.FlashAPI && global.FlashAPI.submissions) {
          subs = (await global.FlashAPI.submissions.reset()).map(normalizeSub);
        } else {
          subs = createSeed();
          writeSubsSync(subs);
        }
        $('detailCard').hidden = true;
        renderTable();
        global.showToast('↻ Đã khôi phục danh sách bài nộp mẫu.');
      });
    }

    function refreshSubs() {
      subs = readSubsSync();
      renderTable();
    }

    if (global.FlashRouter) {
      global.FlashRouter.onEnter('submissions', refreshSubs);
    }
    global.addEventListener('fs:data-change', e => {
      if (!e.detail || e.detail.collection === 'submissions' || e.detail.collection === 'all') {
        refreshSubs();
      }
    });
    global.addEventListener('storage', e => {
      if (e.key === SKEY) refreshSubs();
    });

    renderTable();
  }

  /* ----- 12.2 Màn hình Chấm bài & Phản hồi (#view-grading) ----- */
  function initGradingPage(initialList) {
    const viewGrade = $('view-grading');
    const queue = $('gradeQueue');
    const gradeForm = $('gradeForm');
    const gradeEmpty = $('gradeEmpty');
    if (!viewGrade || !queue || !gradeForm) return;

    let subs = initialList;
    let selectedId = null;
    let activeTab = 'submitted';

    const scoreInput = $('g-score');
    const feedbackInput = $('g-feedback');
    const rubricInputs = [...viewGrade.querySelectorAll('#rubric input[type="checkbox"]')];
    const tabs = [...viewGrade.querySelectorAll('#queueTabs [data-qtab]')];

    function calcRubricSum() {
      return rubricInputs.reduce((sum, cb) => sum + (cb.checked ? Number(cb.dataset.pts || 0) : 0), 0);
    }

    function updateRubricUI() {
      rubricInputs.forEach(cb => {
        const row = cb.closest('.rubric-item');
        if (row) row.classList.toggle('checked', cb.checked);
      });
      if ($('rubricSum')) {
        $('rubricSum').textContent = 'Rubric đang gợi ý: ' + calcRubricSum() + 'đ / 10đ';
      }
    }

    function updateCharCount() {
      if ($('fbCharCount') && feedbackInput) {
        $('fbCharCount').textContent = String(feedbackInput.value.length);
      }
    }

    function renderStats() {
      if ($('grdStatPending')) $('grdStatPending').textContent = subs.filter(s => s.status === 'submitted').length;
      if ($('grdStatGraded'))  $('grdStatGraded').textContent  = subs.filter(s => s.status === 'graded').length;
      if ($('grdStatAvg'))     $('grdStatAvg').textContent     = calcAverage(subs);
    }

    function renderQueue() {
      queue.textContent = '';
      const filtered = subs.filter(s => activeTab === 'all' || s.status === activeTab);
      renderStats();

      if (!filtered.length) {
        const p = document.createElement('p');
        p.className = 'muted small';
        p.textContent = activeTab === 'submitted'
          ? 'Không còn bài chờ chấm 🎉 Bạn có thể xem lại ở tab "Đã chấm".'
          : 'Chưa có bài nộp nào trong mục này.';
        queue.appendChild(p);
        return;
      }

      filtered.forEach(s => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'grade-item' + (s.id === selectedId ? ' selected' : '');

        const av = document.createElement('span');
        av.className = 'avatar';
        av.textContent = initials(s.studentName);

        const body = document.createElement('div');
        body.className = 'post-body';

        const t = document.createElement('p');
        t.className = 'submit-title';
        t.textContent = s.task;

        const m = document.createElement('p');
        m.className = 'submit-meta';
        m.textContent = s.studentName + ' · 📎 ' + s.files.length + ' tệp · ' + timeAgo(s.ts);

        body.append(t, m);

        const badge = document.createElement('span');
        badge.className = 'status-badge ' + (s.status === 'graded' ? 'status-graded' : 'status-submitted');
        badge.textContent = s.status === 'graded' ? s.score : 'Chờ';

        btn.append(av, body, badge);
        btn.addEventListener('click', () => selectSubmission(s.id));
        queue.appendChild(btn);
      });
    }

    function selectSubmission(id) {
      const s = subs.find(x => x.id === id);
      if (!s) return;
      selectedId = id;
      gradeEmpty.hidden = true;
      gradeForm.hidden = false;

      if ($('gStudent')) $('gStudent').textContent = s.studentName + (s.studentEmail ? ' · ' + s.studentEmail : '');
      if ($('gStatusBadge')) {
        $('gStatusBadge').className = 'status-badge ' + (s.status === 'graded' ? 'status-graded' : 'status-submitted');
        $('gStatusBadge').textContent = s.status === 'graded' ? '✓ Đã chấm · ' + s.score : '● Chờ chấm';
      }
      $('gTask').textContent = s.task;

      const filesBox = $('gFiles');
      filesBox.textContent = '';
      s.files.forEach(f => {
        const chip = document.createElement('span');
        chip.className = 'file-chip';
        chip.textContent = '📄 ' + f;
        filesBox.appendChild(chip);
      });

      $('gMeta').textContent = 'Nộp ' + timeAgo(s.ts) + ' · mã ' + s.id;
      $('gNote').textContent = s.note ? 'Ghi chú của sinh viên: ' + s.note : 'Không có ghi chú kèm theo.';

      scoreInput.value = s.numericScore !== null ? String(s.numericScore) : '';
      feedbackInput.value = s.feedback || '';
      rubricInputs.forEach((cb, i) => {
        cb.checked = Boolean(s.rubric && s.rubric[i]);
      });
      updateRubricUI();
      updateCharCount();

      $('f-score').classList.remove('invalid');
      if ($('f-feedback')) $('f-feedback').classList.remove('invalid');
      if ($('btnSaveGrade')) {
        $('btnSaveGrade').textContent = s.status === 'graded'
          ? '💾 Cập nhật điểm & phản hồi'
          : '✅ Lưu điểm & phản hồi';
      }
      renderQueue();
    }

    tabs.forEach(tab => tab.addEventListener('click', () => {
      activeTab = tab.dataset.qtab;
      tabs.forEach(t => {
        const on = t === tab;
        t.classList.toggle('tag-solid', on);
        t.classList.toggle('tag-outline', !on);
      });
      renderQueue();
    }));

    rubricInputs.forEach(cb => cb.addEventListener('change', () => {
      updateRubricUI();
      if (!scoreInput.value) {
        scoreInput.value = String(calcRubricSum());
        $('f-score').classList.remove('invalid');
      }
    }));

    if ($('btnApplyRubric')) {
      $('btnApplyRubric').addEventListener('click', () => {
        scoreInput.value = String(calcRubricSum());
        $('f-score').classList.remove('invalid');
        global.showToast('✓ Đã điền điểm gợi ý từ rubric (' + calcRubricSum() + '/10).');
      });
    }

    viewGrade.querySelectorAll('#quickChips .quick-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const snippet = chip.dataset.text || '';
        const cur = feedbackInput.value.trim();
        feedbackInput.value = cur ? cur + ' ' + snippet : snippet;
        if ($('f-feedback')) $('f-feedback').classList.remove('invalid');
        updateCharCount();
        feedbackInput.focus();
      });
    });

    scoreInput.addEventListener('input', () => $('f-score').classList.remove('invalid'));
    feedbackInput.addEventListener('input', () => {
      if ($('f-feedback')) $('f-feedback').classList.remove('invalid');
      updateCharCount();
    });

    if ($('btnCancelGrade')) {
      $('btnCancelGrade').addEventListener('click', () => {
        selectedId = null;
        gradeForm.hidden = true;
        gradeEmpty.hidden = false;
        renderQueue();
      });
    }

    gradeForm.addEventListener('submit', async e => {
      e.preventDefault();
      if (!selectedId) return;

      const rawScore = scoreInput.value.trim();
      const val = Number(rawScore);
      const okScore = rawScore !== '' && !Number.isNaN(val) && val >= 0 && val <= 10 && Math.round(val * 2) === val * 2;
      const fb = feedbackInput.value.trim();
      const okFeedback = fb.length >= 5;

      $('f-score').classList.toggle('invalid', !okScore);
      if ($('f-feedback')) $('f-feedback').classList.toggle('invalid', !okFeedback);

      if (!okScore || !okFeedback) {
        global.showToast('⚠ Vui lòng kiểm tra điểm (0–10, bước 0.5) và nhận xét tối thiểu 5 ký tự.');
        (okScore ? feedbackInput : scoreInput).focus();
        return;
      }

      const currentUser = global.FlashAuth ? global.FlashAuth.getCurrentUser() : null;
      const btn = $('btnSaveGrade');
      if (btn) {
        btn.disabled = true;
        btn.textContent = '⏳ Đang lưu phản hồi…';
      }

      subs = await saveGradeRecord(selectedId, {
        score: val,
        feedback: fb,
        rubric: rubricInputs.map(cb => cb.checked),
        gradedBy: currentUser ? currentUser.name : 'ThS. Trần Thị Bích'
      });

      if (btn) btn.disabled = false;
      global.showToast('✅ Đã lưu điểm ' + val + '/10 và phản hồi cho sinh viên.');

      const nextPending = subs.find(s => s.status === 'submitted');
      if (activeTab === 'submitted' && nextPending) {
        selectSubmission(nextPending.id);
      } else if (activeTab === 'submitted') {
        selectedId = null;
        gradeForm.hidden = true;
        gradeEmpty.hidden = false;
        renderQueue();
      } else {
        selectSubmission(selectedId);
      }
    });

    function openByTargetId(params) {
      subs = readSubsSync();
      const targetId = params && typeof params.get === 'function' ? params.get('id') : null;
      if (targetId) {
        const target = subs.find(x => x.id === targetId);
        if (target) {
          activeTab = target.status === 'graded' ? 'graded' : 'submitted';
          tabs.forEach(t => {
            const on = t.dataset.qtab === activeTab;
            t.classList.toggle('tag-solid', on);
            t.classList.toggle('tag-outline', !on);
          });
          selectSubmission(target.id);
          return;
        }
      }
      renderQueue();
    }

    if (global.FlashRouter) {
      global.FlashRouter.onEnter('grading', openByTargetId);
    }
    global.addEventListener('fs:data-change', e => {
      if (!e.detail || e.detail.collection === 'submissions' || e.detail.collection === 'all') {
        subs = readSubsSync();
        renderQueue();
      }
    });
    global.addEventListener('storage', e => {
      if (e.key === SKEY) {
        subs = readSubsSync();
        renderQueue();
      }
    });

    openByTargetId(global.FlashRouter ? global.FlashRouter.getParams() : new URLSearchParams(global.location.search));
  }

  async function bootstrap() {
    const list = await loadSubmissions();
    initSubmissionsPage(list);
    initGradingPage(list);
  }

  bootstrap();
})(typeof window !== 'undefined' ? window : globalThis);


/* ============================================================
   MODULE 13: DASHBOARD THỐNG KÊ & BIỂU ĐỒ CANVAS (từ js/dashboard.js)
   ============================================================ */
(function (global) {
  'use strict';

  const SUBMISSIONS_STORAGE_KEY = 'engflow_submissions';

  const DEFAULT_SUBMISSIONS = [
    { id: 'd1', studentName: 'Nguyễn Minh Anh', lesson: 'Bài 1: Chào hỏi', score: 8.5, status: 'graded', submittedAt: '2026-12-10' },
    { id: 'd2', studentName: 'Trần Quốc Bảo',   lesson: 'Bài 1: Chào hỏi', score: 7.0, status: 'graded', submittedAt: '2026-12-11' },
    { id: 'd3', studentName: 'Lê Thu Hà',       lesson: 'Bài 1: Chào hỏi', score: 9.0, status: 'graded', submittedAt: '2026-12-12' },
    { id: 'd4', studentName: 'Nguyễn Minh Anh', lesson: 'Bài 2: Khách sạn', score: 8.0, status: 'graded', submittedAt: '2026-12-13' },
    { id: 'd5', studentName: 'Phạm Hoàng Nam',  lesson: 'Bài 2: Khách sạn', score: 6.5, status: 'graded', submittedAt: '2026-12-14' },
    { id: 'd6', studentName: 'Lê Thu Hà',       lesson: 'Bài 2: Khách sạn', score: 9.5, status: 'graded', submittedAt: '2026-12-14' },
    { id: 'd7', studentName: 'Trần Quốc Bảo',   lesson: 'Bài 3: Phỏng vấn', score: 7.5, status: 'graded', submittedAt: '2026-12-16' },
    { id: 'd8', studentName: 'Đỗ Gia Linh',     lesson: 'Bài 3: Phỏng vấn', score: 8.8, status: 'graded', submittedAt: '2026-12-17' }
  ];

  const filterLessonSelect = document.getElementById('filter-lesson-select');
  const refreshDashboardBtn = document.getElementById('refresh-dashboard-btn');
  const statStudentsEl = document.getElementById('stat-students');
  const statSubmissionsEl = document.getElementById('stat-submissions');
  const statGradedEl = document.getElementById('stat-graded');
  const statAverageScoreEl = document.getElementById('stat-average-score');
  const chartCanvas = document.getElementById('score-chart');
  const chartNote = document.getElementById('chart-note');
  const listCountEl = document.getElementById('list-count');
  const submissionListWrapper = document.getElementById('submission-table-wrapper');

  if (!filterLessonSelect || !chartCanvas || !submissionListWrapper) return;

  let cachedSubmissions = [];

  function escapeHtml(value) {
    const div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  function parseNumericScore(rawScore, numericScore) {
    if (typeof numericScore === 'number' && !Number.isNaN(numericScore)) return numericScore;
    if (typeof rawScore === 'number' && !Number.isNaN(rawScore)) return rawScore;
    if (typeof rawScore === 'string' && rawScore.trim()) {
      const m = rawScore.match(/(\d+(?:\.\d+)?)/);
      if (m) return Number(m[1]);
    }
    return null;
  }

  function formatDate(item) {
    if (item.submittedAt) return String(item.submittedAt).slice(0, 10);
    if (item.ts) {
      const d = new Date(item.ts);
      if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
    }
    return 'Chưa rõ';
  }

  function normalizeSubmission(item, fromApi) {
    const score = parseNumericScore(item.score, item.numericScore);
    const status = item.status || (score !== null ? 'graded' : 'submitted');
    return {
      id: item.id || ('s_' + Math.random().toString(36).slice(2, 8)),
      studentName: item.studentName || 'Sinh viên',
      lesson: item.lesson || item.task || 'Bài tập chung',
      score: score,
      status: status,
      submittedAt: formatDate(item),
      canGrade: Boolean(fromApi && item.id)
    };
  }

  function loadLocalFallback() {
    try {
      const raw = global.localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map(item => normalizeSubmission(item, false));
        }
      }
    } catch {}
    return DEFAULT_SUBMISSIONS.map(item => normalizeSubmission(item, false));
  }

  async function loadSubmissions() {
    const combined = [];

    /* Đọc trực tiếp khóa fs-submissions-v1 trước để đồng bộ tức thì không bị trễ mạng giả lập */
    try {
      const fsRaw = global.localStorage.getItem('fs-submissions-v1');
      if (fsRaw) {
        const fsParsed = JSON.parse(fsRaw);
        if (Array.isArray(fsParsed) && fsParsed.length > 0) {
          fsParsed.forEach(item => combined.push(normalizeSubmission(item, true)));
        }
      }
    } catch {}

    if (!combined.length && global.FlashAPI && global.FlashAPI.submissions) {
      try {
        const apiList = await global.FlashAPI.submissions.list();
        if (Array.isArray(apiList) && apiList.length > 0) {
          apiList.forEach(item => combined.push(normalizeSubmission(item, true)));
        }
      } catch {}
    }

    try {
      const raw = global.localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          parsed.forEach(item => combined.push(normalizeSubmission(item, false)));
        }
      }
    } catch {}

    if (combined.length > 0) return combined;
    return loadLocalFallback();
  }

  function populateLessonFilter(submissions) {
    const previousValue = filterLessonSelect.value || 'all';
    const lessonSet = new Set();
    submissions.forEach(item => { if (item.lesson) lessonSet.add(item.lesson); });

    filterLessonSelect.innerHTML = '<option value="all">Tất cả bài học</option>';
    Array.from(lessonSet).sort().forEach(lesson => {
      const option = document.createElement('option');
      option.value = lesson;
      option.textContent = lesson;
      filterLessonSelect.appendChild(option);
    });

    if (previousValue === 'all' || lessonSet.has(previousValue)) {
      filterLessonSelect.value = previousValue;
    } else {
      filterLessonSelect.value = 'all';
    }
  }

  function getFilteredSubmissions(submissions) {
    const selectedLesson = filterLessonSelect.value;
    if (selectedLesson === 'all') return submissions;
    return submissions.filter(item => item.lesson === selectedLesson);
  }

  function calculateStats(submissions) {
    const studentSet = new Set();
    let scoreSum = 0;
    let scoredCount = 0;

    submissions.forEach(item => {
      if (item.studentName) studentSet.add(item.studentName.trim().toLowerCase());
      if (typeof item.score === 'number' && !Number.isNaN(item.score)) {
        scoreSum += item.score;
        scoredCount += 1;
      }
    });

    return {
      studentCount: studentSet.size,
      submissionCount: submissions.length,
      gradedCount: scoredCount,
      averageScore: scoredCount > 0 ? scoreSum / scoredCount : 0
    };
  }

  function groupAverageByLesson(submissions) {
    const groups = {};
    submissions.forEach(item => {
      const key = item.lesson || 'Khác';
      if (!groups[key]) groups[key] = { sum: 0, scored: 0, total: 0 };
      groups[key].total += 1;
      if (typeof item.score === 'number' && !Number.isNaN(item.score)) {
        groups[key].sum += item.score;
        groups[key].scored += 1;
      }
    });

    return Object.keys(groups).map(lessonName => {
      const info = groups[lessonName];
      const avg = info.scored > 0 ? info.sum / info.scored : 0;
      return {
        label: lessonName,
        value: Number(avg.toFixed(2)),
        scored: info.scored,
        count: info.total
      };
    });
  }

  function truncateLabel(text, maxLen) {
    const s = String(text || '');
    return s.length > maxLen ? s.slice(0, maxLen - 1) + '…' : s;
  }

  function drawBarChart(dataPoints) {
    const ctx = chartCanvas.getContext('2d');
    if (!ctx) return;

    const isDark = document.documentElement.dataset.theme === 'dark';
    const bgColor = isDark ? '#141a29' : '#ffffff';
    const gridColor = isDark ? '#283149' : '#e5e7eb';
    const axisColor = isDark ? '#64748b' : '#9ca3af';
    const textColor = isDark ? '#f1f5f9' : '#111827';
    const mutedColor = isDark ? '#94a3b8' : '#6b7280';
    const barColor = isDark ? '#34d399' : '#10b981';
    const barPendingColor = isDark ? '#475569' : '#cbd5e1';

    const width = chartCanvas.width;
    const height = chartCanvas.height;

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, width, height);

    if (dataPoints.length === 0) {
      ctx.fillStyle = mutedColor;
      ctx.font = '16px Alexandria, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Chưa có dữ liệu để vẽ biểu đồ.', width / 2, height / 2);
      return;
    }

    const paddingTop = 36;
    const paddingRight = 28;
    const paddingBottom = 72;
    const paddingLeft = 52;

    const chartWidth = width - paddingLeft - paddingRight;
    const chartHeight = height - paddingTop - paddingBottom;
    const maxScore = 10;

    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    ctx.fillStyle = mutedColor;
    ctx.font = '12px Alexandria, Arial, sans-serif';
    ctx.textAlign = 'right';

    for (let step = 0; step <= 5; step += 1) {
      const scoreValue = step * 2;
      const y = paddingTop + chartHeight - (scoreValue / maxScore) * chartHeight;
      ctx.beginPath();
      ctx.moveTo(paddingLeft, y);
      ctx.lineTo(width - paddingRight, y);
      ctx.stroke();
      ctx.fillText(String(scoreValue), paddingLeft - 10, y + 4);
    }

    ctx.strokeStyle = axisColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(paddingLeft, paddingTop);
    ctx.lineTo(paddingLeft, paddingTop + chartHeight);
    ctx.lineTo(width - paddingRight, paddingTop + chartHeight);
    ctx.stroke();

    const slotWidth = chartWidth / dataPoints.length;
    const barWidth = Math.min(84, slotWidth * 0.55);
    const maxLabelChars = Math.max(12, Math.floor(slotWidth / 7.5));

    dataPoints.forEach((point, index) => {
      const x = paddingLeft + index * slotWidth + (slotWidth - barWidth) / 2;
      const hasScore = point.scored > 0;
      const barHeight = hasScore ? (point.value / maxScore) * chartHeight : 6;
      const y = paddingTop + chartHeight - barHeight;

      ctx.fillStyle = hasScore ? barColor : barPendingColor;
      ctx.fillRect(x, y, barWidth, barHeight);

      ctx.fillStyle = textColor;
      ctx.font = 'bold 13px Alexandria, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(hasScore ? point.value.toFixed(2) : 'Chờ chấm', x + barWidth / 2, y - 8);

      ctx.fillStyle = textColor;
      ctx.font = '12px Alexandria, Arial, sans-serif';
      ctx.fillText(truncateLabel(point.label, maxLabelChars), x + barWidth / 2, paddingTop + chartHeight + 24);

      ctx.fillStyle = mutedColor;
      ctx.font = '11px Alexandria, Arial, sans-serif';
      ctx.fillText('(' + point.scored + '/' + point.count + ' đã chấm)', x + barWidth / 2, paddingTop + chartHeight + 44);
    });
  }

  function renderSubmissionsList(submissions) {
    submissionListWrapper.innerHTML = '';
    if (listCountEl) listCountEl.textContent = submissions.length + ' bản ghi';

    if (submissions.length === 0) {
      submissionListWrapper.innerHTML = '<p class="muted">Chưa có bài nộp nào phù hợp bộ lọc.</p>';
      return;
    }

    submissions.forEach(item => {
      const row = document.createElement('div');
      row.className = 'submission-item';

      const hasScore = typeof item.score === 'number' && !Number.isNaN(item.score);
      const badgeClass = hasScore ? 'tag tag-mint' : 'tag tag-yellow';
      const badgeText = hasScore ? 'Điểm: ' + item.score.toFixed(1) + ' / 10' : 'Chờ chấm điểm';
      const actionLink = item.canGrade
        ? '<a class="btn btn-ghost btn-sm" href="grading.html?id=' + encodeURIComponent(item.id) + '">' + (hasScore ? 'Xem / Sửa điểm' : 'Chấm ngay') + '</a>'
        : '';

      row.innerHTML =
        '<div>' +
          '<strong>' + escapeHtml(item.studentName) + '</strong>' +
          '<p>' + escapeHtml(item.lesson) + ' — Ngày nộp: ' + escapeHtml(item.submittedAt) + '</p>' +
        '</div>' +
        '<div class="submission-item-meta">' +
          '<span class="' + badgeClass + '">' + badgeText + '</span>' +
          actionLink +
        '</div>';

      submissionListWrapper.appendChild(row);
    });
  }

  function renderFromCache() {
    populateLessonFilter(cachedSubmissions);

    const filteredSubmissions = getFilteredSubmissions(cachedSubmissions);
    const stats = calculateStats(filteredSubmissions);

    statStudentsEl.textContent = String(stats.studentCount);
    statSubmissionsEl.textContent = String(stats.submissionCount);
    if (statGradedEl) statGradedEl.textContent = String(stats.gradedCount);
    statAverageScoreEl.textContent = stats.gradedCount > 0 ? stats.averageScore.toFixed(2) + ' / 10' : '—';

    const chartData = groupAverageByLesson(filteredSubmissions);
    drawBarChart(chartData);

    chartNote.textContent =
      'Đang hiển thị ' + chartData.length + ' bài học với ' +
      stats.submissionCount + ' bài nộp (' + stats.gradedCount + ' bài đã có điểm).';

    renderSubmissionsList(filteredSubmissions);
  }

  async function renderDashboard(showFeedback) {
    cachedSubmissions = await loadSubmissions();
    renderFromCache();
    if (showFeedback) {
      global.showToast('✓ Đã làm mới dữ liệu thống kê.');
    }
  }

  filterLessonSelect.addEventListener('change', renderFromCache);
  if (refreshDashboardBtn) {
    refreshDashboardBtn.addEventListener('click', () => renderDashboard(true));
  }

  const themeObserver = new MutationObserver(() => {
    if (cachedSubmissions.length) {
      drawBarChart(groupAverageByLesson(getFilteredSubmissions(cachedSubmissions)));
    }
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme']
  });

  if (global.FlashRouter) {
    global.FlashRouter.onEnter('dashboard', () => renderDashboard(false));
  }
  global.addEventListener('fs:data-change', e => {
    if (!e.detail || e.detail.collection === 'submissions' || e.detail.collection === 'all') {
      renderDashboard(false);
    }
  });
  global.addEventListener('storage', () => renderDashboard(false));

  renderDashboard(false);
})(typeof window !== 'undefined' ? window : globalThis);


/* ============================================================
   MODULE 14: QUẢN LÝ NGƯỜI DÙNG ADMIN (từ js/users.js — #usrStat* & khoanh vùng sort)
   ============================================================ */
(function (global) {
  'use strict';

  const UKEY = 'fs-users-v1';

  const ROLE_LABELS = {
    student: 'Sinh viên',
    teacher: 'Giảng viên',
    admin:   'Admin'
  };

  function createSeedUsers() {
    return [
      { id: 'u1', name: 'Nguyễn Minh Quang', email: 'quang.sv@e.tlu.edu.vn',   role: 'student', level: 'B1', status: 'active', streak: 7,  learnedCount: 148, createdAt: '2026-09-05T08:00:00Z' },
      { id: 'u2', name: 'Lê Thảo Vy',        email: 'vy.sv@e.tlu.edu.vn',      role: 'student', level: 'A2', status: 'active', streak: 4,  learnedCount: 86,  createdAt: '2026-09-08T09:15:00Z' },
      { id: 'u3', name: 'Phạm Đức Anh',      email: 'ducanh.sv@e.tlu.edu.vn',  role: 'student', level: 'B2', status: 'locked', streak: 0,  learnedCount: 210, createdAt: '2026-09-12T10:30:00Z' },
      { id: 'u4', name: 'Trần Thu Hà',       email: 'ha.sv@e.tlu.edu.vn',      role: 'student', level: 'B1', status: 'active', streak: 12, learnedCount: 265, createdAt: '2026-09-15T14:20:00Z' },
      { id: 'u5', name: 'ThS. Trần Thị Bích',email: 'bich.gv@e.tlu.edu.vn',    role: 'teacher', level: 'C1', status: 'active', streak: 15, learnedCount: 0,   createdAt: '2026-08-20T07:45:00Z' },
      { id: 'u6', name: 'ThS. Hoàng Quốc Bảo',email:'bao.gv@e.tlu.edu.vn',     role: 'teacher', level: 'C1', status: 'active', streak: 9,  learnedCount: 0,   createdAt: '2026-08-25T08:30:00Z' },
      { id: 'u7', name: 'Dương Tuấn Phong',  email: 'phong.admin@e.tlu.edu.vn',role: 'admin',   level: 'C1', status: 'active', streak: 21, learnedCount: 320, createdAt: '2026-08-01T07:00:00Z' }
    ];
  }

  function readUsersSync() {
    try {
      const raw = JSON.parse(global.localStorage.getItem(UKEY));
      if (Array.isArray(raw) && raw.length) return raw;
    } catch {}
    const seeded = createSeedUsers();
    global.localStorage.setItem(UKEY, JSON.stringify(seeded));
    return seeded;
  }

  function writeUsersSync(list) {
    global.localStorage.setItem(UKEY, JSON.stringify(list));
  }

  async function loadUsers() {
    if (global.FlashAPI && global.FlashAPI.users) {
      try {
        const list = await global.FlashAPI.users.list();
        if (Array.isArray(list) && list.length) return list;
      } catch {}
    }
    return readUsersSync();
  }

  const $ = id => document.getElementById(id);

  function initials(name) {
    const parts = String(name || '?').trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function validEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
  }

  async function init() {
    const viewUsers = $('view-users');
    const tbody = $('userTbody');
    if (!viewUsers || !tbody) return;

    let users = await loadUsers();
    let searchTerm = '';
    let roleFilter = '';
    let statusFilter = '';
    let sortDir = 1;

    function activeAdminCount(excludeId) {
      return users.filter(u => u.role === 'admin' && u.status === 'active' && u.id !== excludeId).length;
    }

    function persist() {
      writeUsersSync(users);
      if (global.FlashNav && typeof global.FlashNav.renderAll === 'function') {
        global.FlashNav.renderAll();
      }
    }

    function renderStats() {
      if ($('usrStatTotal'))  $('usrStatTotal').textContent  = users.length;
      if ($('usrStatActive')) $('usrStatActive').textContent = users.filter(u => u.status === 'active').length;
      if ($('usrStatLocked')) $('usrStatLocked').textContent = users.filter(u => u.status === 'locked').length;
      if ($('usrStatStaff'))  $('usrStatStaff').textContent  = users.filter(u => u.role === 'teacher' || u.role === 'admin').length;
    }

    function renderTable() {
      tbody.textContent = '';
      renderStats();

      const shown = users
        .filter(u => !roleFilter || u.role === roleFilter)
        .filter(u => !statusFilter || u.status === statusFilter)
        .filter(u => {
          if (!searchTerm) return true;
          const hay = (u.name + ' ' + u.email + ' ' + u.id + ' ' + (ROLE_LABELS[u.role] || u.role)).toLowerCase();
          return hay.includes(searchTerm);
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'vi') * sortDir);

      $('userCount').textContent = shown.length + ' tài khoản';
      const arrow = viewUsers.querySelector('[data-sort="name"] .sort-arrow');
      if (arrow) arrow.textContent = sortDir === 1 ? '▲' : '▼';

      if (!shown.length) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 5;
        td.className = 'table-empty';
        td.textContent = 'Không tìm thấy tài khoản nào khớp điều kiện lọc.';
        tr.appendChild(td);
        tbody.appendChild(tr);
        return;
      }

      shown.forEach(u => {
        const tr = document.createElement('tr');
        if (u.status === 'locked') tr.classList.add('row-locked');

        const td1 = document.createElement('td');
        const cell = document.createElement('div');
        cell.className = 'user-cell';
        const av = document.createElement('span');
        av.className = 'avatar';
        av.textContent = initials(u.name);
        const info = document.createElement('div');
        const name = document.createElement('div');
        name.className = 'cell-title';
        name.textContent = u.name;
        const email = document.createElement('div');
        email.className = 'cell-sub';
        email.textContent = u.email + ' · mã ' + u.id;
        info.append(name, email);
        cell.append(av, info);
        td1.appendChild(cell);

        const td2 = document.createElement('td');
        const lvl = document.createElement('span');
        lvl.className = 'tag tag-blue';
        lvl.textContent = u.level || 'B1';
        const prog = document.createElement('div');
        prog.className = 'cell-sub';
        prog.style.marginTop = '4px';
        prog.textContent = u.role === 'student'
          ? (u.learnedCount || 0) + ' từ · 🔥 ' + (u.streak || 0) + ' ngày'
          : 'Tài khoản ' + (ROLE_LABELS[u.role] || u.role);
        td2.append(lvl, prog);

        const td3 = document.createElement('td');
        const sel = document.createElement('select');
        sel.className = 'select role-select';
        sel.setAttribute('aria-label', 'Đổi vai trò của ' + u.name);
        ['student', 'teacher', 'admin'].forEach(r => {
          const opt = document.createElement('option');
          opt.value = r;
          opt.textContent = ROLE_LABELS[r];
          if (r === u.role) opt.selected = true;
          sel.appendChild(opt);
        });
        sel.addEventListener('change', () => changeRole(u.id, sel.value, sel));
        td3.appendChild(sel);

        const td4 = document.createElement('td');
        const badge = document.createElement('span');
        badge.className = 'status-badge ' + (u.status === 'locked' ? 'status-locked' : 'status-active');
        badge.textContent = u.status === 'locked' ? '🔒 Đã khóa' : '● Hoạt động';
        td4.appendChild(badge);

        const td5 = document.createElement('td');
        const act = document.createElement('div');
        act.className = 'table-actions';

        const lockBtn = document.createElement('button');
        lockBtn.type = 'button';
        lockBtn.className = u.status === 'locked' ? 'btn btn-mint btn-sm' : 'btn btn-outline btn-sm';
        lockBtn.textContent = u.status === 'locked' ? '🔓 Mở khóa' : '🔒 Khóa';
        lockBtn.addEventListener('click', () => toggleLock(u.id));

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'btn btn-ghost btn-sm';
        editBtn.textContent = 'Sửa';
        editBtn.addEventListener('click', () => openModal(u));

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn-danger btn-sm';
        delBtn.textContent = 'Xóa';
        delBtn.addEventListener('click', () => removeUser(u.id));

        act.append(lockBtn, editBtn, delBtn);
        td5.appendChild(act);

        tr.append(td1, td2, td3, td4, td5);
        tbody.appendChild(tr);
      });
    }

    async function changeRole(id, newRole, selectEl) {
      const target = users.find(u => u.id === id);
      if (!target || target.role === newRole) return;
      if (target.role === 'admin' && newRole !== 'admin' && activeAdminCount(id) === 0) {
        if (selectEl) selectEl.value = 'admin';
        global.showToast('⚠ Phải giữ lại ít nhất 1 tài khoản Admin đang hoạt động.');
        return;
      }
      const prevRole = target.role;
      target.role = newRole;
      persist();
      if (global.FlashAPI && global.FlashAPI.users) {
        try { await global.FlashAPI.users.update(id, { role: newRole }); } catch {}
      }
      renderTable();
      global.showToast('✓ Đã đổi vai trò của ' + target.name + ' sang ' + ROLE_LABELS[newRole] + '.', {
        label: 'Hoàn tác',
        fn: () => {
          target.role = prevRole;
          persist();
          renderTable();
          global.showToast('↺ Đã hoàn tác vai trò về ' + ROLE_LABELS[prevRole] + '.');
        }
      });
    }

    async function toggleLock(id) {
      const target = users.find(u => u.id === id);
      if (!target) return;
      const nextStatus = target.status === 'locked' ? 'active' : 'locked';
      if (nextStatus === 'locked' && target.role === 'admin' && activeAdminCount(id) === 0) {
        global.showToast('⚠ Không thể khóa tài khoản Admin hoạt động duy nhất.');
        return;
      }
      const prevStatus = target.status;
      target.status = nextStatus;
      persist();
      if (global.FlashAPI && global.FlashAPI.users) {
        try { await global.FlashAPI.users.update(id, { status: nextStatus }); } catch {}
      }
      renderTable();
      global.showToast(
        nextStatus === 'locked'
          ? '🔒 Đã khóa tài khoản ' + target.name + '.'
          : '🔓 Đã mở khóa tài khoản ' + target.name + '.',
        {
          label: 'Hoàn tác',
          fn: () => {
            target.status = prevStatus;
            persist();
            renderTable();
            global.showToast('↺ Đã khôi phục trạng thái tài khoản.');
          }
        }
      );
    }

    async function removeUser(id) {
      const idx = users.findIndex(u => u.id === id);
      if (idx < 0) return;
      const target = users[idx];
      if (target.role === 'admin' && activeAdminCount(id) === 0) {
        global.showToast('⚠ Không thể xóa tài khoản Admin hoạt động duy nhất.');
        return;
      }
      const [removed] = users.splice(idx, 1);
      persist();
      if (global.FlashAPI && global.FlashAPI.users) {
        try { await global.FlashAPI.users.remove(id); } catch {}
      }
      renderTable();
      global.showToast('Đã xóa tài khoản ' + removed.name + '.', {
        label: 'Hoàn tác',
        fn: () => {
          users.splice(Math.min(idx, users.length), 0, removed);
          persist();
          renderTable();
          global.showToast('✓ Đã khôi phục tài khoản ' + removed.name + '.');
        }
      });
    }

    const modal = $('userModal');
    const form = $('userForm');
    const uId = $('u-id'), uName = $('u-name'), uEmail = $('u-email'), uRole = $('u-role'), uLevel = $('u-level');

    function openModal(user) {
      $('f-name').classList.remove('invalid');
      $('f-email').classList.remove('invalid');
      if (user) {
        $('userModalTitle').textContent = 'Cập nhật tài khoản';
        $('btnSaveUser').textContent = 'Lưu thay đổi';
        uId.value = user.id;
        uName.value = user.name;
        uEmail.value = user.email;
        uRole.value = user.role;
        uLevel.value = user.level || 'B1';
      } else {
        $('userModalTitle').textContent = 'Thêm tài khoản mới';
        $('btnSaveUser').textContent = 'Tạo tài khoản';
        uId.value = '';
        form.reset();
        uLevel.value = 'B1';
      }
      modal.hidden = false;
      uName.focus();
    }

    function closeModal() {
      modal.hidden = true;
    }

    $('btnAddUser').addEventListener('click', () => openModal(null));
    $('btnCloseModal').addEventListener('click', closeModal);
    $('btnCancelModal').addEventListener('click', closeModal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !modal.hidden) closeModal();
    });

    uName.addEventListener('input', () => $('f-name').classList.remove('invalid'));
    uEmail.addEventListener('input', () => $('f-email').classList.remove('invalid'));

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const id = uId.value.trim();
      const name = uName.value.trim();
      const email = uEmail.value.trim().toLowerCase();
      const role = uRole.value;
      const level = uLevel.value;

      const okName = name.length >= 2;
      const duplicate = users.some(u => u.email.toLowerCase() === email && u.id !== id);
      const okEmail = validEmail(email) && !duplicate;

      $('f-name').classList.toggle('invalid', !okName);
      $('f-email').classList.toggle('invalid', !okEmail);
      $('emailErrText').textContent = duplicate
        ? 'Email này đã được sử dụng cho tài khoản khác.'
        : 'Vui lòng nhập địa chỉ email hợp lệ.';

      if (!okName || !okEmail) {
        global.showToast('⚠ Kiểm tra lại thông tin họ tên và email.');
        (okName ? uEmail : uName).focus();
        return;
      }

      if (id) {
        const target = users.find(u => u.id === id);
        if (target) {
          if (target.role === 'admin' && role !== 'admin' && activeAdminCount(id) === 0) {
            global.showToast('⚠ Phải giữ lại ít nhất 1 Admin đang hoạt động.');
            return;
          }
          target.name = name;
          target.email = email;
          target.role = role;
          target.level = level;
          persist();
          if (global.FlashAPI && global.FlashAPI.users) {
            try { await global.FlashAPI.users.update(id, { name, email, role, level }); } catch {}
          }
          global.showToast('✅ Đã cập nhật tài khoản ' + name + '.');
        }
      } else {
        const newUser = {
          id: 'u' + Date.now(),
          name,
          email,
          role,
          level,
          status: 'active',
          streak: 0,
          learnedCount: 0,
          createdAt: new Date().toISOString()
        };
        users.unshift(newUser);
        persist();
        if (global.FlashAPI && global.FlashAPI.users) {
          try { await global.FlashAPI.users.create(newUser); } catch {}
        }
        global.showToast('✅ Đã tạo tài khoản mới cho ' + name + '.');
      }

      closeModal();
      renderTable();
    });

    $('userSearch').addEventListener('input', e => {
      searchTerm = e.target.value.trim().toLowerCase();
      renderTable();
    });
    $('roleFilter').addEventListener('change', e => {
      roleFilter = e.target.value;
      renderTable();
    });
    $('statusFilter').addEventListener('change', e => {
      statusFilter = e.target.value;
      renderTable();
    });
    const sortBtn = viewUsers.querySelector('[data-sort="name"]');
    if (sortBtn) {
      sortBtn.addEventListener('click', () => {
        sortDir *= -1;
        renderTable();
      });
    }
    $('btnResetUsers').addEventListener('click', async () => {
      if (global.FlashAPI && global.FlashAPI.users) {
        users = await global.FlashAPI.users.reset();
      } else {
        users = createSeedUsers();
        persist();
      }
      renderTable();
      global.showToast('↻ Đã khôi phục danh sách người dùng mẫu.');
    });

    if (global.FlashRouter) {
      global.FlashRouter.onEnter('users', () => {
        users = readUsersSync();
        renderTable();
      });
      global.FlashRouter.onLeave('users', closeModal);
    }
    global.addEventListener('storage', e => {
      if (e.key === UKEY) {
        users = readUsersSync();
        renderTable();
      }
    });

    renderTable();
  }

  init();
})(typeof window !== 'undefined' ? window : globalThis);


/* ============================================================
   MODULE 15: SHADOWING — NGHE KARAOKE, THU ÂM ĐỐI CHIẾU & CHẤM PHÁT ÂM
   ============================================================ */
(function (global) {
  'use strict';

  const viewShadow = document.getElementById('view-shadowing');
  if (!viewShadow) return;

  const SHD_PROGRESS_KEY = 'fs-shadowing-progress-v1';
  const LISTEN_STORE_KEY = 'fs-listening-v1';

  const BUILTIN_SETS = [
    {
      id: 'shd-a1',
      title: '1. A1 · Giao tiếp & Giới thiệu bản thân (5 câu)',
      level: 'A1 · Cơ bản',
      sentences: [
        { en: 'Hello everyone, my name is Minh and I am a first-year student.', ipa: '/həˈləʊ ˈev.ri.wʌn · maɪ neɪm ɪz mɪn/', vi: 'Xin chào mọi người, tên tôi là Minh và tôi là sinh viên năm nhất.' },
        { en: 'I usually wake up at six thirty and walk to the university campus.', ipa: '/aɪ ˈjuː.ʒu.ə.li weɪk ʌp æt sɪks ˈθɜː.ti/', vi: 'Tôi thường thức dậy lúc 6 giờ 30 và đi bộ tới khuôn viên trường đại học.' },
        { en: 'English helps me read textbooks and make friends around the world.', ipa: '/ˈɪŋ.ɡlɪʃ helps miː riːd ˈtekst.bʊks/', vi: 'Tiếng Anh giúp tôi đọc giáo trình và kết bạn khắp thế giới.' },
        { en: 'Could you please speak a little bit slower so I can follow?', ipa: '/kʊd juː pliːz spiːk ə ˈlɪt.əl bɪt ˈsləʊ.ər/', vi: 'Bạn làm ơn nói chậm hơn một chút để tôi theo kịp được không?' },
        { en: 'In my free time, I enjoy listening to English podcasts while jogging.', ipa: '/ɪn maɪ friː taɪm · aɪ ɪnˈdʒɔɪ ˈlɪs.ən.ɪŋ tuː ˈpɒd.kɑːsts/', vi: 'Vào thời gian rảnh, tôi thích nghe podcast tiếng Anh trong lúc chạy bộ.' }
      ]
    },
    {
      id: 'shd-a1-daily',
      title: '2. A1/A2 · Sinh hoạt hằng ngày & Đi siêu thị (5 câu)',
      level: 'A1/A2 · Đời sống',
      sentences: [
        { en: 'I am heading to the supermarket to buy fresh fruit and groceries.', ipa: '/aɪ æm ˈhed.ɪŋ tuː ðə ˈsuː.pəˌmɑː.kɪt/', vi: 'Tôi đang ra siêu thị để mua trái cây tươi và thực phẩm.' },
        { en: 'Excuse me, which aisle can I find whole-wheat bread and dairy products?', ipa: '/wɪtʃ aɪl kæn aɪ faɪnd həʊl wiːt bred/', vi: 'Xin lỗi, tôi có thể tìm bánh mì nguyên cám và các sản phẩm từ sữa ở lối đi nào?' },
        { en: 'These organic apples are on sale for twenty percent off today.', ipa: '/ðiːz ɔːˈɡæn.ɪk ˈæp.əlz ɑːr ɒn seɪl/', vi: 'Táo hữu cơ này hôm nay đang được giảm giá 20%.' },
        { en: 'Would you like a reusable cloth bag or a paper bag?', ipa: '/wʊd juː laɪk ə ˌriːˈjuː.zə.bəl klɒθ bæɡ/', vi: 'Bạn muốn dùng túi vải tái sử dụng hay túi giấy?' },
        { en: 'Cooking dinner at home saves money and keeps my family healthy.', ipa: '/ˈkʊk.ɪŋ ˈdɪn.ər æt həʊm seɪvz ˈmʌn.i/', vi: 'Nấu bữa tối tại nhà giúp tiết kiệm chi phí và giữ cho gia đình khỏe mạnh.' }
      ]
    },
    {
      id: 'shd-a2',
      title: '3. A2 · Tại quán cà phê & Gọi món nhà hàng (5 câu)',
      level: 'A2 · Sơ trung cấp',
      sentences: [
        { en: 'Good morning, can I have an iced latte with oat milk, please?', ipa: '/ɡʊd ˈmɔː.nɪŋ · kæn aɪ hæv ən aɪst ˈlɑː.teɪ/', vi: 'Chào buổi sáng, cho tôi một ly latte đá pha sữa yến mạch nhé?' },
        { en: 'Could we have a table for two near the window, please?', ipa: '/kʊd wiː hæv ə ˈteɪ.bəl fɔːr tuː nɪər ðə ˈwɪn.dəʊ/', vi: 'Cho chúng tôi một bàn hai người gần cửa sổ được không?' },
        { en: 'What do you recommend as the signature dish of this restaurant?', ipa: '/wɒt duː juː ˌrek.əˈmend æz ðə ˈsɪɡ.nə.tʃər dɪʃ/', vi: 'Bạn gợi ý món nào là món đặc trưng nhất của nhà hàng này?' },
        { en: 'Everything tasted delicious. Could we get the bill separately, please?', ipa: '/ˈev.ri.θɪŋ ˈteɪ.stɪd dɪˈlɪʃ.əs · ɡet ðə bɪl ˈsep.ər.ət.li/', vi: 'Mọi món đều rất ngon. Cho chúng tôi thanh toán hóa đơn riêng được không?' },
        { en: 'You can tap your contactless card right here on the terminal.', ipa: '/juː kæn tæp jɔːr ˈkɒn.tækt.ləs kɑːd raɪt hɪər/', vi: 'Bạn có thể chạm thẻ không tiếp xúc ngay trên máy thanh toán này.' }
      ]
    },
    {
      id: 'shd-a2-travel',
      title: '4. A2 · Du lịch sân bay, Khách sạn & Hỏi đường (5 câu)',
      level: 'A2 · Du lịch',
      sentences: [
        { en: 'May I see your passport and boarding pass at the check-in counter?', ipa: '/meɪ aɪ siː jɔːr ˈpɑːs.pɔːt ænd ˈbɔː.dɪŋ pɑːs/', vi: 'Cho tôi xem hộ chiếu và thẻ lên máy bay của bạn ở quầy làm thủ tục được không?' },
        { en: 'Your flight departs from gate twenty-two B in forty-five minutes.', ipa: '/jɔːr flaɪt dɪˈpɑːts frɒm ɡeɪt ˈtwen.ti tuː biː/', vi: 'Chuyến bay của bạn khởi hành từ cổng 22B trong 45 phút nữa.' },
        { en: 'Take the Green Line for three stops and get off at Central Park.', ipa: '/teɪk ðə ɡriːn laɪn fɔːr θriː stɒps/', vi: 'Hãy đi tuyến Xanh lá 3 trạm dừng rồi xuống tại ga Central Park.' },
        { en: 'I have a hotel reservation under the name Nguyen for three nights.', ipa: '/aɪ hæv ə həʊˈtel ˌrez.əˈveɪ.ʃən fɔːr θriː naɪts/', vi: 'Tôi có đặt phòng khách sạn dưới tên Nguyễn trong ba đêm.' },
        { en: 'Breakfast buffet is served on the second floor from six thirty.', ipa: '/ˈbrek.fəst ˈbʊf.eɪ ɪz sɜːvd ɒn ðə ˈsek.ənd flɔːr/', vi: 'Buffet sáng được phục vụ tại tầng hai từ lúc 6 giờ 30.' }
      ]
    },
    {
      id: 'shd-b1-health',
      title: '5. B1 · Khám sức khỏe & Lối sống cân bằng (5 câu)',
      level: 'B1 · Sức khỏe',
      sentences: [
        { en: 'I would like to book an appointment because I have a sore throat.', ipa: '/bʊk ən əˈpɔɪnt.mənt · ə sɔːr θrəʊt/', vi: 'Tôi muốn đặt lịch khám vì tôi bị đau họng.' },
        { en: 'Make sure you stay hydrated and get at least seven hours of sleep.', ipa: '/steɪ ˈhaɪ.dreɪ.tɪd ænd ɡet ˈsev.ən ˈaʊəz əv sliːp/', vi: 'Hãy nhớ uống đủ nước và ngủ ít nhất 7 tiếng mỗi ngày.' },
        { en: 'Taking short walks between study sessions reduces eye strain and stress.', ipa: '/ˈteɪ.kɪŋ ʃɔːt wɔːks rɪˈdjuː.sɪz aɪ streɪn/', vi: 'Đi bộ ngắn giữa các ca học giúp giảm mỏi mắt và căng thẳng.' },
        { en: 'Do you have any allergies to antibiotics or pain medication?', ipa: '/duː juː hæv ˈen.i ˈæl.ə.dʒiz tuː ˌæn.ti.baɪˈɒt.ɪks/', vi: 'Bạn có bị dị ứng với thuốc kháng sinh hay thuốc giảm đau nào không?' },
        { en: 'Regular exercise boosts both your immune system and mental focus.', ipa: '/ˈreɡ.jə.lər ˈek.sə.saɪz buːsts jɔːr ɪˈmjuːn ˈsɪs.təm/', vi: 'Tập thể dục đều đặn giúp tăng cường cả hệ miễn dịch lẫn sự tập trung tinh thần.' }
      ]
    },
    {
      id: 'shd-b1',
      title: '6. B1 · Học thuật đại học & Thuyết trình (5 câu)',
      level: 'B1 · Trung cấp',
      sentences: [
        { en: 'Remember to submit your group assignment before the Friday deadline.', ipa: '/rɪˈmem.bər tuː səbˈmɪt jɔːr ɡruːp əˈsaɪn.mənt/', vi: 'Hãy nhớ nộp bài tập nhóm trước hạn chót ngày thứ Sáu.' },
        { en: 'The university updated its curriculum to include practical speaking labs.', ipa: '/ðə ˌjuː.nɪˈvɜː.sə.ti ʌpˈdeɪ.tɪd ɪts kəˈrɪk.jə.ləm/', vi: 'Trường đại học đã cập nhật chương trình học để bổ sung các buổi thực hành nói.' },
        { en: 'Spaced repetition and active recall help transfer words into long-term memory.', ipa: '/speɪst ˌrep.ɪˈtɪʃ.ən ænd ˈæk.tɪv rɪˈkɔːl/', vi: 'Lặp lại ngắt quãng và gợi nhớ chủ động giúp đưa từ vựng vào trí nhớ dài hạn.' },
        { en: 'A resilient learner keeps practicing every day even after making mistakes.', ipa: '/ə rɪˈzɪl.i.ənt ˈlɜː.nər kiːps ˈpræk.tɪ.sɪŋ/', vi: 'Một người học kiên trì vẫn luyện tập mỗi ngày ngay cả sau khi mắc lỗi.' },
        { en: 'In conclusion, consistent shadowing improves both rhythm and natural intonation.', ipa: '/ɪn kənˈkluː.ʒən · kənˈsɪs.tənt ˈʃæd.əʊ.ɪŋ/', vi: 'Tóm lại, luyện shadowing đều đặn giúp cải thiện cả nhịp điệu lẫn ngữ điệu tự nhiên.' }
      ]
    },
    {
      id: 'shd-b1-toeic',
      title: '7. B1/B2 · Giao tiếp Công sở & Điện thoại TOEIC (5 câu)',
      level: 'B1/B2 · TOEIC Business',
      sentences: [
        { en: 'I am calling to confirm our quarterly budget meeting scheduled for Thursday.', ipa: '/kənˈfɜːm ˈaʊər ˈkwɔː.təl.i ˈbʌdʒ.ɪt ˈmiː.tɪŋ/', vi: 'Tôi gọi để xác nhận cuộc họp ngân sách quý dự kiến diễn ra vào thứ Năm.' },
        { en: 'Unfortunately, the laser printers are temporarily out of stock at our warehouse.', ipa: '/ˈtem.pər.ər.əl.i aʊt əv stɒk æt ˈaʊər ˈweə.haʊs/', vi: 'Rất tiếc, máy in laser hiện đang tạm hết hàng tại kho của chúng tôi.' },
        { en: 'We have applied a fifteen percent discount to your invoice as an apology.', ipa: '/əˈplaɪd ə ˌfɪfˈtiːn pəˈsent ˈdɪs.kaʊnt tuː jɔːr ˈɪn.vɔɪs/', vi: 'Chúng tôi đã áp dụng mức giảm giá 15% trên hóa đơn của bạn như lời xin lỗi.' },
        { en: 'Could you forward the revised contract to the client before noon?', ipa: '/ˈfɔː.wəd ðə rɪˈvaɪzd ˈkɒn.trækt bɪˈfɔːr nuːn/', vi: 'Bạn có thể chuyển tiếp bản hợp đồng đã chỉnh sửa cho khách hàng trước buổi trưa không?' },
        { en: 'Please reach out to me at extension three one eight if you need assistance.', ipa: '/riːtʃ aʊt tuː miː æt ɪkˈsten.ʃən θriː wʌn eɪt/', vi: 'Vui lòng liên hệ tôi qua số máy lẻ 318 nếu bạn cần hỗ trợ.' }
      ]
    },
    {
      id: 'shd-b2',
      title: '8. B2 · Họp nhóm Công nghệ & Phỏng vấn IT (5 câu)',
      level: 'B2 · Trên trung cấp',
      sentences: [
        { en: 'Yesterday I finished the mock API module and resolved two layout conflicts.', ipa: '/ˈjes.tə.deɪ aɪ ˈfɪn.ɪʃt ðə mɒk eɪ.piːˈaɪ ˈmɒd.juːl/', vi: 'Hôm qua tôi đã hoàn thành mô-đun Mock API và xử lý xong hai xung đột giao diện.' },
        { en: 'Before an interview, you should research the company culture and core values.', ipa: '/bɪˈfɔːr ən ˈɪn.tə.vjuː · rɪˈsɜːtʃ ðə ˈkʌm.pə.ni/', vi: 'Trước buổi phỏng vấn, bạn nên tìm hiểu văn hóa công ty và các giá trị cốt lõi.' },
        { en: 'Effective collaboration requires clear communication and constructive feedback.', ipa: '/ɪˈfek.tɪv kəˌlæb.əˈreɪ.ʃən rɪˈkwaɪəz klɪər kəˌmjuː.nɪˈkeɪ.ʃən/', vi: 'Hợp tác hiệu quả đòi hỏi giao tiếp rõ ràng và phản hồi mang tính xây dựng.' },
        { en: 'We managed to optimize page performance and cut load time by forty percent.', ipa: '/ˈɒp.tɪ.maɪz peɪdʒ pəˈfɔː.məns · kʌt ləʊd taɪm/', vi: 'Chúng tôi đã tối ưu hiệu năng trang và giảm 40% thời gian tải.' },
        { en: 'Automated testing helps our engineering team deploy new features with confidence.', ipa: '/ˈɔː.tə.meɪ.tɪd ˈtes.tɪŋ helps dɪˈplɔɪ njuː ˈfiː.tʃəz/', vi: 'Kiểm thử tự động giúp đội ngũ kỹ thuật triển khai tính năng mới một cách tự tin.' }
      ]
    },
    {
      id: 'shd-b2-idioms',
      title: '9. B2/C1 · Thành ngữ & Phản xạ Bản xứ (Idioms) (5 câu)',
      level: 'B2/C1 · Idioms & Fluency',
      sentences: [
        { en: 'Starting a lively game is a great way to break the ice on day one.', ipa: '/breɪk ðə aɪs ɒn deɪ wʌn/', vi: 'Bắt đầu bằng một trò chơi sôi động là cách tuyệt vời để phá tan sự ngại ngùng ngày đầu tiên.' },
        { en: 'Once you get the hang of connected speech, listening becomes much easier.', ipa: '/wʌns juː ɡet ðə hæŋ əv kəˈnek.tɪd spiːtʃ/', vi: 'Một khi bạn đã nắm được cách nối âm, việc nghe tiếng Anh trở nên dễ hơn nhiều.' },
        { en: 'Let us call it a day and review the remaining slides tomorrow morning.', ipa: '/let ʌs kɔːl ɪt ə deɪ/', vi: 'Hãy kết thúc công việc hôm nay tại đây và xem lại các slide còn lại vào sáng mai.' },
        { en: 'Our team went the extra mile to polish every detail before launch.', ipa: '/went ðə ˈek.strə maɪl tuː ˈpɒl.ɪʃ ˈev.ri ˈdiː.teɪl/', vi: 'Nhóm chúng tôi đã nỗ lực vượt mong đợi để trau chuốt từng chi tiết trước ngày ra mắt.' },
        { en: 'Missing that early flight turned out to be a blessing in disguise.', ipa: '/ə ˈbles.ɪŋ ɪn dɪsˈɡaɪz/', vi: 'Việc lỡ chuyến bay sớm đó hóa ra lại là trong cái rủi có cái may.' }
      ]
    },
    {
      id: 'shd-c1',
      title: '10. C1 · Tranh biện Học thuật & IELTS Speaking (5 câu)',
      level: 'C1 · Nâng cao',
      sentences: [
        { en: 'Artificial intelligence can personalize education, yet human mentorship remains indispensable.', ipa: '/ˌɑː.tɪˈfɪʃ.əl ɪnˈtel.ɪ.dʒəns · ˌɪn.dɪˈspen.sə.bəl/', vi: 'Trí tuệ nhân tạo có thể cá nhân hóa giáo dục, nhưng sự dẫn dắt của con người vẫn không thể thay thế.' },
        { en: 'Sustainable economic growth must be balanced with long-term environmental protection.', ipa: '/səˈsteɪ.nə.bəl ˌiː.kəˈnɒm.ɪk ɡrəʊθ/', vi: 'Tăng trưởng kinh tế bền vững phải được cân bằng với việc bảo vệ môi trường dài hạn.' },
        { en: 'Urban green roofs mitigate heat islands while reducing summer cooling energy demand.', ipa: '/ˈɜː.bən ɡriːn ruːfs ˈmɪt.ɪ.ɡeɪt hiːt ˈaɪ.ləndz/', vi: 'Mái nhà xanh đô thị làm dịu hiệu ứng đảo nhiệt đồng thời giảm nhu cầu điện làm mát mùa hè.' },
        { en: 'Critical thinking enables students to evaluate online sources objectively and rigorously.', ipa: '/ˈkrɪt.ɪ.kəl ˈθɪŋ.kɪŋ ɪˈneɪ.bəlz ˈstjuː.dənts/', vi: 'Tư duy phản biện giúp sinh viên đánh giá các nguồn tin trực tuyến một cách khách quan và chặt chẽ.' },
        { en: 'Mastering pronunciation is not about erasing your accent, but achieving effortless clarity.', ipa: '/ˈmɑː.stər.ɪŋ prəˌnʌn.siˈeɪ.ʃən · ˈef.ət.ləs ˈklær.ə.ti/', vi: 'Làm chủ phát âm không phải là xóa bỏ chất giọng riêng, mà là đạt tới sự rõ ràng tự nhiên.' }
      ]
    }
  ];

  const $ = id => document.getElementById(id);

  const lessonSelect = $('shdLessonSelect');
  const rateSelect   = $('shdRateSelect');
  const voiceSelect  = $('shdVoiceSelect');
  const blindToggle  = $('shdBlindMode');
  const loopToggle   = $('shdLoopMode');
  const stepLabel    = $('shdStepLabel');
  const levelTag     = $('shdLevelTag');
  const progressBar  = $('shdProgressBar');
  const blindMask    = $('shdBlindMask');
  const btnPeek      = $('shdBtnPeek');
  const wordsWrap    = $('shdWordsWrap');
  const phoneticEl   = $('shdPhonetic');
  const transEl      = $('shdTranslation');
  const btnPrev      = $('shdBtnPrev');
  const btnListen    = $('shdBtnListen');
  const btnCombo     = $('shdBtnShadowCombo');
  const btnRecord    = $('shdBtnRecord');
  const btnNext      = $('shdBtnNext');
  const visualizer   = $('shdVisualizer');
  const recStatusTxt = $('shdRecStatusText');
  const btnStopRec   = $('shdBtnStopRec');
  const userAudioWrap= $('shdUserAudioWrap');
  const userAudio    = $('shdUserAudio');
  const btnCompare   = $('shdBtnCompare');
  const feedbackBox  = $('shdFeedbackBox');
  const scoreRankEl  = $('shdScoreRank');
  const scoreValEl   = $('shdScoreVal');
  const recTextEl    = $('shdRecognizedText');
  const missHintsEl  = $('shdMissHints');
  const fallbackDet  = $('shdFallbackDetails');
  const manualInput  = $('shdManualInput');
  const btnManual    = $('shdBtnCheckManual');
  const btnSelfPass  = $('shdBtnSelfPass');
  const btnResetProg = $('shdBtnResetProgress');
  const sentenceList = $('shdSentenceList');

  const speechOK = 'speechSynthesis' in global && 'SpeechSynthesisUtterance' in global;
  const SpeechRec = global.SpeechRecognition || global.webkitSpeechRecognition || null;

  let allSets = [];
  let currentSetIdx = 0;
  let sentIdx = 0;
  let peeking = false;
  let wordNodes = [];
  let progressMap = {};

  let isModelPlaying = false;
  let fallbackKaraokeTimer = null;
  let loopTimeout = null;
  let activeRecognition = null;
  let mediaRecorder = null;
  let activeStream = null;
  let isRecording = false;
  let recordedObjectUrl = null;
  let liveTranscript = '';

  function readProgress() {
    try {
      progressMap = JSON.parse(global.localStorage.getItem(SHD_PROGRESS_KEY)) || {};
    } catch {
      progressMap = {};
    }
  }

  function saveProgress() {
    global.localStorage.setItem(SHD_PROGRESS_KEY, JSON.stringify(progressMap));
  }

  function loadAllSets() {
    const sets = BUILTIN_SETS.map(s => ({
      id: s.id,
      title: s.title,
      level: s.level,
      sentences: s.sentences.slice()
    }));

    try {
      const raw = JSON.parse(global.localStorage.getItem(LISTEN_STORE_KEY));
      if (Array.isArray(raw)) {
        raw.forEach((it, idx) => {
          let lines = Array.isArray(it.lines) ? it.lines.filter(Boolean) : [];
          if (!lines.length && it.transcript) {
            lines = String(it.transcript).split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean);
          }
          if (lines.length) {
            sets.push({
              id: 'gv-' + (it.id || idx),
              title: '👩‍🏫 [Bài GV] ' + (it.title || 'Bài nghe lớp học'),
              level: (it.level || 'Lớp học') + ' · Bài Giảng viên',
              sentences: lines.map(ln => ({
                en: ln,
                ipa: '🎧 Bài luyện từ Phòng thu bài nghe của Giảng viên',
                vi: 'Nghe kỹ ngữ điệu câu mẫu và nhại lại thật trôi chảy.'
              }))
            });
          }
        });
      }
    } catch {}

    allSets = sets;
    const prevId = allSets[currentSetIdx] ? allSets[currentSetIdx].id : null;
    lessonSelect.textContent = '';
    allSets.forEach((s, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = s.title + ' (' + s.sentences.length + ' câu)';
      lessonSelect.appendChild(opt);
    });
    const foundIdx = prevId ? allSets.findIndex(s => s.id === prevId) : 0;
    currentSetIdx = foundIdx >= 0 ? foundIdx : 0;
    lessonSelect.value = String(currentSetIdx);
    if (sentIdx >= getCurrentSet().sentences.length) sentIdx = 0;
  }

  function populateVoices() {
    if (!speechOK) return;
    const voices = global.speechSynthesis.getVoices().filter(v => /^en(-|_|$)/i.test(v.lang));
    if (!voices.length) return;
    const prev = voiceSelect.value;
    voiceSelect.innerHTML = '<option value="">Giọng tiếng Anh mặc định (en-US)</option>';
    voices.forEach(v => {
      const opt = document.createElement('option');
      opt.value = v.name;
      opt.textContent = v.name + ' (' + v.lang + ')';
      voiceSelect.appendChild(opt);
    });
    if (prev && [...voiceSelect.options].some(o => o.value === prev)) {
      voiceSelect.value = prev;
    }
  }

  if (speechOK) {
    populateVoices();
    if ('onvoiceschanged' in global.speechSynthesis) {
      global.speechSynthesis.addEventListener('voiceschanged', populateVoices);
    }
  }

  function getSelectedVoice() {
    if (!speechOK || !voiceSelect.value) return null;
    return global.speechSynthesis.getVoices().find(v => v.name === voiceSelect.value) || null;
  }

  function getCurrentSet() {
    return allSets[currentSetIdx] || BUILTIN_SETS[0];
  }

  function getCurrentSentence() {
    const set = getCurrentSet();
    return set.sentences[sentIdx] || set.sentences[0];
  }

  function sentenceKey(setId, index) {
    return setId + '::' + index;
  }

  /* Chuẩn hóa từ và mở rộng viết tắt để chấm giọng nói công bằng */
  const CONTRACTIONS = {
    "i'm": ['i', 'am'],
    "you're": ['you', 'are'],
    "we're": ['we', 'are'],
    "they're": ['they', 'are'],
    "he's": ['he', 'is'],
    "she's": ['she', 'is'],
    "it's": ['it', 'is'],
    "that's": ['that', 'is'],
    "there's": ['there', 'is'],
    "don't": ['do', 'not'],
    "doesn't": ['does', 'not'],
    "didn't": ['did', 'not'],
    "can't": ['cannot'],
    "won't": ['will', 'not'],
    "i'll": ['i', 'will'],
    "you'll": ['you', 'will'],
    "we'll": ['we', 'will'],
    "i've": ['i', 'have'],
    "let's": ['let', 'us']
  };

  const NUM_WORDS = {
    '0': 'zero', '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five',
    '6': 'six', '7': 'seven', '8': 'eight', '9': 'nine', '10': 'ten',
    '12': 'twelve', '15': 'fifteen', '20': 'twenty', '30': 'thirty', '45': 'forty five'
  };

  function cleanToken(word) {
    const w = String(word || '')
      .toLowerCase()
      .replace(/[’‘]/g, "'")
      .replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, '')
      .replace(/-/g, ' ');
    return NUM_WORDS[w] || w;
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      }
    }
    return dp[a.length][b.length];
  }

  function wordSimilarity(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    const expA = CONTRACTIONS[a] ? CONTRACTIONS[a].join('') : a.replace(/'/g, '');
    const expB = CONTRACTIONS[b] ? CONTRACTIONS[b].join('') : b.replace(/'/g, '');
    if (expA === expB) return 1;
    const maxLen = Math.max(expA.length, expB.length);
    if (!maxLen) return 1;
    return 1 - levenshtein(expA, expB) / maxLen;
  }

  function stopKaraokeHighlight() {
    clearInterval(fallbackKaraokeTimer);
    fallbackKaraokeTimer = null;
    wordNodes.forEach(w => w.el.classList.remove('speaking'));
  }

  function stopModelAudio() {
    clearTimeout(loopTimeout);
    loopTimeout = null;
    stopKaraokeHighlight();
    if (speechOK) global.speechSynthesis.cancel();
    isModelPlaying = false;
    btnListen.textContent = '🔊 Nghe câu mẫu';
  }

  function releaseMicStream() {
    if (activeStream) {
      activeStream.getTracks().forEach(t => { try { t.stop(); } catch {} });
      activeStream = null;
    }
  }

  function stopRecordingSession(shouldEvaluate) {
    isRecording = false;
    visualizer.hidden = true;
    btnRecord.textContent = '🎙️ Thu âm & Chấm điểm';
    btnCombo.disabled = false;

    if (activeRecognition) {
      const rec = activeRecognition;
      activeRecognition = null;
      try { rec.onend = null; rec.stop(); } catch {}
    }

    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      try { mediaRecorder.stop(); } catch {}
    } else {
      releaseMicStream();
    }

    if (shouldEvaluate && liveTranscript.trim()) {
      gradeSpokenSentence(liveTranscript.trim());
    }
  }

  function cleanupAll() {
    stopModelAudio();
    stopRecordingSession(false);
    if (userAudio && !userAudio.paused) userAudio.pause();
  }

  function speakSingleWord(word) {
    if (!speechOK) {
      global.showToast('⚠ Trình duyệt này không hỗ trợ phát giọng đọc TTS.');
      return;
    }
    stopModelAudio();
    const u = new SpeechSynthesisUtterance(word);
    u.lang = 'en-US';
    u.rate = 0.85;
    const v = getSelectedVoice();
    if (v) u.voice = v;
    global.speechSynthesis.speak(u);
  }

  function speakModelSentence(options) {
    const opts = options || {};
    if (!speechOK) {
      global.showToast('⚠ Trình duyệt này chưa hỗ trợ đọc văn bản (Web Speech Synthesis).');
      return;
    }
    if (isModelPlaying && !opts.forceRestart) {
      stopModelAudio();
      return;
    }

    stopModelAudio();
    const item = getCurrentSentence();
    const u = new SpeechSynthesisUtterance(item.en);
    u.lang = 'en-US';
    u.rate = Number(rateSelect.value) || 1;
    const v = getSelectedVoice();
    if (v) u.voice = v;

    isModelPlaying = true;
    btnListen.textContent = '⏹ Dừng mẫu';

    let boundaryFired = false;
    u.onboundary = e => {
      if (typeof e.charIndex !== 'number') return;
      boundaryFired = true;
      clearInterval(fallbackKaraokeTimer);
      fallbackKaraokeTimer = null;
      const ci = e.charIndex;
      wordNodes.forEach(w => {
        const active = ci >= w.start && ci <= w.end + 1;
        w.el.classList.toggle('speaking', active);
      });
    };

    u.onstart = () => {
      /* Bộ đếm karaoke dự phòng nếu giọng đọc trên hệ điều hành không bắn sự kiện onboundary */
      let kIdx = 0;
      const msPerWord = Math.max(210, Math.round(370 / (u.rate || 1)));
      if (wordNodes[0]) wordNodes[0].el.classList.add('speaking');
      fallbackKaraokeTimer = setInterval(() => {
        if (boundaryFired || !isModelPlaying) {
          clearInterval(fallbackKaraokeTimer);
          fallbackKaraokeTimer = null;
          return;
        }
        kIdx++;
        wordNodes.forEach((w, idx) => w.el.classList.toggle('speaking', idx === kIdx));
        if (kIdx >= wordNodes.length) {
          clearInterval(fallbackKaraokeTimer);
          fallbackKaraokeTimer = null;
        }
      }, msPerWord);
    };

    u.onend = () => {
      stopKaraokeHighlight();
      isModelPlaying = false;
      btnListen.textContent = '🔊 Nghe câu mẫu';

      if (typeof opts.onDone === 'function') {
        opts.onDone();
        return;
      }
      if (loopToggle.checked && !opts.noLoop && !isRecording) {
        loopTimeout = setTimeout(() => {
          if (loopToggle.checked && !viewShadow.hidden) {
            speakModelSentence({ forceRestart: true });
          }
        }, 700);
      }
    };

    u.onerror = () => {
      stopKaraokeHighlight();
      isModelPlaying = false;
      btnListen.textContent = '🔊 Nghe câu mẫu';
    };

    global.speechSynthesis.speak(u);
  }

  async function startRecordingSession(withComboModel) {
    if (isRecording) {
      stopRecordingSession(true);
      return;
    }

    stopModelAudio();
    liveTranscript = '';
    feedbackBox.hidden = true;
    wordNodes.forEach(w => w.el.classList.remove('word-ok', 'word-near', 'word-miss'));

    let hasMic = false;
    if (global.navigator && global.navigator.mediaDevices && typeof global.navigator.mediaDevices.getUserMedia === 'function') {
      try {
        activeStream = await global.navigator.mediaDevices.getUserMedia({ audio: true });
        hasMic = true;
        const chunks = [];
        mediaRecorder = new MediaRecorder(activeStream);
        mediaRecorder.ondataavailable = e => { if (e.data && e.data.size > 0) chunks.push(e.data); };
        mediaRecorder.onstop = () => {
          releaseMicStream();
          if (chunks.length) {
            if (recordedObjectUrl) URL.revokeObjectURL(recordedObjectUrl);
            const blob = new Blob(chunks, { type: mediaRecorder.mimeType || 'audio/webm' });
            recordedObjectUrl = URL.createObjectURL(blob);
            userAudio.src = recordedObjectUrl;
            userAudioWrap.hidden = false;
          }
        };
        mediaRecorder.start();
      } catch {
        hasMic = false;
      }
    }

    if (!SpeechRec && !hasMic) {
      fallbackDet.open = true;
      manualInput.focus();
      global.showToast('⚠ Không truy cập được Micro — bạn có thể dùng khung chấm đối chiếu bên dưới nhé.');
      return;
    }

    isRecording = true;
    visualizer.hidden = false;
    btnRecord.textContent = '⏹ Dừng & Chấm điểm';
    btnCombo.disabled = true;
    recStatusTxt.textContent = withComboModel
      ? '🎧 Đang phát mẫu — hãy nhại đuổi theo ngay khi nghe từng cụm từ!'
      : '🎙️ Đang thu âm... Hãy đọc to câu tiếng Anh trên màn hình!';

    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        activeRecognition = rec;
        rec.lang = 'en-US';
        rec.continuous = true;
        rec.interimResults = true;

        rec.onresult = event => {
          let combined = '';
          for (let i = 0; i < event.results.length; i++) {
            combined += event.results[i][0].transcript + ' ';
          }
          liveTranscript = combined.trim();
          if (liveTranscript) {
            recStatusTxt.textContent = '🎙️ Đang nghe: "' + liveTranscript + '"';
          }
        };

        rec.onerror = err => {
          if (err && err.error === 'not-allowed') {
            global.showToast('⚠ Quyền Micro bị từ chối — hãy cho phép Micro trên trình duyệt.');
          }
        };

        rec.onend = () => {
          if (isRecording && !withComboModel && liveTranscript.trim()) {
            stopRecordingSession(true);
          }
        };

        rec.start();
      } catch {
        /* vẫn giữ MediaRecorder nếu SpeechRec lỗi */
      }
    } else {
      fallbackDet.open = true;
      recStatusTxt.textContent = '🎙️ Đang thu âm giọng bạn (trình duyệt này không có nhận diện chữ tự động — bấm Dừng thu để nghe lại đối chiếu).';
    }

    if (withComboModel) {
      speakModelSentence({ forceRestart: true, noLoop: true });
    }
  }

  function gradeSpokenSentence(spokenRaw) {
    const item = getCurrentSentence();
    const spokenTokens = String(spokenRaw || '')
      .split(/\s+/)
      .flatMap(t => cleanToken(t).split(/\s+/))
      .filter(Boolean);

    let earned = 0;
    const missedWords = [];

    /* Khớp tuần tự có cửa sổ tìm kiếm linh hoạt cho từng từ trong câu gốc */
    let cursor = 0;
    wordNodes.forEach(node => {
      node.el.classList.remove('word-ok', 'word-near', 'word-miss');
      const targetParts = node.clean.split(/\s+/).filter(Boolean);
      const primary = targetParts[0] || '';
      if (!primary) {
        node.el.classList.add('word-ok');
        earned += 1;
        return;
      }

      let bestSim = 0;
      let bestPos = -1;
      const maxLook = Math.min(spokenTokens.length, cursor + 5);
      const minLook = Math.max(0, cursor - 1);
      for (let j = minLook; j < maxLook; j++) {
        const sim = wordSimilarity(primary, spokenTokens[j]);
        if (sim > bestSim) {
          bestSim = sim;
          bestPos = j;
        }
      }

      if (bestSim >= 0.88) {
        node.el.classList.add('word-ok');
        earned += 1;
        cursor = bestPos + 1;
      } else if (bestSim >= 0.65) {
        node.el.classList.add('word-near');
        earned += 0.65;
        cursor = bestPos + 1;
      } else {
        node.el.classList.add('word-miss');
        missedWords.push(node.raw);
      }
    });

    const total = Math.max(1, wordNodes.length);
    const pct = Math.min(100, Math.round((earned / total) * 100));

    peeking = true;
    syncBlindUI();

    feedbackBox.hidden = false;
    scoreValEl.textContent = pct + '%';
    scoreValEl.style.background = pct >= 80 ? 'var(--success)' : pct >= 55 ? 'var(--warning)' : 'var(--danger)';
    scoreRankEl.textContent =
      pct >= 90 ? '🌟 Xuất sắc! Phát âm rất chuẩn và rõ chữ' :
      pct >= 75 ? '👍 Khá tốt! Ngữ điệu ổn, chú ý thêm vài từ bên dưới' :
      pct >= 50 ? '💪 Đã bắt được nhịp — hãy nghe chậm 0.82× và nhại lại các từ đỏ' :
                  '🔁 Hãy bấm vào từng từ màu đỏ để nghe mẫu rồi thử lại nhé';
    recTextEl.textContent = spokenRaw || '(Không thu được câu rõ ràng)';

    missHintsEl.textContent = '';
    if (missedWords.length) {
      const label = document.createElement('div');
      label.className = 'small muted';
      label.style.marginBottom = '6px';
      label.textContent = 'Bấm vào từ cần luyện lại để nghe phát âm chuẩn:';
      const row = document.createElement('div');
      row.className = 'row';
      missedWords.forEach(w => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn btn-ghost btn-sm';
        b.textContent = '🔊 ' + w.replace(/[.,!?;:]+$/g, '');
        b.addEventListener('click', () => speakSingleWord(w));
        row.appendChild(b);
      });
      missHintsEl.append(label, row);
    }

    const set = getCurrentSet();
    const key = sentenceKey(set.id, sentIdx);
    const prevBest = Number(progressMap[key] || 0);
    if (pct > prevBest) {
      progressMap[key] = pct;
      saveProgress();
    }
    renderStats();
    renderSentenceList();
  }

  function syncBlindUI() {
    const hideText = blindToggle.checked && !peeking;
    blindMask.hidden = !hideText;
    wordsWrap.hidden = hideText;
    phoneticEl.hidden = hideText;
    transEl.hidden = hideText;
  }

  function renderStats() {
    const scores = Object.values(progressMap).map(Number).filter(n => !Number.isNaN(n));
    const passed = scores.filter(s => s >= 80).length;
    $('shdStatDone').textContent = String(passed);
    if (!scores.length) {
      $('shdStatAvg').textContent = '—';
      $('shdStatBest').textContent = '—';
    } else {
      const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
      const best = Math.max(...scores);
      $('shdStatAvg').textContent = avg + '%';
      $('shdStatBest').textContent = best + '%';
    }
  }

  function renderSentenceList() {
    const set = getCurrentSet();
    sentenceList.textContent = '';
    set.sentences.forEach((s, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shd-list-item' + (idx === sentIdx ? ' active' : '');

      const left = document.createElement('div');
      const title = document.createElement('div');
      title.className = 'cell-title';
      title.textContent = 'Câu ' + (idx + 1) + ': ' + s.en;
      const sub = document.createElement('div');
      sub.className = 'cell-sub';
      sub.textContent = s.vi;
      left.append(title, sub);

      const score = progressMap[sentenceKey(set.id, idx)];
      const badge = document.createElement('span');
      if (typeof score === 'number') {
        badge.className = 'tag ' + (score >= 80 ? 'tag-mint' : 'tag-yellow');
        badge.textContent = (score >= 80 ? '✓ ' : '') + score + '%';
      } else {
        badge.className = 'tag tag-outline';
        badge.textContent = 'Chưa luyện';
      }

      btn.append(left, badge);
      btn.addEventListener('click', () => {
        sentIdx = idx;
        renderCurrentSentence();
        global.scrollTo({ top: 0, behavior: 'smooth' });
      });
      sentenceList.appendChild(btn);
    });
  }

  function renderCurrentSentence() {
    cleanupAll();
    peeking = false;
    feedbackBox.hidden = true;
    userAudioWrap.hidden = true;
    manualInput.value = '';

    const set = getCurrentSet();
    const item = getCurrentSentence();
    stepLabel.textContent = 'Câu ' + (sentIdx + 1) + ' / ' + set.sentences.length;
    levelTag.textContent = set.level;
    progressBar.style.width = (((sentIdx + 1) / set.sentences.length) * 100) + '%';

    wordsWrap.textContent = '';
    wordNodes = [];
    let cursor = 0;
    item.en.split(/\s+/).filter(Boolean).forEach(rawWord => {
      const idxInStr = item.en.indexOf(rawWord, cursor);
      const start = idxInStr >= 0 ? idxInStr : cursor;
      const end = start + rawWord.length;
      cursor = end;

      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'shd-word';
      b.textContent = rawWord;
      b.title = 'Bấm để nghe phát âm từ "' + rawWord.replace(/[.,!?;:]+$/g, '') + '"';
      b.addEventListener('click', () => speakSingleWord(rawWord.replace(/[.,!?;:]+$/g, '')));
      wordsWrap.appendChild(b);

      wordNodes.push({
        el: b,
        raw: rawWord,
        clean: cleanToken(rawWord),
        start,
        end
      });
    });

    phoneticEl.textContent = item.ipa || '';
    transEl.textContent = '🇻🇳 ' + (item.vi || '');

    syncBlindUI();
    renderStats();
    renderSentenceList();
  }

  lessonSelect.addEventListener('change', () => {
    currentSetIdx = Number(lessonSelect.value) || 0;
    sentIdx = 0;
    renderCurrentSentence();
  });

  blindToggle.addEventListener('change', () => {
    peeking = false;
    syncBlindUI();
  });

  btnPeek.addEventListener('click', () => {
    peeking = true;
    syncBlindUI();
  });

  btnPrev.addEventListener('click', () => {
    const len = getCurrentSet().sentences.length;
    sentIdx = (sentIdx - 1 + len) % len;
    renderCurrentSentence();
  });

  btnNext.addEventListener('click', () => {
    const len = getCurrentSet().sentences.length;
    sentIdx = (sentIdx + 1) % len;
    renderCurrentSentence();
  });

  btnListen.addEventListener('click', () => speakModelSentence());
  btnCombo.addEventListener('click', () => startRecordingSession(true));
  btnRecord.addEventListener('click', () => startRecordingSession(false));
  btnStopRec.addEventListener('click', () => stopRecordingSession(true));

  btnCompare.addEventListener('click', () => {
    if (!userAudio.src) return;
    speakModelSentence({
      forceRestart: true,
      noLoop: true,
      onDone: () => {
        userAudio.currentTime = 0;
        userAudio.play().catch(() => {});
      }
    });
  });

  btnManual.addEventListener('click', () => {
    const txt = manualInput.value.trim();
    if (!txt) {
      global.showToast('⚠ Hãy nhập câu bạn vừa đọc để đối chiếu từ.');
      manualInput.focus();
      return;
    }
    gradeSpokenSentence(txt);
  });

  manualInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      btnManual.click();
    }
  });

  btnSelfPass.addEventListener('click', () => {
    gradeSpokenSentence(getCurrentSentence().en);
    global.showToast('✓ Đã ghi nhận hoàn thành câu Shadowing này!');
  });

  btnResetProg.addEventListener('click', () => {
    const backup = Object.assign({}, progressMap);
    progressMap = {};
    saveProgress();
    renderCurrentSentence();
    global.showToast('Đã xóa tiến độ luyện Shadowing.', {
      label: 'Hoàn tác',
      fn: () => {
        progressMap = backup;
        saveProgress();
        renderCurrentSentence();
        global.showToast('✓ Đã khôi phục điểm Shadowing.');
      }
    });
  });

  readProgress();
  loadAllSets();
  renderCurrentSentence();

  if (global.FlashRouter) {
    global.FlashRouter.onEnter('shadowing', () => {
      loadAllSets();
      renderCurrentSentence();
    });
    global.FlashRouter.onLeave('shadowing', cleanupAll);
  }
  global.addEventListener('fs:data-change', e => {
    if (!e.detail || e.detail.collection === 'listening' || e.detail.collection === 'all') {
      loadAllSets();
      renderSentenceList();
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);


/* ============================================================
   MODULE 16: DICTATION — NGHE CHÉP CHÍNH TẢ TỪNG CÂU & ĐIỀN TỪ CLOZE
   ============================================================ */
(function (global) {
  'use strict';

  const viewDic = document.getElementById('view-dictation');
  if (!viewDic) return;

  const DIC_PROGRESS_KEY = 'fs-dictation-progress-v1';
  const LISTEN_STORE_KEY = 'fs-listening-v1';
  const DB_NAME = 'NQPEnglishListeningDB';
  const AUDIO_STORE = 'audioFiles';

  const BUILTIN_PASSAGES = [
    {
      id: 'dic-a1',
      title: '1. A1 · Campus Library Routine (5 câu)',
      level: 'A1 · Cơ bản',
      lines: [
        { en: 'The university library opens at eight in the morning.', vi: 'Thư viện trường đại học mở cửa lúc 8 giờ sáng.' },
        { en: 'Students can borrow up to five books for two weeks.', vi: 'Sinh viên có thể mượn tối đa 5 cuốn sách trong 2 tuần.' },
        { en: 'Please bring your student card to the front desk.', vi: 'Vui lòng mang theo thẻ sinh viên tới quầy lễ tân.' },
        { en: 'Quiet study rooms are located on the third floor.', vi: 'Các phòng tự học yên tĩnh nằm ở tầng ba.' },
        { en: 'Remember to return your books on time.', vi: 'Hãy nhớ trả sách đúng hạn.' }
      ]
    },
    {
      id: 'dic-a1-market',
      title: '2. A1/A2 · Weekend Supermarket Shopping (5 câu)',
      level: 'A1/A2 · Đời sống',
      lines: [
        { en: 'Every Saturday morning I buy fresh vegetables at the local market.', vi: 'Mỗi sáng thứ Bảy tôi mua rau củ tươi ở chợ địa phương.' },
        { en: 'Organic strawberries are twenty percent cheaper this weekend.', vi: 'Dâu tây hữu cơ cuối tuần này rẻ hơn 20%.' },
        { en: 'We also need a loaf of bread and a carton of milk.', vi: 'Chúng ta cũng cần một ổ bánh mì và một hộp sữa.' },
        { en: 'Bringing a reusable shopping bag helps reduce plastic waste.', vi: 'Mang theo túi mua sắm tái sử dụng giúp giảm rác thải nhựa.' },
        { en: 'You can pay by cash or card at the self-checkout counter.', vi: 'Bạn có thể trả bằng tiền mặt hoặc thẻ tại quầy tự thanh toán.' }
      ]
    },
    {
      id: 'dic-a2',
      title: '3. A2 · Ordering at the Coffee Shop (5 câu)',
      level: 'A2 · Sơ trung cấp',
      lines: [
        { en: 'Good morning, can I have a medium latte, please?', vi: 'Chào buổi sáng, cho tôi một ly latte cỡ vừa nhé?' },
        { en: 'Would you like your drink hot or iced today?', vi: 'Hôm nay bạn muốn đồ uống nóng hay đá?' },
        { en: 'I would like it iced with oat milk, please.', vi: 'Cho tôi uống lạnh pha với sữa yến mạch nhé.' },
        { en: 'Would you like anything else from the bakery?', vi: 'Bạn có muốn dùng thêm bánh gì từ quầy bánh không?' },
        { en: 'No, thank you. That will be four dollars and fifty cents.', vi: 'Không, cảm ơn. Tổng cộng là 4 đô la 50 xu.' }
      ]
    },
    {
      id: 'dic-a2-airport',
      title: '4. A2 · Airport Boarding & Gate Update (5 câu)',
      level: 'A2 · Du lịch',
      lines: [
        { en: 'Passengers flying to Tokyo should proceed to gate twenty-two.', vi: 'Hành khách bay đi Tokyo vui lòng di chuyển tới cổng số 22.' },
        { en: 'Boarding will start in thirty minutes due to aircraft maintenance.', vi: 'Việc lên máy bay sẽ bắt đầu sau 30 phút nữa do bảo trì tàu bay.' },
        { en: 'Please keep your passport and boarding pass ready for inspection.', vi: 'Vui lòng chuẩn bị sẵn hộ chiếu và thẻ lên máy bay để kiểm tra.' },
        { en: 'Each passenger may bring one carry-on bag onto the plane.', vi: 'Mỗi hành khách được mang một túi xách tay lên máy bay.' },
        { en: 'We wish you a pleasant and comfortable flight today.', vi: 'Chúc quý khách một chuyến bay dễ chịu và thoải mái hôm nay.' }
      ]
    },
    {
      id: 'dic-b1-clinic',
      title: '5. B1 · Visiting the Health Clinic (5 câu)',
      level: 'B1 · Sức khỏe',
      lines: [
        { en: 'I have had a sore throat and a mild fever since yesterday.', vi: 'Tôi bị đau họng và sốt nhẹ từ ngày hôm qua.' },
        { en: 'The doctor advised me to drink warm water and rest well.', vi: 'Bác sĩ khuyên tôi uống nước ấm và nghỉ ngơi đầy đủ.' },
        { en: 'Take one tablet twice a day right after your meals.', vi: 'Hãy uống một viên hai lần mỗi ngày ngay sau bữa ăn.' },
        { en: 'Please bring your student identification and health insurance card.', vi: 'Vui lòng mang theo thẻ sinh viên và thẻ bảo hiểm y tế.' },
        { en: 'Call the clinic immediately if your symptoms get worse.', vi: 'Hãy gọi ngay cho phòng khám nếu triệu chứng của bạn trở nặng.' }
      ]
    },
    {
      id: 'dic-b1',
      title: '6. B1 · Academic Deadlines & Study Habits (5 câu)',
      level: 'B1 · Trung cấp',
      lines: [
        { en: 'Submitting assignments before the deadline builds strong academic habits.', vi: 'Nộp bài tập trước hạn chót giúp hình thành thói quen học thuật tốt.' },
        { en: 'Check the grading rubric carefully before uploading your final essay.', vi: 'Hãy kiểm tra kỹ tiêu chí chấm điểm trước khi tải lên bài luận cuối cùng.' },
        { en: 'Plagiarism is a serious offense in every university course.', vi: 'Đạo văn là một vi phạm nghiêm trọng trong mọi học phần đại học.' },
        { en: 'If you have questions, send an email to your lecturer early.', vi: 'Nếu có thắc mắc, hãy gửi email sớm cho giảng viên của bạn.' },
        { en: 'Practicing dictation daily helps you catch linking sounds naturally.', vi: 'Luyện nghe chép chính tả hằng ngày giúp bạn bắt âm nối một cách tự nhiên.' }
      ]
    },
    {
      id: 'dic-b1-voicemail',
      title: '7. B1/B2 · TOEIC Office Delivery Voicemail (5 câu)',
      level: 'B1/B2 · TOEIC Business',
      lines: [
        { en: 'I am calling regarding your office furniture order placed last week.', vi: 'Tôi gọi liên quan tới đơn hàng nội thất văn phòng đặt tuần trước.' },
        { en: 'Twenty ergonomic chairs will arrive at nine tomorrow morning.', vi: 'Hai mươi chiếc ghế công thái học sẽ tới vào 9 giờ sáng mai.' },
        { en: 'However, the color printers are out of stock until Thursday.', vi: 'Tuy nhiên, máy in màu hiện tạm hết hàng cho tới thứ Năm.' },
        { en: 'We have applied a fifteen percent discount to your final invoice.', vi: 'Chúng tôi đã giảm giá 15% vào hóa đơn cuối cùng của bạn.' },
        { en: 'Please call me back at extension three one eight with any questions.', vi: 'Vui lòng gọi lại cho tôi ở số máy lẻ 318 nếu có bất kỳ thắc mắc nào.' }
      ]
    },
    {
      id: 'dic-b2',
      title: '8. B2 · Daily Tech Stand-up Meeting (5 câu)',
      level: 'B2 · Trên trung cấp',
      lines: [
        { en: 'Yesterday I completed the user authentication module and fixed two bugs.', vi: 'Hôm qua tôi đã hoàn thành mô-đun xác thực người dùng và sửa hai lỗi.' },
        { en: 'Today our team will integrate the responsive navigation bar.', vi: 'Hôm nay nhóm chúng ta sẽ tích hợp thanh điều hướng đáp ứng đa thiết bị.' },
        { en: 'Please review the latest pull request before the afternoon meeting.', vi: 'Vui lòng rà soát yêu cầu gộp code mới nhất trước cuộc họp chiều.' },
        { en: 'We need to test dark mode across both mobile and desktop screens.', vi: 'Chúng ta cần kiểm thử giao diện tối trên cả màn hình điện thoại và máy tính.' },
        { en: 'Let me know immediately if you encounter any unexpected blockers.', vi: 'Hãy báo ngay cho tôi nếu bạn gặp bất kỳ trở ngại phát sinh nào.' }
      ]
    },
    {
      id: 'dic-b2-interview',
      title: '9. B2 · Job Interview & Career Growth (5 câu)',
      level: 'B2 · Nghề nghiệp',
      lines: [
        { en: 'Could you share a challenging project that you recently completed?', vi: 'Bạn có thể chia sẻ một dự án thử thách mà bạn mới hoàn thành gần đây không?' },
        { en: 'We optimized the stylesheet architecture and reduced page load time.', vi: 'Chúng tôi đã tối ưu kiến trúc CSS và giảm thời gian tải trang.' },
        { en: 'Clear communication helps teams resolve technical disagreements quickly.', vi: 'Giao tiếp rõ ràng giúp các nhóm giải quyết bất đồng kỹ thuật nhanh chóng.' },
        { en: 'I always prioritize user experience and clean maintainable code.', vi: 'Tôi luôn ưu tiên trải nghiệm người dùng và mã nguồn sạch dễ bảo trì.' },
        { en: 'Continuous learning keeps engineers adaptable in a fast-moving industry.', vi: 'Học hỏi liên tục giúp kỹ sư thích ứng nhanh trong ngành công nghệ biến đổi không ngừng.' }
      ]
    },
    {
      id: 'dic-c1',
      title: '10. C1 · AI, Green Cities & Lifelong Learning (5 câu)',
      level: 'C1 · Nâng cao',
      lines: [
        { en: 'Lifelong learning has become essential in a rapidly changing global economy.', vi: 'Học tập suốt đời đã trở nên thiết yếu trong nền kinh tế toàn cầu biến đổi nhanh chóng.' },
        { en: 'Digital platforms allow learners to access authentic materials anytime and anywhere.', vi: 'Các nền tảng số cho phép người học tiếp cận học liệu bản xứ mọi lúc, mọi nơi.' },
        { en: 'Urban green roofs reduce summer cooling demand and absorb heavy rainwater.', vi: 'Mái nhà xanh đô thị giúp giảm nhu cầu làm mát mùa hè và hấp thụ nước mưa lớn.' },
        { en: 'However, self-discipline determines whether technology truly improves your fluency.', vi: 'Tuy nhiên, tính kỷ luật tự giác mới quyết định liệu công nghệ có thật sự cải thiện độ trôi chảy của bạn.' },
        { en: 'Combining active listening with immediate feedback accelerates language acquisition.', vi: 'Kết hợp nghe chủ động với phản hồi tức thì giúp tăng tốc quá trình lĩnh hội ngôn ngữ.' }
      ]
    }
  ];

  const $ = id => document.getElementById(id);

  const lessonSelect   = $('dicLessonSelect');
  const rateSelect     = $('dicRateSelect');
  const modeTabs       = [...viewDic.querySelectorAll('#dicModeTabs [data-dic-mode]')];
  const panelSentence  = $('dicPanelSentence');
  const panelCloze     = $('dicPanelCloze');

  const stepLabel      = $('dicStepLabel');
  const topicTag       = $('dicTopicTag');
  const progressBar    = $('dicProgressBar');
  const btnPlay        = $('dicBtnPlay');
  const audioStatus    = $('dicAudioStatus');
  const btnSlow        = $('dicBtnSlow');
  const btnStop        = $('dicBtnStop');
  const customAudio    = $('dicCustomAudio');
  const wordCountHint  = $('dicWordCountHint');
  const wordSlotsBox   = $('dicWordSlots');
  const dicForm        = $('dicForm');
  const dicInput       = $('dicInput');
  const btnCheck       = $('dicBtnCheck');
  const btnNext        = $('dicBtnNext');
  const btnHint        = $('dicBtnHint');
  const btnReveal      = $('dicBtnReveal');
  const btnPrevSent    = $('dicBtnPrevSent');
  const btnSkipSent    = $('dicBtnSkipSent');
  const feedbackEl     = $('dicFeedback');
  const btnResetProg   = $('dicBtnResetProgress');
  const sentenceListEl = $('dicSentenceList');

  const btnClozePlay   = $('dicBtnClozePlay');
  const btnClozeStop   = $('dicBtnClozeStop');
  const clozeDiffSel   = $('dicClozeDifficulty');
  const clozePassageEl = $('dicClozePassage');
  const btnClozeCheck  = $('dicBtnClozeCheck');
  const btnClozeReveal = $('dicBtnClozeReveal');
  const btnClozeReset  = $('dicBtnClozeReset');
  const clozeResultEl  = $('dicClozeResult');

  const speechOK = 'speechSynthesis' in global && 'SpeechSynthesisUtterance' in global;

  let passages = [];
  let passageIdx = 0;
  let lineIdx = 0;
  let activeMode = 'sentence';
  let hintedIndices = new Set();
  let sentenceSolved = false;
  let clozeSeedOffset = 0;
  let activeBlobUrl = null;
  let clozeQueuePlaying = false;

  let state = {
    solvedMap: {},
    attempts: 0,
    correctAttempts: 0,
    streak: 0
  };

  function readState() {
    try {
      const raw = JSON.parse(global.localStorage.getItem(DIC_PROGRESS_KEY));
      if (raw && typeof raw === 'object') {
        state.solvedMap = raw.solvedMap || {};
        state.attempts = Number(raw.attempts) || 0;
        state.correctAttempts = Number(raw.correctAttempts) || 0;
        state.streak = Number(raw.streak) || 0;
      }
    } catch {}
  }

  function saveState() {
    global.localStorage.setItem(DIC_PROGRESS_KEY, JSON.stringify(state));
  }

  async function loadIndexedDBAudio(id) {
    if (!('indexedDB' in global)) return null;
    try {
      const db = await new Promise((resolve, reject) => {
        const req = global.indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains(AUDIO_STORE)) {
            req.result.createObjectStore(AUDIO_STORE, { keyPath: 'id' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      return await new Promise(resolve => {
        const tx = db.transaction(AUDIO_STORE, 'readonly');
        const g = tx.objectStore(AUDIO_STORE).get(id);
        g.onsuccess = () => resolve(g.result || null);
        g.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  }

  function loadPassages() {
    const list = BUILTIN_PASSAGES.map(p => ({
      id: p.id,
      title: p.title,
      level: p.level,
      audioType: 'tts',
      audioUrl: '',
      rawId: p.id,
      lines: p.lines.slice()
    }));

    try {
      const raw = JSON.parse(global.localStorage.getItem(LISTEN_STORE_KEY));
      if (Array.isArray(raw)) {
        raw.forEach((it, idx) => {
          let lines = Array.isArray(it.lines) ? it.lines.filter(Boolean) : [];
          if (!lines.length && it.transcript) {
            lines = String(it.transcript).split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean);
          }
          if (lines.length) {
            list.push({
              id: 'gv-' + (it.id || idx),
              rawId: it.id,
              title: '👩‍🏫 [Bài GV] ' + (it.title || 'Bài nghe chính tả') + ' (' + lines.length + ' câu)',
              level: 'Bài Giảng viên',
              audioType: it.audioType || 'tts',
              audioUrl: it.audioUrl || '',
              lines: lines.map(ln => ({
                en: ln,
                vi: 'Bài nghe chính tả do Giảng viên biên soạn trong Phòng thu bài nghe.'
              }))
            });
          }
        });
      }
    } catch {}

    passages = list;
    const prevId = passages[passageIdx] ? passages[passageIdx].id : null;
    lessonSelect.textContent = '';
    passages.forEach((p, i) => {
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = p.title;
      lessonSelect.appendChild(opt);
    });
    const found = prevId ? passages.findIndex(p => p.id === prevId) : 0;
    passageIdx = found >= 0 ? found : 0;
    lessonSelect.value = String(passageIdx);
    if (lineIdx >= getCurrentPassage().lines.length) lineIdx = 0;
  }

  function getCurrentPassage() {
    return passages[passageIdx] || BUILTIN_PASSAGES[0];
  }

  function getCurrentLine() {
    const p = getCurrentPassage();
    return p.lines[lineIdx] || p.lines[0];
  }

  function lineKey(pId, idx) {
    return pId + '::' + idx;
  }

  function normalizeWord(w) {
    return String(w || '')
      .toLowerCase()
      .replace(/[’‘]/g, "'")
      .replace(/^\$+/, '')
      .replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, '');
  }

  function wordsEquivalent(targetW, typedW) {
    const a = normalizeWord(targetW);
    const b = normalizeWord(typedW);
    if (!a && !b) return true;
    if (a === b) return true;
    if (a.replace(/'/g, '') === b.replace(/'/g, '')) return true;
    return false;
  }

  function stopAllDicAudio() {
    clozeQueuePlaying = false;
    if (speechOK) global.speechSynthesis.cancel();
    if (customAudio && !customAudio.paused) customAudio.pause();
    btnPlay.classList.remove('playing');
    btnPlay.textContent = '▶';
  }

  function speakText(text, customRate) {
    if (!speechOK) {
      audioStatus.textContent = 'Trình duyệt này không hỗ trợ giọng đọc tự động (TTS).';
      return;
    }
    stopAllDicAudio();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = customRate || Number(rateSelect.value) || 0.88;

    u.onstart = () => {
      btnPlay.classList.add('playing');
      btnPlay.textContent = 'Ⅱ';
      audioStatus.textContent = '🔊 Đang phát câu ' + (lineIdx + 1) + ' (' + u.rate.toFixed(2) + '×)...';
    };
    u.onend = () => {
      btnPlay.classList.remove('playing');
      btnPlay.textContent = '▶';
      audioStatus.textContent = 'Đã phát xong — gõ lại câu bạn nghe được hoặc nhấn Ctrl + Space để nghe lại.';
    };
    u.onerror = () => {
      btnPlay.classList.remove('playing');
      btnPlay.textContent = '▶';
    };

    global.speechSynthesis.speak(u);
  }

  async function syncCustomAudioPlayer() {
    if (activeBlobUrl) {
      URL.revokeObjectURL(activeBlobUrl);
      activeBlobUrl = null;
    }
    const p = getCurrentPassage();
    if (p.audioType === 'url' && p.audioUrl) {
      customAudio.src = p.audioUrl;
      customAudio.hidden = false;
      return;
    }
    if (p.audioType === 'file' && p.rawId) {
      const rec = await loadIndexedDBAudio(p.rawId);
      if (rec && rec.blob) {
        activeBlobUrl = URL.createObjectURL(rec.blob);
        customAudio.src = activeBlobUrl;
        customAudio.hidden = false;
        return;
      }
    }
    customAudio.pause();
    customAudio.removeAttribute('src');
    customAudio.hidden = true;
  }

  function getTargetWords() {
    return getCurrentLine().en.split(/\s+/).filter(Boolean);
  }

  function maskWord(rawWord, revealFirst) {
    const clean = rawWord.replace(/[.,!?;:"()]+$/g, '');
    const punct = rawWord.slice(clean.length);
    if (clean.length <= 1) return (revealFirst ? clean : '_') + punct;
    if (revealFirst) {
      return clean[0] + '_'.repeat(Math.min(6, clean.length - 1)) + ' (' + clean.length + ')' + punct;
    }
    return '_'.repeat(Math.min(7, clean.length)) + ' (' + clean.length + ')' + punct;
  }

  function renderWordSlots() {
    const targetWords = getTargetWords();
    const typedWords = dicInput.value.trim() ? dicInput.value.trim().split(/\s+/) : [];
    wordCountHint.textContent = targetWords.length + ' từ';
    wordSlotsBox.textContent = '';

    targetWords.forEach((tw, i) => {
      const span = document.createElement('span');
      const isMatched = sentenceSolved || (typedWords[i] && wordsEquivalent(tw, typedWords[i]));
      const isHinted = hintedIndices.has(i);

      if (isMatched) {
        span.className = 'dic-slot matched';
        span.textContent = tw;
      } else if (isHinted) {
        span.className = 'dic-slot hinted';
        span.textContent = tw;
      } else {
        span.className = 'dic-slot';
        span.textContent = maskWord(tw, false);
      }
      wordSlotsBox.appendChild(span);
    });
  }

  function renderStats() {
    const solvedTotal = Object.keys(state.solvedMap).filter(k => state.solvedMap[k]).length;
    $('dicStatSolved').textContent = String(solvedTotal);
    $('dicStatAcc').textContent = state.attempts > 0
      ? Math.round((state.correctAttempts / state.attempts) * 100) + '%'
      : '—';
    $('dicStatStreak').textContent = state.streak + ' 🔥';

    let doneSets = 0;
    passages.forEach(p => {
      if (p.lines.length && p.lines.every((_, idx) => state.solvedMap[lineKey(p.id, idx)])) {
        doneSets++;
      }
    });
    $('dicStatDoneSets').textContent = String(doneSets);
  }

  function renderSentenceHistory() {
    const p = getCurrentPassage();
    sentenceListEl.textContent = '';
    p.lines.forEach((ln, idx) => {
      const solved = Boolean(state.solvedMap[lineKey(p.id, idx)]);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dic-list-item' + (idx === lineIdx ? ' active' : '');

      const left = document.createElement('div');
      const title = document.createElement('div');
      title.className = 'cell-title';
      title.textContent = solved
        ? 'Câu ' + (idx + 1) + ': ' + ln.en
        : 'Câu ' + (idx + 1) + ': ' + ln.en.split(/\s+/).map(w => '•'.repeat(Math.min(5, w.length))).join(' ');
      const sub = document.createElement('div');
      sub.className = 'cell-sub';
      sub.textContent = solved ? ln.vi : 'Chép đúng câu này để mở khóa nội dung & bản dịch';
      left.append(title, sub);

      const badge = document.createElement('span');
      badge.className = 'tag ' + (solved ? 'tag-mint' : idx === lineIdx ? 'tag-yellow' : 'tag-outline');
      badge.textContent = solved ? '✓ Đã chép đúng' : idx === lineIdx ? 'Đang làm' : 'Chưa mở';

      btn.append(left, badge);
      btn.addEventListener('click', () => {
        lineIdx = idx;
        renderSentenceStage(true);
      });
      sentenceListEl.appendChild(btn);
    });
  }

  function renderSentenceStage(autoPlay) {
    stopAllDicAudio();
    const p = getCurrentPassage();
    const ln = getCurrentLine();
    const alreadySolved = Boolean(state.solvedMap[lineKey(p.id, lineIdx)]);

    hintedIndices = new Set();
    sentenceSolved = false;
    dicInput.value = alreadySolved ? ln.en : '';
    feedbackEl.hidden = true;
    feedbackEl.className = 'dic-feedback';
    btnCheck.hidden = false;
    btnNext.hidden = true;

    stepLabel.textContent = 'Câu ' + (lineIdx + 1) + ' / ' + p.lines.length;
    topicTag.textContent = p.level;
    progressBar.style.width = (((lineIdx + 1) / p.lines.length) * 100) + '%';
    audioStatus.textContent = 'Bấm ▶ hoặc nhấn Ctrl + Space để nghe câu ' + (lineIdx + 1);

    renderWordSlots();
    renderStats();
    renderSentenceHistory();

    if (autoPlay) {
      speakText(ln.en);
    }
  }

  function checkSentence() {
    const typedRaw = dicInput.value.trim();
    if (!typedRaw) {
      global.showToast('⚠ Hãy nghe và gõ nội dung câu tiếng Anh trước khi kiểm tra nhé.');
      dicInput.focus();
      return;
    }

    const p = getCurrentPassage();
    const ln = getCurrentLine();
    const targetWords = getTargetWords();
    const typedWords = typedRaw.split(/\s+/).filter(Boolean);

    state.attempts++;
    const allMatch = targetWords.length === typedWords.length &&
      targetWords.every((tw, i) => wordsEquivalent(tw, typedWords[i]));

    if (allMatch) {
      sentenceSolved = true;
      state.correctAttempts++;
      state.streak++;
      state.solvedMap[lineKey(p.id, lineIdx)] = true;
      saveState();

      dicInput.value = ln.en;
      renderWordSlots();
      renderStats();
      renderSentenceHistory();

      feedbackEl.className = 'dic-feedback is-perfect';
      feedbackEl.innerHTML =
        '<strong>🎉 Chính xác 100%!</strong>' +
        '<p style="margin:6px 0 4px;font-weight:700;color:var(--heading)">' + escapeHtml(ln.en) + '</p>' +
        '<p class="small muted" style="margin:0">🇻🇳 ' + escapeHtml(ln.vi) + '</p>';
      feedbackEl.hidden = false;

      btnCheck.hidden = true;
      btnNext.hidden = false;
      return;
    }

    state.streak = 0;
    saveState();
    renderStats();
    renderWordSlots();

    /* Hiển thị đối chiếu từng từ không lộ hoàn toàn các từ phía sau */
    const diffHtml = [];
    const maxLen = Math.max(targetWords.length, typedWords.length);
    let correctCount = 0;

    for (let i = 0; i < maxLen; i++) {
      const tw = targetWords[i];
      const uw = typedWords[i];
      if (tw && uw && wordsEquivalent(tw, uw)) {
        correctCount++;
        diffHtml.push('<span class="dic-token ok">' + escapeHtml(tw) + '</span>');
      } else if (tw && uw) {
        diffHtml.push('<span class="dic-token wrong" title="Từ này chưa đúng">' + escapeHtml(uw) + '</span>');
        diffHtml.push('<span class="dic-token missing">' + escapeHtml(maskWord(tw, true)) + '</span>');
      } else if (tw && !uw) {
        diffHtml.push('<span class="dic-token missing">' + escapeHtml(maskWord(tw, false)) + '</span>');
      } else if (!tw && uw) {
        diffHtml.push('<span class="dic-token wrong" title="Dư từ">' + escapeHtml(uw) + '</span>');
      }
    }

    feedbackEl.className = 'dic-feedback';
    feedbackEl.innerHTML =
      '<strong>🔎 Đúng ' + correctCount + '/' + targetWords.length + ' từ — sửa lại các chỗ tô đỏ/vàng nhé:</strong>' +
      '<div class="dic-diff-row">' + diffHtml.join('') + '</div>' +
      '<span class="small muted">💡 Bấm "Gợi ý từ tiếp" nếu bạn không nghe ra từ nối âm, hoặc nhấn Ctrl + Space để nghe lại.</span>';
    feedbackEl.hidden = false;
  }

  function giveNextWordHint() {
    const targetWords = getTargetWords();
    const typedWords = dicInput.value.trim() ? dicInput.value.trim().split(/\s+/) : [];
    let nextIdx = -1;
    for (let i = 0; i < targetWords.length; i++) {
      if (!typedWords[i] || !wordsEquivalent(targetWords[i], typedWords[i])) {
        nextIdx = i;
        break;
      }
    }
    if (nextIdx === -1) {
      checkSentence();
      return;
    }

    hintedIndices.add(nextIdx);
    const rebuilt = targetWords.slice(0, nextIdx + 1).join(' ') + (nextIdx < targetWords.length - 1 ? ' ' : '');
    dicInput.value = rebuilt;
    renderWordSlots();
    dicInput.focus();
    dicInput.setSelectionRange(dicInput.value.length, dicInput.value.length);
    global.showToast('💡 Đã gợi ý từ số ' + (nextIdx + 1) + ': "' + targetWords[nextIdx] + '"');
  }

  function revealCurrentAnswer() {
    const ln = getCurrentLine();
    sentenceSolved = true;
    state.streak = 0;
    saveState();
    dicInput.value = ln.en;
    renderWordSlots();
    renderStats();

    feedbackEl.className = 'dic-feedback';
    feedbackEl.innerHTML =
      '<strong>👁 Đáp án câu ' + (lineIdx + 1) + ':</strong>' +
      '<p style="margin:6px 0 4px;font-weight:700;color:var(--heading)">' + escapeHtml(ln.en) + '</p>' +
      '<p class="small muted" style="margin:0">🇻🇳 ' + escapeHtml(ln.vi) + '</p>';
    feedbackEl.hidden = false;
    btnCheck.hidden = true;
    btnNext.hidden = false;
  }

  function escapeHtml(str) {
    const d = document.createElement('div');
    d.textContent = String(str || '');
    return d.innerHTML;
  }

  /* ----- CHẾ ĐỘ 2: ĐIỀN TỪ KHUYẾT (CLOZE TEST) ----- */
  function buildClozePassage() {
    clozePassageEl.textContent = '';
    clozeResultEl.hidden = true;
    const p = getCurrentPassage();
    const ratio = Number(clozeDiffSel.value) || 0.45;

    p.lines.forEach((ln, lIdx) => {
      const lineDiv = document.createElement('div');
      lineDiv.className = 'dic-cloze-line';
      const numBadge = document.createElement('span');
      numBadge.className = 'tag tag-outline';
      numBadge.style.marginRight = '8px';
      numBadge.textContent = String(lIdx + 1).padStart(2, '0');
      lineDiv.appendChild(numBadge);

      const words = ln.en.split(/\s+/).filter(Boolean);
      const candidateIndices = words
        .map((w, i) => ({ w: normalizeWord(w), i }))
        .filter(x => x.w.length >= 3);

      const targetBlankCount = Math.max(1, Math.round(candidateIndices.length * ratio));
      const blankSet = new Set();
      for (let k = 0; k < candidateIndices.length && blankSet.size < targetBlankCount; k++) {
        const pick = candidateIndices[(k * 3 + lIdx + clozeSeedOffset) % candidateIndices.length];
        blankSet.add(pick.i);
      }

      words.forEach((rawW, wIdx) => {
        if (!blankSet.has(wIdx)) {
          lineDiv.appendChild(document.createTextNode(rawW + ' '));
          return;
        }
        const clean = rawW.replace(/[.,!?;:"()]+$/g, '');
        const trailing = rawW.slice(clean.length);

        const inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'dic-blank';
        inp.dataset.answer = clean;
        inp.placeholder = clean[0].toLowerCase() + '… (' + clean.length + ')';
        inp.style.width = Math.max(88, Math.min(180, clean.length * 13 + 30)) + 'px';
        inp.autocomplete = 'off';
        inp.spellcheck = false;

        inp.addEventListener('input', () => {
          inp.classList.remove('is-correct', 'is-wrong');
        });
        inp.addEventListener('keydown', e => {
          if (e.key === 'Enter') {
            e.preventDefault();
            const allBlanks = [...clozePassageEl.querySelectorAll('.dic-blank')];
            const pos = allBlanks.indexOf(inp);
            if (pos >= 0 && pos < allBlanks.length - 1) {
              allBlanks[pos + 1].focus();
            } else {
              gradeClozePassage();
            }
          }
        });

        lineDiv.appendChild(inp);
        lineDiv.appendChild(document.createTextNode(trailing + ' '));
      });

      clozePassageEl.appendChild(lineDiv);
    });
  }

  function playFullClozePassage() {
    if (!speechOK) {
      global.showToast('⚠ Trình duyệt không hỗ trợ TTS.');
      return;
    }
    stopAllDicAudio();
    const p = getCurrentPassage();
    const rate = Number(rateSelect.value) || 0.88;
    clozeQueuePlaying = true;
    let i = 0;

    const next = () => {
      if (!clozeQueuePlaying || i >= p.lines.length) {
        clozeQueuePlaying = false;
        return;
      }
      const u = new SpeechSynthesisUtterance(p.lines[i].en);
      u.lang = 'en-US';
      u.rate = rate;
      u.onend = () => { i++; next(); };
      u.onerror = () => { clozeQueuePlaying = false; };
      global.speechSynthesis.speak(u);
    };
    next();
  }

  function gradeClozePassage() {
    clozePassageEl.querySelectorAll('.dic-ans-hint').forEach(el => el.remove());
    const blanks = [...clozePassageEl.querySelectorAll('.dic-blank')];
    if (!blanks.length) return;

    let okCount = 0;
    blanks.forEach(inp => {
      const ans = inp.dataset.answer || '';
      const ok = wordsEquivalent(ans, inp.value.trim());
      inp.classList.toggle('is-correct', ok);
      inp.classList.toggle('is-wrong', !ok);
      if (ok) {
        okCount++;
        inp.value = ans;
      } else {
        const hint = document.createElement('span');
        hint.className = 'dic-ans-hint';
        hint.textContent = '→ ' + ans;
        inp.insertAdjacentElement('afterend', hint);
      }
    });

    const pct = Math.round((okCount / blanks.length) * 100);
    clozeResultEl.className = 'dic-feedback' + (pct === 100 ? ' is-perfect' : '');
    clozeResultEl.innerHTML =
      '<strong>Kết quả Cloze Dictation: ' + okCount + '/' + blanks.length + ' ô trống chính xác (' + pct + '%)</strong>' +
      '<p class="small muted" style="margin:4px 0 0">' +
      (pct === 100
        ? '🎉 Tuyệt vời! Bạn đã bắt trọn toàn bộ từ khóa của đoạn nghe.'
        : 'Các đáp án đúng đã được hiện màu xanh cạnh những ô chưa khớp để bạn đối chiếu.') +
      '</p>';
    clozeResultEl.hidden = false;
  }

  /* ----- Gắn sự kiện Dictation ----- */
  modeTabs.forEach(tab => tab.addEventListener('click', () => {
    stopAllDicAudio();
    activeMode = tab.dataset.dicMode;
    modeTabs.forEach(t => {
      const on = t === tab;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', String(on));
    });
    panelSentence.classList.toggle('active', activeMode === 'sentence');
    panelCloze.classList.toggle('active', activeMode === 'cloze');
    if (activeMode === 'cloze') buildClozePassage();
  }));

  lessonSelect.addEventListener('change', () => {
    passageIdx = Number(lessonSelect.value) || 0;
    lineIdx = 0;
    syncCustomAudioPlayer();
    renderSentenceStage(false);
    if (activeMode === 'cloze') buildClozePassage();
  });

  btnPlay.addEventListener('click', () => {
    if (speechOK && global.speechSynthesis.speaking) {
      stopAllDicAudio();
    } else {
      speakText(getCurrentLine().en);
    }
  });
  btnSlow.addEventListener('click', () => speakText(getCurrentLine().en, 0.65));
  btnStop.addEventListener('click', stopAllDicAudio);

  dicInput.addEventListener('input', renderWordSlots);
  dicInput.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!btnNext.hidden) {
        btnNext.click();
      } else {
        checkSentence();
      }
    }
  });

  dicForm.addEventListener('submit', e => {
    e.preventDefault();
    checkSentence();
  });

  btnNext.addEventListener('click', () => {
    const len = getCurrentPassage().lines.length;
    lineIdx = (lineIdx + 1) % len;
    renderSentenceStage(true);
    dicInput.focus();
  });

  btnPrevSent.addEventListener('click', () => {
    const len = getCurrentPassage().lines.length;
    lineIdx = (lineIdx - 1 + len) % len;
    renderSentenceStage(true);
    dicInput.focus();
  });

  btnSkipSent.addEventListener('click', () => {
    const len = getCurrentPassage().lines.length;
    lineIdx = (lineIdx + 1) % len;
    renderSentenceStage(true);
    dicInput.focus();
  });

  btnHint.addEventListener('click', giveNextWordHint);
  btnReveal.addEventListener('click', revealCurrentAnswer);

  btnResetProg.addEventListener('click', () => {
    const backup = JSON.parse(JSON.stringify(state));
    state = { solvedMap: {}, attempts: 0, correctAttempts: 0, streak: 0 };
    saveState();
    renderSentenceStage(false);
    global.showToast('Đã đặt lại tiến độ Dictation.', {
      label: 'Hoàn tác',
      fn: () => {
        state = backup;
        saveState();
        renderSentenceStage(false);
        global.showToast('✓ Đã khôi phục tiến độ Dictation.');
      }
    });
  });

  btnClozePlay.addEventListener('click', playFullClozePassage);
  btnClozeStop.addEventListener('click', stopAllDicAudio);
  clozeDiffSel.addEventListener('change', buildClozePassage);
  btnClozeCheck.addEventListener('click', gradeClozePassage);
  btnClozeReveal.addEventListener('click', () => {
    clozePassageEl.querySelectorAll('.dic-ans-hint').forEach(el => el.remove());
    clozePassageEl.querySelectorAll('.dic-blank').forEach(inp => {
      inp.value = inp.dataset.answer || '';
      inp.classList.remove('is-wrong');
      inp.classList.add('is-correct');
    });
  });
  btnClozeReset.addEventListener('click', () => {
    clozeSeedOffset++;
    buildClozePassage();
  });

  /* Phím tắt Ctrl + Space để phát lại nhanh khi đang gõ ở màn Dictation */
  document.addEventListener('keydown', e => {
    if (viewDic.hidden) return;
    if (document.querySelector('.modal-backdrop:not([hidden])')) return;
    if (e.ctrlKey && e.code === 'Space') {
      e.preventDefault();
      if (activeMode === 'cloze') playFullClozePassage();
      else speakText(getCurrentLine().en);
    }
  });

  readState();
  loadPassages();
  syncCustomAudioPlayer();
  renderSentenceStage(false);
  buildClozePassage();

  if (global.FlashRouter) {
    global.FlashRouter.onEnter('dictation', () => {
      loadPassages();
      syncCustomAudioPlayer();
      renderSentenceStage(false);
      if (activeMode === 'cloze') buildClozePassage();
    });
    global.FlashRouter.onLeave('dictation', stopAllDicAudio);
  }
  global.addEventListener('fs:data-change', e => {
    if (!e.detail || e.detail.collection === 'listening' || e.detail.collection === 'all') {
      loadPassages();
      renderSentenceHistory();
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);


/* ============================================================
   KHỞI ĐỘNG SPA SAU KHI TẤT CẢ MODULE ĐÃ ĐĂNG KÝ HOOK
   ============================================================ */
(function (global) {
  'use strict';
  if (global.FlashRouter && typeof global.FlashRouter.boot === 'function') {
    global.FlashRouter.boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
