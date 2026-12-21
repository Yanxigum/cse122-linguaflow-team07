const STORAGE_KEY = 'engflow_vocab_list';

const form = document.getElementById('vocab-form');
const formHeading = document.getElementById('form-heading');
const editingVocabIdInput = document.getElementById('editing-vocab-id');
const wordInput = document.getElementById('vocab-word');
const phoneticInput = document.getElementById('vocab-phonetic');
const posInput = document.getElementById('vocab-pos');
const meaningInput = document.getElementById('vocab-meaning');
const topicInput = document.getElementById('vocab-topic');
const exampleInput = document.getElementById('vocab-example');

const saveVocabBtn = document.getElementById('save-vocab-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');
const statusMessage = document.getElementById('status-message');

const searchInput = document.getElementById('search-vocab-input');
const filterTopicSelect = document.getElementById('filter-topic-select');
const vocabCount = document.getElementById('vocab-count');
const vocabListContainer = document.getElementById('vocab-list');

const DEFAULT_VOCAB_LIST = [
  {
    id: 1,
    word: 'Confident',
    phonetic: '/ˈkɒnfɪdənt/',
    pos: 'Tính từ',
    meaning: 'Tự tin',
    topic: 'Giao tiếp',
    example: 'She feels confident before the presentation.',
    createdAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 2,
    word: 'Reservation',
    phonetic: '/ˌrezəˈveɪʃn/',
    pos: 'Danh từ',
    meaning: 'Sự đặt chỗ trước',
    topic: 'Du lịch',
    example: 'I have a hotel reservation under the name Minh.',
    createdAt: '2026-12-02T08:00:00.000Z',
  },
  {
    id: 3,
    word: 'Deadline',
    phonetic: '/ˈdedlaɪn/',
    pos: 'Danh từ',
    meaning: 'Hạn chót',
    topic: 'Công việc',
    example: 'We need to finish this report before the deadline.',
    createdAt: '2026-12-03T08:00:00.000Z',
  },
];

function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = value == null ? '' : String(value);
  return div.innerHTML;
}

function showStatus(message, type) {
  statusMessage.textContent = message;
  statusMessage.dataset.type = type;
  statusMessage.hidden = false;
}

function clearStatus() {
  statusMessage.textContent = '';
  statusMessage.removeAttribute('data-type');
  statusMessage.hidden = true;
}

function loadVocabList() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      saveVocabList(DEFAULT_VOCAB_LIST);
      return DEFAULT_VOCAB_LIST.slice();
    }

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function saveVocabList(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function updateTopicFilterOptions(list) {
  const previousValue = filterTopicSelect.value || 'all';
  const topicSet = new Set();

  list.forEach(function (item) {
    if (item.topic && item.topic.trim()) {
      topicSet.add(item.topic.trim());
    }
  });

  const sortedTopics = Array.from(topicSet).sort(function (a, b) {
    return a.localeCompare(b, 'vi');
  });

  filterTopicSelect.innerHTML = '<option value="all">Tất cả chủ đề</option>';

  sortedTopics.forEach(function (topic) {
    const option = document.createElement('option');
    option.value = topic;
    option.textContent = topic;
    filterTopicSelect.appendChild(option);
  });

  if (previousValue === 'all' || topicSet.has(previousValue)) {
    filterTopicSelect.value = previousValue;
  } else {
    filterTopicSelect.value = 'all';
  }
}

function resetForm() {
  form.reset();
  editingVocabIdInput.value = '';
  formHeading.textContent = 'Thêm từ vựng mới';
  saveVocabBtn.textContent = 'Thêm từ vựng';
  cancelEditBtn.hidden = true;
}

function startEditVocab(item) {
  clearStatus();

  editingVocabIdInput.value = String(item.id);
  wordInput.value = item.word || '';
  phoneticInput.value = item.phonetic || '';
  posInput.value = item.pos || 'Danh từ';
  meaningInput.value = item.meaning || '';
  topicInput.value = item.topic || '';
  exampleInput.value = item.example || '';

  formHeading.textContent = 'Chỉnh sửa từ vựng';
  saveVocabBtn.textContent = 'Cập nhật từ vựng';
  cancelEditBtn.hidden = false;

  window.scrollTo({
    top: 0,
    behavior: 'smooth',
  });
}

function deleteVocab(id) {
  const list = loadVocabList();
  const updatedList = list.filter(function (item) {
    return item.id !== id;
  });

  saveVocabList(updatedList);

  if (editingVocabIdInput.value === String(id)) {
    resetForm();
  }

  updateTopicFilterOptions(updatedList);
  renderVocabList();
  showStatus('Đã xóa từ vựng.', 'success');
}

function getFilteredVocabList(list) {
  const keyword = searchInput.value.trim().toLowerCase();
  const selectedTopic = filterTopicSelect.value;

  return list.filter(function (item) {
    const matchTopic = selectedTopic === 'all'
      || (item.topic || '').trim() === selectedTopic;

    if (!matchTopic) {
      return false;
    }

    if (!keyword) {
      return true;
    }

    const haystack = [
      item.word || '',
      item.phonetic || '',
      item.meaning || '',
      item.topic || '',
      item.example || '',
    ].join(' ').toLowerCase();

    return haystack.includes(keyword);
  });
}

function renderVocabList() {
  const fullList = loadVocabList();
  updateTopicFilterOptions(fullList);

  const filteredList = getFilteredVocabList(fullList);
  vocabCount.textContent = 'Hiển thị: '
    + filteredList.length
    + ' / '
    + fullList.length
    + ' từ vựng';

  vocabListContainer.innerHTML = '';

  if (filteredList.length === 0) {
    vocabListContainer.innerHTML = '<p>Không tìm thấy từ vựng phù hợp.</p>';
    return;
  }

  filteredList.forEach(function (item) {
    const card = document.createElement('article');
    card.className = 'lesson-item';

    card.innerHTML = `
      <div class="badge-row">
        <span class="badge">${escapeHtml(item.topic || 'Chưa phân loại')}</span>
        <span class="badge">${escapeHtml(item.pos || 'Từ vựng')}</span>
      </div>
      <h3>${escapeHtml(item.word)}</h3>
      ${item.phonetic ? `<p>${escapeHtml(item.phonetic)}</p>` : ''}
      <p><strong>Nghĩa:</strong> ${escapeHtml(item.meaning)}</p>
      ${item.example ? `<p><strong>Ví dụ:</strong> ${escapeHtml(item.example)}</p>` : ''}
      <div class="form-actions">
        <button
          type="button"
          class="edit-vocab-btn"
        >
          Sửa
        </button>
        <button
          type="button"
          class="btn-danger delete-vocab-btn"
        >
          Xóa
        </button>
      </div>
    `;

    const editBtn = card.querySelector('.edit-vocab-btn');
    editBtn.addEventListener('click', function () {
      startEditVocab(item);
    });

    const deleteBtn = card.querySelector('.delete-vocab-btn');
    deleteBtn.addEventListener('click', function () {
      deleteVocab(item.id);
    });

    vocabListContainer.appendChild(card);
  });
}

function handleFormSubmit(event) {
  event.preventDefault();
  clearStatus();

  const word = wordInput.value.trim();
  const phonetic = phoneticInput.value.trim();
  const pos = posInput.value;
  const meaning = meaningInput.value.trim();
  const topic = topicInput.value.trim();
  const example = exampleInput.value.trim();

  if (!word) {
    showStatus('Vui lòng nhập từ tiếng Anh.', 'error');
    return;
  }

  if (!meaning) {
    showStatus('Vui lòng nhập nghĩa tiếng Việt.', 'error');
    return;
  }

  if (!topic) {
    showStatus('Vui lòng nhập chủ đề cho từ vựng.', 'error');
    return;
  }

  const list = loadVocabList();
  const editingId = editingVocabIdInput.value
    ? Number(editingVocabIdInput.value)
    : null;

  if (editingId) {
    const index = list.findIndex(function (item) {
      return item.id === editingId;
    });

    if (index === -1) {
      showStatus('Không tìm thấy từ vựng cần sửa.', 'error');
      return;
    }

    list[index] = {
      id: editingId,
      word: word,
      phonetic: phonetic,
      pos: pos,
      meaning: meaning,
      topic: topic,
      example: example,
      createdAt: list[index].createdAt,
      updatedAt: new Date().toISOString(),
    };

    saveVocabList(list);
    resetForm();
    renderVocabList();
    showStatus('Đã cập nhật từ vựng thành công.', 'success');
    return;
  }

  const newVocab = {
    id: Date.now(),
    word: word,
    phonetic: phonetic,
    pos: pos,
    meaning: meaning,
    topic: topic,
    example: example,
    createdAt: new Date().toISOString(),
  };

  list.unshift(newVocab);
  saveVocabList(list);
  resetForm();
  renderVocabList();
  showStatus('Đã thêm từ vựng mới thành công.', 'success');
}

form.addEventListener('submit', handleFormSubmit);

cancelEditBtn.addEventListener('click', function () {
  resetForm();
  clearStatus();
});

searchInput.addEventListener('input', renderVocabList);
filterTopicSelect.addEventListener('change', renderVocabList);

renderVocabList();