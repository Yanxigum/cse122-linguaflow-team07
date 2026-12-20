(() => {
  "use strict";

  const playButton = document.querySelector("[data-audio-play]");
  const stopButton = document.querySelector("[data-audio-stop]");
  const audioStatus = document.querySelector("[data-audio-status]");
  const audioNotice = document.querySelector("[data-audio-notice]");
  const transcript = document.querySelector("[data-listening-script]");
  const transcriptToggle = document.querySelector("[data-transcript-toggle]");
  const form = document.querySelector("[data-listening-form]");
  const resultPanel = document.querySelector("[data-listening-result]");

  // Stop safely when this script is loaded on a page without the listening component.
  if (!form) return;

  const speechSupported = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  let currentUtterance = null;

  const listeningText = [
    "Good morning. Can I have a medium latte, please?",
    "Of course. Would you like it hot or iced?",
    "Iced, please. And can I have it with oat milk?",
    "Certainly. Anything else?",
    "That's all, thank you. How much is it?",
    "It's four dollars and fifty cents."
  ].join(" ");

  function setAudioStatus(message) {
    if (audioStatus) audioStatus.textContent = message;
  }

  function stopAudio() {
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
    currentUtterance = null;
    setAudioStatus("Đã dừng đoạn nghe");
    if (playButton) playButton.textContent = "▶";
  }

  function playAudio() {
    if (!speechSupported) {
      if (audioNotice) {
        audioNotice.textContent = "Trình duyệt này chưa hỗ trợ đọc văn bản tự động. Hãy thử mở bằng phiên bản Chrome, Edge hoặc Safari mới hơn.";
      }
      return;
    }

    // Cancel a previous playback before starting again.
    window.speechSynthesis.cancel();
    currentUtterance = new SpeechSynthesisUtterance(listeningText);
    currentUtterance.lang = "en-US";
    currentUtterance.rate = 0.88;
    currentUtterance.pitch = 1;

    currentUtterance.onstart = () => {
      setAudioStatus("Đang phát đoạn hội thoại...");
      if (playButton) playButton.textContent = "Ⅱ";
    };
    currentUtterance.onend = () => {
      setAudioStatus("Đã phát xong đoạn hội thoại");
      if (playButton) playButton.textContent = "▶";
      currentUtterance = null;
    };
    currentUtterance.onerror = () => {
      setAudioStatus("Không thể phát âm thanh trên trình duyệt này");
      if (playButton) playButton.textContent = "▶";
      currentUtterance = null;
    };

    window.speechSynthesis.speak(currentUtterance);
  }

  if (playButton) {
    playButton.addEventListener("click", () => {
      if (speechSupported && window.speechSynthesis.speaking) {
        stopAudio();
      } else {
        playAudio();
      }
    });
  }

  if (stopButton) stopButton.addEventListener("click", stopAudio);

  if (transcriptToggle && transcript) {
    transcriptToggle.addEventListener("click", () => {
      const willShow = transcript.hidden;
      transcript.hidden = !willShow;
      transcriptToggle.setAttribute("aria-expanded", String(willShow));
      transcriptToggle.textContent = willShow ? "Ẩn transcript" : "Hiện transcript";
    });
  }

  const answerKey = {
    q1: {
      type: "choice",
      answer: "medium-latte",
      explanation: "Khách gọi một medium latte."
    },
    q2: {
      type: "choice",
      answer: "iced",
      explanation: "Khách chọn iced (đồ uống lạnh)."
    },
    q3: {
      type: "text",
      answers: ["oat milk", "oatmilk"],
      explanation: "Khách yêu cầu oat milk."
    },
    q4: {
      type: "choice",
      answer: "4.50",
      explanation: "Giá được nói trong đoạn nghe là four dollars and fifty cents ($4.50)."
    },
    q5: {
      type: "text",
      answers: ["no", "nothing else", "that's all", "that is all", "that's all thank you", "that is all thank you", "no that's all", "no that's all thank you"],
      explanation: "Khách nói: That's all, thank you."
    }
  };

  function normalize(value) {
    return String(value || "")
      .trim()
      .toLowerCase()
      .replace(/[’']/g, "'")
      .replace(/[.,!?]/g, "")
      .replace(/\s+/g, " ");
  }

  function getUserAnswer(questionName, config) {
    if (config.type === "choice") {
      const selected = form.querySelector(`input[name="${questionName}"]:checked`);
      return selected ? selected.value : "";
    }
    const field = form.querySelector(`[name="${questionName}"]`);
    return field ? field.value : "";
  }

  function checkAnswer(userAnswer, config) {
    if (config.type === "choice") {
      return userAnswer === config.answer;
    }
    const normalized = normalize(userAnswer);
    return config.answers.some((answer) => normalize(answer) === normalized);
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    let score = 0;
    const feedback = [];

    Object.entries(answerKey).forEach(([questionName, config], index) => {
      const userAnswer = getUserAnswer(questionName, config);
      const correct = checkAnswer(userAnswer, config);
      if (correct) score += 1;

      const answerText = config.type === "choice"
        ? (form.querySelector(`input[name="${questionName}"][value="${config.answer}"]`)?.closest("label")?.textContent.trim() || config.answer)
        : config.answers[0];

      feedback.push(`
        <li class="${correct ? "is-correct" : "is-incorrect"}">
          <strong>Câu ${index + 1}: ${correct ? "Đúng" : "Chưa đúng"}.</strong>
          ${config.explanation}
          ${correct ? "" : ` <span>Đáp án đúng: <strong>${answerText}</strong>.</span>`}
        </li>
      `);
    });

    const percentage = Math.round((score / Object.keys(answerKey).length) * 100);
    let message = "Cố gắng luyện nghe thêm nhé!";
    if (score === 5) message = "Xuất sắc! Bạn nghe rất tốt.";
    else if (score >= 3) message = "Tốt lắm! Hãy nghe lại những câu chưa đúng.";

    resultPanel.innerHTML = `
      <div class="result-summary">
        <strong>Kết quả: ${score}/5 điểm (${percentage}%)</strong>
        <p>${message}</p>
      </div>
      <ol class="result-feedback">${feedback.join("")}</ol>
    `;
    resultPanel.hidden = false;
    resultPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  form.addEventListener("reset", () => {
    // Let the browser clear form fields before hiding the previous result.
    window.setTimeout(() => {
      resultPanel.hidden = true;
      resultPanel.textContent = "";
    }, 0);
  });

  // The speech may continue after navigating away; release it when possible.
  window.addEventListener("pagehide", () => {
    if (speechSupported) window.speechSynthesis.cancel();
  });
})();
