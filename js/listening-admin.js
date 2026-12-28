/* ============================================================
   NQP English (BTL-07) — TASK-14: JS tạo & quản lý bài nghe
   Tệp: js/listening-admin.js
   Chức năng:
     - Soạn bài nghe kèm transcript từng câu, tốc độ đọc TTS (en-US)
     - Hỗ trợ 3 nguồn âm thanh: Giọng đọc TTS / Link URL / File .mp3,.wav (lưu IndexedDB)
     - Nghe thử trực tiếp (TTS sáng từng câu hoặc trình phát <audio>)
     - Sửa / Xóa bài nghe kèm hoàn tác & lưu đồng bộ localStorage + IndexedDB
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

  /* ===== IndexedDB lưu file audio upload (TASK-14) ===== */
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
    } catch {
      /* bỏ qua */
    }
  }

  /* ===== Dữ liệu bài nghe ===== */
  const now = Date.now();
  const seedItems = [
    {
      id: 'l1',
      title: 'Unit 1 — Library orientation',
      rate: 0.8,
      audioType: 'tts',
      audioUrl: '',
      audioFileName: '',
      ts: now - 3 * 86400e3,
      lines: [
        'The library opens at eight in the morning.',
        'Please return your books before Friday.',
        'Your student card is required at the desk.'
      ]
    },
    {
      id: 'l2',
      title: 'Unit 3 — Lecture announcements',
      rate: 1,
      audioType: 'tts',
      audioUrl: '',
      audioFileName: '',
      ts: now - 86400e3,
      lines: [
        'The lecture on academic writing starts at nine.',
        'Bring your laptop and your reading notes.',
        'Questions are welcome after the talk.'
      ]
    }
  ];

  let items;
  try { items = JSON.parse(global.localStorage.getItem(LKEY)) || seedItems; } catch { items = seedItems; }
  if (!Array.isArray(items)) items = seedItems.slice();
  function saveItems() { global.localStorage.setItem(LKEY, JSON.stringify(items)); }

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

  if (lsAudioType) {
    lsAudioType.addEventListener('change', updateAudioSourceUI);
  }
  if (lsAudioUrl) {
    lsAudioUrl.addEventListener('input', updateAudioSourceUI);
  }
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

  /* ===== Nghe thử TTS: đọc từng câu, sáng câu đang đọc ===== */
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
      showToast('⚠ Chưa có câu nào để đọc.');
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
        showToast('✓ Nghe thử xong ' + lines.length + ' câu.');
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

  if (btnCancelEdit) {
    btnCancelEdit.addEventListener('click', resetForm);
  }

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
        showToast('Đã xóa bài "' + gone.title.slice(0, 28) + '"', {
          label: 'Hoàn tác',
          fn: () => {
            items.splice(Math.min(idx, items.length), 0, gone);
            saveItems();
            renderTable();
            showToast('✓ Đã khôi phục bài nghe.');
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
      showToast('⚠ Cần tên bài và ít nhất một câu transcript.');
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
          showToast('⚠ Không lưu được tệp âm thanh vào IndexedDB, chuyển sang giọng đọc TTS.');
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
      showToast('✅ Đã cập nhật bài nghe "' + payload.title.slice(0, 30) + '".');
    } else {
      items.unshift(payload);
      showToast('✅ Đã lưu bài nghe "' + payload.title.slice(0, 30) + '" (' + lines.length + ' câu).');
    }

    saveItems();
    renderTable();
    resetForm();
  });

  renderTable();
})(typeof window !== 'undefined' ? window : globalThis);
