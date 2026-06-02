# SpeakPractice Companion (Chrome Extension)

A lightweight, local, and private Google Chrome Extension designed for practicing English pronunciation and speaking skills. It positions a live camera feed and a custom media review engine inside the native Chrome Side Panel, letting you read articles or documents seamlessly while recording and analyzing your pronunciation.

## Features

- **Side Panel Integration:** Keeps your camera and player pinned to the side of your window so you can read any webpage unhindered.
- **Persistent Storage:** Uses browser **IndexedDB** to securely save video takes directly onto your local drive. Your practice history persists across browser restarts and panel closures.
- **Privacy First:** Everything runs 100% locally in your browser. No cloud uploads, no tracking, and no external servers.
- **Swift Review Engine:** Features dedicated hotkeys tailored for immediate speech analysis.
- **Local Cache Management:** Includes an instant delete feature that safely purges large video objects from disk memory when you are done.

## Review Hotkeys

When reviewing a recorded take in the player, use these keyboard shortcuts:

- `Spacebar`: Play / Pause
- `Left Arrow`: Jump backward 2 seconds (perfect for repeating a word)
- `Right Arrow`: Jump forward 2 seconds
- `Up Arrow`: Speed up playback (up to 2.0x)
- `Down Arrow`: Slow down playback (down to 0.5x to analyze mouth movements)

## Installation & Local Setup

1. Clone or download this repository to your local machine.
2. Open Google Chrome and navigate to `chrome://extensions/`.
3. In the top-right corner, toggle **Developer mode** to **ON**.
4. In the top-left corner, click **Load unpacked**.
5. Select the project folder containing these files.
6. Click the Extensions puzzle piece icon in your Chrome toolbar and **pin** **SpeakPractice Companion**.

### Enabling Camera & Microphone Permissions

Because Chrome restricts media access popups inside the background Side Panel for security, you need to grant permission to the extension explicitly **one time**:

1. After installing, stay on the `chrome://extensions/` page.
2. Look at the **SpeakPractice Companion** card and copy the long string of letters next to **ID** (e.g., `abcdefghijklmnopqrstuvwxyzabcdef`).
3. Open a new Chrome tab and navigate to:

   ```text
   chrome-extension://YOUR_EXTENSION_ID_HERE/sidepanel.html
