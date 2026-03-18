const pages = [...document.querySelectorAll(".page")];
const progressDots = [...document.querySelectorAll(".progress-dot")];
const menuItems = [...document.querySelectorAll(".menu-item")];

const payButton = document.getElementById("payButton");
const backToMenuButton = document.getElementById("backToMenuButton");
const startButton = document.getElementById("startButton");
const simulateDownButton = document.getElementById("simulateDownButton");
const simulateUpButton = document.getElementById("simulateUpButton");
const saveButton = document.getElementById("saveButton");
const restartButton = document.getElementById("restartButton");
const closeModalButton = document.getElementById("closeModalButton");
const confirmSaveButton = document.getElementById("confirmSaveButton");

const selectedItemLabel = document.getElementById("selectedItemLabel");
const selectedPriceLabel = document.getElementById("selectedPriceLabel");
const motionHint = document.getElementById("motionHint");
const liveTitle = document.getElementById("liveTitle");
const liveMessage = document.getElementById("liveMessage");
const elapsedDisplay = document.getElementById("elapsedDisplay");
const livePointsDisplay = document.getElementById("livePointsDisplay");
const statusBox = document.getElementById("statusBox");
const resultElapsedDisplay = document.getElementById("resultElapsedDisplay");
const resultPointsDisplay = document.getElementById("resultPointsDisplay");
const resultItemLabel = document.getElementById("resultItemLabel");
const modalPointsLabel = document.getElementById("modalPointsLabel");
const singpassModal = document.getElementById("singpassModal");

const state = {
  selectedItem: "Laksa Bloom",
  selectedPrice: "12.80",
  motionEnabled: false,
  armed: false,
  sessionStarted: false,
  sessionCompleted: false,
  phoneDown: false,
  elapsedSeconds: 0,
  points: 0,
  timerId: null,
  motionCandidate: "",
  motionStableCount: 0,
};

function formatTime(totalSeconds) {
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function showPage(pageName) {
  const progressMap = {
    menu: 1,
    instructions: 2,
    live: 3,
    result: 4,
  };

  pages.forEach((page) => {
    page.classList.toggle("is-active", page.dataset.page === pageName);
  });

  progressDots.forEach((dot) => {
    dot.classList.toggle("is-active", Number(dot.dataset.progress) === progressMap[pageName]);
  });
}

function updateSelection() {
  selectedItemLabel.textContent = state.selectedItem;
  selectedPriceLabel.textContent = `$${state.selectedPrice}`;
  resultItemLabel.textContent = state.selectedItem;
}

function updateLiveMetrics() {
  elapsedDisplay.textContent = formatTime(state.elapsedSeconds);
  livePointsDisplay.textContent = String(state.points);
}

function updateResultMetrics() {
  resultElapsedDisplay.textContent = formatTime(state.elapsedSeconds);
  resultPointsDisplay.textContent = String(state.points);
  modalPointsLabel.textContent = `${state.points} points`;
}

function updateStatus(message) {
  statusBox.textContent = message;
}

function calculatePoints() {
  state.points = Math.max(1, Math.floor(state.elapsedSeconds / 15));
}

function openModal() {
  singpassModal.classList.add("is-open");
  singpassModal.setAttribute("aria-hidden", "false");
}

function closeModal() {
  singpassModal.classList.remove("is-open");
  singpassModal.setAttribute("aria-hidden", "true");
}

function resetSession() {
  state.motionEnabled = false;
  state.armed = false;
  state.sessionStarted = false;
  state.sessionCompleted = false;
  state.phoneDown = false;
  state.elapsedSeconds = 0;
  state.points = 0;
  state.motionCandidate = "";
  state.motionStableCount = 0;

  if (state.timerId) {
    window.clearInterval(state.timerId);
    state.timerId = null;
  }

  startButton.textContent = "Start";
  motionHint.textContent = "Tap start to enable motion access. GitHub Pages works because it is HTTPS.";
  liveTitle.textContent = "Ready to start";
  liveMessage.textContent = "Put your phone face down to begin timing.";
  updateStatus("Waiting for phone to flip face down.");
  updateLiveMetrics();
  updateResultMetrics();
  closeModal();
  showPage("menu");
}

function completeSession() {
  if (state.sessionCompleted || !state.sessionStarted) {
    return;
  }

  state.sessionCompleted = true;
  state.phoneDown = false;

  if (state.timerId) {
    window.clearInterval(state.timerId);
    state.timerId = null;
  }

  calculatePoints();
  updateLiveMetrics();
  updateResultMetrics();
  showPage("result");
  openModal();
}

function setPhoneDown(isDown) {
  if (!state.armed || state.sessionCompleted) {
    return;
  }

  if (isDown && !state.phoneDown) {
    state.phoneDown = true;
    state.sessionStarted = true;
    liveTitle.textContent = "Meal in progress";
    liveMessage.textContent = "Phone is face down. Points are counting now.";
    updateStatus("Counting points. Flip the phone up to finish.");
  }

  if (!isDown && state.phoneDown) {
    completeSession();
    return;
  }
}

function tick() {
  if (!state.phoneDown || state.sessionCompleted) {
    return;
  }

  state.elapsedSeconds += 1;
  calculatePoints();
  updateLiveMetrics();
}

function startTimerLoop() {
  if (state.timerId) {
    return;
  }

  state.timerId = window.setInterval(tick, 1000);
}

function applyStableOrientation(nextState) {
  if (!nextState) {
    state.motionCandidate = "";
    state.motionStableCount = 0;
    return;
  }

  if (state.motionCandidate === nextState) {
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

  if (gravity.z < -6) {
    applyStableOrientation("DOWN");
  } else if (gravity.z > 6) {
    applyStableOrientation("UP");
  } else {
    applyStableOrientation("");
  }
}

function detectOrientationFromAngles(event) {
  if (typeof event.beta !== "number" || typeof event.gamma !== "number") {
    return;
  }

  const isMostlyFlat = Math.abs(event.gamma) < 20;

  if (isMostlyFlat && Math.abs(event.beta) < 25) {
    applyStableOrientation("UP");
  } else if (isMostlyFlat && Math.abs(Math.abs(event.beta) - 180) < 25) {
    applyStableOrientation("DOWN");
  } else {
    applyStableOrientation("");
  }
}

function attachMotionListeners() {
  if ("DeviceMotionEvent" in window) {
    window.addEventListener("devicemotion", detectOrientationFromMotion);
  }

  if ("DeviceOrientationEvent" in window) {
    window.addEventListener("deviceorientation", detectOrientationFromAngles);
  }
}

function enableMotion() {
  if (!window.isSecureContext) {
    motionHint.textContent = "Motion sensors need HTTPS or localhost. On desktop, use the simulate buttons.";
    return Promise.resolve(false);
  }

  const motionAPI = window.DeviceMotionEvent;
  const orientationAPI = window.DeviceOrientationEvent;

  if (!motionAPI && !orientationAPI) {
    motionHint.textContent = "Motion sensors are not available here. Use the simulate buttons.";
    return Promise.resolve(false);
  }

  const requestPermission =
    typeof motionAPI?.requestPermission === "function"
      ? motionAPI.requestPermission.bind(motionAPI)
      : typeof orientationAPI?.requestPermission === "function"
        ? orientationAPI.requestPermission.bind(orientationAPI)
        : null;

  if (!requestPermission) {
    attachMotionListeners();
    state.motionEnabled = true;
    return Promise.resolve(true);
  }

  return requestPermission()
    .then((result) => {
      if (result === "granted") {
        attachMotionListeners();
        state.motionEnabled = true;
        return true;
      }

      motionHint.textContent = "Motion access was not granted. Use the simulate buttons.";
      return false;
    })
    .catch(() => {
      motionHint.textContent = "Could not enable motion access. Use the simulate buttons.";
      return false;
    });
}

menuItems.forEach((item) => {
  item.addEventListener("click", () => {
    menuItems.forEach((entry) => entry.classList.remove("is-selected"));
    item.classList.add("is-selected");
    state.selectedItem = item.dataset.item || state.selectedItem;
    state.selectedPrice = item.dataset.price || state.selectedPrice;
    updateSelection();
  });
});

payButton.addEventListener("click", () => {
  showPage("instructions");
});

backToMenuButton.addEventListener("click", () => {
  showPage("menu");
});

startButton.addEventListener("click", () => {
  startButton.disabled = true;
  startButton.style.opacity = "0.72";

  enableMotion().then(() => {
    state.armed = true;
    startTimerLoop();
    liveTitle.textContent = "Ready to start";
    liveMessage.textContent = "Put your phone face down to begin timing.";
    updateStatus("Waiting for phone to flip face down.");
    showPage("live");
  }).finally(() => {
    startButton.disabled = false;
    startButton.style.opacity = "1";
  });
});

simulateDownButton.addEventListener("click", () => {
  setPhoneDown(true);
});

simulateUpButton.addEventListener("click", () => {
  setPhoneDown(false);
});

saveButton.addEventListener("click", openModal);
restartButton.addEventListener("click", resetSession);
closeModalButton.addEventListener("click", closeModal);

confirmSaveButton.addEventListener("click", () => {
  closeModal();
  statusBox.textContent = "Points saved to the demo account.";
});

updateSelection();
updateLiveMetrics();
updateResultMetrics();
showPage("menu");
