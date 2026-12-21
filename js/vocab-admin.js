/* ============================================================
   NQP English (BTL-07) — TASK-13: JS quản lý kho từ vựng
   Tệp: js/vocab-admin.js
   Chức năng:
     - Thêm / Sửa / Xóa từ vựng (kèm hoàn tác)
     - Tìm kiếm theo từ / nghĩa / ví dụ + lọc theo chủ đề + sắp xếp
     - Xem trước thẻ từ trực tiếp & lưu localStorage (fs-vocab-v1)
   ============================================================ */
(function (global) {
  'use strict';

  const VKEY = 'fs-vocab-v1';
  const topicName = {
    academic: 'Từ vựng học thuật',
    campus: 'Đời sống campus',
    ielts: 'Luyện thi IELTS',
    toeic: 'Luyện thi TOEIC'
  };
  const topicTag = {
    academic: 'tag-mint',
    campus: 'tag-blue',
    ielts: 'tag-coral',
    toeic: 'tag-yellow'
  };

  const $ = id => document.getElementById(id);
  const form = $('vocabForm');
  const tbody = $('vocabTbody');
  if (!form || !tbody) return;

  const toast = $('toast');
  let toastTimer;
  function showToast(msg, action) {
    if (!toast) return;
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
    if (!toast) return;
    toast.style.transform = 'translate(-50%, 80px)';
    toast.style.opacity = '0';
    toast.style.pointerEvents = 'none';
  }
  global.showToast = showToast;

  const now = Date.now();
  const seedWords = [
    { id: 'w1', word: 'curriculum', ph: '/kəˈrɪkjələm/', mean: 'chương trình học', ex: 'The curriculum includes four English modules.', topic: 'academic', ts: now - 5 * 86400e3 },
    { id: 'w2', word: 'assignment', ph: '/əˈsaɪnmənt/', mean: 'bài tập được giao', ex: 'Submit your assignment before Friday.', topic: 'academic', ts: now - 5 * 86400e3 },
    { id: 'w3', word: 'deadline', ph: '/ˈdedlaɪn/', mean: 'hạn chót', ex: 'The deadline for registration is Monday.', topic: 'campus', ts: now - 4 * 86400e3 },
    { id: 'w4', word: 'plagiarism', ph: '/ˈpleɪdʒərɪzəm/', mean: 'đạo văn', ex: 'Plagiarism is a serious academic offence.', topic: 'academic', ts: now - 4 * 86400e3 },
    { id: 'w5', word: 'prerequisite', ph: '/ˌpriːˈrekwəzɪt/', mean: 'môn học tiên quyết', ex: 'English 1 is a prerequisite for English 2.', topic: 'academic', ts: now - 3 * 86400e3 },
    { id: 'w6', word: 'resilient', ph: '/rɪˈzɪliənt/', mean: 'kiên cường, phục hồi nhanh', ex: 'A resilient student keeps going after bad grades.', topic: 'ielts', ts: now - 3 * 86400e3 },
    { id: 'w7', word: 'semester', ph: '/sɪˈmestə/', mean: 'học kỳ', ex: 'We have five subjects this semester.', topic: 'campus', ts: now - 2 * 86400e3 },
    { id: 'w8', word: 'transcript', ph: '/ˈtrænskrɪpt/', mean: 'bảng điểm chính thức', ex: 'Request your transcript from the office.', topic: 'campus', ts: now - 2 * 86400e3 },
    { id: 'w9', word: 'scholarship', ph: '/ˈskɒləʃɪp/', mean: 'học bổng', ex: 'She won a scholarship to study abroad.', topic: 'campus', ts: now - 86400e3 },
    { id: 'w10', word: 'negotiate', ph: '/nɪˈɡəʃieɪt/', mean: 'đàm phán, thương lượng', ex: 'We negotiated a better price for the group project.', topic: 'toeic', ts: now - 3600e3 }
  ];

  let words;
  try { words = JSON.parse(global.localStorage.getItem(VKEY)) || seedWords; } catch { words = seedWords; }
  if (!Array.isArray(words) || !words.length) words = seedWords.slice();
  function saveWords() { global.localStorage.setItem(VKEY, JSON.stringify(words)); }

  const vWord = $('v-word');
  const vPh = $('v-phonetic');
  const vMean = $('v-meaning');
  const vEx = $('v-example');
  const vTopic = $('v-topic');
  const searchInput = $('vocabSearch');
  const topicFilter = $('vocabTopicFilter');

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
    document.querySelectorAll('.sort-btn').forEach(b => {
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
        showToast('Đã xóa từ "' + gone.word + '"', {
          label: 'Hoàn tác',
          fn: () => {
            words.splice(Math.min(idx, words.length), 0, gone);
            saveWords();
            renderTable();
            renderStats();
            showToast('✓ Đã khôi phục từ.');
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

  document.querySelectorAll('.sort-btn').forEach(b => b.addEventListener('click', () => {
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
      showToast('⚠ Cần nhập cả từ và nghĩa nhé.');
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
      showToast('✓ Đã cập nhật từ "' + cleanWord + '".');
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
      showToast('✓ Đã thêm từ "' + cleanWord + '" vào kho.');
    }

    saveWords();
    cancelEdit();
    renderTable();
    renderStats();
  });

  renderTable();
  renderStats();
})(typeof window !== 'undefined' ? window : globalThis);
