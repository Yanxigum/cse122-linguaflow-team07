/* ============================================================
   FlashStudy (LinguaFlow BTL-07) — TASK-16: JS chấm & phản hồi
   Tệp: js/grading.js (dùng chung cho submissions.html và grading.html)
   Checklist:
     - Xem danh sách bài nộp (lọc, tìm kiếm, sắp xếp, xem chi tiết)
     - Nhập điểm (kèm rubric gợi ý & kiểm tra hợp lệ) và nhận xét
     - Lưu phản hồi vào localStorage / FlashAPI và đồng bộ thời gian thực
   ============================================================ */
(function (global) {
  'use strict';

  const SKEY = 'fs-submissions-v1';

  /* Dữ liệu mẫu khởi tạo (tương thích 100% với submit.js & data/data.json) */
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

  /* Chuẩn hóa bản ghi để tương thích cả bài nộp cũ từ submit.html */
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

  /* Tiện ích dùng chung */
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

  /* Toast thông báo */
  let toastTimer;
  function showToast(msg) {
    const toast = $('toast');
    if (!toast) return;
    toast.textContent = '';
    const span = document.createElement('span');
    span.textContent = msg;
    toast.appendChild(span);
    toast.style.transform = 'translate(-50%, 0)';
    toast.style.opacity = '1';
    toast.style.pointerEvents = 'auto';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.style.transform = 'translate(-50%, 80px)';
      toast.style.opacity = '0';
      toast.style.pointerEvents = 'none';
    }, 3000);
  }
  global.showToast = showToast;

  /* Chủ đề sáng / tối dự phòng nếu không nạp nav.js */
  function ensureThemeToggle() {
    const toggle = $('themeToggle');
    const label = $('themeLabel');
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

  /* ============================================================
     1. TRANG DANH SÁCH BÀI NỘP (submissions.html)
     ============================================================ */
  function initSubmissionsPage(initialList) {
    const tbody = $('subTbody');
    if (!tbody) return;

    let subs = initialList;
    let filter = '';
    let searchTerm = '';
    let sortDir = -1;

    function renderStats() {
      if ($('statTotal'))   $('statTotal').textContent   = subs.length;
      if ($('statPending')) $('statPending').textContent = subs.filter(s => s.status === 'submitted').length;
      if ($('statGraded'))  $('statGraded').textContent  = subs.filter(s => s.status === 'graded').length;
      if ($('statAvg'))     $('statAvg').textContent     = calcAverage(subs);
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
      const arrow = document.querySelector('[data-sort="ts"] .sort-arrow');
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

        /* Cột 1: Tên bài & sinh viên */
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

        /* Cột 2: Tệp đính kèm */
        const td2 = document.createElement('td');
        td2.textContent = s.files.length ? s.files.join(', ') : 'Không có tệp';

        /* Cột 3: Thời gian nộp */
        const td3 = document.createElement('td');
        td3.textContent = timeAgo(s.ts);

        /* Cột 4: Trạng thái & điểm */
        const td4 = document.createElement('td');
        const badge = document.createElement('span');
        badge.className = 'status-badge ' + (s.status === 'graded' ? 'status-graded' : 'status-submitted');
        badge.textContent = s.status === 'graded' ? '✓ Đã chấm · ' + s.score : '● Chờ chấm';
        td4.appendChild(badge);

        /* Cột 5: Thao tác */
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
    const sortBtn = document.querySelector('[data-sort="ts"]');
    if (sortBtn) {
      sortBtn.addEventListener('click', () => {
        sortDir *= -1;
        renderTable();
      });
    }
    const chips = [...document.querySelectorAll('#filterRow .chip')];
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
        showToast('↻ Đã khôi phục danh sách bài nộp mẫu.');
      });
    }

    global.addEventListener('storage', e => {
      if (e.key === SKEY) {
        subs = readSubsSync();
        renderTable();
      }
    });

    renderTable();
  }

  /* ============================================================
     2. TRANG CHẤM BÀI & PHẢN HỒI (grading.html)
     ============================================================ */
  function initGradingPage(initialList) {
    const queue = $('gradeQueue');
    const gradeForm = $('gradeForm');
    const gradeEmpty = $('gradeEmpty');
    if (!queue || !gradeForm) return;

    let subs = initialList;
    let selectedId = null;
    let activeTab = 'submitted';

    const scoreInput = $('g-score');
    const feedbackInput = $('g-feedback');
    const rubricInputs = [...document.querySelectorAll('#rubric input[type="checkbox"]')];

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
      if ($('statPending')) $('statPending').textContent = subs.filter(s => s.status === 'submitted').length;
      if ($('statGraded'))  $('statGraded').textContent  = subs.filter(s => s.status === 'graded').length;
      if ($('statAvg'))     $('statAvg').textContent     = calcAverage(subs);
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

    /* Chuyển tab Chờ chấm / Đã chấm / Tất cả */
    const tabs = [...document.querySelectorAll('#queueTabs [data-qtab]')];
    tabs.forEach(tab => tab.addEventListener('click', () => {
      activeTab = tab.dataset.qtab;
      tabs.forEach(t => {
        const on = t === tab;
        t.classList.toggle('tag-solid', on);
        t.classList.toggle('tag-outline', !on);
      });
      renderQueue();
    }));

    /* Tương tác rubric */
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
        showToast('✓ Đã điền điểm gợi ý từ rubric (' + calcRubricSum() + '/10).');
      });
    }

    /* Gợi ý nhận xét nhanh */
    document.querySelectorAll('#quickChips .quick-chip').forEach(chip => {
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

    /* Lưu điểm & nhận xét */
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
        showToast('⚠ Vui lòng kiểm tra điểm (0–10, bước 0.5) và nhận xét tối thiểu 5 ký tự.');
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
      showToast('✅ Đã lưu điểm ' + val + '/10 và phản hồi cho sinh viên.');

      /* Tự chuyển sang bài chờ chấm tiếp theo nếu đang ở tab Chờ chấm */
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

    global.addEventListener('storage', e => {
      if (e.key === SKEY) {
        subs = readSubsSync();
        renderQueue();
      }
    });

    /* Nếu có ?id=... trên URL thì tự mở đúng bài đó (kể cả bài đã chấm) */
    const params = new URLSearchParams(global.location.search);
    const targetId = params.get('id');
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

  /* Khởi chạy */
  async function bootstrap() {
    ensureThemeToggle();
    const list = await loadSubmissions();
    initSubmissionsPage(list);
    initGradingPage(list);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(typeof window !== 'undefined' ? window : globalThis);
