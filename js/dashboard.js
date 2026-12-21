/* ============================================================
   FlashStudy (LinguaFlow BTL-07) — TASK-24: Dashboard thống kê
   Tệp: js/dashboard.js
   Chức năng:
     - Tải danh sách bài nộp từ FlashAPI (đồng bộ submissions/grading)
       kèm tương thích khóa localStorage 'engflow_submissions' & dữ liệu mẫu
     - Lọc theo bài học, tính tổng học viên / tổng bài nộp / điểm TB
     - Vẽ biểu đồ cột Canvas (hỗ trợ cả giao diện Sáng & Tối)
     - Hiển thị danh sách chi tiết bài nộp + liên kết mở sang bàn chấm
   ============================================================ */
(function (global) {
  'use strict';

  const SUBMISSIONS_STORAGE_KEY = 'engflow_submissions';

  const DEFAULT_SUBMISSIONS = [
    {
      id: 'd1',
      studentName: 'Nguyễn Minh Anh',
      lesson: 'Bài 1: Chào hỏi',
      score: 8.5,
      status: 'graded',
      submittedAt: '2026-12-10'
    },
    {
      id: 'd2',
      studentName: 'Trần Quốc Bảo',
      lesson: 'Bài 1: Chào hỏi',
      score: 7.0,
      status: 'graded',
      submittedAt: '2026-12-11'
    },
    {
      id: 'd3',
      studentName: 'Lê Thu Hà',
      lesson: 'Bài 1: Chào hỏi',
      score: 9.0,
      status: 'graded',
      submittedAt: '2026-12-12'
    },
    {
      id: 'd4',
      studentName: 'Nguyễn Minh Anh',
      lesson: 'Bài 2: Khách sạn',
      score: 8.0,
      status: 'graded',
      submittedAt: '2026-12-13'
    },
    {
      id: 'd5',
      studentName: 'Phạm Hoàng Nam',
      lesson: 'Bài 2: Khách sạn',
      score: 6.5,
      status: 'graded',
      submittedAt: '2026-12-14'
    },
    {
      id: 'd6',
      studentName: 'Lê Thu Hà',
      lesson: 'Bài 2: Khách sạn',
      score: 9.5,
      status: 'graded',
      submittedAt: '2026-12-14'
    },
    {
      id: 'd7',
      studentName: 'Trần Quốc Bảo',
      lesson: 'Bài 3: Phỏng vấn',
      score: 7.5,
      status: 'graded',
      submittedAt: '2026-12-16'
    },
    {
      id: 'd8',
      studentName: 'Đỗ Gia Linh',
      lesson: 'Bài 3: Phỏng vấn',
      score: 8.8,
      status: 'graded',
      submittedAt: '2026-12-17'
    }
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
    if (typeof numericScore === 'number' && !Number.isNaN(numericScore)) {
      return numericScore;
    }
    if (typeof rawScore === 'number' && !Number.isNaN(rawScore)) {
      return rawScore;
    }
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
      if (!Number.isNaN(d.getTime())) {
        return d.toISOString().slice(0, 10);
      }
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
    } catch {
      /* bỏ qua lỗi JSON */
    }
    return DEFAULT_SUBMISSIONS.map(item => normalizeSubmission(item, false));
  }

  async function loadSubmissions() {
    const combined = [];

    if (global.FlashAPI && global.FlashAPI.submissions) {
      try {
        const apiList = await global.FlashAPI.submissions.list();
        if (Array.isArray(apiList) && apiList.length > 0) {
          apiList.forEach(item => combined.push(normalizeSubmission(item, true)));
        }
      } catch {
        /* fallback sang localStorage nếu không đọc được API */
      }
    }

    try {
      const raw = global.localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          parsed.forEach(item => combined.push(normalizeSubmission(item, false)));
        }
      }
    } catch {
      /* bỏ qua */
    }

    if (combined.length > 0) {
      return combined;
    }

    return loadLocalFallback();
  }

  function populateLessonFilter(submissions) {
    const previousValue = filterLessonSelect.value || 'all';
    const lessonSet = new Set();

    submissions.forEach(item => {
      if (item.lesson) lessonSet.add(item.lesson);
    });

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
      if (item.studentName) {
        studentSet.add(item.studentName.trim().toLowerCase());
      }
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
      if (!groups[key]) {
        groups[key] = { sum: 0, scored: 0, total: 0 };
      }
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

    // Đường lưới ngang (0 – 10)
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

    // Trục tọa độ
    ctx.strokeStyle = axisColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(paddingLeft, paddingTop);
    ctx.lineTo(paddingLeft, paddingTop + chartHeight);
    ctx.lineTo(width - paddingRight, paddingTop + chartHeight);
    ctx.stroke();

    // Các cột điểm trung bình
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
      ctx.fillText(
        hasScore ? point.value.toFixed(2) : 'Chờ chấm',
        x + barWidth / 2,
        y - 8
      );

      ctx.fillStyle = textColor;
      ctx.font = '12px Alexandria, Arial, sans-serif';
      ctx.fillText(
        truncateLabel(point.label, maxLabelChars),
        x + barWidth / 2,
        paddingTop + chartHeight + 24
      );

      ctx.fillStyle = mutedColor;
      ctx.font = '11px Alexandria, Arial, sans-serif';
      ctx.fillText(
        '(' + point.scored + '/' + point.count + ' đã chấm)',
        x + barWidth / 2,
        paddingTop + chartHeight + 44
      );
    });
  }

  function renderSubmissionsList(submissions) {
    submissionListWrapper.innerHTML = '';

    if (listCountEl) {
      listCountEl.textContent = submissions.length + ' bản ghi';
    }

    if (submissions.length === 0) {
      submissionListWrapper.innerHTML = '<p class="muted">Chưa có bài nộp nào phù hợp bộ lọc.</p>';
      return;
    }

    submissions.forEach(item => {
      const row = document.createElement('div');
      row.className = 'submission-item';

      const hasScore = typeof item.score === 'number' && !Number.isNaN(item.score);
      const badgeClass = hasScore ? 'tag tag-mint' : 'tag tag-yellow';
      const badgeText = hasScore
        ? 'Điểm: ' + item.score.toFixed(1) + ' / 10'
        : 'Chờ chấm điểm';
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
    statAverageScoreEl.textContent = stats.gradedCount > 0
      ? stats.averageScore.toFixed(2) + ' / 10'
      : '—';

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

    if (showFeedback && typeof global.FlashNav?.notify === 'function') {
      global.FlashNav.notify('✓ Đã làm mới dữ liệu thống kê.');
    }
  }

  filterLessonSelect.addEventListener('change', renderFromCache);
  if (refreshDashboardBtn) {
    refreshDashboardBtn.addEventListener('click', () => renderDashboard(true));
  }

  // Vẽ lại biểu đồ khi người dùng đổi giao diện sáng/tối
  const themeObserver = new MutationObserver(() => {
    if (cachedSubmissions.length) {
      drawBarChart(groupAverageByLesson(getFilteredSubmissions(cachedSubmissions)));
    }
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme']
  });

  // Đồng bộ tự động khi có bài nộp mới hoặc điểm mới từ tab khác
  global.addEventListener('storage', () => renderDashboard(false));

  renderDashboard(false);
})(typeof window !== 'undefined' ? window : globalThis);
