/* ============================================================
   FlashStudy — TASK-07: JS nộp bài
   Tệp: js/submit.js
   Checklist: form nộp bài · gửi lên mock API (lưu localStorage)
   · thông báo xác nhận đã nộp.
   ============================================================ */

/* ----- Mock API: giả lập gọi mạng, dữ liệu rơi vào localStorage -----
   Sau này nối backend thật chỉ cần thay thân hàm submit() bằng fetch(). */
const STORE = 'fs-submissions-v1';

function readStore() {
  try {
    const data = JSON.parse(localStorage.getItem(STORE));
    return Array.isArray(data) ? data : null;
  } catch { return null; }
}
function writeStore(list) { localStorage.setItem(STORE, JSON.stringify(list)); }

const mockApi = {
  submit(record) {
    return new Promise(resolve => {
      setTimeout(() => {
        const list = readStore() || [];
        list.unshift(record);
        writeStore(list);
        resolve({ ok: true, id: record.id, receivedAt: new Date().toISOString() });
      }, 700);
    });
  },
  withdraw(id) {
    return new Promise(resolve => {
      setTimeout(() => {
        const list = (readStore() || []).filter(h => h.id !== id);
        writeStore(list);
        resolve({ ok: true });
      }, 200);
    });
  }
};

/* ----- Toast + hoàn tác ----- */
const toast = document.getElementById('toast');
let toastTimer;
function showToast(msg, action) {
  toast.textContent = '';
  const span = document.createElement('span');
  span.textContent = msg;
  toast.appendChild(span);
  if (action) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = action.label;
    btn.style.cssText = 'font:inherit;font-weight:800;color:var(--green-deep);background:var(--mint);border:0;border-radius:var(--radius-pill);padding:6px 14px;cursor:pointer';
    btn.addEventListener('click', () => { action.fn(); hideToast(); });
    toast.appendChild(btn);
  }
  toast.style.transform = 'translate(-50%, 0)';
  toast.style.opacity = '1';
  toast.style.pointerEvents = 'auto';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, action ? 5000 : 2400);
}
function hideToast() {
  toast.style.transform = 'translate(-50%, 80px)';
  toast.style.opacity = '0';
  toast.style.pointerEvents = 'none';
}

/* ----- Dữ liệu lịch sử (seed lần đầu) ----- */
const now = Date.now();
const seed = [
  { id: 'h1', task: 'Unit 2: Essay — My University Life (150 từ)', files: ['essay-unit2-quang.pdf'], note: '', ts: now - 26 * 3600e3, status: 'graded', score: '8.5/10' },
  { id: 'h2', task: 'Unit 3: Bài tập ngữ pháp thì (15 câu)', files: ['grammar-unit3.docx'], note: 'Em làm đủ 15 câu.', ts: now - 3 * 3600e3, status: 'submitted', score: null }
];
let history = readStore() || seed;
if (!readStore()) writeStore(history);

function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return 'vừa xong';
  if (s < 3600) return Math.floor(s / 60) + ' phút trước';
  if (s < 86400) return Math.floor(s / 3600) + ' giờ trước';
  return Math.floor(s / 86400) + ' ngày trước';
}

/* ----- Chọn / kéo thả file ----- */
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
  if (rejected.length) showToast('⚠ Không nhận: ' + rejected.join(', '));
}
dropzone.addEventListener('click', () => fileInput.click());
dropzone.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); } });
fileInput.addEventListener('change', () => { addFiles(fileInput.files); fileInput.value = ''; });
['dragenter', 'dragover'].forEach(ev => dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.add('dragover'); }));
['dragleave', 'drop'].forEach(ev => dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.remove('dragover'); }));
dropzone.addEventListener('drop', e => addFiles(e.dataTransfer.files));

/* ----- Lịch sử nộp ----- */
const historyList = document.getElementById('historyList');
function renderHistory() {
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
    meta.textContent = '📎 ' + h.files.join(', ') + ' · ' + timeAgo(h.ts) + (h.note ? ' · ' + h.note : '');
    body.append(title, meta);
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
  const idx = history.findIndex(h => h.id === id);
  if (idx < 0) return;
  const [gone] = history.splice(idx, 1);
  await mockApi.withdraw(id);
  renderHistory();
  showToast('Đã thu hồi bài nộp.', {
    label: 'Hoàn tác',
    fn: async () => {
      history.splice(Math.min(idx, history.length), 0, gone);
      await mockApi.submit(gone);
      history = readStore() || history;
      renderHistory();
      showToast('✓ Đã khôi phục bài nộp.');
    }
  });
}
renderHistory();
setInterval(renderHistory, 60000);

/* ----- Ghi chú + nộp bài qua mock API ----- */
const note = document.getElementById('in-note');
note.addEventListener('input', () => document.getElementById('noteCount').textContent = note.value.length);
const task = document.getElementById('in-task');
task.addEventListener('change', () => document.getElementById('f-task').classList.remove('invalid'));
const btnSubmit = document.getElementById('btnSubmit');

document.getElementById('submitForm').addEventListener('submit', async e => {
  e.preventDefault();
  const okTask = !!task.value;
  const okFiles = files.length > 0;
  document.getElementById('f-task').classList.toggle('invalid', !okTask);
  document.getElementById('f-files').classList.toggle('invalid', !okFiles);
  if (!okTask || !okFiles) {
    showToast('⚠ Kiểm tra lại các mục bị viền đỏ nhé.');
    (okTask ? dropzone : task).focus();
    return;
  }
  const record = {
    id: 's' + Date.now(),
    task: task.value,
    files: files.map(f => f.name),
    note: note.value.trim(),
    ts: Date.now(),
    status: 'submitted',
    score: null
  };

  btnSubmit.disabled = true;
  btnSubmit.textContent = '⏳ Đang gửi lên hệ thống…';
  const res = await mockApi.submit(record);
  btnSubmit.disabled = false;
  btnSubmit.textContent = '📤 Nộp bài';

  if (res.ok) {
    history = readStore() || history;
    renderHistory();
    showToast('✓ Đã nộp "' + record.task.slice(0, 34) + '…" — mã bài nộp ' + res.id + '. Chờ giảng viên chấm.');
    files = [];
    renderFiles();
    e.target.reset();
    document.getElementById('noteCount').textContent = '0';
  } else {
    showToast('✕ Gửi thất bại — thử lại nhé.');
  }
});