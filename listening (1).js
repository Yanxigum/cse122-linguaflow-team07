const SAMPLE_LESSONS = [
  {
    id: 'sample-hotel',
    title: 'Bài 1: Đặt phòng khách sạn',
    level: 'Cơ bản',
    topic: 'Du lịch',
    audioUrl: '',
    transcript: 'Good evening. Welcome to Central Hotel. How can I help you? I would like to check in. My name is Minh and I booked a single room for two nights. Breakfast is served from seven to nine in the morning on the second floor.',
    questions: [
      {
        id: 'q1',
        type: 'multiple_choice',
        question: 'Khách muốn làm gì khi đến quầy lễ tân?',
        options: {
          A: 'Nhận phòng khách sạn (check in)',
          B: 'Đặt bàn ăn tối',
          C: 'Hỏi đường ra sân bay',
          D: 'Trả phòng sớm',
        },
        correctAnswer: 'A',
      },
      {
        id: 'q2',
        type: 'short_answer',
        question: 'Điền tên của vị khách trong đoạn hội thoại.',
        correctAnswer: 'Minh',
      },
      {
        id: 'q3',
        type: 'multiple_choice',
        question: 'Bữa sáng được phục vụ ở tầng mấy?',
        options: {
          A: 'Tầng 1',
          B: 'Tầng 2',
          C: 'Tầng 3',
          D: 'Tầng 4',
        },
        correctAnswer: 'B',
      },
    ],
  },
  {
    id: 'sample-interview',
    title: 'Bài 2: Phỏng vấn thực tập',
    level: 'Trung cấp',
    topic: 'Công việc',
    audioUrl: '',
    transcript: 'Hello, thanks for joining us today. Could you tell me about yourself? Sure. I am Lan, a third-year university student studying Information Technology. I enjoy building simple web applications and learning English every evening. The internship starts on Monday.',
    questions: [
      {
        id: 'q1',
        type: 'multiple_choice',
        question: 'Nhân vật trong bài là sinh viên năm mấy?',
        options: {
          A: 'Năm nhất',
          B: 'Năm hai',
          C: 'Năm ba',
          D: 'Năm tư',
        },
        correctAnswer: 'C',
      },
      {
        id: 'q2',
        type: 'short_answer',
        question: 'Tên của ứng viên trong đoạn hội thoại là gì?',
        correctAnswer: 'Lan',
      },
      {
        id: 'q3',
        type: 'short_answer',
        question: 'Kỳ thực tập bắt đầu vào thứ mấy (tiếng Anh)?',
        correctAnswer: 'Monday',
      },
    ],
  },
];

const lessonSelect = document.getElementById('lesson-select');
const currentLessonTitle = document.getElementById('current-lesson-title');
const currentLessonMeta = document.getElementById('current-lesson-meta');
const listeningAudio = document.getElementById('listening-audio');
const playAudioBtn = document.getElementById('play-audio-btn');
const stopAudioBtn = document.getElementById('stop-audio-btn');
const toggleTranscriptBtn = document.getElementById('toggle-transcript-btn');
const audioStatus = document.getElementById('audio-status');
const transcriptBox = document.getElementById('transcript-box');

const quizForm = document.getElementById('listening-quiz-form');
const questionsContainer = document.getElementById('questions-container');
const resetBtn = document.getElementById('reset-listening-btn');
const resultBox = document.getElementById('listening-result');

let currentLesson = SAMPLE_LESSONS[0];

function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = value == null ? '' : String(value);
  return div.innerHTML;
}

function normalizeAnswer(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function stopAllAudio() {
  if (listeningAudio && !listeningAudio.paused) {
    listeningAudio.pause();
    listeningAudio.currentTime = 0;
  }

  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }

  audioStatus.textContent = 'Đã dừng phát audio.';
}

function playCurrentLessonAudio() {
  stopAllAudio();

  if (currentLesson.audioUrl) {
    listeningAudio.src = currentLesson.audioUrl;
    listeningAudio.hidden = false;
    listeningAudio.play()
      .then(function () {
        audioStatus.textContent = 'Đang phát file audio...';
      })
      .catch(function () {
        audioStatus.textContent = 'Không thể phát tự động. Bạn hãy nhấn nút Play trên thanh audio.';
      });
    return;
  }

  if (!('speechSynthesis' in window)) {
    audioStatus.textContent = 'Trình duyệt không hỗ trợ giọng đọc tự động. Bạn hãy mở transcript để xem nội dung.';
    return;
  }

  const utterance = new SpeechSynthesisUtterance(currentLesson.transcript);
  utterance.lang = 'en-US';
  utterance.rate = 0.92;

  utterance.onstart = function () {
    audioStatus.textContent = 'Đang phát bài nghe bằng giọng đọc tiếng Anh...';
  };

  utterance.onend = function () {
    audioStatus.textContent = 'Đã phát xong bài nghe.';
  };

  utterance.onerror = function () {
    audioStatus.textContent = 'Không thể phát giọng đọc lúc này. Vui lòng thử lại.';
  };

  window.speechSynthesis.speak(utterance);
}

function populateLessonSelect() {
  lessonSelect.innerHTML = '';

  SAMPLE_LESSONS.forEach(function (lesson) {
    const option = document.createElement('option');
    option.value = lesson.id;
    option.textContent = lesson.title + ' (' + lesson.level + ')';
    lessonSelect.appendChild(option);
  });
}

function renderQuestions(questions) {
  questionsContainer.innerHTML = '';

  questions.forEach(function (question, index) {
    const card = document.createElement('article');
    card.className = 'question-item';
    card.dataset.questionId = question.id;

    if (question.type === 'multiple_choice') {
      const optionKeys = Object.keys(question.options);
      const optionsHtml = optionKeys.map(function (key) {
        return `
          <label>
            <input
              type="radio"
              name="${escapeHtml(question.id)}"
              value="${escapeHtml(key)}"
            >
            ${escapeHtml(key)}. ${escapeHtml(question.options[key])}
          </label>
        `;
      }).join('');

      card.innerHTML = `
        <div class="question-header">
          <strong>Câu ${index + 1} (Trắc nghiệm): ${escapeHtml(question.question)}</strong>
        </div>
        <div class="options-list">
          ${optionsHtml}
        </div>
      `;
    } else {
      card.innerHTML = `
        <div class="question-header">
          <strong>Câu ${index + 1} (Điền đáp án): ${escapeHtml(question.question)}</strong>
        </div>
        <div class="form-group">
          <label for="input-${escapeHtml(question.id)}">Câu trả lời của bạn</label>
          <input
            type="text"
            id="input-${escapeHtml(question.id)}"
            name="${escapeHtml(question.id)}"
            placeholder="Nhập đáp án..."
          >
        </div>
      `;
    }

    questionsContainer.appendChild(card);
  });
}

function loadLessonById(lessonId) {
  stopAllAudio();

  const found = SAMPLE_LESSONS.find(function (lesson) {
    return lesson.id === lessonId;
  });

  currentLesson = found || SAMPLE_LESSONS[0];
  currentLessonTitle.textContent = currentLesson.title;
  currentLessonMeta.textContent = 'Cấp độ: '
    + currentLesson.level
    + ' | Chủ đề: '
    + currentLesson.topic
    + ' | Số câu hỏi: '
    + currentLesson.questions.length;

  if (currentLesson.audioUrl) {
    listeningAudio.src = currentLesson.audioUrl;
    listeningAudio.hidden = false;
  } else {
    listeningAudio.removeAttribute('src');
    listeningAudio.hidden = true;
  }

  transcriptBox.textContent = currentLesson.transcript;
  transcriptBox.hidden = true;
  toggleTranscriptBtn.setAttribute('aria-expanded', 'false');
  audioStatus.textContent = 'Nhấn "Phát audio" để bắt đầu nghe.';
  resultBox.hidden = true;
  resultBox.innerHTML = '';

  renderQuestions(currentLesson.questions);
}

function handleCheckAnswers(event) {
  event.preventDefault();

  let score = 0;
  const total = currentLesson.questions.length;
  const detailItems = [];

  currentLesson.questions.forEach(function (question, index) {
    let userAnswer = '';

    if (question.type === 'multiple_choice') {
      const checked = quizForm.querySelector(
        'input[name="' + question.id + '"]:checked'
      );
      userAnswer = checked ? checked.value : '';
    } else {
      const input = quizForm.querySelector(
        'input[name="' + question.id + '"]'
      );
      userAnswer = input ? input.value.trim() : '';
    }

    const isCorrect = normalizeAnswer(userAnswer) === normalizeAnswer(question.correctAnswer);

    if (isCorrect) {
      score += 1;
    }

    const statusLabel = isCorrect ? 'Đúng' : 'Chưa đúng';
    const userAnswerText = userAnswer || '(chưa trả lời)';

    detailItems.push(`
      <li>
        <strong>Câu ${index + 1}: ${statusLabel}</strong> —
        Bạn trả lời: ${escapeHtml(userAnswerText)} |
        Đáp án đúng: ${escapeHtml(question.correctAnswer)}
      </li>
    `);
  });

  const percent = total > 0 ? Math.round((score / total) * 100) : 0;

  resultBox.innerHTML = `
    <p class="score">${score} / ${total} (${percent}%)</p>
    <p>Kết quả chi tiết từng câu:</p>
    <ol>
      ${detailItems.join('')}
    </ol>
  `;
  resultBox.hidden = false;
}

function handleResetQuiz() {
  quizForm.reset();
  resultBox.hidden = true;
  resultBox.innerHTML = '';
}

lessonSelect.addEventListener('change', function (event) {
  loadLessonById(event.target.value);
});

playAudioBtn.addEventListener('click', playCurrentLessonAudio);
stopAudioBtn.addEventListener('click', stopAllAudio);

toggleTranscriptBtn.addEventListener('click', function () {
  const isHidden = !transcriptBox.hidden;
  transcriptBox.hidden = isHidden;
  toggleTranscriptBtn.setAttribute('aria-expanded', String(!isHidden));
});

quizForm.addEventListener('submit', handleCheckAnswers);
resetBtn.addEventListener('click', handleResetQuiz);

populateLessonSelect();
loadLessonById(SAMPLE_LESSONS[0].id);