const audio = document.getElementById("audio");
const fileInput = document.getElementById("audioFile");
const dropzone = document.getElementById("dropzone");
const analyzeButton = document.getElementById("analyzeButton");
const playButton = document.getElementById("playButton");
const message = document.getElementById("message");
const codeOutput = document.getElementById("codeOutput");
const seekBar = document.getElementById("seekBar");
const barsCanvas = document.getElementById("bars");
const barsCtx = barsCanvas.getContext("2d");

let selectedFile = null;
let objectUrl = null;
let lyricSegments = [];
let activeIndex = -1;
let audioContext = null;
let analyser = null;
let sourceNode = null;
let frequencyData = null;
let animationFrame = null;

function setMessage(text, isError = false) {
  message.textContent = text;
  message.style.color = isError ? "#ff8585" : "";
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "00:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function chooseFile(file) {
  if (!file) return;
  selectedFile = file;
  document.getElementById("selectedFile").textContent = file.name.toUpperCase();
  document.getElementById("trackName").textContent = file.name;
  document.getElementById("trackSub").textContent = `${(file.size / (1024 * 1024)).toFixed(1)} MB · READY TO ANALYZE`;
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = URL.createObjectURL(file);
  audio.src = objectUrl;
  audio.load();
  analyzeButton.disabled = false;
  playButton.disabled = false;
  lyricSegments = [];
  activeIndex = -1;
  document.getElementById("lineCount").textContent = "0 LINES";
  document.getElementById("transcriptStatus").textContent = "READY TO ANALYZE";
  codeOutput.innerHTML = '<p><span class="line-no">01</span><span class="comment">// Audio loaded. Run analysis to decode lyrics...</span></p>';
  setMessage("Audio loaded. Select ANALYZE TRACK to detect the lyrics.");
}

fileInput.addEventListener("change", () => chooseFile(fileInput.files[0]));
["dragenter", "dragover"].forEach(type => dropzone.addEventListener(type, e => {
  e.preventDefault();
  dropzone.classList.add("dragover");
}));
["dragleave", "drop"].forEach(type => dropzone.addEventListener(type, e => {
  e.preventDefault();
  dropzone.classList.remove("dragover");
}));
dropzone.addEventListener("drop", e => chooseFile(e.dataTransfer.files[0]));

analyzeButton.addEventListener("click", async () => {
  if (!selectedFile) return;
  analyzeButton.disabled = true;
  document.getElementById("progressWrap").classList.remove("hidden");
  document.getElementById("progressText").textContent = "TRANSCRIBING AUDIO";
  document.getElementById("transcriptStatus").textContent = "ANALYZING...";
  setMessage("Transcribing the song. The first analysis may take longer while the model is downloaded.");
  const form = new FormData();
  form.append("audio", selectedFile);

  try {
    const response = await fetch("/api/transcribe", { method: "POST", body: form });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Transcription failed.");
    lyricSegments = data.segments;
    renderCodeLines();
    document.getElementById("languageLabel").textContent = `LANGUAGE: ${(data.language || "unknown").toUpperCase()}`;
    document.getElementById("lineCount").textContent = `${lyricSegments.length} LINES`;
    document.getElementById("transcriptStatus").textContent = "TRANSCRIPTION READY";
    setMessage(data.notice || "Lyrics detected. Press play to start the synchronized code stream.");
  } catch (error) {
    setMessage(error.message, true);
    document.getElementById("transcriptStatus").textContent = "ANALYSIS FAILED";
  } finally {
    document.getElementById("progressWrap").classList.add("hidden");
    analyzeButton.disabled = false;
  }
});

function renderCodeLines() {
  codeOutput.innerHTML = "";
  lyricSegments.forEach((segment, index) => {
    const row = document.createElement("p");
    row.dataset.index = index;
    const number = document.createElement("span");
    number.className = "line-no";
    number.textContent = String(index + 1).padStart(2, "0");
    const code = document.createElement("span");
    code.className = "code-line";
    code.textContent = segment.code;
    row.append(number, code);
    codeOutput.appendChild(row);
  });
}

function updateActiveLine() {
  if (!lyricSegments.length) return;
  const time = audio.currentTime;
  let found = -1;
  for (let i = 0; i < lyricSegments.length; i++) {
    if (time >= lyricSegments[i].start && time <= lyricSegments[i].end) {
      found = i;
      break;
    }
    if (time >= lyricSegments[i].start) found = i;
  }
  if (found !== activeIndex) {
    activeIndex = found;
    const rows = codeOutput.querySelectorAll("p[data-index]");
    rows.forEach((row, i) => row.classList.toggle("active", i === activeIndex));
    if (activeIndex >= 0) {
      const row = rows[activeIndex];
      row.scrollIntoView({ behavior: "smooth", block: "center" });
      document.getElementById("activeLine").textContent = `LINE ${String(activeIndex + 1).padStart(2, "0")}`;
    } else {
      document.getElementById("activeLine").textContent = "INTRO";
    }
  }
}

async function ensureAudioGraph() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.82;
    sourceNode = audioContext.createMediaElementSource(audio);
    sourceNode.connect(analyser);
    analyser.connect(audioContext.destination);
    frequencyData = new Uint8Array(analyser.frequencyBinCount);
  }
  if (audioContext.state === "suspended") await audioContext.resume();
}

playButton.addEventListener("click", async () => {
  if (!audio.src) return;
  if (audio.paused) {
    try {
      await ensureAudioGraph();
      await audio.play();
      playButton.textContent = "Ⅱ";
      startBars();
    } catch (error) {
      setMessage(`Playback error: ${error.message}`, true);
    }
  } else {
    audio.pause();
    playButton.textContent = "▶";
  }
});

audio.addEventListener("ended", () => playButton.textContent = "▶");
audio.addEventListener("loadedmetadata", () => {
  document.getElementById("duration").textContent = formatTime(audio.duration);
});
audio.addEventListener("timeupdate", () => {
  document.getElementById("currentTime").textContent = formatTime(audio.currentTime);
  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    seekBar.value = String((audio.currentTime / audio.duration) * 1000);
  }
  updateActiveLine();
});
seekBar.addEventListener("input", () => {
  if (Number.isFinite(audio.duration)) audio.currentTime = (Number(seekBar.value) / 1000) * audio.duration;
});
document.getElementById("restartButton").addEventListener("click", () => {
  audio.currentTime = 0;
  if (audio.paused) playButton.textContent = "▶";
});
document.getElementById("volume").addEventListener("input", e => {
  audio.volume = Number(e.target.value);
});
document.getElementById("muteButton").addEventListener("click", () => {
  audio.muted = !audio.muted;
  document.getElementById("muteButton").textContent = audio.muted ? "×" : "♫";
});

function resizeBars() {
  const rect = barsCanvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  barsCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
  barsCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
  barsCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", resizeBars);
resizeBars();

function drawBars() {
  const width = barsCanvas.clientWidth;
  const height = barsCanvas.clientHeight;
  barsCtx.clearRect(0, 0, width, height);
  const count = 48;
  const gap = 3;
  const barWidth = (width - gap * (count - 1)) / count;
  if (analyser && frequencyData) analyser.getByteFrequencyData(frequencyData);

  for (let i = 0; i < count; i++) {
    const raw = analyser ? frequencyData[i] / 255 : (Math.sin(Date.now() / 400 + i * .45) + 1) * .06;
    const barHeight = Math.max(3, raw * (height - 8));
    const x = i * (barWidth + gap);
    const y = (height - barHeight) / 2;
    const gradient = barsCtx.createLinearGradient(0, y, 0, y + barHeight);
    gradient.addColorStop(0, "#c5ffd2");
    gradient.addColorStop(1, "#238b49");
    barsCtx.fillStyle = gradient;
    barsCtx.shadowColor = "rgba(124,255,155,.35)";
    barsCtx.shadowBlur = 8;
    barsCtx.fillRect(x, y, Math.max(1, barWidth), barHeight);
  }
  barsCtx.shadowBlur = 0;
  animationFrame = requestAnimationFrame(drawBars);
}
function startBars() {
  if (animationFrame) cancelAnimationFrame(animationFrame);
  drawBars();
}
drawBars();

// Matrix rain background
const matrixCanvas = document.getElementById("matrix");
const matrixCtx = matrixCanvas.getContext("2d");
let columns = [];
let fontSize = 14;
function resizeMatrix() {
  matrixCanvas.width = window.innerWidth;
  matrixCanvas.height = window.innerHeight;
  const count = Math.ceil(matrixCanvas.width / fontSize);
  columns = Array.from({ length: count }, () => Math.random() * -100);
}
const glyphs = "01アイウエオカキクケコサシスセソタチツテトナニヌネノ{}[]<>/\\=+-";
function drawMatrix() {
  matrixCtx.fillStyle = "rgba(2, 8, 5, 0.075)";
  matrixCtx.fillRect(0, 0, matrixCanvas.width, matrixCanvas.height);
  matrixCtx.font = `${fontSize}px monospace`;
  matrixCtx.fillStyle = "#55ff83";
  columns.forEach((y, i) => {
    const glyph = glyphs[Math.floor(Math.random() * glyphs.length)];
    matrixCtx.fillText(glyph, i * fontSize, y * fontSize);
    if (y * fontSize > matrixCanvas.height && Math.random() > .975) columns[i] = 0;
    columns[i] += .55;
  });
  requestAnimationFrame(drawMatrix);
}
window.addEventListener("resize", resizeMatrix);
resizeMatrix();
drawMatrix();
