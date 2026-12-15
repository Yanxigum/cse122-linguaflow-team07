/* ============================================================
   FlashStudy — TASK-06: JS quiz
   Tệp: js/quiz.js
   Checklist: hiển thị câu hỏi từ dữ liệu · chọn đáp án và chấm
   điểm · đếm giờ làm bài · hiện kết quả cuối.
   ============================================================ */

/* ----- Ngân hàng câu hỏi (dữ liệu) ----- */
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

const QUIZ_SECONDS = 180;          // 3 phút cho cả bài
const BEST_KEY = 'fs-quiz-best-v1';

/* ----- Trạng thái ----- */
let idx = 0;
let points = 0;
let answers = [];                  // đáp án đã chọn từng câu (-1 = bỏ trống)
let secondsLeft = QUIZ_SECONDS;
let timerId = null;
let finished = false;

/* ----- Phần tử ----- */
const elStep     = document.getElementById('qzStep');
const elScore    = document.getElementById('qzScore');
const elBar      = document.getElementById('qzBar');
const elTimer    = document.getElementById('qzTimer');
const elQuestion = document.getElementById('qzQuestion');
const elOptions  = document.getElementById('qzOptions');
const elExplain  = document.getElementById('qzExplain');
const btnNext    = document.getElementById('qzNext');
const quizBox    = document.getElementById('quizBox');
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
  const best = Number(localStorage.getItem(BEST_KEY) || 0);
  elBest.textContent = best ? 'Kỷ lục: ' + best + '/' + QUESTIONS.length * 2 + ' điểm' : 'Chưa có kỷ lục';
}

/* ----- Đồng hồ đếm ngược ----- */
function tick() {
  secondsLeft--;
  elTimer.textContent = '⏱ ' + fmtTime(secondsLeft);
  elTimer.classList.toggle('timer-low', secondsLeft <= 30);
  if (secondsLeft <= 0) finish(true);
}
function startTimer() {
  clearInterval(timerId);
  timerId = setInterval(tick, 1000);
}

/* ----- Hiển thị câu hỏi ----- */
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

/* ----- Chấm điểm ngay khi chọn ----- */
function answer(i) {
  if (finished || answers[idx] !== undefined) return;
  answers[idx] = i;
  const item = QUESTIONS[idx];
  const btns = [...elOptions.children];
  btns.forEach(b => b.disabled = true);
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

/* ----- Kết quả cuối ----- */
function finish(timeout) {
  if (finished) return;
  finished = true;
  clearInterval(timerId);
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

  const best = Number(localStorage.getItem(BEST_KEY) || 0);
  if (points > best) localStorage.setItem(BEST_KEY, String(points));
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

/* ----- Khởi động ----- */
showBest();
elTimer.textContent = '⏱ ' + fmtTime(secondsLeft);
renderQuestion();
startTimer();