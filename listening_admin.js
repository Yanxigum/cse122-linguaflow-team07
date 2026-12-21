const DB_NAME = 'EngFlowListeningDB';
const DB_VERSION = 1;
const STORE_NAME = 'lessons';

const form = document.getElementById('listening-form');
const formHeading = document.getElementById('form-heading');
const editingLessonIdInput = document.getElementById('editing-lesson-id');
const lessonTitleInput = document.getElementById('lesson-title');
const lessonTopicInput = document.getElementById('lesson-topic');
const lessonLevelInput = document.getElementById('lesson-level');
const lessonTranscriptInput = document.getElementById('lesson-transcript');

const audioSourceRadios = document.querySelectorAll('input[name="audio-source-type"]');
const audioUrlGroup = document.getElementById('audio-url-group');
const audioFileGroup = document.getElementById('audio-file-group');
const audioUrlInput = document.getElementById('audio-url-input');
const audioFileInput = document.getElementById('audio-file-input');
const currentFileNote = document.getElementById('current-file-note');
const audioPreview = document.getElementById('audio-preview');

const questionsContainer = document.getElementById('questions-container');
const addMultipleChoiceBtn = document.getElementById('add-multiple-choice-btn');
const addShortAnswerBtn = document.getElementById('add-short-answer-btn');
const saveLessonBtn = document.getElementById('save-lesson-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');
const statusMessage = document.getElementById('status-message');
const savedLessonsList = document.getElementById('saved-lessons-list');

let dbInstance = null;
let currentAudioType = 'url';
let selectedAudioBlob = null;
let selectedAudioName = '';
let selectedAudioMime = '';
let previewObjectUrl = '';
let activeListObjectUrls = [];
let questionCounter = 0;

function openDatabase() {
  return new Promise(function (resolve, reject) {
    if (dbInstance) {
      resolve(dbInstance);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = function (event) {
      const db = event.target.result;

      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, {
          keyPath: 'id',
        });
      }
    };

    request.onsuccess = function (event) {
      dbInstance = event.target.result;
      resolve(dbInstance);
    };

    request.onerror = function () {
      reject(new Error('Không thể mở bộ nhớ IndexedDB trên trình duyệt.'));
    };
  });
}

function getAllLessonsFromDB() {
  return openDatabase().then(function (db) {
    return new Promise(function (resolve, reject) {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();

      request.onsuccess = function () {
        const lessons = request.result || [];
        lessons.sort(function (a, b) {
          return b.createdAt.localeCompare(a.createdAt);
        });
        resolve(lessons);
      };

      request.onerror = function () {
        reject(new Error('Không thể đọc danh sách bài nghe.'));
      };
    });
  });
}

function getLessonByIdFromDB(id) {
  return openDatabase().then(function (db) {
    return new Promise(function (resolve, reject) {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(id);

      request.onsuccess = function () {
        resolve(request.result || null);
      };

      request.onerror = function () {
        reject(new Error('Không thể tải thông tin bài nghe.'));
      };
    });
  });
}

function saveLessonToDB(lesson) {
  return openDatabase().then(function (db) {
    return new Promise(function (resolve, reject) {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(lesson);

      request.onsuccess = function () {
        resolve(lesson);
      };

      request.onerror = function () {
        reject(new Error('Không thể lưu bài nghe vào IndexedDB.'));
      };
    });
  });
}

function deleteLessonFromDB(id) {
  return openDatabase().then(function (db) {
    return new Promise(function (resolve, reject) {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(id);

      request.onsuccess = function () {
        resolve();
      };

      request.onerror = function () {
        reject(new Error('Không thể xóa bài nghe.'));
      };
    });
  });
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

function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = value == null ? '' : String(value);
  return div.innerHTML;
}

function clearPreviewObjectUrl() {
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = '';
  }
}

function clearListObjectUrls() {
  activeListObjectUrls.forEach(function (url) {
    URL.revokeObjectURL(url);
  });
  activeListObjectUrls = [];
}

function showAudioPreview(src) {
  if (src) {
    audioPreview.src = src;
    audioPreview.hidden = false;
  } else {
    audioPreview.removeAttribute('src');
    audioPreview.hidden = true;
  }
}

function updateAudioModeUI(mode) {
  currentAudioType = mode;

  audioSourceRadios.forEach(function (radio) {
    radio.checked = radio.value === mode;
  });

  if (mode === 'url') {
    audioUrlGroup.hidden = false;
    audioFileGroup.hidden = true;
    showAudioPreview(audioUrlInput.value.trim());
  } else {
    audioUrlGroup.hidden = true;
    audioFileGroup.hidden = false;

    if (selectedAudioBlob) {
      clearPreviewObjectUrl();
      previewObjectUrl = URL.createObjectURL(selectedAudioBlob);
      showAudioPreview(previewObjectUrl);
    } else {
      showAudioPreview('');
    }
  }
}

function handleAudioModeChange(event) {
  updateAudioModeUI(event.target.value);
}

function handleAudioUrlInput() {
  if (currentAudioType === 'url') {
    showAudioPreview(audioUrlInput.value.trim());
  }
}

function handleAudioFileChange(event) {
  const file = event.target.files[0];

  if (!file) {
    selectedAudioBlob = null;
    selectedAudioName = '';
    selectedAudioMime = '';
    currentFileNote.hidden = true;
    currentFileNote.textContent = '';
    clearPreviewObjectUrl();
    showAudioPreview('');
    return;
  }

  selectedAudioBlob = file;
  selectedAudioName = file.name;
  selectedAudioMime = file.type || 'audio/mpeg';

  currentFileNote.textContent = 'File đã chọn: ' + file.name;
  currentFileNote.hidden = false;

  clearPreviewObjectUrl();
  previewObjectUrl = URL.createObjectURL(file);
  showAudioPreview(previewObjectUrl);
}

function updateQuestionNumbers() {
  const items = questionsContainer.querySelectorAll('.question-item');

  items.forEach(function (item, index) {
    const titleElement = item.querySelector('.question-title');
    const typeLabel = item.dataset.type === 'multiple_choice'
      ? 'Trắc nghiệm'
      : 'Trả lời ngắn';

    titleElement.textContent = 'Câu ' + (index + 1) + ' (' + typeLabel + ')';
  });
}

function createQuestionBlock(type, initialData) {
  questionCounter += 1;
  const data = initialData || {};

  const wrapper = document.createElement('div');
  wrapper.className = 'question-item';
  wrapper.dataset.questionId = String(questionCounter);
  wrapper.dataset.type = type;

  if (type === 'multiple_choice') {
    const options = data.options || {};
    const correctAnswer = data.correctAnswer || 'A';

    wrapper.innerHTML = `
      <div class="question-header">
        <strong class="question-title">Câu hỏi (Trắc nghiệm)</strong>
        <button
          type="button"
          class="remove-question-btn"
        >
          Xóa câu
        </button>
      </div>

      <div class="form-group">
        <label>Nội dung câu hỏi *</label>
        <input
          type="text"
          class="question-text"
          placeholder="Nhập câu hỏi trắc nghiệm..."
          value="${escapeHtml(data.question || '')}"
          required
        >
      </div>

      <div class="form-group">
        <label>Đáp án A *</label>
        <input
          type="text"
          class="option-a"
          placeholder="Nhập đáp án A"
          value="${escapeHtml(options.A || '')}"
          required
        >
      </div>

      <div class="form-group">
        <label>Đáp án B *</label>
        <input
          type="text"
          class="option-b"
          placeholder="Nhập đáp án B"
          value="${escapeHtml(options.B || '')}"
          required
        >
      </div>

      <div class="form-group">
        <label>Đáp án C *</label>
        <input
          type="text"
          class="option-c"
          placeholder="Nhập đáp án C"
          value="${escapeHtml(options.C || '')}"
          required
        >
      </div>

      <div class="form-group">
        <label>Đáp án D *</label>
        <input
          type="text"
          class="option-d"
          placeholder="Nhập đáp án D"
          value="${escapeHtml(options.D || '')}"
          required
        >
      </div>

      <div class="form-group">
        <label>Đáp án đúng *</label>
        <select class="correct-answer">
          <option
            value="A"
            ${correctAnswer === 'A' ? 'selected' : ''}
          >
            A
          </option>
          <option
            value="B"
            ${correctAnswer === 'B' ? 'selected' : ''}
          >
            B
          </option>
          <option
            value="C"
            ${correctAnswer === 'C' ? 'selected' : ''}
          >
            C
          </option>
          <option
            value="D"
            ${correctAnswer === 'D' ? 'selected' : ''}
          >
            D
          </option>
        </select>
      </div>
    `;
  } else {
    wrapper.innerHTML = `
      <div class="question-header">
        <strong class="question-title">Câu hỏi (Trả lời ngắn)</strong>
        <button
          type="button"
          class="remove-question-btn"
        >
          Xóa câu
        </button>
      </div>

      <div class="form-group">
        <label>Nội dung câu hỏi *</label>
        <input
          type="text"
          class="question-text"
          placeholder="Nhập câu hỏi trả lời ngắn..."
          value="${escapeHtml(data.question || '')}"
          required
        >
      </div>

      <div class="form-group">
        <label>Đáp án đúng / gợi ý chấm *</label>
        <input
          type="text"
          class="short-answer-input"
          placeholder="Ví dụ: At 9:30 AM"
          value="${escapeHtml(data.correctAnswer || '')}"
          required
        >
      </div>
    `;
  }

  const removeBtn = wrapper.querySelector('.remove-question-btn');
  removeBtn.addEventListener('click', function () {
    if (questionsContainer.children.length <= 1) {
      showStatus('Bài nghe cần có ít nhất 1 câu hỏi.', 'error');
      return;
    }

    wrapper.remove();
    updateQuestionNumbers();
  });

  questionsContainer.appendChild(wrapper);
  updateQuestionNumbers();
}

function collectQuestions() {
  const items = questionsContainer.querySelectorAll('.question-item');

  if (items.length === 0) {
    return {
      valid: false,
      message: 'Vui lòng thêm ít nhất 1 câu hỏi.',
    };
  }

  const questions = [];

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const type = item.dataset.type;
    const questionText = item.querySelector('.question-text').value.trim();

    if (!questionText) {
      return {
        valid: false,
        message: 'Vui lòng nhập nội dung ở câu ' + (i + 1) + '.',
      };
    }

    if (type === 'multiple_choice') {
      const optionA = item.querySelector('.option-a').value.trim();
      const optionB = item.querySelector('.option-b').value.trim();
      const optionC = item.querySelector('.option-c').value.trim();
      const optionD = item.querySelector('.option-d').value.trim();
      const correctAnswer = item.querySelector('.correct-answer').value;

      if (!optionA || !optionB || !optionC || !optionD) {
        return {
          valid: false,
          message: 'Vui lòng nhập đủ 4 đáp án A, B, C, D ở câu ' + (i + 1) + '.',
        };
      }

      questions.push({
        id: i + 1,
        type: 'multiple_choice',
        question: questionText,
        options: {
          A: optionA,
          B: optionB,
          C: optionC,
          D: optionD,
        },
        correctAnswer: correctAnswer,
      });
    } else {
      const shortAnswer = item.querySelector('.short-answer-input').value.trim();

      if (!shortAnswer) {
        return {
          valid: false,
          message: 'Vui lòng nhập đáp án đúng ở câu trả lời ngắn ' + (i + 1) + '.',
        };
      }

      questions.push({
        id: i + 1,
        type: 'short_answer',
        question: questionText,
        correctAnswer: shortAnswer,
      });
    }
  }

  return {
    valid: true,
    data: questions,
  };
}

function resetForm() {
  form.reset();
  editingLessonIdInput.value = '';
  formHeading.textContent = 'Thêm bài nghe mới';
  saveLessonBtn.textContent = 'Lưu bài nghe';
  cancelEditBtn.hidden = true;

  selectedAudioBlob = null;
  selectedAudioName = '';
  selectedAudioMime = '';
  currentFileNote.textContent = '';
  currentFileNote.hidden = true;
  clearPreviewObjectUrl();

  updateAudioModeUI('url');

  questionsContainer.innerHTML = '';
  questionCounter = 0;
  createQuestionBlock('multiple_choice');
}

function loadLessonIntoForm(lesson) {
  clearStatus();

  editingLessonIdInput.value = String(lesson.id);
  lessonTitleInput.value = lesson.title || '';
  lessonTopicInput.value = lesson.topic || '';
  lessonLevelInput.value = lesson.level || 'Cơ bản';
  lessonTranscriptInput.value = lesson.transcript || '';

  formHeading.textContent = 'Chỉnh sửa bài nghe';
  saveLessonBtn.textContent = 'Cập nhật bài nghe';
  cancelEditBtn.hidden = false;

  if (lesson.audioType === 'file') {
    selectedAudioBlob = lesson.audioBlob || null;
    selectedAudioName = lesson.audioName || '';
    selectedAudioMime = lesson.audioMime || '';
    audioUrlInput.value = '';

    if (selectedAudioName) {
      currentFileNote.textContent = 'File hiện tại: ' + selectedAudioName;
      currentFileNote.hidden = false;
    }

    updateAudioModeUI('file');
  } else {
    selectedAudioBlob = null;
    selectedAudioName = '';
    selectedAudioMime = '';
    currentFileNote.textContent = '';
    currentFileNote.hidden = true;
    audioUrlInput.value = lesson.audioUrl || '';

    updateAudioModeUI('url');
  }

  questionsContainer.innerHTML = '';
  questionCounter = 0;

  if (Array.isArray(lesson.questions) && lesson.questions.length > 0) {
    lesson.questions.forEach(function (question) {
      createQuestionBlock(question.type, question);
    });
  } else {
    createQuestionBlock('multiple_choice');
  }

  window.scrollTo({
    top: 0,
    behavior: 'smooth',
  });
}

function renderQuestionSummaryList(questions) {
  if (!Array.isArray(questions) || questions.length === 0) {
    return '<p>Chưa có câu hỏi.</p>';
  }

  const itemsHtml = questions.map(function (q, index) {
    const typeText = q.type === 'multiple_choice'
      ? 'Trắc nghiệm'
      : 'Trả lời ngắn';

    return `
      <li>
        <strong>Câu ${index + 1} (${typeText}):</strong>
        ${escapeHtml(q.question)}
        — Đáp án đúng: ${escapeHtml(q.correctAnswer)}
      </li>
    `;
  });

  return '<ol>' + itemsHtml.join('') + '</ol>';
}

function renderSavedLessons() {
  clearListObjectUrls();

  getAllLessonsFromDB()
    .then(function (lessons) {
      savedLessonsList.innerHTML = '';

      if (lessons.length === 0) {
        savedLessonsList.innerHTML = '<p>Chưa có bài nghe nào được lưu.</p>';
        return;
      }

      lessons.forEach(function (lesson) {
        const card = document.createElement('article');
        card.className = 'lesson-item';

        let audioSrc = '';
        let audioLabel = '';

        if (lesson.audioType === 'file' && lesson.audioBlob) {
          audioSrc = URL.createObjectURL(lesson.audioBlob);
          activeListObjectUrls.push(audioSrc);
          audioLabel = 'File: ' + escapeHtml(lesson.audioName || 'Audio tải lên');
        } else {
          audioSrc = lesson.audioUrl || '';
          audioLabel = 'Link: ' + escapeHtml(audioSrc);
        }

        const multipleChoiceCount = lesson.questions.filter(function (q) {
          return q.type === 'multiple_choice';
        }).length;

        const shortAnswerCount = lesson.questions.filter(function (q) {
          return q.type === 'short_answer';
        }).length;

        card.innerHTML = `
          <h3>${escapeHtml(lesson.title)}</h3>
          <p>
            Cấp độ: ${escapeHtml(lesson.level)} |
            Chủ đề: ${escapeHtml(lesson.topic || 'Chưa phân loại')} |
            Trắc nghiệm: ${multipleChoiceCount} |
            Trả lời ngắn: ${shortAnswerCount}
          </p>
          <p>${audioLabel}</p>
          ${lesson.transcript ? `<p><strong>Mô tả:</strong> ${escapeHtml(lesson.transcript)}</p>` : ''}
          ${audioSrc ? `<audio controls src="${escapeHtml(audioSrc)}"></audio>` : ''}
          ${renderQuestionSummaryList(lesson.questions)}
          <div class="form-actions">
            <button
              type="button"
              class="edit-lesson-btn"
            >
              Sửa bài nghe
            </button>
            <button
              type="button"
              class="delete-lesson-btn"
            >
              Xóa bài nghe
            </button>
          </div>
        `;

        const editBtn = card.querySelector('.edit-lesson-btn');
        editBtn.addEventListener('click', function () {
          loadLessonIntoForm(lesson);
        });

        const deleteBtn = card.querySelector('.delete-lesson-btn');
        deleteBtn.addEventListener('click', function () {
          deleteLessonFromDB(lesson.id)
            .then(function () {
              if (editingLessonIdInput.value === String(lesson.id)) {
                resetForm();
              }
              renderSavedLessons();
              showStatus('Đã xóa bài nghe.', 'success');
            })
            .catch(function (error) {
              showStatus(error.message, 'error');
            });
        });

        savedLessonsList.appendChild(card);
      });
    })
    .catch(function (error) {
      savedLessonsList.innerHTML = '<p>' + escapeHtml(error.message) + '</p>';
    });
}

function handleFormSubmit(event) {
  event.preventDefault();
  clearStatus();

  const title = lessonTitleInput.value.trim();
  const topic = lessonTopicInput.value.trim();
  const level = lessonLevelInput.value;
  const transcript = lessonTranscriptInput.value.trim();

  if (!title) {
    showStatus('Vui lòng nhập tiêu đề bài nghe.', 'error');
    return;
  }

  let audioUrl = '';

  if (currentAudioType === 'url') {
    audioUrl = audioUrlInput.value.trim();

    if (!audioUrl) {
      showStatus('Vui lòng nhập đường dẫn audio.', 'error');
      return;
    }
  } else {
    if (!selectedAudioBlob) {
      showStatus('Vui lòng chọn file audio từ máy tính.', 'error');
      return;
    }
  }

  const questionResult = collectQuestions();

  if (!questionResult.valid) {
    showStatus(questionResult.message, 'error');
    return;
  }

  const existingId = editingLessonIdInput.value
    ? Number(editingLessonIdInput.value)
    : null;

  const saveAction = existingId
    ? getLessonByIdFromDB(existingId)
    : Promise.resolve(null);

  saveAction
    .then(function (existingLesson) {
      const nowIso = new Date().toISOString();

      const lessonRecord = {
        id: existingId || Date.now(),
        title: title,
        topic: topic,
        level: level,
        transcript: transcript,
        audioType: currentAudioType,
        audioUrl: currentAudioType === 'url' ? audioUrl : '',
        audioBlob: currentAudioType === 'file' ? selectedAudioBlob : null,
        audioName: currentAudioType === 'file' ? selectedAudioName : '',
        audioMime: currentAudioType === 'file' ? selectedAudioMime : '',
        questions: questionResult.data,
        createdAt: existingLesson ? existingLesson.createdAt : nowIso,
        updatedAt: nowIso,
      };

      return saveLessonToDB(lessonRecord);
    })
    .then(function () {
      const successText = existingId
        ? 'Đã cập nhật bài nghe thành công.'
        : 'Đã lưu bài nghe mới thành công.';

      resetForm();
      renderSavedLessons();
      showStatus(successText, 'success');
    })
    .catch(function (error) {
      showStatus(error.message, 'error');
    });
}

audioSourceRadios.forEach(function (radio) {
  radio.addEventListener('change', handleAudioModeChange);
});

audioUrlInput.addEventListener('input', handleAudioUrlInput);
audioFileInput.addEventListener('change', handleAudioFileChange);

addMultipleChoiceBtn.addEventListener('click', function () {
  createQuestionBlock('multiple_choice');
});

addShortAnswerBtn.addEventListener('click', function () {
  createQuestionBlock('short_answer');
});

cancelEditBtn.addEventListener('click', function () {
  resetForm();
  clearStatus();
});

form.addEventListener('submit', handleFormSubmit);

createQuestionBlock('multiple_choice');
renderSavedLessons();