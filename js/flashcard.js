/* ============================================================
   FlashStudy — TASK-04: JS flashcard lật
   Tệp: js/flashcard.js
   Checklist: hiệu ứng lật thẻ · nút Trước/Sau · đánh dấu
   đã thuộc / chưa thuộc (lưu localStorage).
   ============================================================ */

/* ----- Dữ liệu bộ thẻ (tiếng Anh đại học, Unit 2) ----- */
const DECK = [
  { w: 'curriculum',   ph: '/kəˈrɪk.jə.ləm/',    m: 'Chương trình đào tạo',        ex: 'The university updated its curriculum this year.' },
  { w: 'assignment',   ph: '/əˈsaɪn.mənt/',      m: 'Bài tập được giao',           ex: 'Submit your assignment before the deadline.' },
  { w: 'deadline',     ph: '/ˈded.laɪn/',        m: 'Hạn chót nộp bài',            ex: 'The deadline for the essay is Friday.' },
  { w: 'plagiarism',   ph: '/ˈpleɪ.dʒər.ɪ.zəm/', m: 'Đạo văn',                     ex: 'Plagiarism is a serious academic offense.' },
  { w: 'prerequisite', ph: '/ˌpriːˈrek.wə.zɪt/', m: 'Môn học tiên quyết',          ex: 'Calculus is a prerequisite for this course.' },
  { w: 'resilient',    ph: '/rɪˈzɪl.i.ənt/',     m: 'Kiên cường, phục hồi nhanh',  ex: 'A resilient student keeps going after a bad grade.' },
  { w: 'semester',     ph: '/sɪˈmes.tər/',       m: 'Học kỳ',                      ex: 'This semester has fifteen teaching weeks.' },
  { w: 'transcript',   ph: '/ˈtræn.skrɪpt/',     m: 'Bảng điểm',                   ex: 'Request your official transcript online.' }
];

const MARKS_KEY = 'fs-fc-marks-v1';

/* ----- Trạng thái ----- */
let marks = {};
try { marks = JSON.parse(localStorage.getItem(MARKS_KEY)) || {}; } catch { marks = {}; }
let queue = DECK.map((_, i) => i);   // thứ tự thẻ đang hiển thị
let pos = 0;                          // vị trí trong queue
let onlyUnknown = false;

/* ----- Phần tử ----- */
const card      = document.getElementById('fcCard');
const elWord    = document.getElementById('fcWord');
const elPh      = document.getElementById('fcPhonetic');
const elMeaning = document.getElementById('fcMeaning');
const elExample = document.getElementById('fcExample');
const elStep    = document.getElementById('fcStep');
const elBar     = document.getElementById('fcBar');
const elMarkTag = document.getElementById('fcMarkTag');
const elKnown   = document.getElementById('countKnown');
const elUnknown = document.getElementById('countUnknown');
const elLeft    = document.getElementById('countLeft');
const btnPrev   = document.getElementById('btnPrev');
const btnNext   = document.getElementById('btnNext');
const btnKnown  = document.getElementById('btnKnown');
const btnUnknown = document.getElementById('btnUnknown');
const chkOnlyUnknown = document.getElementById('onlyUnknown');
const btnReset  = document.getElementById('btnResetMarks');
const emptyBox  = document.getElementById('fcEmpty');
const stageBox  = document.getElementById('fcStage');

function saveMarks() { localStorage.setItem(MARKS_KEY, JSON.stringify(marks)); }

function rebuildQueue() {
  queue = DECK.map((_, i) => i).filter(i => !onlyUnknown || marks[DECK[i].w] !== 'known');
  if (pos >= queue.length) pos = 0;
}

function counts() {
  let known = 0, unknown = 0;
  DECK.forEach(c => {
    if (marks[c.w] === 'known') known++;
    else if (marks[c.w] === 'unknown') unknown++;
  });
  elKnown.textContent = known;
  elUnknown.textContent = unknown;
  elLeft.textContent = DECK.length - known - unknown;
}

function render() {
  counts();
  const hasCards = queue.length > 0;
  stageBox.hidden = !hasCards;
  emptyBox.hidden = hasCards;
  if (!hasCards) return;

  const c = DECK[queue[pos]];
  card.classList.remove('flipped');
  card.setAttribute('aria-pressed', 'false');
  elWord.textContent = c.w;
  elPh.textContent = c.ph;
  elMeaning.textContent = c.m;
  elExample.textContent = c.ex;
  elStep.textContent = 'Thẻ ' + (pos + 1) + '/' + queue.length;
  elBar.style.width = ((pos + 1) / queue.length * 100) + '%';

  const mark = marks[c.w];
  elMarkTag.className = 'tag ' + (mark === 'known' ? 'tag-mint' : mark === 'unknown' ? 'tag-coral' : 'tag-outline');
  elMarkTag.textContent = mark === 'known' ? '✓ Đã thuộc' : mark === 'unknown' ? '✕ Chưa thuộc' : '○ Chưa đánh dấu';
  btnKnown.classList.toggle('btn-mint', mark !== 'known');
  btnUnknown.classList.toggle('btn-danger', mark !== 'unknown');
}

/* ----- Lật thẻ ----- */
function flip() {
  card.classList.toggle('flipped');
  card.setAttribute('aria-pressed', card.classList.contains('flipped'));
}

/* ----- Trước / Sau (xoay vòng) ----- */
function go(delta) {
  if (!queue.length) return;
  pos = (pos + delta + queue.length) % queue.length;
  render();
}

/* ----- Đánh dấu thuộc / chưa thuộc rồi tự sang thẻ tiếp ----- */
function mark(kind) {
  if (!queue.length) return;
  const c = DECK[queue[pos]];
  marks[c.w] = kind;
  saveMarks();
  if (onlyUnknown && kind === 'known') {
    rebuildQueue();
    if (pos >= queue.length) pos = 0;
    render();
    return;
  }
  go(1);
}

/* ----- Gắn sự kiện ----- */
/* Nhả focus sau click CHUỘT để phím tắt không bị nút đang focus nuốt mất
   (click từ bàn phím có detail = 0 nên vẫn giữ focus cho người dùng Tab). */
function blurIfMouse(e) {
  if (e.detail > 0 && e.currentTarget instanceof HTMLElement) e.currentTarget.blur();
}
card.addEventListener('click', e => { blurIfMouse(e); flip(); });
const btnFlip = document.getElementById('btnFlip');
btnFlip.addEventListener('click', e => { blurIfMouse(e); flip(); });
btnPrev.addEventListener('click', e => { blurIfMouse(e); go(-1); });
btnNext.addEventListener('click', e => { blurIfMouse(e); go(1); });
btnKnown.addEventListener('click', e => { blurIfMouse(e); mark('known'); });
btnUnknown.addEventListener('click', e => { blurIfMouse(e); mark('unknown'); });
chkOnlyUnknown.addEventListener('click', blurIfMouse);
chkOnlyUnknown.addEventListener('change', () => {
  onlyUnknown = chkOnlyUnknown.checked;
  pos = 0;
  rebuildQueue();
  render();
});
btnReset.addEventListener('click', e => {
  blurIfMouse(e);
  marks = {};
  saveMarks();
  pos = 0;
  rebuildQueue();
  render();
});

/* Phím tắt: ← → chuyển thẻ, Space lật, 1 chưa thuộc, 2 đã thuộc.
   Space trên thẻ / nút Lật: chặn cả keyup để không lật lần hai
   (hành vi kích hoạt nút mặc định của trình duyệt nằm ở keyup). */
let spaceSwallow = false;
document.addEventListener('keydown', e => {
  const t = e.target;
  if (t instanceof Element && t.matches('input, textarea, select, [contenteditable]')) return;
  if (e.key === ' ') {
    const btn = t instanceof Element ? t.closest('button') : null;
    if (btn && btn !== card && btn !== btnFlip) return; // nút khác: giữ hành vi mặc định
    e.preventDefault();
    spaceSwallow = true;
    if (!e.repeat) flip();
    return;
  }
  if (e.key === 'ArrowLeft')  { e.preventDefault(); go(-1); }
  if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
  if (e.key === '1')          mark('unknown');
  if (e.key === '2')          mark('known');
});
document.addEventListener('keyup', e => {
  if (e.key === ' ' && spaceSwallow) {
    e.preventDefault();
    spaceSwallow = false;
  }
});

rebuildQueue();
render();