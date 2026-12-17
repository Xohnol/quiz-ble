(() => {
  "use strict";

  const elements = {
    loading: document.getElementById("loading-state"),
    error: document.getElementById("error-state"),
    errorMessage: document.getElementById("error-message"),
    retry: document.getElementById("retry-button"),
    modeSelector: document.getElementById("mode-selector"),
    modeBack: document.getElementById("mode-back-button"),
    subjectSelector: document.getElementById("subject-selector"),
    retiSubject: document.getElementById("reti-subject-button"),
    internetSubject: document.getElementById("internet-subject-button"),
    finalExam: document.getElementById("final-exam-button"),
    fullSettings: document.getElementById("full-settings"),
    settingsBack: document.getElementById("settings-back-button"),
    startFullQuiz: document.getElementById("start-full-quiz-button"),
    correctionModeInputs: document.querySelectorAll('input[name="correction-mode"]'),
    homeButton: document.getElementById("home-button"),
    fullMode: document.getElementById("full-mode-button"),
    fullQuestionCount: document.getElementById("full-question-count"),
    simulationMode: document.getElementById("simulation-mode-button"),
    simulationQuestionCount: document.getElementById("simulation-question-count"),
    simulationDuration: document.getElementById("simulation-duration"),
    quizLayout: document.getElementById("quiz-layout"),
    resultsLayout: document.getElementById("results-layout"),
    modeLabel: document.getElementById("mode-label"),
    timerCard: document.getElementById("timer-card"),
    timer: document.getElementById("timer"),
    questionMap: document.getElementById("question-map"),
    questionIndex: document.getElementById("question-index"),
    questionTitle: document.getElementById("question-title"),
    selectionHint: document.getElementById("selection-hint"),
    uncertaintyDisclosure: document.getElementById("uncertainty-disclosure"),
    uncertaintyNote: document.getElementById("uncertainty-note"),
    options: document.getElementById("options-list"),
    verifyAnswer: document.getElementById("verify-answer-button"),
    answerFeedback: document.getElementById("answer-feedback"),
    previous: document.getElementById("previous-button"),
    next: document.getElementById("next-button"),
    finish: document.getElementById("finish-button"),
    answeredCount: document.getElementById("answered-count"),
    totalCount: document.getElementById("total-count"),
    resultMode: document.getElementById("result-mode"),
    resultTitle: document.getElementById("result-title"),
    resultSummary: document.getElementById("result-summary"),
    finalScore: document.getElementById("final-score"),
    finalCorrect: document.getElementById("final-correct"),
    finalIncorrect: document.getElementById("final-incorrect"),
    finalSkipped: document.getElementById("final-skipped"),
    reviewList: document.getElementById("review-list"),
    backToModes: document.getElementById("back-to-modes-button"),
    themeToggle: document.getElementById("theme-toggle"),
    themeInput: document.getElementById("theme-input")
  };

  const uncertainAnswers = new Map([
    ["reti:25", [1, 2]],
    ["reti:72", [1, 2]],
    ["reti:92", [0, 2]]
  ]);
  const simulationSettings = {
    reti: { questionCount: 10, durationSeconds: 15 * 60 },
    internet: { questionCount: 15, durationSeconds: 20 * 60 },
    final: { questionCount: 20, questionsPerSubject: 10, durationSeconds: 30 * 60 }
  };
  let questions = [];
  let networkQuestions = [];
  let internetQuestions = [];
  let selectedSubject = null;
  let activeQuestions = [];
  let answers = [];
  let visited = [];
  let verified = [];
  let currentIndex = 0;
  let currentMode = null;
  let correctionMode = "end";
  let remainingSeconds = 0;
  let timerInterval = null;
  let completed = false;

  function isValidQuestion(question) {
    return question !== null
      && typeof question === "object"
      && Number.isInteger(question.id)
      && (question.tipo === "singola" || question.tipo === "multipla")
      && typeof question.domanda === "string"
      && question.domanda.trim().length > 0
      && Array.isArray(question.opzioni)
      && question.opzioni.length >= 2
      && question.opzioni.every((option) => typeof option === "string" && option.length > 0)
      && Array.isArray(question.corrette)
      && question.corrette.length > 0
      && question.corrette.every((answer) => Number.isInteger(answer) && answer >= 0 && answer < question.opzioni.length)
      && (question.tipo !== "singola" || question.corrette.length === 1)
      && typeof question.spiegazione === "string";
  }

  async function loadQuestions() {
    showState("loading");
    try {
      const [networkResponse, internetResponse] = await Promise.all([
        fetch("data/domande.json"),
        fetch("data/domande-internet.json")
      ]);
      if (!networkResponse.ok || !internetResponse.ok) {
        throw new Error(`Il server ha risposto con stato ${networkResponse.status}/${internetResponse.status}.`);
      }

      const networkData = await networkResponse.json();
      const internetData = await internetResponse.json();
      if (!Array.isArray(networkData) || networkData.length === 0 || !networkData.every(isValidQuestion)
        || !Array.isArray(internetData) || internetData.length === 0 || !internetData.every(isValidQuestion)) {
        throw new Error("Uno dei file delle domande non rispetta il formato previsto o non contiene domande valide.");
      }

      networkQuestions = networkData.map((question) => ({ ...question, materia: "reti" }));
      internetQuestions = internetData.map((question) => ({ ...question, materia: "internet" }));
      showState("subjects");
    } catch (error) {
      elements.errorMessage.textContent = error instanceof Error
        ? `${error.message} Avvia l'app tramite un server web (ad esempio GitHub Pages o Live Server).`
        : "Si è verificato un errore inatteso durante il caricamento.";
      showState("error");
    }
  }

  function showState(state) {
    elements.loading.hidden = state !== "loading";
    elements.error.hidden = state !== "error";
    elements.subjectSelector.hidden = state !== "subjects";
    elements.modeSelector.hidden = state !== "modes";
    elements.fullSettings.hidden = state !== "full-settings";
    elements.quizLayout.hidden = state !== "quiz";
    elements.resultsLayout.hidden = state !== "results";
    elements.homeButton.hidden = state !== "quiz";
  }

  function shuffledQuestions(source) {
    const shuffled = source.slice();
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const randomIndex = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[i]];
    }
    return shuffled;
  }

  function sampleQuestions(source, count) {
    return shuffledQuestions(source).slice(0, Math.min(count, source.length));
  }

  function startQuiz(mode, selectedCorrectionMode) {
    stopTimer();
    currentMode = mode;
    correctionMode = mode === "full" ? selectedCorrectionMode : "end";
    const sourceQuestions = selectedSubject === "final"
      ? networkQuestions.concat(internetQuestions)
      : selectedSubject === "internet"
        ? internetQuestions
        : networkQuestions;
    const selectedSimulationSettings = simulationSettings[selectedSubject];
    if (mode === "simulation" && selectedSubject === "final") {
      const networkSample = sampleQuestions(networkQuestions, selectedSimulationSettings.questionsPerSubject);
      const internetSample = sampleQuestions(internetQuestions, selectedSimulationSettings.questionsPerSubject);
      activeQuestions = shuffledQuestions(networkSample.concat(internetSample));
    } else {
      activeQuestions = mode === "simulation"
        ? sampleQuestions(sourceQuestions, selectedSimulationSettings.questionCount)
        : sourceQuestions.slice();
    }
    answers = activeQuestions.map(() => null);
    visited = activeQuestions.map(() => false);
    verified = activeQuestions.map(() => false);
    currentIndex = 0;
    completed = false;
    elements.modeLabel.textContent = mode === "simulation"
      ? "SIMULAZIONE D'ESAME"
      : correctionMode === "manual"
        ? "RIPASSO · VERIFICA MANUALE"
        : correctionMode === "automatic"
          ? "RIPASSO · CORREZIONE IMMEDIATA"
          : "RIPASSO · CORREZIONE FINALE";
    elements.timerCard.hidden = mode !== "simulation";
    elements.finish.textContent = mode === "simulation" ? "Concludi simulazione →" : "Concludi test →";
    showState("quiz");
    updateProgress();
    renderQuestion();

    if (mode === "simulation") {
      startTimer(selectedSimulationSettings.durationSeconds);
    }
  }

  function startTimer(durationSeconds) {
    remainingSeconds = durationSeconds;
    updateTimer();
    timerInterval = window.setInterval(() => {
      remainingSeconds = Math.max(remainingSeconds - 1, 0);
      updateTimer();
      if (remainingSeconds === 0) {
        finishQuiz(true);
      }
    }, 1000);
  }

  function stopTimer() {
    if (timerInterval !== null) {
      window.clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function updateTimer() {
    const minutes = Math.floor(remainingSeconds / 60).toString().padStart(2, "0");
    const seconds = (remainingSeconds % 60).toString().padStart(2, "0");
    elements.timer.textContent = `${minutes}:${seconds}`;
    elements.timerCard.classList.toggle("is-urgent", remainingSeconds <= 60);
  }

  function selectedOptions() {
    return Array.from(elements.options.querySelectorAll("input:checked"))
      .map((input) => Number(input.value))
      .sort((a, b) => a - b);
  }

  function renderUncertaintyNote(question, container) {
    const possibleAnswers = uncertainAnswers.get(`${question.materia || "reti"}:${question.id}`);
    container.hidden = !possibleAnswers;
    container.textContent = possibleAnswers
      ? `La risposta potrebbe essere ${possibleAnswers.map((index) => `${String.fromCharCode(97 + index)})`).join(" oppure ")}.`
      : "";
  }

  function renderQuestion() {
    const question = activeQuestions[currentIndex];
    const selected = answers[currentIndex] || [];
    visited[currentIndex] = true;

    elements.questionIndex.textContent = currentMode === "simulation"
      ? `DOMANDA ${String(currentIndex + 1).padStart(2, "0")} / ${String(activeQuestions.length).padStart(2, "0")} · QUESITO ${question.id}`
      : `DOMANDA ${String(currentIndex + 1).padStart(2, "0")} / ${String(activeQuestions.length).padStart(2, "0")}`;
    elements.questionTitle.textContent = question.domanda;
    elements.selectionHint.textContent = question.tipo === "multipla"
      ? "Seleziona tutte le opzioni che ritieni corrette."
      : "Seleziona l'opzione che ritieni corretta. Puoi lasciare la domanda in bianco.";
    if (currentMode === "full" && correctionMode === "manual") {
      elements.selectionHint.textContent += " Poi premi “Verifica risposta” per vedere la correzione.";
    } else if (currentMode === "full" && correctionMode === "automatic") {
      elements.selectionHint.textContent = question.tipo === "singola"
        ? "La correzione apparirà appena selezioni un'opzione."
        : "Seleziona tutte le opzioni che ritieni corrette, poi premi “Verifica risposta”.";
    }
    renderUncertaintyNote(question, elements.uncertaintyNote);
    elements.uncertaintyDisclosure.hidden = elements.uncertaintyNote.hidden;
    elements.uncertaintyDisclosure.open = false;
    elements.options.dataset.multiple = String(question.tipo === "multipla");
    elements.options.replaceChildren(elements.options.querySelector("legend"));

    question.opzioni.forEach((optionText, optionIndex) => {
      const label = document.createElement("label");
      label.className = "option";
      label.dataset.multiple = String(question.tipo === "multipla");
      const input = document.createElement("input");
      input.type = question.tipo === "multipla" ? "checkbox" : "radio";
      input.name = `question-${question.id}`;
      input.value = String(optionIndex);
      input.checked = selected.includes(optionIndex);
      input.disabled = verified[currentIndex] && correctionMode !== "end";

      const marker = document.createElement("span");
      marker.className = "option-marker";
      marker.setAttribute("aria-hidden", "true");
      marker.textContent = question.tipo === "multipla" ? "✓" : "";

      const content = document.createElement("span");
      content.className = "option-content";
      content.textContent = optionText;
      label.append(input, marker, content);
      elements.options.append(label);
    });

    elements.previous.disabled = currentIndex === 0;
    elements.next.hidden = currentIndex === activeQuestions.length - 1;
    elements.finish.hidden = currentIndex !== activeQuestions.length - 1;
    updateAnswerCheckControls();
    updateProgress();
  }

  function updateAnswerCheckControls() {
    const question = activeQuestions[currentIndex];
    const hasAnswer = Array.isArray(answers[currentIndex]) && answers[currentIndex].length > 0;
    const canManuallyVerify = currentMode === "full"
      && !verified[currentIndex]
      && hasAnswer
      && (correctionMode === "manual" || (correctionMode === "automatic" && question.tipo === "multipla"));
    elements.verifyAnswer.hidden = !canManuallyVerify;
    elements.answerFeedback.replaceChildren();
    elements.answerFeedback.hidden = true;

    if (verified[currentIndex] && correctionMode !== "end") {
      renderAnswerFeedback(question, answers[currentIndex]);
    }
  }

  function renderAnswerFeedback(question, selected) {
    const correct = isCorrectAnswer(question, selected);
    const feedback = document.createElement("div");
    feedback.className = `feedback ${correct ? "is-correct" : "is-incorrect"}`;
    const icon = document.createElement("span");
    icon.className = "feedback-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = correct ? "✓" : "!";
    const content = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = correct ? "Risposta corretta!" : "Risposta non corretta.";
    content.append(title);
    if (!correct) {
      const correctAnswer = document.createElement("p");
      correctAnswer.textContent = `Risposta corretta: ${question.corrette.map((index) => question.opzioni[index]).join(" · ")}`;
      content.append(correctAnswer);
    }
    const explanation = document.createElement("p");
    explanation.textContent = question.spiegazione;
    content.append(explanation);
    feedback.append(icon, content);
    elements.answerFeedback.replaceChildren(feedback);
    elements.answerFeedback.hidden = false;
  }

  function updateProgress() {
    const answered = answers.filter((answer) => Array.isArray(answer) && answer.length > 0).length;
    elements.answeredCount.textContent = String(answered);
    elements.totalCount.textContent = String(activeQuestions.length);
    renderQuestionMap();
  }

  function renderQuestionMap() {
    elements.questionMap.replaceChildren();

    activeQuestions.forEach((question, index) => {
      const answered = Array.isArray(answers[index]) && answers[index].length > 0;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "question-map-item";
      button.textContent = String(index + 1);
      button.classList.add(answered ? "is-answered" : visited[index] ? "is-visited" : "is-unvisited");
      if (index === currentIndex) {
        button.classList.add("is-current");
        button.setAttribute("aria-current", "step");
      }

      const status = answered ? "risposta data" : visited[index] ? "visitata senza risposta" : "non ancora visitata";
      button.setAttribute("aria-label", `Domanda ${index + 1}, ${status}${index === currentIndex ? ", attuale" : ""}`);
      button.addEventListener("click", () => {
        currentIndex = index;
        renderQuestion();
      });
      elements.questionMap.append(button);
    });
  }

  function isCorrectAnswer(question, selected) {
    const correct = question.corrette.slice().sort((a, b) => a - b);
    return selected.length === correct.length
      && selected.every((option, index) => option === correct[index]);
  }

  function appendTextLine(container, label, value, className) {
    const line = document.createElement("p");
    line.className = className;
    const strong = document.createElement("strong");
    strong.textContent = `${label} `;
    line.append(strong, document.createTextNode(value));
    container.append(line);
  }

  function renderReview(results) {
    const mistakes = results.filter((result) => !result.correct);
    elements.reviewList.replaceChildren();

    if (mistakes.length === 0) {
      const message = document.createElement("p");
      message.className = "review-empty";
      message.textContent = "Nessun errore: tutte le risposte date sono corrette.";
      elements.reviewList.append(message);
      return;
    }

    mistakes.forEach((result) => {
      const article = document.createElement("article");
      article.className = "review-item";
      const heading = document.createElement("h4");
      heading.textContent = `Quesito ${result.question.id}: ${result.question.domanda}`;
      article.append(heading);

      const chosen = result.selected.length
        ? result.selected.map((index) => result.question.opzioni[index]).join(" · ")
        : "Nessuna risposta";
      const correct = result.question.corrette
        .map((index) => result.question.opzioni[index])
        .join(" · ");
      appendTextLine(article, "La tua risposta:", chosen, "review-answer");
      appendTextLine(article, "Risposta corretta:", correct, "review-correct");

      const explanation = document.createElement("p");
      explanation.className = "review-explanation";
      explanation.textContent = result.question.spiegazione;
      article.append(explanation);
      renderUncertaintyNote(result.question, article.appendChild(document.createElement("p")));
      article.lastElementChild.className = "uncertainty-note review-uncertainty";
      elements.reviewList.append(article);
    });
  }

  function finishQuiz(timeExpired) {
    if (completed) return;
    completed = true;
    stopTimer();

    const results = activeQuestions.map((question, index) => {
      const selected = answers[index] || [];
      return { question, selected, correct: isCorrectAnswer(question, selected) };
    });
    const correct = results.filter((result) => result.correct).length;
    const incorrect = results.filter((result) => result.selected.length > 0 && !result.correct).length;
    const skipped = results.length - correct - incorrect;
    const score = correct * 2 - incorrect;
    const percentage = results.length ? Math.round((correct / results.length) * 100) : 0;

    elements.resultMode.textContent = currentMode === "simulation" ? "SIMULAZIONE D'ESAME TERMINATA" : "RIPASSO COMPLETATO";
    elements.resultTitle.textContent = timeExpired
      ? "Tempo scaduto"
      : percentage >= 80
        ? "Ottimo lavoro!"
        : percentage >= 50
          ? "Buon ripasso!"
          : "Continua ad allenarti!";
    elements.resultSummary.textContent = `${timeExpired ? "Il tempo della simulazione è terminato. " : ""}Hai ottenuto ${score} punti: +2 per ogni risposta corretta, -1 per ogni risposta errata e 0 per quelle in bianco.`;
    elements.finalScore.textContent = String(score);
    elements.finalCorrect.textContent = String(correct);
    elements.finalIncorrect.textContent = String(incorrect);
    elements.finalSkipped.textContent = String(skipped);
    renderReview(results);
    showState("results");
  }

  function returnToModes() {
    stopTimer();
    completed = false;
    currentMode = null;
    selectedSubject = null;
    activeQuestions = [];
    answers = [];
    visited = [];
    verified = [];
    elements.timerCard.hidden = true;
    showState("subjects");
  }

  function setDarkMode(enabled) {
    document.body.dataset.theme = enabled ? "dark" : "light";
    elements.themeInput.checked = enabled;
    elements.themeInput.setAttribute("aria-label", enabled ? "Disattiva modalità notte" : "Attiva modalità notte");
    elements.themeToggle.title = enabled ? "Modalità chiara" : "Modalità notte";
    document.querySelector('meta[name="theme-color"]').content = enabled ? "#111a25" : "#f5f7fb";
  }

  elements.options.addEventListener("change", () => {
    if (verified[currentIndex]) return;
    answers[currentIndex] = selectedOptions();
    if (answers[currentIndex].length === 0) answers[currentIndex] = null;
    const question = activeQuestions[currentIndex];
    if (currentMode === "full"
      && correctionMode === "automatic"
      && question.tipo === "singola"
      && answers[currentIndex]) {
      verified[currentIndex] = true;
      renderQuestion();
      return;
    }
    updateAnswerCheckControls();
    updateProgress();
  });
  function openTestModes(subject) {
    selectedSubject = subject;
    const simulation = simulationSettings[subject];
    questions = subject === "internet"
      ? internetQuestions
      : networkQuestions;
    elements.fullQuestionCount.textContent = String(questions.length);
    elements.simulationQuestionCount.textContent = `${simulation.questionCount} domande casuali`;
    elements.simulationDuration.textContent = `${Math.floor(simulation.durationSeconds / 60)} minuti, come all'esame.`;
    document.querySelector("#full-settings-title").textContent =
      subject === "internet" ? "Ripasso di Fondamenti di Internet" : "Ripasso di Reti";
    document.querySelector("#full-settings .settings-intro").textContent =
      `Scegli come verificare le risposte durante il ripasso delle ${questions.length} domande.`;
    showState("modes");
  }

  elements.retiSubject.addEventListener("click", () => openTestModes("reti"));
  elements.internetSubject.addEventListener("click", () => openTestModes("internet"));
  elements.finalExam.addEventListener("click", () => {
    selectedSubject = "final";
    startQuiz("simulation", "end");
  });
  elements.fullMode.addEventListener("click", () => showState("full-settings"));
  elements.settingsBack.addEventListener("click", () => showState("modes"));
  elements.modeBack.addEventListener("click", () => showState("subjects"));
  elements.startFullQuiz.addEventListener("click", () => {
    const selected = Array.from(elements.correctionModeInputs).find((input) => input.checked);
    if (!selected) {
      throw new Error("Seleziona una modalità di correzione prima di iniziare il ripasso.");
    }
    startQuiz("full", selected.value);
  });
  elements.simulationMode.addEventListener("click", () => startQuiz("simulation", "end"));
  elements.verifyAnswer.addEventListener("click", () => {
    if (answers[currentIndex] && answers[currentIndex].length > 0) {
      verified[currentIndex] = true;
      renderQuestion();
    }
  });
  elements.homeButton.addEventListener("click", returnToModes);
  elements.previous.addEventListener("click", () => {
    if (currentIndex > 0) {
      currentIndex -= 1;
      renderQuestion();
    }
  });
  elements.next.addEventListener("click", () => {
    if (currentIndex < activeQuestions.length - 1) {
      currentIndex += 1;
      renderQuestion();
    }
  });
  elements.finish.addEventListener("click", () => finishQuiz(false));
  elements.backToModes.addEventListener("click", returnToModes);
  elements.retry.addEventListener("click", loadQuestions);
  elements.themeInput.addEventListener("change", () => {
    setDarkMode(elements.themeInput.checked);
  });

  setDarkMode(false);
  loadQuestions();
})();
