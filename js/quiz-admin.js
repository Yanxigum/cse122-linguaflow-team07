/* TASK-15 — js/quiz-admin.js: thêm câu hỏi + đáp án, chọn đáp án đúng,
   xem trước chơi được, lưu quiz vào localStorage. */
(function () {
  'use strict';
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
  let saved;
  try { saved = JSON.parse(localStorage.getItem(QKEY)) || seedSaved; } catch { saved = seedSaved; }
  if (!Array.isArray(saved)) saved = seedSaved;
  function saveSaved() { localStorage.setItem(QKEY, JSON.stringify(saved)); }

  let draft = [
    { id: 'd1', text: 'Từ "curriculum" nghĩa là gì?', options: ['Chương trình học', 'Bảng điểm', 'Học bổng'], correct: 0, explain: 'curriculum = toàn bộ chương trình / khung môn học của một khóa.' },
    { id: 'd2', text: 'Chọn nghĩa đúng của "transcript":', options: ['Bản ghi âm', 'Bảng điểm chính thức', 'Thẻ sinh viên'], correct: 1, explain: 'transcript = bảng điểm chính thức do trường cấp.' }
  ];
  let editingId = null;

  const $ = id => document.getElementById(id);
  const qTitle = $('q-title'), qDesc = $('q-desc'), qText = $('q-text'), qExplain = $('q-explain');
  const optInputs = [0, 1, 2, 3].map(i => $('opt-' + i));
  const radios = [...document.querySelectorAll('input[name="q-correct"]')];

  /* ===== chọn đáp án đúng: tô xanh ô được tick ===== */
  function paintCorrect() {
    const sel = radios.find(r => r.checked);
    optInputs.forEach((inp, i) => inp.closest('.opt-row').classList.toggle('is-correct', !!sel && Number(sel.value) === i));
  }
  radios.forEach(r => r.addEventListener('change', paintCorrect));

  /* ===== danh sách câu nháp ===== */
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
    showToast('Đã xóa câu ' + (i + 1) + '.', {
      label: 'Hoàn tác',
      fn: () => { draft.splice(Math.min(i, draft.length), 0, gone); renderDraft(); resetPreview(); showToast('✓ Đã khôi phục câu hỏi.'); }
    });
  }

  /* ===== form câu hỏi ===== */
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
    if (!okText || !okOpts) { showToast('⚠ Kiểm tra câu hỏi: cần nội dung, ≥2 đáp án và tick đáp án đúng.'); return false; }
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
    showToast('✓ Đã thêm câu ' + draft.length + ' vào bản nháp.');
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
    showToast('✓ Đã cập nhật câu hỏi.');
  });
  [qText, qExplain, ...optInputs].forEach(el => el.addEventListener('input', () => el.closest('.field').classList.remove('invalid')));

  /* ===== xem trước chơi được ===== */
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
    opts[q.correct].classList.add('correct');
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

  /* ===== lưu quiz + kho đề ===== */
  function timeAgo(ts) {
    const s = Math.floor((Date.now() - ts) / 1000);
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
      tag.textContent = qz.questions.length + ' câu';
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
        draft = qz.questions.map(q => ({ ...q, options: [...q.options] }));
        qTitle.value = qz.title;
        qDesc.value = qz.desc || '';
        cancelEdit(); renderDraft(); resetPreview();
        showToast('✓ Đã nạp "' + qz.title.slice(0, 30) + '" vào bản nháp.');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn btn-danger btn-sm';
      del.textContent = 'Xóa';
      del.addEventListener('click', () => {
        const idx = saved.findIndex(x => x.id === qz.id);
        const [gone] = saved.splice(idx, 1);
        saveSaved(); renderSaved();
        showToast('Đã xóa quiz "' + gone.title.slice(0, 28) + '"', {
          label: 'Hoàn tác',
          fn: () => { saved.splice(Math.min(idx, saved.length), 0, gone); saveSaved(); renderSaved(); showToast('✓ Đã khôi phục quiz.'); }
        });
      });
      act.append(open, del);
      td4.appendChild(act);
      tr.append(td1, td2, td3, td4);
      savedTbody.appendChild(tr);
    });
  }
  $('quizForm').addEventListener('submit', e => {
    e.preventDefault();
    const okTitle = !!qTitle.value.trim();
    $('f-qtitle').classList.toggle('invalid', !okTitle);
    if (!okTitle) { showToast('⚠ Đặt tên quiz trước khi lưu nhé.'); qTitle.focus(); return; }
    if (!draft.length) { showToast('⚠ Quiz chưa có câu hỏi nào — thêm ít nhất 1 câu.'); return; }
    saved.unshift({
      id: 'qz' + Date.now(),
      title: qTitle.value.trim(),
      desc: qDesc.value.trim(),
      ts: Date.now(),
      questions: draft.map(q => ({ ...q, options: [...q.options] }))
    });
    saveSaved(); renderSaved();
    showToast('✅ Đã lưu quiz "' + qTitle.value.trim().slice(0, 30) + '" (' + draft.length + ' câu) vào kho đề!');
    draft = [];
    qTitle.value = ''; qDesc.value = '';
    cancelEdit(); renderDraft(); resetPreview();
  });
  qTitle.addEventListener('input', () => $('f-qtitle').classList.remove('invalid'));

  renderDraft();
  renderSaved();
  resetPreview();
})();