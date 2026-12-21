const SUBMISSIONS_STORAGE_KEY = 'engflow_submissions';

const DEFAULT_SUBMISSIONS = [
  {
    id: 1,
    studentName: 'Nguyễn Minh Anh',
    lesson: 'Bài 1: Chào hỏi',
    score: 8.5,
    submittedAt: '2026-12-10',
  },
  {
    id: 2,
    studentName: 'Trần Quốc Bảo',
    lesson: 'Bài 1: Chào hỏi',
    score: 7.0,
    submittedAt: '2026-12-11',
  },
  {
    id: 3,
    studentName: 'Lê Thu Hà',
    lesson: 'Bài 1: Chào hỏi',
    score: 9.0,
    submittedAt: '2026-12-11',
  },
  {
    id: 4,
    studentName: 'Nguyễn Minh Anh',
    lesson: 'Bài 2: Khách sạn',
    score: 8.0,
    submittedAt: '2026-12-13',
  },
  {
    id: 5,
    studentName: 'Phạm Hoàng Nam',
    lesson: 'Bài 2: Khách sạn',
    score: 6.5,
    submittedAt: '2026-12-14',
  },
  {
    id: 6,
    studentName: 'Lê Thu Hà',
    lesson: 'Bài 2: Khách sạn',
    score: 9.5,
    submittedAt: '2026-12-14',
  },
  {
    id: 7,
    studentName: 'Trần Quốc Bảo',
    lesson: 'Bài 3: Phỏng vấn',
    score: 7.5,
    submittedAt: '2026-12-16',
  },
  {
    id: 8,
    studentName: 'Đỗ Gia Linh',
    lesson: 'Bài 3: Phỏng vấn',
    score: 8.8,
    submittedAt: '2026-12-17',
  },
];

const filterLessonSelect = document.getElementById('filter-lesson-select');
const refreshDashboardBtn = document.getElementById('refresh-dashboard-btn');

const statStudentsEl = document.getElementById('stat-students');
const statSubmissionsEl = document.getElementById('stat-submissions');
const statAverageScoreEl = document.getElementById('stat-average-score');

const chartCanvas = document.getElementById('score-chart');
const chartNote = document.getElementById('chart-note');
const submissionListWrapper = document.getElementById('submission-table-wrapper');

function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = value == null ? '' : String(value);
  return div.innerHTML;
}

function loadSubmissions() {
  try {
    const raw = localStorage.getItem(SUBMISSIONS_STORAGE_KEY);

    if (!raw) {
      return DEFAULT_SUBMISSIONS.slice();
    }

    const parsed = JSON.parse(raw);

    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }

    return DEFAULT_SUBMISSIONS.slice();
  } catch (error) {
    return DEFAULT_SUBMISSIONS.slice();
  }
}

function populateLessonFilter(submissions) {
  const previousValue = filterLessonSelect.value || 'all';
  const lessonSet = new Set();

  submissions.forEach(function (item) {
    if (item.lesson) {
      lessonSet.add(item.lesson);
    }
  });

  filterLessonSelect.innerHTML = '<option value="all">Tất cả bài học</option>';

  Array.from(lessonSet).sort().forEach(function (lesson) {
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

  if (selectedLesson === 'all') {
    return submissions;
  }

  return submissions.filter(function (item) {
    return item.lesson === selectedLesson;
  });
}

function calculateStats(submissions) {
  const studentSet = new Set();
  let scoreSum = 0;
  let scoredCount = 0;

  submissions.forEach(function (item) {
    if (item.studentName) {
      studentSet.add(item.studentName.trim().toLowerCase());
    }

    const numericScore = Number(item.score);

    if (!Number.isNaN(numericScore)) {
      scoreSum += numericScore;
      scoredCount += 1;
    }
  });

  const averageScore = scoredCount > 0 ? scoreSum / scoredCount : 0;

  return {
    studentCount: studentSet.size,
    submissionCount: submissions.length,
    averageScore: averageScore,
  };
}

function groupAverageByLesson(submissions) {
  const groups = {};

  submissions.forEach(function (item) {
    const key = item.lesson || 'Khác';

    if (!groups[key]) {
      groups[key] = {
        sum: 0,
        count: 0,
      };
    }

    const numericScore = Number(item.score);

    if (!Number.isNaN(numericScore)) {
      groups[key].sum += numericScore;
      groups[key].count += 1;
    }
  });

  return Object.keys(groups).map(function (lessonName) {
    const info = groups[lessonName];
    const avg = info.count > 0 ? info.sum / info.count : 0;

    return {
      label: lessonName,
      value: Number(avg.toFixed(2)),
      count: info.count,
    };
  });
}

function drawBarChart(dataPoints) {
  const ctx = chartCanvas.getContext('2d');

  if (!ctx) {
    return;
  }

  const width = chartCanvas.width;
  const height = chartCanvas.height;

  ctx.clearRect(0, 0, width, height);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  if (dataPoints.length === 0) {
    ctx.fillStyle = '#6b7280';
    ctx.font = '16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Chưa có dữ liệu để vẽ biểu đồ.', width / 2, height / 2);
    return;
  }

  const paddingTop = 36;
  const paddingRight = 32;
  const paddingBottom = 64;
  const paddingLeft = 56;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;
  const maxScore = 10;

  // Vẽ đường lưới ngang (thang điểm 0 - 10)
  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#6b7280';
  ctx.font = '12px Arial';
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

  // Vẽ trục tọa độ
  ctx.strokeStyle = '#9ca3af';
  ctx.lineWidth = 1.5;

  ctx.beginPath();
  ctx.moveTo(paddingLeft, paddingTop);
  ctx.lineTo(paddingLeft, paddingTop + chartHeight);
  ctx.lineTo(width - paddingRight, paddingTop + chartHeight);
  ctx.stroke();

  // Vẽ các cột điểm trung bình
  const slotWidth = chartWidth / dataPoints.length;
  const barWidth = Math.min(84, slotWidth * 0.55);

  dataPoints.forEach(function (point, index) {
    const x = paddingLeft + index * slotWidth + (slotWidth - barWidth) / 2;
    const barHeight = (point.value / maxScore) * chartHeight;
    const y = paddingTop + chartHeight - barHeight;

    ctx.fillStyle = '#2563eb';
    ctx.fillRect(x, y, barWidth, barHeight);

    // Hiển thị điểm trên đầu cột
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 13px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(
      point.value.toFixed(2),
      x + barWidth / 2,
      y - 8
    );

    // Nhãn tên bài học dưới chân cột
    ctx.fillStyle = '#374151';
    ctx.font = '12px Arial';
    ctx.fillText(
      point.label,
      x + barWidth / 2,
      paddingTop + chartHeight + 22
    );

    ctx.fillStyle = '#6b7280';
    ctx.font = '11px Arial';
    ctx.fillText(
      '(' + point.count + ' bài nộp)',
      x + barWidth / 2,
      paddingTop + chartHeight + 40
    );
  });
}

function renderSubmissionsList(submissions) {
  submissionListWrapper.innerHTML = '';

  if (submissions.length === 0) {
    submissionListWrapper.innerHTML = '<p>Chưa có bài nộp nào.</p>';
    return;
  }

  submissions.forEach(function (item) {
    const row = document.createElement('div');
    row.className = 'submission-item';

    row.innerHTML = `
      <div>
        <strong>${escapeHtml(item.studentName)}</strong>
        <p>
          ${escapeHtml(item.lesson)} — Ngày nộp: ${escapeHtml(item.submittedAt || 'Chưa rõ')}
        </p>
      </div>
      <span class="status-done">
        Điểm: ${Number(item.score).toFixed(1)} / 10
      </span>
    `;

    submissionListWrapper.appendChild(row);
  });
}

function renderDashboard() {
  const allSubmissions = loadSubmissions();
  populateLessonFilter(allSubmissions);

  const filteredSubmissions = getFilteredSubmissions(allSubmissions);
  const stats = calculateStats(filteredSubmissions);

  statStudentsEl.textContent = stats.studentCount + ' học viên';
  statSubmissionsEl.textContent = stats.submissionCount + ' bài nộp';
  statAverageScoreEl.textContent = stats.averageScore.toFixed(2) + ' / 10';

  const chartData = groupAverageByLesson(filteredSubmissions);
  drawBarChart(chartData);

  chartNote.textContent = 'Đang hiển thị '
    + chartData.length
    + ' bài học với tổng cộng '
    + stats.submissionCount
    + ' bài nộp.';

  renderSubmissionsList(filteredSubmissions);
}

filterLessonSelect.addEventListener('change', renderDashboard);
refreshDashboardBtn.addEventListener('click', renderDashboard);

renderDashboard();