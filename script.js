const mealDurationSeconds = 20 * 60;

const conversationPrompts = [
  {
    title: "Shared Wins",
    prompt:
      "What is one small thing someone at this table did recently that made your week easier or brighter?",
  },
  {
    title: "Future Memory",
    prompt:
      "If we replayed this dinner a year from now, what would make tonight feel unforgettable?",
  },
  {
    title: "Quiet Gratitude",
    prompt:
      "Name one part of your daily routine you usually take for granted, and why it matters more than it seems.",
  },
  {
    title: "Bold Ask",
    prompt:
      "What is a question you wish people asked you more often when they really want to know how you are doing?",
  },
  {
    title: "Table Story",
    prompt:
      "Tell the story behind a meal from your childhood that still changes how you think about comfort.",
  },
];

const stageCards = [...document.querySelectorAll(".stage-card")];
const menuItems = [...document.querySelectorAll(".menu-item")];
const payButton = document.getElementById("payButton");
const shufflePromptButton = document.getElementById("shufflePromptButton");
const acceptFocusButton = document.getElementById("acceptFocusButton");
const skipFocusButton = document.getElementById("skipFocusButton");
const permissionButton = document.getElementById("permissionButton");
const simulateDownButton = document.getElementById("simulateDownButton");
const simulateUpButton = document.getElementById("simulateUpButton");

const conversationTitle = document.getElementById("conversationTitle");
const conversationPrompt = document.getElementById("conversationPrompt");
const timerDisplay = document.getElementById("timerDisplay");
const timerStateLabel = document.getElementById("timerStateLabel");
const pointsDisplay = document.getElementById("pointsDisplay");
const groveDisplay = document.getElementById("groveDisplay");
const focusMessage = document.getElementById("focusMessage");
const summaryTitle = document.getElementById("summaryTitle");
const summaryMinutes = document.getElementById("summaryMinutes");
const summaryPoints = document.getElementById("summaryPoints");

const sproutMilestones = [
  document.getElementById("sproutTwo"),
  document.getElementById("sproutThree"),
  document.getElementById("sproutFour"),
  document.getElementById("sproutFive"),
];

const state = {
  selectedItem: "Laksa Bloom",
  promptIndex: 0,
  paymentComplete: false,
  focusAccepted: false,
  gyroscopeEnabled: false,
  sessionStarted: false,
  sessionCompleted: false,
  phoneDown: false,
  secondsRemaining: mealDurationSeconds,
  timerId: null,
  elapsedSeconds: 0,
  points: 0,
  motionCandidate: "",
  motionStableCount: 0,
};

function activateStage(stageNumber) {
  stageCards.forEach((card) => {
    const isActive = Number(card.dataset.stage) === stageNumber;
    card.classList.toggle("is-active", isActive);
  });
}

function formatTime(totalSeconds) {
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function randomPrompt(nextIndex) {
  state.promptIndex = nextIndex ?? (state.promptIndex + 1) % conversationPrompts.length;
  const card = conversationPrompts[state.promptIndex];
  conversationTitle.textContent = card.title;
  conversationPrompt.textContent = card.prompt;
}

function updatePoints() {
  pointsDisplay.textContent = String(state.points);
  summaryPoints.textContent = String(state.points);

  if (state.points >= 120) {
    groveDisplay.textContent = "Canopy";
  } else if (state.points >= 80) {
    groveDisplay.textContent = "Flourishing";
  } else if (state.points >= 40) {
    groveDisplay.textContent = "Sapling";
  } else {
    groveDisplay.textContent = "Seedling";
  }
}

function updateSummary() {
  const minutesFocused = Math.floor(state.elapsedSeconds / 60);
  summaryMinutes.textContent = String(minutesFocused);

  if (state.sessionCompleted) {
    summaryTitle.textContent = `Dinner complete. ${state.selectedItem} became ${state.points} reward points.`;
  } else if (state.phoneDown) {
    summaryTitle.textContent = "Your phone is face down. Keep talking and let the table prompts lead.";
  } else if (state.focusAccepted) {
    summaryTitle.textContent = "Place the phone face down to start growing the dinner grove.";
  } else {
    summaryTitle.textContent = "Flip your phone back up to finish the ritual.";
  }
}

function renderTimer() {
  timerDisplay.textContent = formatTime(state.secondsRemaining);

  if (state.sessionCompleted) {
    timerStateLabel.textContent = "Meal complete";
  } else if (state.phoneDown) {
    timerStateLabel.textContent = "Phone down, conversation up";
  } else if (state.sessionStarted) {
    timerStateLabel.textContent = "Paused until phone is face down";
  } else {
    timerStateLabel.textContent = "Ready to begin";
  }
}

function renderSprouts() {
  const thresholds = [3, 7, 12, 16];
  sproutMilestones.forEach((sprout, index) => {
    sprout.classList.toggle("active", Math.floor(state.elapsedSeconds / 60) >= thresholds[index]);
  });
}

function syncBodyState() {
  document.body.classList.toggle("session-running", state.sessionStarted && !state.sessionCompleted);
  document.body.classList.toggle("phone-down", state.phoneDown && !state.sessionCompleted);
  document.body.classList.toggle("session-complete", state.sessionCompleted);
}

function setPhoneDown(isDown) {
  if (!state.focusAccepted || state.sessionCompleted) {
    return;
  }

  if (isDown && !state.phoneDown) {
    state.phoneDown = true;
    state.sessionStarted = true;
    focusMessage.textContent =
      "Phone is face down. Leave it there, look at the printed table prompts, and keep the conversation going.";
  }

  if (!isDown && state.phoneDown) {
    state.phoneDown = false;
    completeSession();
    return;
  }

  renderTimer();
  updateSummary();
  syncBodyState();
}

function completeSession() {
  if (state.sessionCompleted) {
    return;
  }

  state.sessionCompleted = true;
  state.phoneDown = false;

  if (state.timerId) {
    window.clearInterval(state.timerId);
  }

  const minutesFocused = Math.max(1, Math.floor(state.elapsedSeconds / 60));
  const bonus = state.elapsedSeconds >= mealDurationSeconds ? 25 : 0;
  state.points = minutesFocused * 6 + 18 + bonus;

  focusMessage.textContent =
    "Meal complete. The phone came back up, so the timer stopped and the rewards were counted.";
  updatePoints();
  updateSummary();
  renderTimer();
  renderSprouts();
  syncBodyState();
  activateStage(4);
}

function startTimerLoop() {
  if (state.timerId) {
    return;
  }

  state.timerId = window.setInterval(() => {
    if (!state.phoneDown || state.sessionCompleted) {
      return;
    }

    if (state.secondsRemaining > 0) {
      state.secondsRemaining -= 1;
      state.elapsedSeconds += 1;
    } else {
      state.elapsedSeconds += 1;
    }

    renderTimer();
    updateSummary();
    renderSprouts();

    if (state.secondsRemaining === 0) {
      focusMessage.textContent =
        "Target meal time reached. Keep your phone face down if you want to keep growing the grove.";
    }
  }, 1000);
}

function beginFocusMode() {
  state.focusAccepted = true;
  activateStage(3);
  focusMessage.textContent = window.isSecureContext
    ? "Focus mode is ready. Put your phone face down. Flip it back up only when the meal ends."
    : "Focus mode is ready, but motion sensors usually need HTTPS or localhost. Use the simulate buttons in this preview.";
  updateSummary();
  startTimerLoop();
}

function applyStableOrientation(nextState) {
  if (!nextState) {
    state.motionCandidate = "";
    state.motionStableCount = 0;
    return;
  }

  if (nextState === state.motionCandidate) {
    state.motionStableCount += 1;
  } else {
    state.motionCandidate = nextState;
    state.motionStableCount = 1;
  }

  if (state.motionStableCount < 5) {
    return;
  }

  if (nextState === "DOWN") {
    setPhoneDown(true);
  }

  if (nextState === "UP") {
    setPhoneDown(false);
  }
}

function detectOrientationFromMotion(event) {
  const gravity = event.accelerationIncludingGravity;

  if (!gravity || typeof gravity.z !== "number") {
    return;
  }

  const z = gravity.z;
  let nextState = "";

  if (z < -6) {
    nextState = "DOWN";
  } else if (z > 6) {
    nextState = "UP";
  }

  applyStableOrientation(nextState);
}

function detectOrientationFromAngles(event) {
  if (typeof event.beta !== "number" || typeof event.gamma !== "number") {
    return;
  }

  const isMostlyFlat = Math.abs(event.gamma) < 20;
  let nextState = "";

  if (isMostlyFlat && Math.abs(event.beta) < 25) {
    nextState = "UP";
  } else if (isMostlyFlat && Math.abs(Math.abs(event.beta) - 180) < 25) {
    nextState = "DOWN";
  }

  applyStableOrientation(nextState);
}

function attachMotionListeners() {
  if ("DeviceMotionEvent" in window) {
    window.addEventListener("devicemotion", detectOrientationFromMotion);
  }

  if ("DeviceOrientationEvent" in window) {
    window.addEventListener("deviceorientation", detectOrientationFromAngles);
  }
}

function enableGyroscope() {
  const motionAPI = window.DeviceMotionEvent;
  const orientationAPI = window.DeviceOrientationEvent;

  if (!window.isSecureContext) {
    focusMessage.textContent =
      "Motion sensors usually require HTTPS or localhost. Host this on GitHub Pages to test the real flip detection.";
    return;
  }

  if (!motionAPI && !orientationAPI) {
    focusMessage.textContent =
      "Motion sensors are not available here. Use the simulate buttons to preview the flow.";
    return;
  }

  const requestPermission =
    typeof motionAPI?.requestPermission === "function"
      ? motionAPI.requestPermission.bind(motionAPI)
      : typeof orientationAPI?.requestPermission === "function"
        ? orientationAPI.requestPermission.bind(orientationAPI)
        : null;

  if (requestPermission) {
    requestPermission()
      .then((result) => {
        if (result === "granted") {
          state.gyroscopeEnabled = true;
          attachMotionListeners();
          focusMessage.textContent =
            "Motion access granted. Flip the phone face down and keep it stable for a moment to start the ritual.";
        } else {
          focusMessage.textContent =
            "Motion permission was not granted. Use the simulate buttons for the demo.";
        }
      })
      .catch(() => {
        focusMessage.textContent =
          "Could not enable motion access. Use the simulate buttons for the demo.";
      });

    return;
  }

  state.gyroscopeEnabled = true;
  attachMotionListeners();
  focusMessage.textContent =
    "Motion sensors enabled. Flip the phone face down and keep it steady for a moment to start the ritual.";
}

menuItems.forEach((item) => {
  item.addEventListener("click", () => {
    menuItems.forEach((entry) => entry.classList.remove("selected"));
    item.classList.add("selected");
    state.selectedItem = item.dataset.item || state.selectedItem;
  });
});

payButton.addEventListener("click", () => {
  state.paymentComplete = true;
  payButton.textContent = `Paid for ${state.selectedItem}`;
  payButton.disabled = true;
  payButton.style.opacity = "0.8";
  activateStage(2);
  randomPrompt(0);
});

shufflePromptButton.addEventListener("click", () => {
  randomPrompt();
});

acceptFocusButton.addEventListener("click", beginFocusMode);

skipFocusButton.addEventListener("click", () => {
  activateStage(4);
  summaryTitle.textContent = "Preview mode only. Start focus mode when you want the full ritual.";
});

permissionButton.addEventListener("click", enableGyroscope);
simulateDownButton.addEventListener("click", () => setPhoneDown(true));
simulateUpButton.addEventListener("click", () => setPhoneDown(false));

renderTimer();
updatePoints();
updateSummary();
renderSprouts();
activateStage(1);
