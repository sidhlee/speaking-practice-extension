let mediaRecorder;
let recordedChunks = [];
let stream = null;

const livePreview = document.getElementById('livePreview');
const reviewPlayer = document.getElementById('reviewPlayer');
const recordBtn = document.getElementById('recordBtn');
const stopBtn = document.getElementById('stopBtn');
const mirrorBtn = document.getElementById('mirrorBtn');
const historyList = document.getElementById('historyList');

// Current mirror state (false = normal, true = flipped horizontally)
let isMirrored = true;

// --- 1. INDEXEDDB STORAGE ENGINE ---
const DB_NAME = 'SpeakPracticeDB';
const DB_VERSION = 1;
const STORE_NAME = 'takes';

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, {
          keyPath: 'id',
          autoIncrement: true,
        });
      }
    };
    request.onsuccess = (e) => resolve(e.target.result);
    request.onerror = (e) => reject(e.target.error);
  });
}

async function saveTakeToDB(blob, timestamp) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.add({ blob, timestamp });

    request.onsuccess = (e) => resolve(e.target.result); // Returns the auto-incremented ID
    request.onerror = (e) => reject(e.target.error);
  });
}

async function getAllTakesFromDB() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();
    request.onsuccess = (e) => resolve(e.target.result);
    request.onerror = (e) => reject(e.target.error);
  });
}

async function deleteTakeFromDB(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = (e) => reject(e.target.error);
  });
}

// --- 2. INITIAL LOAD ---
// Automatically run when the sidepanel opens to load persistent history
async function initHistory() {
  historyList.innerHTML = ''; // Clear existing elements
  try {
    const savedTakes = await getAllTakesFromDB();
    // Sort so the newest items display at the top
    savedTakes.sort((a, b) => b.id - a.id);
    savedTakes.forEach((take) => {
      renderTakeRow(take.id, take.blob, take.timestamp);
    });
  } catch (err) {
    console.error('Failed to load history from IndexedDB', err);
  }
}
initHistory();

// Initialize mirror button state
if (mirrorBtn) {
  mirrorBtn.addEventListener('click', () => {
    isMirrored = !isMirrored;
    updateMirrorUI();
  });
}

function updateMirrorUI() {
  // Only mirror the live monitoring preview. Recorded playback should remain
  // in its original orientation so that saved videos are not visually flipped.
  if (isMirrored) {
    livePreview.classList.add('mirrored');
    if (mirrorBtn) mirrorBtn.textContent = 'Mirror: On';
  } else {
    livePreview.classList.remove('mirrored');
    if (mirrorBtn) mirrorBtn.textContent = 'Mirror: Off';
  }
}

// Ensure UI reflects default mirror state on load
updateMirrorUI();
// Auto-start camera when the sidepanel loads so preview is immediate
startCamera();

// --- 3. RECORDING OPERATIONS ---
recordBtn.addEventListener('click', async () => {
  recordedChunks = [];
  try {
    if (!stream) await startCamera();

    mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) recordedChunks.push(e.data);
    };

    mediaRecorder.onstop = async () => {
      const blob = new Blob(recordedChunks, { type: 'video/webm' });

      // Calculate layout stamp
      const now = new Date();
      const timestamp = `${now.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

      // Persist the binary video file completely to your Mac's drive
      const dbId = await saveTakeToDB(blob, timestamp);

      // Create a temporary layout URL to trigger immediate playback preview
      const videoUrl = URL.createObjectURL(blob);
      // Ensure playback preview is not mirrored
      reviewPlayer.classList.remove('mirrored');
      reviewPlayer.src = videoUrl;
      reviewPlayer.play();

      // Display row inside user interface menu
      renderTakeRow(dbId, blob, timestamp);
    };

    mediaRecorder.start();
    recordBtn.disabled = true;
    stopBtn.disabled = false;
  } catch (err) {
    alert('Please allow camera and microphone access.');
  }
});

// Start camera and set up live preview without recording
async function startCamera() {
  if (stream) return;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true,
    });
    livePreview.srcObject = stream;
    // Apply mirror state to preview
    if (isMirrored) livePreview.classList.add('mirrored');
    else livePreview.classList.remove('mirrored');
  } catch (err) {
    console.warn('Camera/microphone access not granted or unavailable', err);
  }
}

stopBtn.addEventListener('click', () => {
  // Stop only the recording; keep camera stream active so user can record again
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop();
  }
  recordBtn.disabled = false;
  stopBtn.disabled = true;
});

// --- 4. UI COMPONENT RENDERING ---
function renderTakeRow(id, blob, timestamp) {
  const li = document.createElement('li');
  li.className = 'history-item';
  li.setAttribute('data-id', id);

  const infoSpan = document.createElement('span');
  infoSpan.className = 'take-info';
  infoSpan.innerHTML = `<strong>Take #${id}</strong> — <span style="color:#777;">${timestamp}</span>`;

  // Re-generate a transient Blob URL on demand whenever a history row layout link is clicked
  infoSpan.addEventListener('click', () => {
    if (reviewPlayer.src) {
      URL.revokeObjectURL(reviewPlayer.src); // Free old temporary space cleanly
    }
    const currentUrl = URL.createObjectURL(blob);
    // Ensure playback preview is not mirrored
    reviewPlayer.classList.remove('mirrored');
    reviewPlayer.src = currentUrl;
    reviewPlayer.play();
  });

  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'delete-btn';
  deleteBtn.textContent = 'Delete';
  deleteBtn.addEventListener('click', async (e) => {
    e.stopPropagation();

    // Clear out main source tracking frame if we are dropping the current file active view
    if (reviewPlayer.src) {
      reviewPlayer.removeAttribute('src');
      reviewPlayer.load();
    }

    // Remove the binary file permanently from internal SQLite/LevelDB Chrome disk layer
    await deleteTakeFromDB(id);
    li.remove();
  });

  li.appendChild(infoSpan);
  li.appendChild(deleteBtn);
  historyList.insertBefore(li, historyList.firstChild);
}

// --- 5. SWIFT PLAYER KEYBOARD SHORTCUTS ---
window.addEventListener('keydown', (e) => {
  if (!reviewPlayer.src) return;
  if (e.key === ' ') {
    e.preventDefault();
    reviewPlayer.paused ? reviewPlayer.play() : reviewPlayer.pause();
  }
  if (e.key === 'ArrowRight') reviewPlayer.currentTime += 2;
  if (e.key === 'ArrowLeft') reviewPlayer.currentTime -= 2;
  if (e.key === 'ArrowUp') {
    e.preventDefault();
    reviewPlayer.playbackRate = Math.min(reviewPlayer.playbackRate + 0.25, 2.0);
  }
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    reviewPlayer.playbackRate = Math.max(reviewPlayer.playbackRate - 0.25, 0.5);
  }
});
